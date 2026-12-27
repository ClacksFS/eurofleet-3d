import * as THREE from 'three';

const DEG2RAD = Math.PI / 180;
const RAD2DEG = 180 / Math.PI;

export interface CameraTelemetry {
  pitchDeg: number;
  yawDeg: number;
  distance: number;
  zoomLevel: number;
}

export class FreeMapCamera {
  public readonly camera: THREE.PerspectiveCamera;
  private readonly domElement: HTMLElement;

  // Escala de zoom: zoomLevel = zoomRefDistance / distance (0,7x até 120x)
  private readonly zoomRefDistance = 120;
  private readonly minDistance = 1.0; // 120x
  private readonly maxDistance = 171.4; // ~0.7x
  private readonly defaultDistance = 64; // ~1.9x (Europa inteira visível)
  private readonly maxPitchRad = 65 * DEG2RAD;
  private readonly tiltPresetRad = 45 * DEG2RAD;
  private readonly mapBounds = { minX: -38, maxX: 40, minZ: -34, maxZ: 34 };

  // Estado alvo (suavizado) e estado atual
  private readonly target = new THREE.Vector3(0, 0, -1);
  private readonly desiredTarget = new THREE.Vector3(0, 0, -1);

  private distance = this.defaultDistance;
  private desiredDistance = this.defaultDistance;

  private yaw = 0; // radianos (0 = Norte no topo)
  private desiredYaw = 0;

  private pitch = 0; // radianos (0° = vista superior, até 65°)
  private desiredPitch = 0;

  // Interação de mouse
  private isPanning = false;
  private isOrbiting = false;
  private lastPointer = { x: 0, y: 0 };
  private panAnchorWorld = new THREE.Vector3();

  // Teclado (setas)
  private readonly pressedKeys = new Set<string>();

  // Utilitários de raycast no plano y = 0
  private readonly raycaster = new THREE.Raycaster();
  private readonly groundPlane = new THREE.Plane(new THREE.Vector3(0, 1, 0), 0);
  private readonly tempVec = new THREE.Vector3();
  private readonly tempEuler = new THREE.Euler(0, 0, 0, 'YXZ');

  constructor(camera: THREE.PerspectiveCamera, domElement: HTMLElement) {
    this.camera = camera;
    this.domElement = domElement;

    this.applyCameraTransform();
    this.bindEvents();
  }

  private bindEvents(): void {
    this.domElement.addEventListener('contextmenu', this.onContextMenu);
    this.domElement.addEventListener('pointerdown', this.onPointerDown);
    window.addEventListener('pointermove', this.onPointerMove);
    window.addEventListener('pointerup', this.onPointerUp);
    this.domElement.addEventListener('wheel', this.onWheel, { passive: false });
    window.addEventListener('keydown', this.onKeyDown);
    window.addEventListener('keyup', this.onKeyUp);
    window.addEventListener('blur', this.onWindowBlur);
  }

  public dispose(): void {
    this.domElement.removeEventListener('contextmenu', this.onContextMenu);
    this.domElement.removeEventListener('pointerdown', this.onPointerDown);
    window.removeEventListener('pointermove', this.onPointerMove);
    window.removeEventListener('pointerup', this.onPointerUp);
    this.domElement.removeEventListener('wheel', this.onWheel);
    window.removeEventListener('keydown', this.onKeyDown);
    window.removeEventListener('keyup', this.onKeyUp);
    window.removeEventListener('blur', this.onWindowBlur);
  }

  /**
   * Alterna inclinação para 45° (tecla T ou botão HUD).
   */
  public toggleTilt45(): void {
    const isNear45 = Math.abs(this.desiredPitch - this.tiltPresetRad) < 4 * DEG2RAD;
    this.desiredPitch = isNear45 ? 0 : this.tiltPresetRad;
  }

  /**
   * Reseta para vista superior (tecla Home ou botão HUD).
   */
  public resetTopDown(): void {
    this.desiredPitch = 0;
    this.desiredYaw = 0;
    this.desiredTarget.set(0, 0, -1);
    this.desiredDistance = this.defaultDistance;
  }

  private onContextMenu = (e: MouseEvent): void => {
    e.preventDefault();
  };

  private onPointerDown = (e: PointerEvent): void => {
    this.lastPointer.x = e.clientX;
    this.lastPointer.y = e.clientY;

    // Botão esquerdo (0) -> Arrastar mapa (Pan)
    if (e.button === 0) {
      const hit = this.screenToGround(e.clientX, e.clientY);
      if (hit) {
        this.isPanning = true;
        this.panAnchorWorld.copy(hit);
        this.domElement.style.cursor = 'grabbing';
      }
      return;
    }

    // Botão do meio (1) ou botão direito (2) -> Rotacionar e inclinar até 65°
    if (e.button === 1 || e.button === 2) {
      e.preventDefault();
      this.isOrbiting = true;
      this.domElement.style.cursor = 'move';
    }
  };

  private onPointerMove = (e: PointerEvent): void => {
    const dx = e.clientX - this.lastPointer.x;
    const dy = e.clientY - this.lastPointer.y;
    this.lastPointer.x = e.clientX;
    this.lastPointer.y = e.clientY;

    if (this.isPanning) {
      const currentHit = this.screenToGround(e.clientX, e.clientY);
      if (currentHit) {
        const deltaX = this.panAnchorWorld.x - currentHit.x;
        const deltaZ = this.panAnchorWorld.z - currentHit.z;
        this.desiredTarget.x += deltaX;
        this.desiredTarget.z += deltaZ;
        this.clampTarget(this.desiredTarget);
        // Mantém o pan 1:1 sem atraso elástico
        this.target.x += deltaX;
        this.target.z += deltaZ;
        this.clampTarget(this.target);
        this.applyCameraTransform();
      }
      return;
    }

    if (this.isOrbiting) {
      const yawSpeed = 0.0055;
      const pitchSpeed = 0.0052;

      this.desiredYaw -= dx * yawSpeed;
      this.desiredPitch = THREE.MathUtils.clamp(
        this.desiredPitch - dy * pitchSpeed,
        0,
        this.maxPitchRad
      );
    }
  };

  private onPointerUp = (): void => {
    this.isPanning = false;
    this.isOrbiting = false;
    this.domElement.style.cursor = 'grab';
  };

  /**
   * Zoom focado no cursor: mantém o ponto geográfico sob o mouse fixo na tela.
   */
  private onWheel = (e: WheelEvent): void => {
    e.preventDefault();

    const worldBefore = this.screenToGround(e.clientX, e.clientY);

    const zoomFactor = e.deltaY > 0 ? 1.14 : 1 / 1.14;
    const prevDist = this.desiredDistance;
    const nextDist = THREE.MathUtils.clamp(
      prevDist * zoomFactor,
      this.minDistance,
      this.maxDistance
    );

    if (Math.abs(nextDist - prevDist) < 1e-4) return;

    this.desiredDistance = nextDist;

    if (worldBefore) {
      // Aproxima o ponto alvo proporcionalmente em direção ao ponto sob o cursor
      const ratio = 1 - nextDist / prevDist;
      this.desiredTarget.x += (worldBefore.x - this.desiredTarget.x) * ratio;
      this.desiredTarget.z += (worldBefore.z - this.desiredTarget.z) * ratio;
      this.clampTarget(this.desiredTarget);
    }
  };

  private onKeyDown = (e: KeyboardEvent): void => {
    if (e.code === 'KeyT' && !e.repeat) {
      this.toggleTilt45();
      return;
    }
    if (e.code === 'Home' && !e.repeat) {
      e.preventDefault();
      this.resetTopDown();
      return;
    }

    if (
      e.code === 'ArrowUp' ||
      e.code === 'ArrowDown' ||
      e.code === 'ArrowLeft' ||
      e.code === 'ArrowRight'
    ) {
      e.preventDefault();
      this.pressedKeys.add(e.code);
    }
  };

  private onKeyUp = (e: KeyboardEvent): void => {
    this.pressedKeys.delete(e.code);
  };

  private onWindowBlur = (): void => {
    this.pressedKeys.clear();
    this.isPanning = false;
    this.isOrbiting = false;
  };

  private screenToGround(clientX: number, clientY: number): THREE.Vector3 | null {
    const rect = this.domElement.getBoundingClientRect();
    const ndcX = ((clientX - rect.left) / rect.width) * 2 - 1;
    const ndcY = -((clientY - rect.top) / rect.height) * 2 + 1;

    this.raycaster.setFromCamera(new THREE.Vector2(ndcX, ndcY), this.camera);
    const hit = new THREE.Vector3();
    return this.raycaster.ray.intersectPlane(this.groundPlane, hit) ? hit : null;
  }

  private clampTarget(vec: THREE.Vector3): void {
    vec.x = THREE.MathUtils.clamp(vec.x, this.mapBounds.minX, this.mapBounds.maxX);
    vec.z = THREE.MathUtils.clamp(vec.z, this.mapBounds.minZ, this.mapBounds.maxZ);
    vec.y = 0;
  }

  public update(dt: number): CameraTelemetry {
    // 1. Movimento por setas do teclado (orientado pelo yaw atual da câmera)
    let moveForward = 0;
    let moveRight = 0;
    if (this.pressedKeys.has('ArrowUp')) moveForward += 1;
    if (this.pressedKeys.has('ArrowDown')) moveForward -= 1;
    if (this.pressedKeys.has('ArrowRight')) moveRight += 1;
    if (this.pressedKeys.has('ArrowLeft')) moveRight -= 1;

    if (moveForward !== 0 || moveRight !== 0) {
      const len = Math.hypot(moveForward, moveRight);
      moveForward /= len;
      moveRight /= len;

      // Velocidade proporcional à altitude (rápido de longe, preciso de perto)
      const speed = this.distance * 0.95 * dt;
      const sinY = Math.sin(this.yaw);
      const cosY = Math.cos(this.yaw);

      // Forward no chão = (-sinY, -cosY), Right no chão = (cosY, -sinY)
      this.desiredTarget.x += (-sinY * moveForward + cosY * moveRight) * speed;
      this.desiredTarget.z += (-cosY * moveForward - sinY * moveRight) * speed;
      this.clampTarget(this.desiredTarget);
    }

    // 2. Interpolação suave (damping independente de framerate)
    const smooth = 1 - Math.exp(-12 * dt);
    this.target.lerp(this.desiredTarget, smooth);
    this.distance = THREE.MathUtils.lerp(this.distance, this.desiredDistance, smooth);
    this.yaw = THREE.MathUtils.lerp(this.yaw, this.desiredYaw, smooth);
    this.pitch = THREE.MathUtils.lerp(this.pitch, this.desiredPitch, smooth);

    this.applyCameraTransform();

    // 3. Telemetria para a HUD (escala 0,7x a 120x)
    const zoomLevel = this.zoomRefDistance / this.distance;

    return {
      pitchDeg: Math.round(this.pitch * RAD2DEG),
      yawDeg: Math.round((((this.yaw * RAD2DEG) % 360) + 360) % 360),
      distance: this.distance,
      zoomLevel,
    };
  }

  private applyCameraTransform(): void {
    // Rotação YXZ sem gimbal lock: pitch = 0° => vista superior exata (-90° em X)
    this.tempEuler.set(-Math.PI / 2 + this.pitch, this.yaw, 0, 'YXZ');
    this.tempVec.set(0, 0, this.distance).applyEuler(this.tempEuler);

    this.camera.position.copy(this.target).add(this.tempVec);
    this.camera.quaternion.setFromEuler(this.tempEuler);
  }
}

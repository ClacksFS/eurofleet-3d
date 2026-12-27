import './style.css';
import * as THREE from 'three';
import { EuropeMap3D } from './map/EuropeMap3D';
import { FreeMapCamera } from './camera/FreeMapCamera';
import { getFlagSvg } from './data/countryFlags';
import type { CountryMeta } from './data/europeCountries';

function bootstrap(): void {
  const canvas = document.getElementById('map-canvas') as HTMLCanvasElement;
  const flagsLayer = document.getElementById('flags-layer')!;
  const hudLod = document.getElementById('hud-lod')!;
  const hudPitch = document.getElementById('hud-pitch')!;
  const hudZoom = document.getElementById('hud-zoom')!;
  const btnTilt45 = document.getElementById('btn-tilt-45')!;
  const btnTopDown = document.getElementById('btn-top-down')!;
  const tooltip = document.getElementById('country-tooltip')!;
  const tooltipCode = document.getElementById('tooltip-code')!;
  const tooltipName = document.getElementById('tooltip-name')!;

  // Elementos da janelinha pequena do país selecionado
  const countryPanel = document.getElementById('country-panel')!;
  const panelFlag = document.getElementById('panel-flag')!;
  const panelCountryName = document.getElementById('panel-country-name')!;
  const btnClosePanel = document.getElementById('btn-close-panel')!;

  // 1. Cena, névoa atmosférica suave e renderizador
  const scene = new THREE.Scene();
  scene.background = new THREE.Color(0x07192c);
  scene.fog = new THREE.FogExp2(0x07192c, 0.0042);

  const renderer = new THREE.WebGLRenderer({
    canvas,
    antialias: true,
    powerPreference: 'high-performance',
  });
  renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
  renderer.setSize(window.innerWidth, window.innerHeight);
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFSoftShadowMap;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.08;

  // 2. Iluminação cartográfica (sol + luz hemisférica fria/quente)
  const hemiLight = new THREE.HemisphereLight(0xd9f0ff, 0x0b253d, 0.9);
  scene.add(hemiLight);

  const sunLight = new THREE.DirectionalLight(0xfff6e5, 1.35);
  sunLight.position.set(42, 68, 36);
  sunLight.castShadow = true;
  sunLight.shadow.mapSize.set(2048, 2048);
  sunLight.shadow.camera.near = 10;
  sunLight.shadow.camera.far = 180;
  const shadowExtent = 55;
  sunLight.shadow.camera.left = -shadowExtent;
  sunLight.shadow.camera.right = shadowExtent;
  sunLight.shadow.camera.top = shadowExtent;
  sunLight.shadow.camera.bottom = -shadowExtent;
  sunLight.shadow.bias = -0.0005;
  scene.add(sunLight);

  const rimLight = new THREE.DirectionalLight(0x52a8e8, 0.4);
  rimLight.position.set(-45, 25, -40);
  scene.add(rimLight);

  // 3. Mapa 3D da Europa (11 países separados sobre oceano com LOD automático)
  const europeMap = new EuropeMap3D();
  scene.add(europeMap.root);

  // 4. Câmera livre
  const camera = new THREE.PerspectiveCamera(
    45,
    window.innerWidth / window.innerHeight,
    0.5,
    450
  );
  const freeCamera = new FreeMapCamera(camera, canvas);

  btnTilt45.addEventListener('click', () => freeCamera.toggleTilt45());
  btnTopDown.addEventListener('click', () => freeCamera.resetTopDown());

  // 5. Bandeiras 2D simples posicionadas em cima de cada país
  const flagAnchors = europeMap.getCountryAnchors();
  const flagElements = new Map<string, HTMLDivElement>();

  function selectCountry(countryId: string | null): void {
    const meta: CountryMeta | null = europeMap.setSelectedCountry(countryId);

    // Atualiza destaque/escurecimento das bandeiras 2D
    for (const [id, el] of flagElements.entries()) {
      el.classList.toggle('is-selected', countryId !== null && id === countryId);
      el.classList.toggle('is-dimmed', countryId !== null && id !== countryId);
    }

    if (meta) {
      panelFlag.innerHTML = getFlagSvg(meta.code);
      panelCountryName.textContent = meta.name;
      countryPanel.classList.remove('hidden');
    } else {
      countryPanel.classList.add('hidden');
    }
  }

  for (const anchor of flagAnchors) {
    const el = document.createElement('div');
    el.className = 'country-flag-marker';
    el.title = anchor.meta.name;
    el.innerHTML = getFlagSvg(anchor.meta.code);

    // Clicar diretamente na bandeira também seleciona o país
    el.addEventListener('click', (e) => {
      e.stopPropagation();
      selectCountry(anchor.meta.id);
    });

    flagsLayer.appendChild(el);
    flagElements.set(anchor.meta.id, el);
  }

  btnClosePanel.addEventListener('click', () => selectCountry(null));
  window.addEventListener('keydown', (e) => {
    if (e.code === 'Escape' && europeMap.getSelectedCountryId() !== null) {
      selectCountry(null);
    }
  });

  // 6. Raycast para hover e clique nos países (diferenciando clique de arrasto)
  const raycaster = new THREE.Raycaster();
  const pointerNdc = new THREE.Vector2(-999, -999);
  let pointerScreen = { x: 0, y: 0 };
  let pointerInside = false;
  let downPos: { x: number; y: number } | null = null;

  canvas.addEventListener('pointerdown', (e) => {
    if (e.button === 0) {
      downPos = { x: e.clientX, y: e.clientY };
    }
  });

  canvas.addEventListener('pointerup', (e) => {
    if (e.button !== 0 || !downPos) return;
    const moved = Math.hypot(e.clientX - downPos.x, e.clientY - downPos.y);
    downPos = null;

    // Só conta como clique de seleção se o mouse não arrastou o mapa
    if (moved < 6) {
      const rect = canvas.getBoundingClientRect();
      const clickNdc = new THREE.Vector2(
        ((e.clientX - rect.left) / rect.width) * 2 - 1,
        -((e.clientY - rect.top) / rect.height) * 2 + 1
      );
      raycaster.setFromCamera(clickNdc, camera);
      const hits = raycaster.intersectObjects(europeMap.getActiveMeshes(), false);
      if (hits.length > 0) {
        const hitId = hits[0].object.userData.countryId as string | undefined;
        selectCountry(hitId ?? null);
      } else {
        // Clicou no oceano -> limpa seleção e restaura todos os países
        selectCountry(null);
      }
    }
  });

  canvas.addEventListener('pointermove', (e) => {
    const rect = canvas.getBoundingClientRect();
    pointerNdc.x = ((e.clientX - rect.left) / rect.width) * 2 - 1;
    pointerNdc.y = -((e.clientY - rect.top) / rect.height) * 2 + 1;
    pointerScreen = { x: e.clientX, y: e.clientY };
    pointerInside = true;
  });

  canvas.addEventListener('pointerleave', () => {
    pointerInside = false;
    europeMap.setHoveredCountry(null);
    tooltip.classList.add('hidden');
  });

  // 7. Redimensionamento responsivo
  window.addEventListener('resize', () => {
    camera.aspect = window.innerWidth / window.innerHeight;
    camera.updateProjectionMatrix();
    renderer.setSize(window.innerWidth, window.innerHeight);
  });

  // 8. Loop principal
  const clock = new THREE.Clock();
  const projectedVec = new THREE.Vector3();
  let lastLodText = '';

  function updateFlagPositions(distance: number): void {
    const width = window.innerWidth;
    const height = window.innerHeight;
    // Escala sutil para manter as bandeiras legíveis sem poluir de longe
    const scale = THREE.MathUtils.clamp(52 / Math.max(distance, 18), 0.78, 1.25);

    for (const anchor of flagAnchors) {
      const el = flagElements.get(anchor.meta.id);
      if (!el) continue;

      projectedVec.copy(anchor.position).project(camera);
      const inFront = projectedVec.z >= -1 && projectedVec.z <= 1;

      if (!inFront) {
        el.style.display = 'none';
        continue;
      }

      const screenX = (projectedVec.x * 0.5 + 0.5) * width;
      const screenY = (-projectedVec.y * 0.5 + 0.5) * height;

      el.style.display = 'block';
      const isSelected = europeMap.getSelectedCountryId() === anchor.meta.id;
      const finalScale = isSelected ? scale * 1.18 : scale;
      el.style.transform = `translate3d(${screenX.toFixed(1)}px, ${screenY.toFixed(1)}px, 0) translate(-50%, -50%) scale(${finalScale.toFixed(2)})`;
    }
  }

  function animate(): void {
    requestAnimationFrame(animate);

    const dt = Math.min(clock.getDelta(), 0.05);
    const telemetry = freeCamera.update(dt);

    // Atualiza LOD automático conforme a distância/zoom
    const lod = europeMap.updateLOD(telemetry.distance);
    if (lod.label !== lastLodText) {
      lastLodText = lod.label;
      hudLod.textContent = lod.label;
      hudLod.parentElement?.setAttribute(
        'title',
        `Nível de detalhe: ${lod.detailText}`
      );
    }

    hudPitch.textContent = `${telemetry.pitchDeg}°`;
    hudZoom.textContent = `${telemetry.zoomPercent}%`;

    // Atualiza destaque do país sob o cursor
    if (pointerInside) {
      raycaster.setFromCamera(pointerNdc, camera);
      const hits = raycaster.intersectObjects(europeMap.getActiveMeshes(), false);
      if (hits.length > 0) {
        const hitId = hits[0].object.userData.countryId as string | undefined;
        const meta = europeMap.setHoveredCountry(hitId ?? null);
        if (meta) {
          tooltipCode.textContent = meta.code;
          tooltipName.textContent = meta.name;
          tooltip.style.left = `${pointerScreen.x}px`;
          tooltip.style.top = `${pointerScreen.y}px`;
          tooltip.classList.remove('hidden');
        }
      } else {
        europeMap.setHoveredCountry(null);
        tooltip.classList.add('hidden');
      }
    }

    renderer.render(scene, camera);
    updateFlagPositions(telemetry.distance);
  }

  animate();
}

bootstrap();

import './style.css';
import * as THREE from 'three';
import { EuropeMap3D, MAP_EXTRUDE_HEIGHT } from './map/EuropeMap3D';
import { HighwayLayer3D } from './map/HighwayLayer3D';
import { FreeMapCamera } from './camera/FreeMapCamera';
import { getFlagSvg } from './data/countryFlags';
import { projectLonLat, type CountryMeta } from './data/europeCountries';
import {
  EUROPE_CITIES,
  CITY_TIER_MIN_ZOOM,
  type CityData,
} from './data/europeCities';

interface CityMarkerItem {
  city: CityData;
  minZoom: number;
  position: THREE.Vector3;
  rootEl: HTMLDivElement;
  labelEl: HTMLSpanElement;
  estLabelWidth: number;
}

interface ScreenBox {
  left: number;
  right: number;
  top: number;
  bottom: number;
}

function bootstrap(): void {
  const canvas = document.getElementById('map-canvas') as HTMLCanvasElement;
  const citiesLayer = document.getElementById('cities-layer')!;
  const flagsLayer = document.getElementById('flags-layer')!;
  const hudLod = document.getElementById('hud-lod')!;
  const hudPitch = document.getElementById('hud-pitch')!;
  const hudZoom = document.getElementById('hud-zoom')!;
  const btnTilt45 = document.getElementById('btn-tilt-45')!;
  const btnTopDown = document.getElementById('btn-top-down')!;
  const btnResetCamera = document.getElementById('btn-reset-camera')!;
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

  // 3b. Camada de rodovias reais (Rota Europeia E45 — OpenStreetMap)
  const highwayLayer = new HighwayLayer3D();
  scene.add(highwayLayer.root);

  // 3c. Quadrado de referência de escala real em Munique (~18 km × 18 km ≈ área urbana/industrial)
  // Na latitude de Munique (48.135°N), 1 unidade do mapa ≈ 45 km => 18 km ≈ 0.40 unidades
  const [munichX, munichY] = projectLonLat(11.582, 48.1351);
  const munichSize = 0.4;
  const munichSquareGroup = new THREE.Group();
  munichSquareGroup.position.set(munichX, MAP_EXTRUDE_HEIGHT + 0.042, -munichY);

  const squareGeo = new THREE.PlaneGeometry(munichSize, munichSize);
  squareGeo.rotateX(-Math.PI / 2);
  const squareMat = new THREE.MeshBasicMaterial({
    color: 0x38bdf8,
    transparent: true,
    opacity: 0.35,
    side: THREE.DoubleSide,
  });
  const squareMesh = new THREE.Mesh(squareGeo, squareMat);
  squareMesh.renderOrder = 1;
  munichSquareGroup.add(squareMesh);

  const borderEdges = new THREE.EdgesGeometry(squareGeo);
  const borderLines = new THREE.LineSegments(
    borderEdges,
    new THREE.LineBasicMaterial({ color: 0xe0f2fe })
  );
  borderLines.position.y = 0.004;
  borderLines.renderOrder = 2;
  munichSquareGroup.add(borderLines);

  scene.add(munichSquareGroup);

  // 4. Câmera livre (near 0.15 para suportar zoom até 120x sem corte)
  const camera = new THREE.PerspectiveCamera(
    45,
    window.innerWidth / window.innerHeight,
    0.15,
    520
  );
  const freeCamera = new FreeMapCamera(camera, canvas);

  btnTilt45.addEventListener('click', () => freeCamera.toggleTilt45());
  btnTopDown.addEventListener('click', () => freeCamera.resetTopDown());
  btnResetCamera.addEventListener('click', () => freeCamera.resetTopDown());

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

  // 5b. Cidades em 3 grupos de zoom (2,5x, 12x, 35x) com anticolisão de nomes
  const cityItems: CityMarkerItem[] = EUROPE_CITIES.map((city) => {
    const [mx, my] = projectLonLat(city.lon, city.lat);
    const rootEl = document.createElement('div');
    rootEl.className = `city-marker tier-${city.tier}${city.isCapital ? ' is-capital' : ''}`;

    const dotEl = document.createElement('span');
    dotEl.className = 'city-dot';

    const labelEl = document.createElement('span');
    labelEl.className = 'city-label';
    labelEl.textContent = city.name;

    rootEl.appendChild(dotEl);
    rootEl.appendChild(labelEl);
    citiesLayer.appendChild(rootEl);

    const charPx = city.isCapital ? 7.4 : city.tier === 3 ? 6.4 : 6.9;
    return {
      city,
      minZoom: CITY_TIER_MIN_ZOOM[city.tier],
      position: new THREE.Vector3(mx, MAP_EXTRUDE_HEIGHT + 0.06, -my),
      rootEl,
      labelEl,
      estLabelWidth: Math.ceil(city.name.length * charPx) + 8,
    };
  });

  // 5c. Placas verdes das rodovias europeias (E45)
  const highwayBadges = highwayLayer.getBadgeAnchors().map((anchor) => {
    const el = document.createElement('div');
    el.className = 'highway-badge';
    el.textContent = anchor.id;
    el.title = anchor.name;
    citiesLayer.appendChild(el);
    return { anchor, el };
  });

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

  function boxesOverlap(a: ScreenBox, b: ScreenBox): boolean {
    return !(
      a.right < b.left ||
      a.left > b.right ||
      a.bottom < b.top ||
      a.top > b.bottom
    );
  }

  function updateCityPositions(zoomLevel: number): void {
    const width = window.innerWidth;
    const height = window.innerHeight;
    const placedLabels: ScreenBox[] = [];
    const labelHalfH = 9;
    const pad = 3;

    for (const item of cityItems) {
      if (zoomLevel < item.minZoom) {
        item.rootEl.style.display = 'none';
        continue;
      }

      projectedVec.copy(item.position).project(camera);
      const inFront = projectedVec.z >= -1 && projectedVec.z <= 1;
      if (!inFront) {
        item.rootEl.style.display = 'none';
        continue;
      }

      const screenX = (projectedVec.x * 0.5 + 0.5) * width;
      const screenY = (-projectedVec.y * 0.5 + 0.5) * height;

      if (screenX < -24 || screenX > width + 24 || screenY < -24 || screenY > height + 24) {
        item.rootEl.style.display = 'none';
        continue;
      }

      // Ponto da cidade sempre visível dentro do nível de zoom
      item.rootEl.style.display = 'flex';
      item.rootEl.style.transform = `translate3d(${screenX.toFixed(1)}px, ${screenY.toFixed(1)}px, 0)`;

      // Verifica se o nome colide com outro nome já exibido
      const box: ScreenBox = {
        left: screenX + 6 - pad,
        right: screenX + 6 + item.estLabelWidth + pad,
        top: screenY - labelHalfH - pad,
        bottom: screenY + labelHalfH + pad,
      };

      let collides = false;
      for (const existing of placedLabels) {
        if (boxesOverlap(box, existing)) {
          collides = true;
          break;
        }
      }

      if (collides) {
        item.labelEl.style.visibility = 'hidden';
      } else {
        item.labelEl.style.visibility = 'visible';
        placedLabels.push(box);
      }
    }
  }

  function updateHighwayBadges(): void {
    const width = window.innerWidth;
    const height = window.innerHeight;
    const placed: ScreenBox[] = [];
    const halfW = 19;
    const halfH = 11;

    for (const { anchor, el } of highwayBadges) {
      projectedVec.copy(anchor.position).project(camera);
      const inFront = projectedVec.z >= -1 && projectedVec.z <= 1;
      if (!inFront) {
        el.style.display = 'none';
        continue;
      }
      const screenX = (projectedVec.x * 0.5 + 0.5) * width;
      const screenY = (-projectedVec.y * 0.5 + 0.5) * height;
      if (screenX < -24 || screenX > width + 24 || screenY < -24 || screenY > height + 24) {
        el.style.display = 'none';
        continue;
      }

      const box: ScreenBox = {
        left: screenX - halfW,
        right: screenX + halfW,
        top: screenY - halfH,
        bottom: screenY + halfH,
      };

      let collides = false;
      for (const existing of placed) {
        if (boxesOverlap(box, existing)) {
          collides = true;
          break;
        }
      }

      if (collides) {
        el.style.display = 'none';
      } else {
        placed.push(box);
        el.style.display = 'block';
        el.style.transform = `translate3d(${screenX.toFixed(1)}px, ${screenY.toFixed(1)}px, 0) translate(-50%, -50%)`;
      }
    }
  }

  function animate(): void {
    requestAnimationFrame(animate);

    const dt = Math.min(clock.getDelta(), 0.05);
    const telemetry = freeCamera.update(dt);

    // Atualiza LOD automático conforme o zoom (2,5x e 12x) e hierarquia das rodovias (8x)
    const lod = europeMap.updateLOD(telemetry.zoomLevel);
    highwayLayer.updateForZoom(telemetry.zoomLevel);
    if (lod.label !== lastLodText) {
      lastLodText = lod.label;
      hudLod.textContent = lod.label;
      hudLod.parentElement?.setAttribute(
        'title',
        `Nível de detalhe: ${lod.detailText}`
      );
    }

    hudPitch.textContent = `${telemetry.pitchDeg}°`;
    const zoomStr =
      telemetry.zoomLevel >= 10
        ? `${telemetry.zoomLevel.toFixed(0)}x`
        : `${telemetry.zoomLevel.toFixed(1).replace('.', ',')}x`;
    hudZoom.textContent = zoomStr;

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
    updateCityPositions(telemetry.zoomLevel);
    updateHighwayBadges();
    updateFlagPositions(telemetry.distance);
  }

  animate();
}

bootstrap();

import * as THREE from 'three';
import { feature } from 'topojson-client';
import type { Topology, GeometryCollection } from 'topojson-specification';
import countries110m from 'world-atlas/countries-110m.json';
import countries50m from 'world-atlas/countries-50m.json';
import europeHighRes from '../data/europeHighRes.json';
import {
  EUROPE_COUNTRIES,
  TARGET_COUNTRY_IDS,
  isRingInEurope,
  projectLonLat,
  simplifyPoints2D,
  type CountryMeta,
} from '../data/europeCountries';

export type LodLevel = 0 | 1 | 2;

export interface LodInfo {
  level: LodLevel;
  label: string;
  detailText: string;
}

const LOD_METADATA: Record<LodLevel, LodInfo> = {
  0: { level: 0, label: 'Baixo', detailText: 'Simples (110m)' },
  1: { level: 1, label: 'Médio', detailText: 'Regional (50m)' },
  2: { level: 2, label: 'Alto', detailText: 'Realista (Eurostat 1:3M)' },
};

interface GeoFeature {
  id?: string | number;
  geometry: {
    type: 'Polygon' | 'MultiPolygon';
    coordinates: number[][][] | number[][][][];
  } | null;
}

const EXTRUDE_HEIGHT = 0.55;

export class EuropeMap3D {
  public readonly root = new THREE.Group();
  private readonly lodGroups: [THREE.Group, THREE.Group, THREE.Group];
  private readonly countryMaterials = new Map<string, THREE.MeshStandardMaterial>();
  private readonly countryBorderMaterials = new Map<string, THREE.LineBasicMaterial>();
  private currentLod: LodLevel = 1;
  private hoveredCountryId: string | null = null;
  private selectedCountryId: string | null = null;

  constructor() {
    this.root.name = 'EuropeMap3D';

    // 1. Criar oceano 3D + grade náutica sutil
    this.root.add(this.createOcean());

    // 2. Criar materiais compartilhados por país (hover e seleção funcionam em todos os LODs)
    for (const meta of Object.values(EUROPE_COUNTRIES)) {
      const mat = new THREE.MeshStandardMaterial({
        color: meta.color,
        roughness: 0.78,
        metalness: 0.08,
      });
      this.countryMaterials.set(meta.id, mat);

      const borderMat = new THREE.LineBasicMaterial({
        color: meta.borderColor,
        transparent: true,
        opacity: 0.72,
      });
      this.countryBorderMaterials.set(meta.id, borderMat);
    }

    // 3. Construir os 3 níveis de detalhe (LOD 0, LOD 1, LOD 2)
    const topo110 = countries110m as unknown as Topology<{
      countries: GeometryCollection;
    }>;
    const topo50 = countries50m as unknown as Topology<{
      countries: GeometryCollection;
    }>;

    const geo110 = feature(topo110, topo110.objects.countries) as unknown as {
      features: GeoFeature[];
    };
    const geo50 = feature(topo50, topo50.objects.countries) as unknown as {
      features: GeoFeature[];
    };
    const geoHighRes = europeHighRes as unknown as {
      features: GeoFeature[];
    };

    const lod0 = this.buildLodGroup(geo110.features, 0.16, 0.025); // Baixo (simples sem zoom)
    const lod1 = this.buildLodGroup(geo50.features, 0, 0.015); // Médio (50m)
    const lod2 = this.buildLodGroup(geoHighRes.features, 0, 0); // Alto (Eurostat 1:3M realista)

    lod0.name = 'LOD_0_LOW';
    lod1.name = 'LOD_1_MEDIUM';
    lod2.name = 'LOD_2_HIGH';

    this.lodGroups = [lod0, lod1, lod2];
    this.root.add(lod0, lod1, lod2);

    this.applyLodVisibility(0);
  }

  private createOcean(): THREE.Group {
    const oceanGroup = new THREE.Group();
    oceanGroup.name = 'OceanGroup';

    // Plano principal do oceano
    const oceanGeo = new THREE.PlaneGeometry(420, 420);
    oceanGeo.rotateX(-Math.PI / 2);
    const oceanMat = new THREE.MeshStandardMaterial({
      color: 0x0c2b47,
      roughness: 0.45,
      metalness: 0.18,
    });
    const oceanMesh = new THREE.Mesh(oceanGeo, oceanMat);
    oceanMesh.position.y = -0.02;
    oceanMesh.receiveShadow = true;
    oceanGroup.add(oceanMesh);

    // Grade cartográfica sutil sobre o oceano para percepção de movimento e escala
    const grid = new THREE.GridHelper(260, 52, 0x1b4d75, 0x133c5e);
    grid.position.y = 0.0;
    const gridMat = grid.material as THREE.Material;
    gridMat.transparent = true;
    gridMat.opacity = 0.28;
    oceanGroup.add(grid);

    return oceanGroup;
  }

  private buildLodGroup(
    features: GeoFeature[],
    simplifyTolerance: number,
    bevelSize: number
  ): THREE.Group {
    const group = new THREE.Group();

    const sideMaterial = new THREE.MeshStandardMaterial({
      color: 0x2c4237,
      roughness: 0.9,
      metalness: 0.05,
    });

    for (const feat of features) {
      if (!feat.geometry || feat.id === undefined) continue;
      const id = String(feat.id).padStart(3, '0');
      if (!TARGET_COUNTRY_IDS.has(id)) continue;

      const meta = EUROPE_COUNTRIES[id];
      const topMaterial = this.countryMaterials.get(id)!;

      const polygons: number[][][][] =
        feat.geometry.type === 'Polygon'
          ? [feat.geometry.coordinates as number[][][]]
          : (feat.geometry.coordinates as number[][][][]);

      const shapes: THREE.Shape[] = [];
      const borderPositions: number[] = [];

      for (const polygon of polygons) {
        const outerRing = polygon[0];
        if (!outerRing || !isRingInEurope(outerRing)) continue;

        let projectedOuter = outerRing.map(([lon, lat]) =>
          projectLonLat(lon, lat)
        );
        if (simplifyTolerance > 0) {
          projectedOuter = simplifyPoints2D(projectedOuter, simplifyTolerance);
        }
        if (projectedOuter.length < 3) continue;

        const shape = new THREE.Shape();
        shape.moveTo(projectedOuter[0][0], projectedOuter[0][1]);
        for (let i = 1; i < projectedOuter.length; i++) {
          shape.lineTo(projectedOuter[i][0], projectedOuter[i][1]);
        }
        shape.closePath();

        // Contorno 3D da fronteira no topo do país
        this.appendRingBorderSegments(projectedOuter, borderPositions);

        // Buracos (se houver, ex: enclaves ou lagos grandes)
        for (let h = 1; h < polygon.length; h++) {
          let holePts = polygon[h].map(([lon, lat]) => projectLonLat(lon, lat));
          if (simplifyTolerance > 0) {
            holePts = simplifyPoints2D(holePts, simplifyTolerance);
          }
          if (holePts.length < 3) continue;
          const holePath = new THREE.Path();
          holePath.moveTo(holePts[0][0], holePts[0][1]);
          for (let i = 1; i < holePts.length; i++) {
            holePath.lineTo(holePts[i][0], holePts[i][1]);
          }
          holePath.closePath();
          shape.holes.push(holePath);
          this.appendRingBorderSegments(holePts, borderPositions);
        }

        shapes.push(shape);
      }

      if (shapes.length === 0) continue;

      const extrudeGeo = new THREE.ExtrudeGeometry(shapes, {
        depth: EXTRUDE_HEIGHT,
        bevelEnabled: bevelSize > 0,
        bevelThickness: bevelSize > 0 ? 0.04 : 0,
        bevelSize,
        bevelSegments: 1,
        curveSegments: 1,
      });

      // Rotaciona do plano XY (Shape) para o plano XZ do mundo 3D:
      // (x, y, z) -> (x, z, -y) — assim +y (Norte) vira -Z e extrusão sobe em +Y!
      extrudeGeo.rotateX(-Math.PI / 2);

      const mesh = new THREE.Mesh(extrudeGeo, [topMaterial, sideMaterial]);
      mesh.castShadow = true;
      mesh.receiveShadow = true;
      mesh.userData = {
        countryId: meta.id,
        countryCode: meta.code,
        countryName: meta.name,
      };
      group.add(mesh);

      // Linha de contorno nítida sobre o relevo (compartilhada por país para destacar na seleção)
      if (borderPositions.length > 0) {
        const lineGeo = new THREE.BufferGeometry();
        lineGeo.setAttribute(
          'position',
          new THREE.Float32BufferAttribute(borderPositions, 3)
        );
        const lineMat = this.countryBorderMaterials.get(id)!;
        const lines = new THREE.LineSegments(lineGeo, lineMat);
        group.add(lines);
      }
    }

    return group;
  }

  private appendRingBorderSegments(
    pts: [number, number][],
    out: number[]
  ): void {
    const borderY = EXTRUDE_HEIGHT + 0.05;
    for (let i = 0; i < pts.length - 1; i++) {
      const [x1, y1] = pts[i];
      const [x2, y2] = pts[i + 1];
      out.push(x1, borderY, -y1, x2, borderY, -y2);
    }
    // Fecha o anel
    const [lx, ly] = pts[pts.length - 1];
    const [fx, fy] = pts[0];
    if (lx !== fx || ly !== fy) {
      out.push(lx, borderY, -ly, fx, borderY, -fy);
    }
  }

  /**
   * Atualiza automaticamente o nível de detalhe dos contornos conforme o zoom (distância da câmera),
   * com histerese leve para evitar alternância brusca na borda de transição.
   * - Sem zoom (distante): Baixo (simples 110m)
   * - Zoom médio: Médio (50m)
   * - Com zoom próximo: Alto (Eurostat 1:3M realista)
   */
  public updateLOD(cameraDistance: number): LodInfo {
    let nextLod: LodLevel = this.currentLod;

    if (this.currentLod === 0) {
      if (cameraDistance < 50) nextLod = 1;
      if (cameraDistance < 32) nextLod = 2;
    } else if (this.currentLod === 1) {
      if (cameraDistance > 55) nextLod = 0;
      else if (cameraDistance < 32) nextLod = 2;
    } else {
      if (cameraDistance > 36) nextLod = 1;
      if (cameraDistance > 55) nextLod = 0;
    }

    if (nextLod !== this.currentLod) {
      this.applyLodVisibility(nextLod);
    }

    return LOD_METADATA[this.currentLod];
  }

  private applyLodVisibility(level: LodLevel): void {
    this.currentLod = level;
    this.lodGroups.forEach((group, idx) => {
      group.visible = idx === level;
    });
  }

  public getActiveMeshes(): THREE.Object3D[] {
    return this.lodGroups[this.currentLod].children.filter(
      (obj) => (obj as THREE.Mesh).isMesh
    );
  }

  public setHoveredCountry(countryId: string | null): CountryMeta | null {
    if (this.hoveredCountryId === countryId) {
      return countryId ? EUROPE_COUNTRIES[countryId] ?? null : null;
    }

    this.hoveredCountryId = countryId;
    this.refreshCountryAppearance();
    return countryId ? EUROPE_COUNTRIES[countryId] ?? null : null;
  }

  public setSelectedCountry(countryId: string | null): CountryMeta | null {
    if (this.selectedCountryId === countryId) {
      return countryId ? EUROPE_COUNTRIES[countryId] ?? null : null;
    }

    this.selectedCountryId = countryId;
    this.refreshCountryAppearance();
    return countryId ? EUROPE_COUNTRIES[countryId] ?? null : null;
  }

  public getSelectedCountryId(): string | null {
    return this.selectedCountryId;
  }

  /**
   * Atualiza o destaque visual:
   * - Se um país está selecionado, ele fica iluminado/destacado e os outros 10 ficam mais escuros.
   * - Se nenhum está selecionado, aplica cor normal ou cor de hover.
   */
  private refreshCountryAppearance(): void {
    const hasSelection = this.selectedCountryId !== null;

    for (const meta of Object.values(EUROPE_COUNTRIES)) {
      const mat = this.countryMaterials.get(meta.id);
      const borderMat = this.countryBorderMaterials.get(meta.id);
      if (!mat || !borderMat) continue;

      const isSelected = this.selectedCountryId === meta.id;
      const isHovered = this.hoveredCountryId === meta.id;

      if (hasSelection) {
        if (isSelected) {
          mat.color.setHex(meta.selectedColor);
          mat.emissive.setHex(0x1f4d36);
          mat.emissiveIntensity = 0.45;
          borderMat.color.setHex(0xffffff);
          borderMat.opacity = 1.0;
        } else {
          // Outros países ficam um pouco mais escuros para destacar o selecionado
          mat.color.setHex(meta.color).multiplyScalar(isHovered ? 0.68 : 0.52);
          mat.emissive.setHex(0x000000);
          mat.emissiveIntensity = 0;
          borderMat.color.setHex(meta.borderColor);
          borderMat.opacity = 0.35;
        }
      } else {
        mat.color.setHex(isHovered ? meta.hoverColor : meta.color);
        mat.emissive.setHex(0x000000);
        mat.emissiveIntensity = 0;
        borderMat.color.setHex(meta.borderColor);
        borderMat.opacity = isHovered ? 0.95 : 0.72;
      }
    }
  }

  /**
   * Retorna as posições 3D (sobre o topo de cada país) onde ficam ancoradas as bandeiras 2D.
   */
  public getCountryAnchors(): Array<{ meta: CountryMeta; position: THREE.Vector3 }> {
    return Object.values(EUROPE_COUNTRIES).map((meta) => {
      const [x, y] = projectLonLat(meta.flagLonLat[0], meta.flagLonLat[1]);
      return {
        meta,
        position: new THREE.Vector3(x, EXTRUDE_HEIGHT + 0.14, -y),
      };
    });
  }
}

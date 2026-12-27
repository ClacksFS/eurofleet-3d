import * as THREE from 'three';
import highwaysData from '../data/highways.json';
import { projectLonLat } from '../data/europeCountries';
import { MAP_EXTRUDE_HEIGHT } from './EuropeMap3D';

export type HighwayTier = 'primary' | 'secondary';

interface HighwayRecord {
  id: string;
  name: string;
  tier?: HighwayTier;
  color: string;
  countries: string[];
  segments: [number, number][][];
}

export interface HighwayBadgeAnchor {
  id: string;
  name: string;
  position: THREE.Vector3;
}

type Pt2 = [number, number];

/**
 * Conecta segmentos fragmentados do OSM cujas pontas se encontram (ou são muito próximas)
 * em cadeias contínuas longas, eliminando quebras entre trechos.
 */
function stitchSegments(projectedSegments: Pt2[][], snapDist = 0.045): Pt2[][] {
  const remaining = projectedSegments
    .filter((s) => s.length >= 2)
    .map((s) => s.slice());
  const chains: Pt2[][] = [];
  const snapSq = snapDist * snapDist;

  const distSq = (a: Pt2, b: Pt2): number => {
    const dx = a[0] - b[0];
    const dy = a[1] - b[1];
    return dx * dx + dy * dy;
  };

  while (remaining.length > 0) {
    const chain = remaining.pop()!;
    let extended = true;

    while (extended) {
      extended = false;
      const start = chain[0];
      const end = chain[chain.length - 1];

      let bestIdx = -1;
      let bestDist = snapSq;
      let mode: 'end-start' | 'end-end' | 'start-end' | 'start-start' = 'end-start';

      for (let i = 0; i < remaining.length; i++) {
        const seg = remaining[i];
        const s0 = seg[0];
        const s1 = seg[seg.length - 1];

        const d1 = distSq(end, s0);
        if (d1 < bestDist) {
          bestDist = d1;
          bestIdx = i;
          mode = 'end-start';
        }
        const d2 = distSq(end, s1);
        if (d2 < bestDist) {
          bestDist = d2;
          bestIdx = i;
          mode = 'end-end';
        }
        const d3 = distSq(start, s1);
        if (d3 < bestDist) {
          bestDist = d3;
          bestIdx = i;
          mode = 'start-end';
        }
        const d4 = distSq(start, s0);
        if (d4 < bestDist) {
          bestDist = d4;
          bestIdx = i;
          mode = 'start-start';
        }
      }

      if (bestIdx !== -1) {
        const seg = remaining.splice(bestIdx, 1)[0];
        if (mode === 'end-start') {
          chain.push(...seg.slice(1));
        } else if (mode === 'end-end') {
          seg.reverse();
          chain.push(...seg.slice(1));
        } else if (mode === 'start-end') {
          chain.unshift(...seg.slice(0, -1));
        } else {
          seg.reverse();
          chain.unshift(...seg.slice(0, -1));
        }
        extended = true;
      }
    }

    chains.push(chain);
  }

  return chains;
}

/**
 * Remove pontos quase duplicados consecutivos para evitar artefatos de normal.
 */
function cleanChain(chain: Pt2[], minStep = 0.008): Pt2[] {
  if (chain.length < 2) return chain;
  const out: Pt2[] = [chain[0]];
  const minSq = minStep * minStep;
  for (let i = 1; i < chain.length; i++) {
    const prev = out[out.length - 1];
    const dx = chain[i][0] - prev[0];
    const dy = chain[i][1] - prev[1];
    if (dx * dx + dy * dy >= minSq || i === chain.length - 1) {
      out.push(chain[i]);
    }
  }
  return out;
}

/**
 * Suavização de curvas (Chaikin corner-cutting) que arredonda cantos vivos
 * mantendo o traçado fiel às coordenadas reais da rodovia.
 */
function smoothChain(chain: Pt2[], iterations = 2): Pt2[] {
  let pts = chain;
  for (let iter = 0; iter < iterations; iter++) {
    if (pts.length < 3) break;
    const next: Pt2[] = [pts[0]];
    for (let i = 0; i < pts.length - 1; i++) {
      const p0 = pts[i];
      const p1 = pts[i + 1];
      const q: Pt2 = [0.75 * p0[0] + 0.25 * p1[0], 0.75 * p0[1] + 0.25 * p1[1]];
      const r: Pt2 = [0.25 * p0[0] + 0.75 * p1[0], 0.25 * p0[1] + 0.75 * p1[1]];
      if (i > 0) next.push(q);
      if (i < pts.length - 2) next.push(r);
    }
    next.push(pts[pts.length - 1]);
    pts = next;
  }
  return pts;
}

/**
 * Constrói uma faixa (ribbon) 3D contínua com junções em esquadria limitada (miter clamp)
 * e discos de junção/ponta suaves para que as curvas fiquem perfeitamente lisas em qualquer zoom.
 */
function buildSmoothRibbonGeometry(
  chains: Pt2[][],
  halfWidth: number,
  yHeight: number
): THREE.BufferGeometry {
  const positions: number[] = [];

  const pushCircle = (cx: number, cz: number, r: number, segs = 6) => {
    for (let i = 0; i < segs; i++) {
      const a0 = (i / segs) * Math.PI * 2;
      const a1 = ((i + 1) / segs) * Math.PI * 2;
      positions.push(
        cx, yHeight, cz,
        cx + Math.cos(a0) * r, yHeight, cz + Math.sin(a0) * r,
        cx + Math.cos(a1) * r, yHeight, cz + Math.sin(a1) * r
      );
    }
  };

  for (const chain of chains) {
    if (chain.length < 2) continue;

    const leftPts: Pt2[] = [];
    const rightPts: Pt2[] = [];

    for (let i = 0; i < chain.length; i++) {
      const curr = chain[i];
      const prev = i > 0 ? chain[i - 1] : null;
      const next = i < chain.length - 1 ? chain[i + 1] : null;

      let nx = 0;
      let nz = 0;

      if (prev && next) {
        // Direções de entrada e saída
        let d1x = curr[0] - prev[0];
        let d1z = curr[1] - prev[1];
        const l1 = Math.hypot(d1x, d1z) || 1;
        d1x /= l1;
        d1z /= l1;

        let d2x = next[0] - curr[0];
        let d2z = next[1] - curr[1];
        const l2 = Math.hypot(d2x, d2z) || 1;
        d2x /= l2;
        d2z /= l2;

        // Normais perpendiculares de cada segmento
        const n1x = -d1z;
        const n1z = d1x;
        const n2x = -d2z;
        const n2z = d2x;

        // Bissetriz suave com limite de miter para não estourar em curvas muito fechadas
        let mx = n1x + n2x;
        let mz = n1z + n2z;
        const mLen = Math.hypot(mx, mz);

        if (mLen < 1e-4) {
          nx = n1x * halfWidth;
          nz = n1z * halfWidth;
        } else {
          mx /= mLen;
          mz /= mLen;
          const dot = mx * n1x + mz * n1z;
          const miterScale = Math.min(halfWidth / Math.max(dot, 0.35), halfWidth * 1.55);
          nx = mx * miterScale;
          nz = mz * miterScale;
        }
      } else {
        const refA = prev ?? curr;
        const refB = next ?? curr;
        const dx = refB[0] - refA[0];
        const dz = refB[1] - refA[1];
        const len = Math.hypot(dx, dz) || 1;
        nx = (-dz / len) * halfWidth;
        nz = (dx / len) * halfWidth;
      }

      leftPts.push([curr[0] + nx, curr[1] + nz]);
      rightPts.push([curr[0] - nx, curr[1] - nz]);
    }

    // Faixa contínua de triângulos ligando os vértices sem frestas
    for (let i = 0; i < chain.length - 1; i++) {
      const l0 = leftPts[i];
      const r0 = rightPts[i];
      const l1 = leftPts[i + 1];
      const r1 = rightPts[i + 1];

      positions.push(
        l0[0], yHeight, l0[1],
        l1[0], yHeight, l1[1],
        r0[0], yHeight, r0[1],
        r0[0], yHeight, r0[1],
        l1[0], yHeight, l1[1],
        r1[0], yHeight, r1[1]
      );
    }

    // Pontas arredondadas no início e fim de cada cadeia contínua
    pushCircle(chain[0][0], chain[0][1], halfWidth, 6);
    const last = chain[chain.length - 1];
    pushCircle(last[0], last[1], halfWidth, 6);
  }

  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  geo.computeVertexNormals();
  return geo;
}

type PrimaryZoomBand = 'continental' | 'regional' | 'close';

export class HighwayLayer3D {
  public readonly root = new THREE.Group();
  private readonly primaryContinentalGroup = new THREE.Group(); // zoom < 2,5x (LOD Baixo: malha principal destacada)
  private readonly primaryRegionalGroup = new THREE.Group(); // 2,5x <= zoom < 8x (intermediária)
  private readonly primaryCloseGroup = new THREE.Group(); // zoom >= 8x (fina e realista)
  private readonly secondaryGroup = new THREE.Group(); // zoom >= 8x (rodovias menores)
  private readonly badgeAnchors: HighwayBadgeAnchor[] = [];
  private readonly continentalThreshold = 2.5;
  private readonly closeThreshold = 8;
  private currentBand: PrimaryZoomBand | null = null;

  constructor() {
    this.root.name = 'HighwayLayer3D';
    this.primaryContinentalGroup.name = 'PrimaryHighwaysContinental';
    this.primaryRegionalGroup.name = 'PrimaryHighwaysRegional';
    this.primaryCloseGroup.name = 'PrimaryHighwaysClose';
    this.secondaryGroup.name = 'SecondaryHighways';
    this.root.add(
      this.primaryContinentalGroup,
      this.primaryRegionalGroup,
      this.primaryCloseGroup,
      this.secondaryGroup
    );

    const records = (highwaysData as { highways: HighwayRecord[] }).highways;

    for (const hw of records) {
      const tier: HighwayTier = hw.tier ?? 'primary';

      // Projeta para o plano XZ (x, -y), costura em cadeias contínuas e suaviza curvas
      const projectedSegments: Pt2[][] = hw.segments.map((seg) =>
        seg.map(([lon, lat]) => {
          const [x, y] = projectLonLat(lon, lat);
          return [x, -y] as Pt2;
        })
      );

      const stitched = stitchSegments(projectedSegments);
      const smoothedChains = stitched
        .map((c) => cleanChain(c, 0.008))
        .map((c) => smoothChain(c, 2));

      if (tier === 'primary') {
        // Visão continental (< 2,5x / LOD Baixo): malha principal bem grossa e evidente
        this.addRoadMeshes(this.primaryContinentalGroup, smoothedChains, hw.color, 0.068, 0.042);
        // Visão regional (2,5x a 8x): espessura intermediária
        this.addRoadMeshes(this.primaryRegionalGroup, smoothedChains, hw.color, 0.032, 0.019);
        // Visão próxima (>= 8x): fina e proporcional às cidades
        this.addRoadMeshes(this.primaryCloseGroup, smoothedChains, hw.color, 0.011, 0.0065);

        // Gruda as placas verdes diretamente sobre vértices exatos de cada trecho relevante
        // (na mesma altura Y da pista amarela para zero desvio no zoom ou inclinação)
        for (const chain of smoothedChains) {
          if (chain.length < 30) continue;
          const badgeCount =
            chain.length > 750 ? 4 : chain.length > 380 ? 3 : chain.length > 140 ? 2 : 1;
          for (let b = 0; b < badgeCount; b++) {
            const frac = (b + 0.5) / badgeCount;
            const idx = Math.min(
              chain.length - 1,
              Math.max(0, Math.round((chain.length - 1) * frac))
            );
            const pt = chain[idx];
            this.badgeAnchors.push({
              id: hw.id,
              name: hw.name,
              position: new THREE.Vector3(pt[0], MAP_EXTRUDE_HEIGHT + 0.055, pt[1]),
            });
          }
        }
      } else {
        // Rodovias menores: aparecem somente a partir de 8x
        this.addRoadMeshes(this.secondaryGroup, smoothedChains, hw.color, 0.0085, 0.005);
      }
    }

    // Estado inicial padrão (zoom de abertura < 8x)
    this.updateForZoom(2);
  }

  private addRoadMeshes(
    targetGroup: THREE.Group,
    chains: Pt2[][],
    colorHex: string,
    casingHalfWidth: number,
    coreHalfWidth: number
  ): void {
    const casingGeo = buildSmoothRibbonGeometry(
      chains,
      casingHalfWidth,
      MAP_EXTRUDE_HEIGHT + 0.048
    );
    const casingMat = new THREE.MeshBasicMaterial({
      color: 0x0f172a,
      side: THREE.DoubleSide,
    });
    const casingMesh = new THREE.Mesh(casingGeo, casingMat);
    casingMesh.renderOrder = 2;
    targetGroup.add(casingMesh);

    const coreGeo = buildSmoothRibbonGeometry(
      chains,
      coreHalfWidth,
      MAP_EXTRUDE_HEIGHT + 0.055
    );
    const coreMat = new THREE.MeshBasicMaterial({
      color: new THREE.Color(colorHex),
      side: THREE.DoubleSide,
    });
    const coreMesh = new THREE.Mesh(coreGeo, coreMat);
    coreMesh.renderOrder = 3;
    targetGroup.add(coreMesh);
  }

  /**
   * Atualiza automaticamente a espessura das rodovias principais (3 faixas) e visibilidade das menores:
   * - zoom < 2,5x (LOD Baixo): malha principal bem destacada e grossa; menores ocultas.
   * - 2,5x <= zoom < 8x: espessura intermediária; menores ocultas.
   * - zoom >= 8x: espessura fina e realista proporcional às cidades; rodovias menores visíveis.
   */
  public updateForZoom(zoomLevel: number): void {
    const nextBand: PrimaryZoomBand =
      zoomLevel < this.continentalThreshold
        ? 'continental'
        : zoomLevel < this.closeThreshold
          ? 'regional'
          : 'close';

    if (this.currentBand === nextBand) return;

    this.currentBand = nextBand;
    this.primaryContinentalGroup.visible = nextBand === 'continental';
    this.primaryRegionalGroup.visible = nextBand === 'regional';
    this.primaryCloseGroup.visible = nextBand === 'close';
    this.secondaryGroup.visible = nextBand === 'close';
  }

  public getBadgeAnchors(): HighwayBadgeAnchor[] {
    return this.badgeAnchors;
  }
}

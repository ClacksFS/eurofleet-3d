export interface CountryMeta {
  id: string;
  code: string;
  name: string;
  color: number;
  hoverColor: number;
  borderColor: number;
}

/**
 * Os 11 países europeus jogáveis com seus códigos numéricos ISO-3166-1
 * usados no dataset Natural Earth (world-atlas).
 */
export const EUROPE_COUNTRIES: Record<string, CountryMeta> = {
  '276': {
    id: '276',
    code: 'DE',
    name: 'Alemanha',
    color: 0x4f7d5b,
    hoverColor: 0x67a376,
    borderColor: 0xc9e4d0,
  },
  '056': {
    id: '056',
    code: 'BE',
    name: 'Bélgica',
    color: 0x768954,
    hoverColor: 0x94ad6a,
    borderColor: 0xdce6c8,
  },
  '724': {
    id: '724',
    code: 'ES',
    name: 'Espanha',
    color: 0x8f8252,
    hoverColor: 0xb3a368,
    borderColor: 0xe8e0c5,
  },
  '250': {
    id: '250',
    code: 'FR',
    name: 'França',
    color: 0x5c8566,
    hoverColor: 0x75ab82,
    borderColor: 0xd0e6d5,
  },
  '380': {
    id: '380',
    code: 'IT',
    name: 'Itália',
    color: 0x6c8a5e,
    hoverColor: 0x88ad77,
    borderColor: 0xd7e8cf,
  },
  '442': {
    id: '442',
    code: 'LU',
    name: 'Luxemburgo',
    color: 0x87995c,
    hoverColor: 0xa7bd72,
    borderColor: 0xe4edd0,
  },
  '528': {
    id: '528',
    code: 'NL',
    name: 'Países Baixos',
    color: 0x648d6f,
    hoverColor: 0x7db38c,
    borderColor: 0xd2ead9,
  },
  '616': {
    id: '616',
    code: 'PL',
    name: 'Polônia',
    color: 0x597d63,
    hoverColor: 0x71a17e,
    borderColor: 0xcfe4d5,
  },
  '620': {
    id: '620',
    code: 'PT',
    name: 'Portugal',
    color: 0x7a8a56,
    hoverColor: 0x99ad6c,
    borderColor: 0xdde6c9,
  },
  '826': {
    id: '826',
    code: 'GB',
    name: 'Reino Unido',
    color: 0x4d7b63,
    hoverColor: 0x659e80,
    borderColor: 0xc8e3d5,
  },
  '756': {
    id: '756',
    code: 'CH',
    name: 'Suíça',
    color: 0x7e8f66,
    hoverColor: 0x9db380,
    borderColor: 0xe0e8d4,
  },
};

export const TARGET_COUNTRY_IDS = new Set(Object.keys(EUROPE_COUNTRIES));

/**
 * Caixa geográfica da Europa (filtra territórios ultramarinos distantes
 * como Guiana Francesa, Ilhas Canárias, Açores, etc.).
 */
export const EUROPE_BOUNDS = {
  minLon: -11.5,
  maxLon: 25.5,
  minLat: 35.0,
  maxLat: 61.5,
};

const CENTER_LON = 5.5;
const CENTER_LAT_RAD = (48.0 * Math.PI) / 180;
const CENTER_MERC_Y = Math.log(Math.tan(Math.PI / 4 + CENTER_LAT_RAD / 2));
const MAP_SCALE = 1.65;

/**
 * Projeta (longitude, latitude) em coordenadas 2D de mapa (x, y)
 * onde +x = Leste e +y = Norte (para uso com THREE.Shape antes da rotação em XZ).
 */
export function projectLonLat(lon: number, lat: number): [number, number] {
  const clampedLat = Math.max(-80, Math.min(80, lat));
  const latRad = (clampedLat * Math.PI) / 180;
  const mercY = Math.log(Math.tan(Math.PI / 4 + latRad / 2));

  const x = (lon - CENTER_LON) * MAP_SCALE;
  const y = ((mercY - CENTER_MERC_Y) * (180 / Math.PI)) * MAP_SCALE;
  return [x, y];
}

/**
 * Verifica se um anel de coordenadas [lon, lat] pertence à área europeia.
 */
export function isRingInEurope(ring: number[][]): boolean {
  if (ring.length < 3) return false;
  let sumLon = 0;
  let sumLat = 0;
  for (const pt of ring) {
    sumLon += pt[0];
    sumLat += pt[1];
  }
  const avgLon = sumLon / ring.length;
  const avgLat = sumLat / ring.length;
  return (
    avgLon >= EUROPE_BOUNDS.minLon &&
    avgLon <= EUROPE_BOUNDS.maxLon &&
    avgLat >= EUROPE_BOUNDS.minLat &&
    avgLat <= EUROPE_BOUNDS.maxLat
  );
}

/**
 * Simplificação Douglas-Peucker para gerar um nível de detalhe (LOD 0)
 * ainda mais leve na visão continental distante.
 */
export function simplifyPoints2D(
  points: [number, number][],
  tolerance: number
): [number, number][] {
  if (points.length <= 4) return points;

  const sqTolerance = tolerance * tolerance;

  function getSqSegDist(
    p: [number, number],
    a: [number, number],
    b: [number, number]
  ): number {
    let x = a[0];
    let y = a[1];
    let dx = b[0] - x;
    let dy = b[1] - y;

    if (dx !== 0 || dy !== 0) {
      const t = ((p[0] - x) * dx + (p[1] - y) * dy) / (dx * dx + dy * dy);
      if (t > 1) {
        x = b[0];
        y = b[1];
      } else if (t > 0) {
        x += dx * t;
        y += dy * t;
      }
    }
    dx = p[0] - x;
    dy = p[1] - y;
    return dx * dx + dy * dy;
  }

  function simplifySection(
    first: number,
    last: number,
    out: [number, number][]
  ): void {
    let maxSqDist = sqTolerance;
    let index = -1;

    for (let i = first + 1; i < last; i++) {
      const sqDist = getSqSegDist(points[i], points[first], points[last]);
      if (sqDist > maxSqDist) {
        index = i;
        maxSqDist = sqDist;
      }
    }

    if (index !== -1) {
      if (index - first > 1) simplifySection(first, index, out);
      out.push(points[index]);
      if (last - index > 1) simplifySection(index, last, out);
    }
  }

  const result: [number, number][] = [points[0]];
  simplifySection(0, points.length - 1, result);
  result.push(points[points.length - 1]);

  return result.length >= 4 ? result : points;
}

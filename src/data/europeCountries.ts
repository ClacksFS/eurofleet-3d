export interface CountryMeta {
  id: string;
  code: string;
  name: string;
  capital: string;
  flagLonLat: [number, number];
  color: number;
  hoverColor: number;
  selectedColor: number;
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
    capital: 'Berlim',
    flagLonLat: [10.4, 51.2],
    color: 0x5c6f7b,
    hoverColor: 0x728998,
    selectedColor: 0x8aa3b4,
    borderColor: 0xe6eef3,
  },
  '056': {
    id: '056',
    code: 'BE',
    name: 'Bélgica',
    capital: 'Bruxelas',
    flagLonLat: [4.5, 50.65],
    color: 0xc9a227,
    hoverColor: 0xdfba3e,
    selectedColor: 0xf2cf57,
    borderColor: 0xfbf3d5,
  },
  '724': {
    id: '724',
    code: 'ES',
    name: 'Espanha',
    capital: 'Madri',
    flagLonLat: [-3.7, 40.3],
    color: 0xd97a2b,
    hoverColor: 0xec9143,
    selectedColor: 0xfca85d,
    borderColor: 0xfce7d4,
  },
  '250': {
    id: '250',
    code: 'FR',
    name: 'França',
    capital: 'Paris',
    flagLonLat: [2.4, 46.7],
    color: 0x3b76b8,
    hoverColor: 0x4f8dd1,
    selectedColor: 0x67a5e8,
    borderColor: 0xd9ebff,
  },
  '380': {
    id: '380',
    code: 'IT',
    name: 'Itália',
    capital: 'Roma',
    flagLonLat: [12.6, 42.6],
    color: 0x4b9e63,
    hoverColor: 0x60b879,
    selectedColor: 0x77d191,
    borderColor: 0xdbf5e3,
  },
  '442': {
    id: '442',
    code: 'LU',
    name: 'Luxemburgo',
    capital: 'Luxemburgo',
    flagLonLat: [6.12, 49.78],
    color: 0x38a3d1,
    hoverColor: 0x52bae6,
    selectedColor: 0x70cef5,
    borderColor: 0xdaf4ff,
  },
  '528': {
    id: '528',
    code: 'NL',
    name: 'Países Baixos',
    capital: 'Amsterdã',
    flagLonLat: [5.4, 52.35],
    color: 0xe06636,
    hoverColor: 0xf27d4e,
    selectedColor: 0xff966b,
    borderColor: 0xfde2d7,
  },
  '616': {
    id: '616',
    code: 'PL',
    name: 'Polônia',
    capital: 'Varsóvia',
    flagLonLat: [19.2, 52.1],
    color: 0xb84a5e,
    hoverColor: 0xd15f74,
    selectedColor: 0xe8768b,
    borderColor: 0xf9dce2,
  },
  '620': {
    id: '620',
    code: 'PT',
    name: 'Portugal',
    capital: 'Lisboa',
    flagLonLat: [-8.1, 39.6],
    color: 0x2f8f5b,
    hoverColor: 0x40ab71,
    selectedColor: 0x55c488,
    borderColor: 0xd7f4e4,
  },
  '826': {
    id: '826',
    code: 'GB',
    name: 'Reino Unido',
    capital: 'Londres',
    flagLonLat: [-1.8, 53.6],
    color: 0x74589c,
    hoverColor: 0x8b6eb5,
    selectedColor: 0xa285cc,
    borderColor: 0xe8dff5,
  },
  '756': {
    id: '756',
    code: 'CH',
    name: 'Suíça',
    capital: 'Berna',
    flagLonLat: [8.22, 46.8],
    color: 0xc44545,
    hoverColor: 0xdc5a5a,
    selectedColor: 0xf07171,
    borderColor: 0xfadada,
  },
  '040': {
    id: '040',
    code: 'AT',
    name: 'Áustria',
    capital: 'Viena',
    flagLonLat: [14.1, 47.6],
    color: 0xc48b35,
    hoverColor: 0xdba148,
    selectedColor: 0xf0b860,
    borderColor: 0xfbeed6,
  },
  '203': {
    id: '203',
    code: 'CZ',
    name: 'República Tcheca',
    capital: 'Praga',
    flagLonLat: [15.35, 49.78],
    color: 0x2d8a8a,
    hoverColor: 0x3ea3a3,
    selectedColor: 0x52bdbd,
    borderColor: 0xd4f2f2,
  },
  '703': {
    id: '703',
    code: 'SK',
    name: 'Eslováquia',
    capital: 'Bratislava',
    flagLonLat: [19.45, 48.72],
    color: 0x4668a8,
    hoverColor: 0x5a7ec2,
    selectedColor: 0x7096db,
    borderColor: 0xdbe6fa,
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

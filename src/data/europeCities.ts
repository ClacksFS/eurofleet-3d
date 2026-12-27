export type CityTier = 1 | 2 | 3;

export interface CityData {
  name: string;
  countryCode: string;
  lon: number;
  lat: number;
  /**
   * Grupo de zoom em que a cidade aparece:
   * 1 = a partir de 2,5x (capitais e grandes metrópoles)
   * 2 = a partir de 12x (grandes centros regionais e logísticos)
   * 3 = a partir de 35x (cidades secundárias, portos e fronteiras)
   */
  tier: CityTier;
  isCapital?: boolean;
}

export const CITY_TIER_MIN_ZOOM: Record<CityTier, number> = {
  1: 2.5,
  2: 12,
  3: 35,
};

/**
 * Cidades europeias distribuídas nos 11 países jogáveis em 3 níveis de zoom.
 * Ordenadas por prioridade (tier 1 primeiro, capitais antes de não-capitais)
 * para que na detecção de colisão os nomes mais importantes tenham preferência.
 */
export const EUROPE_CITIES: CityData[] = [
  // ===== GRUPO 1 (a partir de 2,5x) — Capitais e principais metrópoles =====
  { name: 'Lisboa', countryCode: 'PT', lon: -9.1393, lat: 38.7223, tier: 1, isCapital: true },
  { name: 'Madri', countryCode: 'ES', lon: -3.7038, lat: 40.4168, tier: 1, isCapital: true },
  { name: 'Paris', countryCode: 'FR', lon: 2.3522, lat: 48.8566, tier: 1, isCapital: true },
  { name: 'Londres', countryCode: 'GB', lon: -0.1276, lat: 51.5072, tier: 1, isCapital: true },
  { name: 'Bruxelas', countryCode: 'BE', lon: 4.3517, lat: 50.8503, tier: 1, isCapital: true },
  { name: 'Amsterdã', countryCode: 'NL', lon: 4.9041, lat: 52.3676, tier: 1, isCapital: true },
  { name: 'Luxemburgo', countryCode: 'LU', lon: 6.1319, lat: 49.6116, tier: 1, isCapital: true },
  { name: 'Berlim', countryCode: 'DE', lon: 13.405, lat: 52.52, tier: 1, isCapital: true },
  { name: 'Berna', countryCode: 'CH', lon: 7.4474, lat: 46.948, tier: 1, isCapital: true },
  { name: 'Viena', countryCode: 'AT', lon: 16.3738, lat: 48.2082, tier: 1, isCapital: true },
  { name: 'Praga', countryCode: 'CZ', lon: 14.4378, lat: 50.0755, tier: 1, isCapital: true },
  { name: 'Bratislava', countryCode: 'SK', lon: 17.1077, lat: 48.1486, tier: 1, isCapital: true },
  { name: 'Roma', countryCode: 'IT', lon: 12.4964, lat: 41.9028, tier: 1, isCapital: true },
  { name: 'Varsóvia', countryCode: 'PL', lon: 21.0122, lat: 52.2297, tier: 1, isCapital: true },

  // Grandes metrópoles (também Grupo 1)
  { name: 'Porto', countryCode: 'PT', lon: -8.6291, lat: 41.1579, tier: 1 },
  { name: 'Barcelona', countryCode: 'ES', lon: 2.1734, lat: 41.3874, tier: 1 },
  { name: 'Lyon', countryCode: 'FR', lon: 4.8357, lat: 45.764, tier: 1 },
  { name: 'Marselha', countryCode: 'FR', lon: 5.3698, lat: 43.2965, tier: 1 },
  { name: 'Manchester', countryCode: 'GB', lon: -2.2426, lat: 53.4808, tier: 1 },
  { name: 'Munique', countryCode: 'DE', lon: 11.582, lat: 48.1351, tier: 1 },
  { name: 'Hamburgo', countryCode: 'DE', lon: 9.9937, lat: 53.5511, tier: 1 },
  { name: 'Milão', countryCode: 'IT', lon: 9.19, lat: 45.4642, tier: 1 },
  { name: 'Zurique', countryCode: 'CH', lon: 8.5417, lat: 47.3769, tier: 1 },
  { name: 'Cracóvia', countryCode: 'PL', lon: 19.945, lat: 50.0647, tier: 1 },

  // ===== GRUPO 2 (a partir de 12x) — Grandes centros regionais e logísticos =====
  // Portugal
  { name: 'Coimbra', countryCode: 'PT', lon: -8.4103, lat: 40.2033, tier: 2 },
  { name: 'Faro', countryCode: 'PT', lon: -7.9304, lat: 37.0194, tier: 2 },
  { name: 'Braga', countryCode: 'PT', lon: -8.4265, lat: 41.5454, tier: 2 },

  // Espanha
  { name: 'Valência', countryCode: 'ES', lon: -0.3763, lat: 39.4699, tier: 2 },
  { name: 'Sevilha', countryCode: 'ES', lon: -5.9845, lat: 37.3891, tier: 2 },
  { name: 'Bilbao', countryCode: 'ES', lon: -2.935, lat: 43.263, tier: 2 },
  { name: 'Saragoça', countryCode: 'ES', lon: -0.8891, lat: 41.6488, tier: 2 },
  { name: 'Málaga', countryCode: 'ES', lon: -4.4214, lat: 36.7213, tier: 2 },

  // França
  { name: 'Toulouse', countryCode: 'FR', lon: 1.4442, lat: 43.6047, tier: 2 },
  { name: 'Bordeaux', countryCode: 'FR', lon: -0.5792, lat: 44.8378, tier: 2 },
  { name: 'Lille', countryCode: 'FR', lon: 3.0573, lat: 50.6292, tier: 2 },
  { name: 'Estrasburgo', countryCode: 'FR', lon: 7.7521, lat: 48.5734, tier: 2 },
  { name: 'Nantes', countryCode: 'FR', lon: -1.5536, lat: 47.2184, tier: 2 },
  { name: 'Nice', countryCode: 'FR', lon: 7.262, lat: 43.7102, tier: 2 },

  // Reino Unido
  { name: 'Birmingham', countryCode: 'GB', lon: -1.8904, lat: 52.4862, tier: 2 },
  { name: 'Glasgow', countryCode: 'GB', lon: -4.2518, lat: 55.8642, tier: 2 },
  { name: 'Edimburgo', countryCode: 'GB', lon: -3.1883, lat: 55.9533, tier: 2 },
  { name: 'Liverpool', countryCode: 'GB', lon: -2.9916, lat: 53.4084, tier: 2 },
  { name: 'Bristol', countryCode: 'GB', lon: -2.5879, lat: 51.4545, tier: 2 },
  { name: 'Belfast', countryCode: 'GB', lon: -5.9301, lat: 54.5973, tier: 2 },

  // Bélgica & Países Baixos
  { name: 'Antuérpia', countryCode: 'BE', lon: 4.4025, lat: 51.2194, tier: 2 },
  { name: 'Gante', countryCode: 'BE', lon: 3.7174, lat: 51.0543, tier: 2 },
  { name: 'Liège', countryCode: 'BE', lon: 5.5797, lat: 50.6326, tier: 2 },
  { name: 'Roterdã', countryCode: 'NL', lon: 4.4777, lat: 51.9244, tier: 2 },
  { name: 'Utrecht', countryCode: 'NL', lon: 5.1214, lat: 52.0907, tier: 2 },
  { name: 'Eindhoven', countryCode: 'NL', lon: 5.4697, lat: 51.4416, tier: 2 },

  // Alemanha
  { name: 'Frankfurt', countryCode: 'DE', lon: 8.6821, lat: 50.1109, tier: 2 },
  { name: 'Colônia', countryCode: 'DE', lon: 6.9603, lat: 50.9375, tier: 2 },
  { name: 'Stuttgart', countryCode: 'DE', lon: 9.1829, lat: 48.7758, tier: 2 },
  { name: 'Leipzig', countryCode: 'DE', lon: 12.3731, lat: 51.3397, tier: 2 },
  { name: 'Hannover', countryCode: 'DE', lon: 9.732, lat: 52.3759, tier: 2 },
  { name: 'Nuremberg', countryCode: 'DE', lon: 11.0767, lat: 49.4521, tier: 2 },

  // Suíça
  { name: 'Genebra', countryCode: 'CH', lon: 6.1432, lat: 46.2044, tier: 2 },
  { name: 'Basileia', countryCode: 'CH', lon: 7.5886, lat: 47.5596, tier: 2 },

  // Áustria
  { name: 'Innsbruck', countryCode: 'AT', lon: 11.4041, lat: 47.2692, tier: 2 },
  { name: 'Salzburgo', countryCode: 'AT', lon: 13.055, lat: 47.8095, tier: 2 },
  { name: 'Graz', countryCode: 'AT', lon: 15.4395, lat: 47.0707, tier: 2 },
  { name: 'Linz', countryCode: 'AT', lon: 14.2858, lat: 48.3069, tier: 2 },

  // República Tcheca & Eslováquia
  { name: 'Brno', countryCode: 'CZ', lon: 16.6068, lat: 49.1951, tier: 2 },
  { name: 'Ostrava', countryCode: 'CZ', lon: 18.2625, lat: 49.8209, tier: 2 },
  { name: 'Košice', countryCode: 'SK', lon: 21.2611, lat: 48.7164, tier: 2 },
  { name: 'Žilina', countryCode: 'SK', lon: 18.7408, lat: 49.2231, tier: 2 },

  // Itália
  { name: 'Nápoles', countryCode: 'IT', lon: 14.2681, lat: 40.8518, tier: 2 },
  { name: 'Turim', countryCode: 'IT', lon: 7.6869, lat: 45.0703, tier: 2 },
  { name: 'Bolonha', countryCode: 'IT', lon: 11.3426, lat: 44.4949, tier: 2 },
  { name: 'Florença', countryCode: 'IT', lon: 11.2558, lat: 43.7696, tier: 2 },
  { name: 'Veneza', countryCode: 'IT', lon: 12.3155, lat: 45.4408, tier: 2 },
  { name: 'Gênova', countryCode: 'IT', lon: 8.9463, lat: 44.4056, tier: 2 },
  { name: 'Palermo', countryCode: 'IT', lon: 13.3615, lat: 38.1157, tier: 2 },

  // Polônia
  { name: 'Gdansk', countryCode: 'PL', lon: 18.6466, lat: 54.352, tier: 2 },
  { name: 'Wroclaw', countryCode: 'PL', lon: 17.0385, lat: 51.1079, tier: 2 },
  { name: 'Poznan', countryCode: 'PL', lon: 16.9252, lat: 52.4064, tier: 2 },
  { name: 'Katowice', countryCode: 'PL', lon: 19.0238, lat: 50.2649, tier: 2 },
  { name: 'Lodz', countryCode: 'PL', lon: 19.456, lat: 51.7592, tier: 2 },

  // ===== GRUPO 3 (a partir de 35x) — Cidades secundárias, portos e entroncamentos =====
  // Portugal
  { name: 'Aveiro', countryCode: 'PT', lon: -8.6455, lat: 40.6405, tier: 3 },
  { name: 'Setúbal', countryCode: 'PT', lon: -8.8882, lat: 38.5244, tier: 3 },
  { name: 'Évora', countryCode: 'PT', lon: -7.9135, lat: 38.5714, tier: 3 },
  { name: 'Viseu', countryCode: 'PT', lon: -7.9125, lat: 40.6566, tier: 3 },

  // Espanha
  { name: 'Vigo', countryCode: 'ES', lon: -8.7207, lat: 42.2406, tier: 3 },
  { name: 'Corunha', countryCode: 'ES', lon: -8.4115, lat: 43.3623, tier: 3 },
  { name: 'Valladolid', countryCode: 'ES', lon: -4.7245, lat: 41.6523, tier: 3 },
  { name: 'Murcia', countryCode: 'ES', lon: -1.1307, lat: 37.9922, tier: 3 },
  { name: 'Palma', countryCode: 'ES', lon: 2.6502, lat: 39.5696, tier: 3 },
  { name: 'Algeciras', countryCode: 'ES', lon: -5.4505, lat: 36.1408, tier: 3 },

  // França
  { name: 'Rennes', countryCode: 'FR', lon: -1.6778, lat: 48.1173, tier: 3 },
  { name: 'Dijon', countryCode: 'FR', lon: 5.0415, lat: 47.322, tier: 3 },
  { name: 'Metz', countryCode: 'FR', lon: 6.1757, lat: 49.1193, tier: 3 },
  { name: 'Calais', countryCode: 'FR', lon: 1.8587, lat: 50.9513, tier: 3 },
  { name: 'Le Havre', countryCode: 'FR', lon: 0.1079, lat: 49.4944, tier: 3 },
  { name: 'Montpellier', countryCode: 'FR', lon: 3.8767, lat: 43.6108, tier: 3 },
  { name: 'Ajaccio', countryCode: 'FR', lon: 8.7386, lat: 41.9192, tier: 3 },

  // Reino Unido
  { name: 'Leeds', countryCode: 'GB', lon: -1.5491, lat: 53.8008, tier: 3 },
  { name: 'Sheffield', countryCode: 'GB', lon: -1.4701, lat: 53.3811, tier: 3 },
  { name: 'Cardiff', countryCode: 'GB', lon: -3.1791, lat: 51.4816, tier: 3 },
  { name: 'Newcastle', countryCode: 'GB', lon: -1.6178, lat: 54.9783, tier: 3 },
  { name: 'Dover', countryCode: 'GB', lon: 1.3134, lat: 51.1279, tier: 3 },
  { name: 'Southampton', countryCode: 'GB', lon: -1.4044, lat: 50.9097, tier: 3 },
  { name: 'Aberdeen', countryCode: 'GB', lon: -2.0943, lat: 57.1497, tier: 3 },

  // Bélgica, Países Baixos & Luxemburgo
  { name: 'Bruges', countryCode: 'BE', lon: 3.2247, lat: 51.2093, tier: 3 },
  { name: 'Charleroi', countryCode: 'BE', lon: 4.4446, lat: 50.4108, tier: 3 },
  { name: 'Haia', countryCode: 'NL', lon: 4.3007, lat: 52.0705, tier: 3 },
  { name: 'Groningen', countryCode: 'NL', lon: 6.5665, lat: 53.2194, tier: 3 },
  { name: 'Maastricht', countryCode: 'NL', lon: 5.691, lat: 50.8514, tier: 3 },
  { name: 'Esch-sur-Alzette', countryCode: 'LU', lon: 5.9806, lat: 49.4958, tier: 3 },
  { name: 'Ettelbruck', countryCode: 'LU', lon: 6.1042, lat: 49.8475, tier: 3 },

  // Alemanha
  { name: 'Düsseldorf', countryCode: 'DE', lon: 6.7735, lat: 51.2277, tier: 3 },
  { name: 'Dortmund', countryCode: 'DE', lon: 7.4653, lat: 51.5136, tier: 3 },
  { name: 'Bremen', countryCode: 'DE', lon: 8.8017, lat: 53.0793, tier: 3 },
  { name: 'Dresden', countryCode: 'DE', lon: 13.7373, lat: 51.0504, tier: 3 },
  { name: 'Kiel', countryCode: 'DE', lon: 10.1228, lat: 54.3233, tier: 3 },
  { name: 'Freiburg', countryCode: 'DE', lon: 7.8421, lat: 47.999, tier: 3 },

  // Suíça
  { name: 'Lausanne', countryCode: 'CH', lon: 6.6323, lat: 46.5197, tier: 3 },
  { name: 'Lucerna', countryCode: 'CH', lon: 8.3093, lat: 47.0502, tier: 3 },
  { name: 'Lugano', countryCode: 'CH', lon: 8.9511, lat: 46.0037, tier: 3 },

  // Áustria
  { name: 'Kufstein', countryCode: 'AT', lon: 12.1708, lat: 47.583, tier: 3 },
  { name: 'Klagenfurt', countryCode: 'AT', lon: 14.305, lat: 46.6247, tier: 3 },
  { name: 'Villach', countryCode: 'AT', lon: 13.8558, lat: 46.6111, tier: 3 },
  { name: 'Bregenz', countryCode: 'AT', lon: 9.7471, lat: 47.5031, tier: 3 },

  // República Tcheca & Eslováquia
  { name: 'Plzen', countryCode: 'CZ', lon: 13.3776, lat: 49.7384, tier: 3 },
  { name: 'Liberec', countryCode: 'CZ', lon: 15.0543, lat: 50.7663, tier: 3 },
  { name: 'Nitra', countryCode: 'SK', lon: 18.0845, lat: 48.3061, tier: 3 },
  { name: 'Banská Bystrica', countryCode: 'SK', lon: 19.1462, lat: 48.7363, tier: 3 },

  // Itália
  { name: 'Verona', countryCode: 'IT', lon: 10.9916, lat: 45.4384, tier: 3 },
  { name: 'Bari', countryCode: 'IT', lon: 16.8719, lat: 41.1171, tier: 3 },
  { name: 'Catânia', countryCode: 'IT', lon: 15.083, lat: 37.5079, tier: 3 },
  { name: 'Cagliari', countryCode: 'IT', lon: 9.1217, lat: 39.2238, tier: 3 },
  { name: 'Trieste', countryCode: 'IT', lon: 13.7768, lat: 45.6495, tier: 3 },
  { name: 'Parma', countryCode: 'IT', lon: 10.3279, lat: 44.8015, tier: 3 },

  // Polônia
  { name: 'Szczecin', countryCode: 'PL', lon: 14.5528, lat: 53.4285, tier: 3 },
  { name: 'Lublin', countryCode: 'PL', lon: 22.5684, lat: 51.2465, tier: 3 },
  { name: 'Bydgoszcz', countryCode: 'PL', lon: 18.0084, lat: 53.1235, tier: 3 },
  { name: 'Bialystok', countryCode: 'PL', lon: 23.1688, lat: 53.1325, tier: 3 },
  { name: 'Rzeszów', countryCode: 'PL', lon: 21.9991, lat: 50.0412, tier: 3 },
];

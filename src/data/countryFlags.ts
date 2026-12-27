/**
 * Retorna um SVG nítido (viewBox 60x40) da bandeira oficial de cada um dos 11 países.
 * Funciona 100% offline como imagem 2D sobre o mapa e na janelinha do país.
 */
export function getFlagSvg(code: string): string {
  switch (code) {
    case 'DE': // Alemanha
      return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 60 40">
        <rect width="60" height="13.34" y="0" fill="#141414"/>
        <rect width="60" height="13.34" y="13.33" fill="#DD0000"/>
        <rect width="60" height="13.34" y="26.66" fill="#FFCE00"/>
      </svg>`;

    case 'BE': // Bélgica
      return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 60 40">
        <rect width="20" height="40" x="0" fill="#141414"/>
        <rect width="20" height="40" x="20" fill="#FDDA24"/>
        <rect width="20" height="40" x="40" fill="#EF3340"/>
      </svg>`;

    case 'ES': // Espanha
      return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 60 40">
        <rect width="60" height="10" y="0" fill="#AA151B"/>
        <rect width="60" height="20" y="10" fill="#F1BF00"/>
        <rect width="60" height="10" y="30" fill="#AA151B"/>
        <rect x="14" y="14.5" width="7.5" height="11" rx="1.5" fill="#AA151B" stroke="#7A0F13" stroke-width="0.8"/>
        <rect x="15.4" y="16" width="4.7" height="4" fill="#F1BF00"/>
        <circle cx="17.75" cy="13.2" r="1.5" fill="#C89B00"/>
      </svg>`;

    case 'FR': // França
      return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 60 40">
        <rect width="20" height="40" x="0" fill="#002395"/>
        <rect width="20" height="40" x="20" fill="#FFFFFF"/>
        <rect width="20" height="40" x="40" fill="#ED2939"/>
      </svg>`;

    case 'IT': // Itália
      return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 60 40">
        <rect width="20" height="40" x="0" fill="#009246"/>
        <rect width="20" height="40" x="20" fill="#FFFFFF"/>
        <rect width="20" height="40" x="40" fill="#CE2B37"/>
      </svg>`;

    case 'LU': // Luxemburgo
      return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 60 40">
        <rect width="60" height="13.34" y="0" fill="#ED2939"/>
        <rect width="60" height="13.34" y="13.33" fill="#FFFFFF"/>
        <rect width="60" height="13.34" y="26.66" fill="#00A1DE"/>
      </svg>`;

    case 'NL': // Países Baixos
      return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 60 40">
        <rect width="60" height="13.34" y="0" fill="#AE1C28"/>
        <rect width="60" height="13.34" y="13.33" fill="#FFFFFF"/>
        <rect width="60" height="13.34" y="26.66" fill="#21468B"/>
      </svg>`;

    case 'PL': // Polônia
      return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 60 40">
        <rect width="60" height="20" y="0" fill="#FFFFFF"/>
        <rect width="60" height="20" y="20" fill="#DC143C"/>
      </svg>`;

    case 'PT': // Portugal
      return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 60 40">
        <rect width="24" height="40" x="0" fill="#006600"/>
        <rect width="36" height="40" x="24" fill="#FF0000"/>
        <circle cx="24" cy="20" r="7" fill="#FFCC00" stroke="#B8860B" stroke-width="1"/>
        <rect x="21" y="16.5" width="6" height="7" rx="1.5" fill="#D52B1E" stroke="#FFFFFF" stroke-width="1"/>
      </svg>`;

    case 'GB': // Reino Unido
      return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 60 40">
        <rect width="60" height="40" fill="#012169"/>
        <path d="M0,0 L60,40 M60,0 L0,40" stroke="#FFFFFF" stroke-width="7.5"/>
        <path d="M0,0 L60,40 M60,0 L0,40" stroke="#C8102E" stroke-width="4"/>
        <path d="M30,0 V40 M0,20 H60" stroke="#FFFFFF" stroke-width="11"/>
        <path d="M30,0 V40 M0,20 H60" stroke="#C8102E" stroke-width="6.5"/>
      </svg>`;

    case 'CH': // Suíça
      return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 60 40">
        <rect width="60" height="40" fill="#D52B1E"/>
        <rect x="26" y="8" width="8" height="24" fill="#FFFFFF"/>
        <rect x="18" y="16" width="24" height="8" fill="#FFFFFF"/>
      </svg>`;

    case 'AT': // Áustria
      return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 60 40">
        <rect width="60" height="13.34" y="0" fill="#ED2939"/>
        <rect width="60" height="13.34" y="13.33" fill="#FFFFFF"/>
        <rect width="60" height="13.34" y="26.66" fill="#ED2939"/>
      </svg>`;

    case 'CZ': // República Tcheca
      return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 60 40">
        <rect width="60" height="20" y="0" fill="#FFFFFF"/>
        <rect width="60" height="20" y="20" fill="#D7141A"/>
        <polygon points="0,0 30,20 0,40" fill="#11457E"/>
      </svg>`;

    case 'SK': // Eslováquia
      return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 60 40">
        <rect width="60" height="13.34" y="0" fill="#FFFFFF"/>
        <rect width="60" height="13.34" y="13.33" fill="#0B4EA2"/>
        <rect width="60" height="13.34" y="26.66" fill="#EE1C25"/>
        <path d="M13,11 H25 V22 C25,27 19,30 19,30 C19,30 13,27 13,22 Z" fill="#EE1C25" stroke="#FFFFFF" stroke-width="1.2"/>
        <rect x="18" y="14" width="2" height="11" fill="#FFFFFF"/>
        <rect x="15.5" y="16.5" width="7" height="1.8" fill="#FFFFFF"/>
        <rect x="14.5" y="20" width="9" height="1.8" fill="#FFFFFF"/>
      </svg>`;

    default:
      return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 60 40">
        <rect width="60" height="40" fill="#38bdf8"/>
      </svg>`;
  }
}

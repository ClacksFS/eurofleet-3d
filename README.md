# EuroFleet 3D — Gerenciador de Frota de Caminhões (Europa)

Jogo de gerenciamento de frota de caminhões ambientado na Europa com mapa 3D interativo construído em **TypeScript**, **Three.js** e **Vite**.

## Recursos atuais

- **Mapa 3D da Europa sobre o oceano** com 11 países em relevo e contornos geográficos reais (Natural Earth):
  Alemanha, Bélgica, Espanha, França, Itália, Luxemburgo, Países Baixos, Polônia, Portugal, Reino Unido e Suíça.
- **Troca automática de LOD (nível de detalhe)** dos contornos conforme a distância/zoom da câmera (`Baixo`, `Médio` e `Alto`).
- **Câmera livre completa:**
  - **Scroll do mouse:** zoom focado no cursor.
  - **Botão esquerdo + arrastar** ou **Setas (`↑ ↓ ← →`):** mover o mapa.
  - **Botão direito ou do meio + arrastar:** rotacionar e inclinar até **65°**.
  - **Tecla `T`:** alterna inclinação para **45°**.
  - **Tecla `Home`:** volta para a **vista superior (0°)**.
- **HUD interativa:** exibe nível de LOD ativo, inclinação, zoom, atalhos rápidos e destaque com nome do país ao passar o mouse.

## Como rodar localmente

```bash
npm install
npm run dev
```

Depois abra `http://localhost:5173/` no navegador.

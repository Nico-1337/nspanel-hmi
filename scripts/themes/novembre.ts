/**
 * novembre.ts : le thème « Saint-Martin » du mur, transposé au NSPanel EU (480×320, 450 utiles).
 *
 * Jour = papier découpé (ciel crème, village à colombages pâle, tour au nid de cigogne,
 * lanternes éteintes et oies dans les coins) ; nuit = papier vitrail (bleu de Prusse,
 * croissant de lune, cortège de Martin et des enfants à lanternes au centre).
 * Dessins : `scripts/art/novembre-art.ts`.
 *
 * Contraintes d'écran (cf. `octobre.ts`) : tous les textes découpent leur fond dans
 * l'image ⇒ décor franc dans les coins BAS (x < 78 et x > 380) et au centre de
 * l'accueil (x 170-300, y 140-290) ; ailleurs, seulement du pâle.
 *
 * 🔑 PALETTE DE TEXTE = CELLE D'OCTOBRE, à l'identique (`TEXT` ci-dessous) : elle est
 * compilée dans le firmware (substitutions `THEME_*_COLOR_PCO_*`), alors que le TFT,
 * lui, se téléverse depuis une URL (`nextion_update_url`). En la gardant,
 * le passage octobre → novembre n'est qu'un téléversement de TFT : aucune recompilation
 * ESPHome, donc automatisable au 1er novembre. Les deux fonds ont été choisis pour
 * elle (texte brun foncé sur crème le jour, lavande clair sur indigo la nuit).
 * ⛔ Aucun décor ne se lit comme l'ambre « allumé » : seule la tuile active est ambre.
 */
import {
  CREAM,
  PAPERS,
  goose,
  gooseAsleep,
  kid,
  lantern,
  martin,
  nest,
  stork,
  type LanternKind,
} from "../art/novembre-art.ts";
import { compose, rng, rgb565, H, W } from "../lib.ts";

/** Couleurs de texte poussées par l'ESPHome, IDENTIQUES à octobre (cf. en-tête). */
export const TEXT = {
  dark: { main: "#efe7f3", secondary: "#b9abc6", navigation: "#9b8ca9", unsupported: "#4e4060" },
  light: { main: "#33241d", secondary: "#5a463c", navigation: "#6a5548", unsupported: "#bcaa9b" },
} as const;

export const textRgb565 = {
  dark: Object.fromEntries(Object.entries(TEXT.dark).map(([k, v]) => [k, rgb565(v)])),
  light: Object.fromEntries(Object.entries(TEXT.light).map(([k, v]) => [k, rgb565(v)])),
};

/** Calque pleine page : `render-theme.ts` n'en garde que la première tuile (cf. `octobre.ts`). */
const TILES: readonly (readonly [number, number])[] = [
  [17, 45], [124, 45], [231, 45], [338, 45],
  [17, 176], [124, 176], [231, 176], [338, 176],
];
const TILE = 100;
const TILE_R = 18;

/** Pose un dessin de viewBox `vw × vh` par son PIED (milieu du bas) en (x, y), haut de `h`. */
function foot(body: string, vw: number, vh: number, x: number, y: number, h: number, opts: { flip?: boolean; opacity?: number } = {}): string {
  const s = h / vh;
  const sx = opts.flip ? -s : s;
  const op = opts.opacity !== undefined ? ` opacity="${opts.opacity}"` : "";
  return `<g transform="translate(${x.toFixed(1)} ${y.toFixed(1)}) scale(${sx.toFixed(4)} ${s.toFixed(4)}) translate(${(-vw / 2).toFixed(1)} ${-vh})"${op}>${body}</g>`;
}

/** Une lanterne de 48 × 48, accrochée par le HAUT en (x, y). */
function hang(kind: LanternKind, paperIndex: number, moment: "jour" | "nuit", x: number, y: number, size: number, light = 0, opacity = 1): string {
  const paper = PAPERS[moment][paperIndex]!;
  const s = size / 48;
  const op = opacity < 1 ? ` opacity="${opacity}"` : "";
  return `<g transform="translate(${(x - size / 2).toFixed(1)} ${y.toFixed(1)}) scale(${s.toFixed(4)})"${op}>${lantern(kind, paper, moment, light)}</g>`;
}

const glow = (id: string): string =>
  `<radialGradient id="${id}"><stop offset="0" stop-color="${CREAM}" stop-opacity=".75"/><stop offset=".45" stop-color="#ffd9a8" stop-opacity=".28"/><stop offset="1" stop-color="#ffd9a8" stop-opacity="0"/></radialGradient>`;

/** Une maison à colombages, pied en (x, y), haut `h` (viewBox 140 × 230). */
function house(x: number, y: number, h: number, wall: string, timber: string, roof: string, glass: string, lit: readonly number[] = []): string {
  const windows = [[18, 100], [100, 100], [18, 148], [100, 148]] as const;
  const body =
    `<polygon points="0,92 70,0 140,92" fill="${roof}"/>` +
    `<rect x="8" y="92" width="124" height="138" fill="${wall}"/>` +
    `<g stroke="${timber}" stroke-width="5" fill="none"><path d="M8 92h124M8 140h124M8 186h124M10 92v138M50 92v138M90 92v138M130 92v138M50 140L90 186M90 140L50 186"/></g>` +
    windows.map(([wx, wy], i) => `<rect x="${wx}" y="${wy}" width="22" height="30" fill="${lit.includes(i) ? CREAM : glass}" stroke="${timber}" stroke-width="2"/>`).join("");
  return foot(body, 140, 230, x, y, h);
}

// ---------------------------------------------------------------------------
// Nuit : le cortège
// ---------------------------------------------------------------------------

function skyNuit(): string {
  return (
    `<defs>` +
    `<linearGradient id="sky" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#0d1230"/><stop offset=".6" stop-color="#1a2150"/><stop offset="1" stop-color="#262c58"/></linearGradient>` +
    `<radialGradient id="halo"><stop offset="0" stop-color="#ece8ff" stop-opacity=".3"/><stop offset=".55" stop-color="#b8b4e8" stop-opacity=".1"/><stop offset="1" stop-color="#b8b4e8" stop-opacity="0"/></radialGradient>` +
    glow("g") +
    `</defs>` +
    `<rect width="${W}" height="${H}" fill="url(#sky)"/>`
  );
}

function stars(seed: number, count: number, maxY: number, avoid: (x: number, y: number) => boolean): string {
  const random = rng(seed);
  let body = `<g fill="#e9e6ff">`;
  for (let i = 0; i < count; i += 1) {
    const x = random() * 450;
    const y = 4 + random() * maxY;
    if (avoid(x, y)) continue;
    body += `<circle cx="${x.toFixed(1)}" cy="${y.toFixed(1)}" r="${(0.5 + random() * 0.8).toFixed(1)}" opacity="${(0.2 + random() * 0.45).toFixed(2)}"/>`;
  }
  return `${body}</g>`;
}

/** Le croissant de lune (centre cx, cy ; rayon r). */
function moon(cx: number, cy: number, r: number): string {
  return (
    `<circle cx="${cx}" cy="${cy}" r="${(r * 2).toFixed(0)}" fill="url(#halo)"/>` +
    `<path d="M${cx + r * 0.2} ${cy - r}a${r} ${r} 0 1 0 ${r * 0.8} ${r * 1.6}a${r * 0.82} ${r * 0.82} 0 1 1 ${-r * 0.8} ${-r * 1.6}z" fill="#f2ecd2"/>`
  );
}

/** La rue du village, silhouettes sombres le long du bas (les libellés clairs se lisent dessus). */
function streetNuit(): string {
  const walls = ["#171b38", "#1a1836", "#161c38", "#191736"];
  let body = "";
  [-6, 62, 392, 452].forEach((x, i) => {
    body += house(x, H, 92 + (i % 2) * 14, walls[i]!, "#0b0d22", "#120f26", "#141834", i === 0 || i === 3 ? [1] : [2]);
  });
  body += `<rect x="0" y="${H - 12}" width="${W}" height="12" fill="#0e1128"/>`;
  return body;
}

/** Le cortège au centre : Martin devant, quatre enfants, une lanterne allumée chacun. */
function cortege(): string {
  const ground = H - 12;
  let body = "";
  // Entre les deux libellés des boutons physiques (x 47-167 et 288-408).
  const walkers = [
    { x: 166, h: 42 }, { x: 185, h: 38 }, { x: 204, h: 44 }, { x: 223, h: 38 },
  ];
  const kinds: LanternKind[] = ["etoile", "lune", "lampion", "accordeon"];
  walkers.forEach(({ x, h }, i) => {
    const s = h / 80;
    const tipX = x + 32 * s;
    const tipY = ground - h + 20 * s;
    body += `<circle cx="${tipX.toFixed(1)}" cy="${(tipY + 6).toFixed(1)}" r="14" fill="url(#g)"/>`;
    body += foot(kid("#05060f"), 40, 80, x + 20 * s, ground, h);
    body += hang(kinds[i]!, [1, 2, 0, 3][i]!, "nuit", tipX, tipY, 13, 0.75);
  });
  body += foot(martin("nuit"), 64, 48, 260, ground, 42);
  return body;
}

export function backgroundDark(): string {
  let body = skyNuit();
  // Lune SOUS la date (y ≈ 115-140 sur l'accueil), sinon elle passe derrière le texte.
  body += stars(7, 100, 210, (x, y) => Math.hypot(x - 250, y - 200) < 58);
  body += moon(250, 200, 30);
  body += streetNuit();
  body += cortege();
  // Coins bas : grandes lanternes allumées.
  body += `<circle cx="36" cy="${H - 28}" r="34" fill="url(#g)"/><circle cx="424" cy="${H - 30}" r="34" fill="url(#g)"/>`;
  body += hang("lampion", 0, "nuit", 36, H - 54, 46, 0.7);
  body += hang("etoile", 1, "nuit", 424, H - 58, 48, 0.7);
  return compose(body);
}

// ---------------------------------------------------------------------------
// Jour : l'été de la Saint-Martin
// ---------------------------------------------------------------------------

/**
 * Aplat crème (RGB565 : un dégradé doux y fait des bandes) ; un peu plus chaud que le
 * ciel du mur, la dalle du NSPanel tire vers le bleu (constat d'octobre).
 */
function skyJour(): string {
  return `<rect width="${W}" height="${H}" fill="#ece1cf"/>`;
}

export function backgroundLight(): string {
  let body = skyJour();
  // Le fil de lanternes éteintes en haut : PÂLE, l'heure et la météo passent devant.
  body += `<path d="M0 6Q120 34 240 16T450 8" stroke="#6b4a33" stroke-width="1.2" fill="none" opacity=".3"/>`;
  ([[40, 14], [120, 24], [200, 22], [280, 13], [360, 8], [430, 8]] as const).forEach(([x, y], i) => {
    body += hang((["lampion", "etoile", "lune", "accordeon"] as const)[i % 4]!, i % 5, "jour", x, y, 22, 0, 0.32);
  });
  // Scène centrale : la tour au nid de cigogne, le soleil bas derrière. Le haut de la
  // cigogne reste SOUS la date (y ≈ 115-140), sinon elle chevauche le texte.
  const top = 196;
  body += `<circle cx="274" cy="${top - 4}" r="26" fill="#f8ecd0"/>`;
  body += `<rect x="234" y="${top}" width="30" height="${H - top}" fill="#dfd2bd"/><path d="M230 ${top + 2}h38v-7h-38z" fill="#cdbca4"/>`;
  body += `<rect x="243" y="${top + 28}" width="12" height="20" rx="6" fill="#c9b79c"/>`;
  body += foot(nest("#7a5a3a"), 48, 48, 249, top + 3, 42);
  body += foot(stork(false), 48, 48, 249, top - 1, 42);
  // Le village pastel au pied (sous les libellés : pâle).
  const walls = ["#efe3cf", "#eddcd5", "#e1e8dc", "#dfe6ec", "#efe3cf", "#eddcd5"];
  [10, 74, 138, 330, 394, 458].forEach((x, i) => {
    body += `<g opacity=".7">${house(x, H, 84 + (i % 2) * 12, walls[i]!, "#c7b29b", "#d8ab98", "#dfe8ec")}</g>`;
  });
  body += `<rect x="0" y="${H - 10}" width="${W}" height="10" fill="#d3dbc4"/>`;
  // Coins bas, francs : lanterne en papier et oies.
  // Les oies serrées contre les lanternes, hors des libellés des boutons (x 47-167 et 288-408).
  body += hang("lampion", 0, "jour", 30, H - 58, 40);
  body += foot(goose(), 48, 48, 62, H - 4, 24);
  body += hang("etoile", 1, "jour", 428, H - 60, 42);
  body += foot(goose(), 48, 48, 400, H - 4, 22, { flip: true });
  return compose(body);
}

// ---------------------------------------------------------------------------
// Écran de démarrage (textes de version à gauche, journal à droite : tout reste sombre)
// ---------------------------------------------------------------------------

export function backgroundSplash(): string {
  let body = skyNuit();
  body += stars(11, 110, 300, (x, y) => Math.hypot(x - 360, y - 72) < 48);
  body += moon(360, 72, 32);
  body += `<g opacity=".7">${streetNuit()}</g>`;
  body += `<circle cx="410" cy="${H - 34}" r="30" fill="url(#g)"/>`;
  body += hang("lampion", 0, "nuit", 410, H - 58, 40, 0.65, 0.85);
  body += foot(gooseAsleep(), 48, 48, 372, H - 12, 26, { opacity: 0.8 });
  return compose(body);
}

// ---------------------------------------------------------------------------
// Tuiles des pages boutons (calques transparents, composités sur chaque fond)
// ---------------------------------------------------------------------------

/** Le filigrane perforé (étoile) des boutons du mur, en 24 × 24. */
const STAR = "M12 3l2.6 5.6 6.1.7-4.5 4.2 1.2 6L12 16.6 6.6 19.5l1.2-6L3.3 9.3l6.1-.7z";

function tiles(fill: string, fillOpacity: number, stroke: string | null, watermark: string | null): string {
  let body = "";
  TILES.forEach(([x, y], i) => {
    body += `<clipPath id="c${i}"><rect x="${x}" y="${y}" width="${TILE}" height="${TILE}" rx="${TILE_R}"/></clipPath>`;
    body += `<rect x="${x}" y="${y}" width="${TILE}" height="${TILE}" rx="${TILE_R}" fill="${fill}" fill-opacity="${fillOpacity}"/>`;
    if (watermark) {
      body +=
        `<g clip-path="url(#c${i})"><g transform="translate(${x + TILE - 44} ${y + TILE - 42}) rotate(${-12 + i * 6} 22 22) scale(2)" opacity=".2">` +
        `<path d="${STAR}" fill="none" stroke="${watermark}" stroke-width="1.3" stroke-dasharray="2 1.6" stroke-linejoin="round"/></g></g>`;
    }
    if (stroke) {
      body += `<rect x="${x + 0.5}" y="${y + 0.5}" width="${TILE - 1}" height="${TILE - 1}" rx="${TILE_R}" fill="none" stroke="${stroke}" stroke-opacity="0.22"/>`;
    }
  });
  return compose(body);
}

/** Tuile ALLUMÉE (partagée jour/nuit) : l'ambre du signal « allumé », texte sombre. */
export const tileActive = (): string => tiles("#fbbd63", 1, "#4a2400", "#4a2400");
/** Tuile ÉTEINTE, nuit : la vitre indigo du mur, texte clair. */
export const tileInactiveDark = (): string => tiles("#262c5c", 0.84, "#cfd2ee", "#cfd2ee");
/** Tuile ÉTEINTE, jour : brun du colombage (le texte des tuiles éteintes est BLANC, codé en dur). */
export const tileInactiveLight = (): string => tiles("#5a3a2c", 0.94, "#2e1d14", "#fbf6f0");

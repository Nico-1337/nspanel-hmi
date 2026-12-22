/**
 * octobre.ts : le thème « octobre » du mur, transposé au NSPanel EU (480×320, 450 utiles).
 *
 * Jour = automne (parchemin rosé, feuillages), nuit = Halloween (prune, lune, lanternes).
 * Palettes et motifs : `scripts/art/octobre-art.ts`.
 *
 * Contrainte d'écran : TOUS les textes du TFT découpent leur fond dans l'image
 * de fond (« crop image ») : le décor passe donc derrière chaque texte. On garde :
 *   • le plein décor (couleurs franches) dans les seuls coins BAS, libres sur
 *     toutes les pages (les libellés des boutons physiques sont à x 47-167 et 288-408) ;
 *   • partout ailleurs, des silhouettes à faible contraste (≤ 0.2) qui ne gênent pas la lecture.
 * ⛔ Aucun décor ne se lit comme l'ambre « allumé » : seule la tuile active est ambre.
 */
import { JOUR, NUIT } from "../art/octobre-art.ts";
import { compose, flat, leafTint, place, rng, rgb565, LEAF_SHAPES, H, W } from "../lib.ts";

/** Couleurs de texte poussées par l'ESPHome (substitutions THEME_*_COLOR_PCO_*). */
export const TEXT = {
  dark: { main: "#efe7f3", secondary: "#b9abc6", navigation: "#9b8ca9", unsupported: "#4e4060" },
  light: { main: "#33241d", secondary: "#5a463c", navigation: "#6a5548", unsupported: "#bcaa9b" },
} as const;

export const textRgb565 = {
  dark: Object.fromEntries(Object.entries(TEXT.dark).map(([k, v]) => [k, rgb565(v)])),
  light: Object.fromEntries(Object.entries(TEXT.light).map(([k, v]) => [k, rgb565(v)])),
};

/**
 * Tuiles des pages boutons, dessinées sur un calque pleine page. Depuis NSPanel Easy v2026.11.19,
 * `render-theme.ts` n'en garde que la PREMIÈRE (17,45) : l'amont la pose lui-même aux 8 positions
 * de son HMI. Les coordonnées ci-dessous ne sont donc plus celles de l'écran.
 */
const TILES: readonly (readonly [number, number])[] = [
  [17, 45], [124, 45], [231, 45], [338, 45],
  [17, 176], [124, 176], [231, 176], [338, 176],
];
const TILE = 100;
const TILE_R = 18;

// ---------------------------------------------------------------------------
// Nuit
// ---------------------------------------------------------------------------

function skyNuit(): string {
  return (
    `<defs>` +
    `<linearGradient id="sky" x1="0" y1="0" x2="0" y2="1">` +
    `<stop offset="0" stop-color="#33224a"/><stop offset="0.6" stop-color="#22172f"/><stop offset="1" stop-color="#170f20"/>` +
    `</linearGradient>` +
    `<radialGradient id="halo" cx="0.5" cy="0.5" r="0.5">` +
    `<stop offset="0" stop-color="#f3ecd8" stop-opacity="0.34"/><stop offset="0.55" stop-color="#cdb8e0" stop-opacity="0.12"/>` +
    `<stop offset="1" stop-color="#cdb8e0" stop-opacity="0"/>` +
    `</radialGradient>` +
    `<linearGradient id="mist" x1="0" y1="0" x2="0" y2="1">` +
    `<stop offset="0" stop-color="#b9a7cf" stop-opacity="0"/><stop offset="1" stop-color="#b9a7cf" stop-opacity="0.13"/>` +
    `</linearGradient>` +
    `</defs>` +
    `<rect width="${W}" height="${H}" fill="url(#sky)"/>`
  );
}

function stars(seed: number, count: number, maxY: number, avoid: (x: number, y: number) => boolean): string {
  const random = rng(seed);
  let body = `<g fill="${NUIT.star}">`;
  for (let i = 0; i < count; i += 1) {
    const x = random() * 450;
    const y = 4 + random() * maxY;
    if (avoid(x, y)) continue;
    body += `<circle cx="${x.toFixed(1)}" cy="${y.toFixed(1)}" r="${(0.5 + random() * 0.8).toFixed(1)}" opacity="${(0.18 + random() * 0.4).toFixed(2)}"/>`;
  }
  return `${body}</g>`;
}

function mistNuit(): string {
  return (
    `<path fill="url(#mist)" d="M0 250C80 236 160 262 240 248S380 232 480 250V320H0Z"/>` +
    `<path fill="url(#mist)" d="M0 282C110 270 200 292 300 280S420 270 480 284V320H0Z"/>`
  );
}

/** Colline noire au ras du bas : les libellés clairs des boutons physiques se lisent dessus. */
function hillNuit(): string {
  return `<path fill="#0b0610" d="M0 300C60 286 120 296 190 291S330 282 390 292S450 296 480 290V320H0Z"/>`;
}

/**
 * Nuit, version « lisible de loin » (la première, vue sur le panneau, était trop pâle et trop
 * petite). La scène vit dans les zones libres de l'accueil : le centre (x 200-300, y 140-280),
 * les coins bas (x < 78 et x > 380) et le bord gauche (silhouette noire, textes clairs par-dessus).
 */
export function backgroundDark(): string {
  const ink = flat(NUIT, "#0b0610");
  let body = skyNuit();
  body += stars(7, 95, 200, (x, y) => Math.hypot(x - 250, y - 200) < 58);
  // Grand arbre nu, noir franc, sur le bord gauche (les textes clairs restent lisibles dessus).
  body += place("treeBare", ink, 30, H, 330);
  // Branche nue qui entre par le haut droit (derrière le wifi, à l'écart de l'heure).
  body += place("branchBare", ink, 452, 34, 70, { rot: 192 });
  // Scène centrale : grande lune, sorcière en ombre chinoise, chauves-souris.
  body += `<circle cx="250" cy="200" r="78" fill="url(#halo)"/>`;
  body += place("moon", NUIT, 250, 242, 84);
  body += place("witch", ink, 262, 196, 34, { rot: -10 });
  body += place("bat", ink, 214, 158, 18, { rot: -12 });
  body += place("batDown", ink, 290, 164, 14, { rot: 10 });
  body += place("bat", ink, 312, 116, 11, { rot: 6 });
  body += place("batHang", ink, 96, 128, 22);
  body += hillNuit();
  // Coins bas : lanternes allumées, grandes.
  body += place("lantern", NUIT, 34, H - 3, 44);
  body += place("pumpkinSmall", NUIT, 68, H - 3, 22, { flip: true });
  body += place("lantern", NUIT, 424, H - 3, 46, { flip: true });
  body += place("lanternSmall", NUIT, 390, H - 3, 28);
  return compose(body);
}

// ---------------------------------------------------------------------------
// Jour
// ---------------------------------------------------------------------------

function skyJour(): string {
  // Aplat : en RGB565, un dégradé aussi doux que celui du mur se découpe en bandes roses/vertes.
  // Plus chaud que le #f2e9e1 du mur : la dalle du NSPanel tire vers le bleu.
  return `<rect width="${W}" height="${H}" fill="#ecd8c2"/>`;
}

function fallingLeaves(seed: number, count: number, opacity: number): string {
  const random = rng(seed);
  let body = "";
  for (let i = 0; i < count; i += 1) {
    const shape = LEAF_SHAPES[i % LEAF_SHAPES.length]!;
    const tone = (["leafA", "leafB", "leafC", "leafD"] as const)[i % 4]!;
    const x = 20 + random() * 420;
    const y = 40 + random() * 220;
    body += place(shape, leafTint(JOUR, tone), x, y, 16 + random() * 12, { rot: random() * 360, opacity });
  }
  return body;
}

function groundJour(fromX: number, toX: number, seed: number): string {
  const random = rng(seed);
  let body = "";
  for (let i = 0; i < 12; i += 1) {
    const shape = LEAF_SHAPES[(i + seed) % LEAF_SHAPES.length]!;
    const tone = (["leafA", "leafB", "leafC", "leafD"] as const)[i % 4]!;
    body += place(shape, leafTint(JOUR, tone), fromX + random() * (toX - fromX), H + 4 - random() * 10, 16 + random() * 8, {
      rot: random() * 140 - 70,
      opacity: 0.85,
    });
  }
  return body;
}

/**
 * Jour, version « lisible de loin ». Les textes du jour sont FONCÉS : tout ce qui passe derrière
 * eux reste clair (frondaison, feuilles en vol) ; la couleur franche est réservée aux zones libres :
 * le grand arbre d'automne au centre, les coins bas, le tapis de feuilles sous les libellés.
 */
export function backgroundLight(): string {
  let body = skyJour();
  // Frondaison claire qui descend du haut gauche, derrière météo / température extérieure.
  body += place("branchLeaves", JOUR, 86, 112, 150, { rot: 4, opacity: 0.3 });
  body += fallingLeaves(23, 12, 0.3);
  // Scène centrale : grand arbre d'automne en couleurs pleines, écureuil et citrouille à son pied.
  body += place("treeAutumn", JOUR, 250, 292, 150);
  body += place("squirrel", JOUR, 292, 292, 30, { flip: true });
  body += place("pumpkinSmall", JOUR, 214, 293, 22);
  // Tapis de feuilles le long du bas (sous les libellés, au niveau des barres).
  body += groundJour(0, 470, 3);
  body += groundJour(0, 470, 9);
  // Coins bas, grands : cèpes et gland à gauche, citrouilles à droite.
  body += place("cepes", JOUR, 30, H - 2, 44);
  body += place("acorn", JOUR, 66, H - 2, 18, { rot: -14 });
  body += place("pumpkin", JOUR, 424, H - 2, 44);
  body += place("pumpkinSmall", JOUR, 388, H - 1, 24, { flip: true });
  return compose(body);
}

// ---------------------------------------------------------------------------
// Écran de démarrage (textes de version à gauche, journal à droite : tout reste sombre)
// ---------------------------------------------------------------------------

export function backgroundSplash(): string {
  let body = skyNuit();
  body += stars(11, 110, 300, (x, y) => Math.hypot(x - 360, y - 70) < 46);
  body += `<circle cx="360" cy="70" r="70" fill="url(#halo)"/>`;
  body += place("moon", NUIT, 360, 112, 84, { opacity: 0.55 });
  body += place("witch", flat(NUIT, "#0b0610"), 330, 70, 30, { rot: -6, opacity: 0.7 });
  body += place("branchBare", flat(NUIT, "#0d0812"), 400, 40, 90, { rot: 186, opacity: 0.8 });
  body += place("treeBare", flat(NUIT, "#0d0812"), 30, H + 6, 320, { opacity: 0.6 });
  body += mistNuit();
  body += place("lantern", NUIT, 410, H + 1, 40, { opacity: 0.75 });
  body += place("lanternSmall", NUIT, 372, H + 1, 26, { opacity: 0.7 });
  return compose(body);
}

// ---------------------------------------------------------------------------
// Tuiles des pages boutons (calques transparents, composités sur chaque fond)
// ---------------------------------------------------------------------------

function tiles(fill: string, fillOpacity: number, stroke: string | null, watermark: string | null): string {
  let body = "";
  TILES.forEach(([x, y], i) => {
    body += `<clipPath id="c${i}"><rect x="${x}" y="${y}" width="${TILE}" height="${TILE}" rx="${TILE_R}"/></clipPath>`;
    body += `<rect x="${x}" y="${y}" width="${TILE}" height="${TILE}" rx="${TILE_R}" fill="${fill}" fill-opacity="${fillOpacity}"/>`;
    if (watermark) {
      // Filigrane de feuille dans le coin bas droit de la tuile (comme les boutons du mur).
      const shape = LEAF_SHAPES[i % LEAF_SHAPES.length]!;
      body += `<g clip-path="url(#c${i})">${place(shape, flat(JOUR, watermark), x + TILE - 12, y + TILE + 10, 46, { rot: -28 + i * 9, opacity: 0.16 })}</g>`;
    }
    if (stroke) {
      body += `<rect x="${x + 0.5}" y="${y + 0.5}" width="${TILE - 1}" height="${TILE - 1}" rx="${TILE_R}" fill="none" stroke="${stroke}" stroke-opacity="0.22"/>`;
    }
  });
  return compose(body);
}

/** Tuile ALLUMÉE (partagée jour/nuit) : l'ambre du signal « allumé », texte sombre. */
export const tileActive = (): string => tiles("#fbbd63", 1, "#4a2400", "#4a2400");
/** Tuile ÉTEINTE, nuit : surface prune du mur, texte clair. */
export const tileInactiveDark = (): string => tiles("#342646", 0.82, "#cfc2de", "#cfc2de");
/** Tuile ÉTEINTE, jour : brun écorce (le texte des tuiles éteintes est BLANC, codé en dur). */
export const tileInactiveLight = (): string => tiles("#6e4a39", 0.94, "#33241d", "#fbf6f0");

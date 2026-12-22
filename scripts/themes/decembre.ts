/**
 * decembre.ts : le thème « Marché de Noël » du mur, transposé au NSPanel EU (480×320, 450 utiles).
 *
 * Contrairement à octobre et novembre, le chalet n'est pas dessiné ici : il est découpé dans une
 * illustration GÉNÉRÉE par une IA (OpenAI), une de jour et une de nuit, `scripts/art/
 * decembre-{jour,nuit}.jpg`, et posé dans le SVG par `<image>` + masque (pas de recadrage par
 * viewBox : resvg panique, geom.rs:27). Le décor :
 *   • au centre de l'accueil, LE chalet à l'étoile de paille, illuminé la nuit ;
 *   • dans les coins bas, un sapin enneigé ;
 *   • au pied, une bande de neige ; en haut, un fil d'ampoules (nuit) ou une guirlande de
 *     sapin (jour), PÂLE : l'état et la météo passent devant.
 *
 * Contraintes d'écran (cf. `novembre.ts`) : tous les textes découpent leur fond dans l'image
 * ⇒ décor franc seulement dans les coins BAS (x < 47 et x > 408, hors des libellés des boutons
 * physiques x 47-167 et 288-408) et au centre de l'accueil (x 162-312, y 190-318) ; ailleurs, le
 * ciel UNI de l'illustration (#f5eddc le jour, #091749 la nuit), d'où le raccord sans couture
 * avec le ciel des morceaux découpés.
 *
 * 🔑 PALETTE DE TEXTE = CELLE D'OCTOBRE ET DE NOVEMBRE, à l'identique (`TEXT` ci-dessous) : elle
 * est compilée dans le firmware, le TFT se téléverse depuis une URL. Le passage novembre →
 * décembre n'est donc qu'un téléversement de TFT, automatisable au 1er décembre.
 * ⛔ L'ambre « allumé » est réservé à la tuile active. Seule exception : les lumières et les étoiles
 * de paille du chalet.
 */
import { readFileSync } from "node:fs";
import { join, dirname } from "node:path";
import { fileURLToPath } from "node:url";
import { compose, rng, rgb565, H, W } from "../lib.ts";

/** Couleurs de texte poussées par l'ESPHome, IDENTIQUES à octobre et novembre (cf. en-tête). */
export const TEXT = {
  dark: { main: "#efe7f3", secondary: "#b9abc6", navigation: "#9b8ca9", unsupported: "#4e4060" },
  light: { main: "#33241d", secondary: "#5a463c", navigation: "#6a5548", unsupported: "#bcaa9b" },
} as const;

export const textRgb565 = {
  dark: Object.fromEntries(Object.entries(TEXT.dark).map(([k, v]) => [k, rgb565(v)])),
  light: Object.fromEntries(Object.entries(TEXT.light).map(([k, v]) => [k, rgb565(v)])),
};

type Moment = "jour" | "nuit";

/** Les ciels de l'illustration, relevés dans l'image. */
const SKY: Record<Moment, string> = { jour: "#f5eddc", nuit: "#091749" };

// ---------------------------------------------------------------------------
// Les images sources et leurs morceaux
// ---------------------------------------------------------------------------

const ART = join(dirname(fileURLToPath(import.meta.url)), "..", "art");
/** Taille des JPEG (768 × 1152, réduits de l'image générée 1024 × 1536). */
const IMG = { w: 768, h: 1152 } as const;
/** Les coordonnées des morceaux sont relevées dans l'image GÉNÉRÉE (1024 × 1536) : facteur 0,75. */
const SRC_TO_IMG = IMG.w / 1024;

const dataUri = (m: Moment): string =>
  `data:image/jpeg;base64,${readFileSync(join(ART, `decembre-${m}.jpg`)).toString("base64")}`;

/**
 * Le chalet à l'étoile de paille, en pixels de l'image générée : son CONTOUR (toit relevé sur
 * une grille de 50 px, quelques pixels au-dessus de la neige du toit). Un
 * rectangle embarquait les maisons de l'arrière-plan ; le contour les laisse dehors.
 */
const CHALET: Record<Moment, readonly (readonly [number, number])[]> = {
  jour: [[95, 1062], [330, 1000], [565, 1155], [565, 1450], [95, 1450]],
  nuit: [[110, 1090], [340, 1012], [592, 1186], [592, 1470], [110, 1470]],
};

let clipId = 0;

/**
 * Pose le morceau de l'image du moment délimité par le polygone `shape` (pixels de l'image
 * générée), mis à l'échelle pour faire `w` de large, son coin haut-gauche en (x, y). Bords gauche
 * et droit fondus dans le ciel (masque en dégradé).
 */
function piece(m: Moment, shape: readonly (readonly [number, number])[], x: number, y: number, w: number, fade = 0.16): string {
  const xs = shape.map(([px]) => px);
  const ys = shape.map(([, py]) => py);
  const sx0 = Math.min(...xs) * SRC_TO_IMG;
  const sy0 = Math.min(...ys) * SRC_TO_IMG;
  const sw = (Math.max(...xs) - Math.min(...xs)) * SRC_TO_IMG;
  const sh = (Math.max(...ys) - Math.min(...ys)) * SRC_TO_IMG;
  const s = w / sw;
  const h = sh * s;
  const pts = shape.map(([px, py]) => `${(x + (px * SRC_TO_IMG - sx0) * s).toFixed(1)},${(y + (py * SRC_TO_IMG - sy0) * s).toFixed(1)}`).join(" ");
  const id = `p${(clipId += 1)}`;
  return (
    `<defs>` +
    `<linearGradient id="g${id}" gradientUnits="userSpaceOnUse" x1="${x}" y1="0" x2="${x + w}" y2="0">` +
    `<stop offset="0" stop-color="#fff" stop-opacity="0"/><stop offset="${fade}" stop-color="#fff" stop-opacity="1"/>` +
    `<stop offset="${1 - fade}" stop-color="#fff" stop-opacity="1"/><stop offset="1" stop-color="#fff" stop-opacity="0"/></linearGradient>` +
    `<mask id="m${id}" maskUnits="userSpaceOnUse" x="0" y="0" width="${W}" height="${H}"><polygon points="${pts}" fill="url(#g${id})"/></mask>` +
    `</defs>` +
    `<g mask="url(#m${id})">` +
    `<image href="${dataUri(m)}" x="${(x - sx0 * s).toFixed(2)}" y="${(y - sy0 * s).toFixed(2)}" width="${(IMG.w * s).toFixed(2)}" height="${(IMG.h * s).toFixed(2)}" preserveAspectRatio="none"/>` +
    `</g>` +
    `<!-- ${h.toFixed(1)} -->`
  );
}

/** Hauteur rendue d'un contour posé en largeur `w`. */
function heightOf(shape: readonly (readonly [number, number])[], w: number): number {
  const xs = shape.map(([px]) => px);
  const ys = shape.map(([, py]) => py);
  return ((Math.max(...ys) - Math.min(...ys)) / (Math.max(...xs) - Math.min(...xs))) * w;
}

// ---------------------------------------------------------------------------
// Les éléments dessinés (pâles)
// ---------------------------------------------------------------------------

/** Quelques flocons, partout mais très pâles (les textes passent devant). */
function snow(m: Moment, seed: number, count: number): string {
  const random = rng(seed);
  const fill = m === "nuit" ? "#e9edff" : "#9aa8c4";
  let body = `<g fill="${fill}">`;
  for (let i = 0; i < count; i += 1) {
    const x = random() * 450;
    const y = 30 + random() * 250;
    body += `<circle cx="${x.toFixed(1)}" cy="${y.toFixed(1)}" r="${(0.8 + random() * 1.2).toFixed(1)}" opacity="${(0.12 + random() * 0.2).toFixed(2)}"/>`;
  }
  return `${body}</g>`;
}

/** Le haut de l'écran : fil d'ampoules crème (nuit) ou guirlande de sapin à baies (jour), pâle. */
function topString(m: Moment): string {
  if (m === "nuit") {
    let body = `<path d="M0 5Q112 22 225 10T450 6" stroke="#46578f" stroke-width="1.2" fill="none" opacity=".5"/>`;
    [[30, 11], [85, 16], [140, 17], [195, 13], [250, 9], [305, 8], [360, 9], [415, 8]].forEach(([x, y]) => {
      body += `<circle cx="${x}" cy="${y! + 4}" r="5" fill="#ffd88a" opacity=".12"/><circle cx="${x}" cy="${y! + 4}" r="2.2" fill="#fff1c9" opacity=".4"/>`;
    });
    return body;
  }
  let body = `<path d="M0 6Q112 24 225 12T450 7" stroke="#2f5d3a" stroke-width="4.5" fill="none" stroke-linecap="round" opacity=".22"/>`;
  [[55, 14], [160, 17], [270, 10], [380, 8]].forEach(([x, y]) => {
    body += `<circle cx="${x}" cy="${y}" r="2.6" fill="#b8322b" opacity=".35"/>`;
  });
  return body;
}

/** La neige au pied, sous les libellés des boutons physiques : claire le jour, bleu sourd la nuit. */
function ground(m: Moment): string {
  const fill = m === "nuit" ? "#1f2f6a" : "#fbfaf6";
  const edge = m === "nuit" ? "#2a3c7c" : "#e6e9f0";
  return (
    `<path d="M0 ${H - 16}Q60 ${H - 22} 120 ${H - 17}T240 ${H - 16}T360 ${H - 18}T480 ${H - 16}V${H}H0Z" fill="${fill}"/>` +
    `<path d="M0 ${H - 16}Q60 ${H - 22} 120 ${H - 17}T240 ${H - 16}T360 ${H - 18}T480 ${H - 16}" stroke="${edge}" stroke-width="1.5" fill="none"/>`
  );
}

/** Le chalet au centre de l'accueil, pied posé sur la neige. */
function chalet(m: Moment, cx = 237, w = 150): string {
  const h = heightOf(CHALET[m], w);
  return piece(m, CHALET[m], cx - w / 2, H - 6 - h, w);
}

/**
 * Un sapin enneigé, dessiné (pas découpé : un morceau d'image embarquait le chalet derrière),
 * dans le style papier découpé de l'illustration. Pied en (x, y), haut `h`.
 */
function fir(m: Moment, x: number, y: number, h: number): string {
  const green = m === "nuit" ? "#173a26" : "#2f5d3a";
  const snowCap = m === "nuit" ? "#d9e1f2" : "#ffffff";
  const w = h * 0.62;
  const tiers = [0, 0.3, 0.56];
  let body = `<rect x="${(x - w * 0.07).toFixed(1)}" y="${(y - h * 0.12).toFixed(1)}" width="${(w * 0.14).toFixed(1)}" height="${(h * 0.12).toFixed(1)}" fill="#5a3a22"/>`;
  tiers.forEach((t, i) => {
    const top = y - h + t * h;
    const half = (w / 2) * (0.62 + i * 0.19);
    const base = top + h * 0.44;
    body += `<polygon points="${x},${top.toFixed(1)} ${(x + half).toFixed(1)},${base.toFixed(1)} ${(x - half).toFixed(1)},${base.toFixed(1)}" fill="${green}"/>`;
    body +=
      `<path d="M${(x - half * 0.55).toFixed(1)} ${(top + h * 0.26).toFixed(1)}L${x} ${(top + h * 0.02).toFixed(1)}L${(x + half * 0.55).toFixed(1)} ${(top + h * 0.26).toFixed(1)}` +
      `Q${(x + half * 0.2).toFixed(1)} ${(top + h * 0.2).toFixed(1)} ${x} ${(top + h * 0.27).toFixed(1)}Q${(x - half * 0.2).toFixed(1)} ${(top + h * 0.2).toFixed(1)} ${(x - half * 0.55).toFixed(1)} ${(top + h * 0.26).toFixed(1)}Z" fill="${snowCap}"/>`;
    body += `<path d="M${(x - half).toFixed(1)} ${base.toFixed(1)}Q${x} ${(base - h * 0.06).toFixed(1)} ${(x + half).toFixed(1)} ${base.toFixed(1)}" stroke="${snowCap}" stroke-width="${(h * 0.035).toFixed(1)}" fill="none" stroke-linecap="round"/>`;
  });
  return body;
}

/** Un sapin dans chaque coin bas, hors des libellés des boutons physiques. */
function firs(m: Moment): string {
  return fir(m, 22, H - 8, 64) + fir(m, 428, H - 8, 60);
}

function background(m: Moment): string {
  let body = `<rect width="${W}" height="${H}" fill="${SKY[m]}"/>`;
  body += snow(m, m === "nuit" ? 12 : 21, 70);
  body += topString(m);
  body += ground(m);
  body += chalet(m);
  body += firs(m);
  return compose(body);
}

export const backgroundDark = (): string => background("nuit");
export const backgroundLight = (): string => background("jour");

/** Écran de démarrage (textes de version à gauche, journal à droite : tout reste sombre). */
export function backgroundSplash(): string {
  let body = `<rect width="${W}" height="${H}" fill="${SKY.nuit}"/>`;
  body += snow("nuit", 31, 90);
  body += ground("nuit");
  body += `<g opacity=".8">${chalet("nuit", 360, 150)}</g>`;
  return compose(body);
}

// ---------------------------------------------------------------------------
// Tuiles des pages boutons (calques transparents, composités sur chaque fond)
// ---------------------------------------------------------------------------

/** Calque pleine page : `render-theme.ts` n'en garde que la première tuile (cf. `octobre.ts`). */
const TILES: readonly (readonly [number, number])[] = [
  [17, 45], [124, 45], [231, 45], [338, 45],
  [17, 176], [124, 176], [231, 176], [338, 176],
];
const TILE = 100;
const TILE_R = 18;

/** Le flocon en filigrane des boutons du mur, en 24 × 24 (centre 12, 12). */
const FLAKE_ARM = "M12 2v20M9.4 3.4 12 6l2.6-2.6M9.4 20.6 12 18l2.6 2.6";

function tiles(fill: string, fillOpacity: number, stroke: string | null, watermark: string | null): string {
  let body = "";
  TILES.forEach(([x, y], i) => {
    body += `<clipPath id="c${i}"><rect x="${x}" y="${y}" width="${TILE}" height="${TILE}" rx="${TILE_R}"/></clipPath>`;
    body += `<rect x="${x}" y="${y}" width="${TILE}" height="${TILE}" rx="${TILE_R}" fill="${fill}" fill-opacity="${fillOpacity}"/>`;
    if (watermark) {
      const arms = [0, 60, 120].map((r) => `<path d="${FLAKE_ARM}" transform="rotate(${r} 12 12)"/>`).join("");
      body +=
        `<g clip-path="url(#c${i})"><g transform="translate(${x + TILE - 44} ${y + TILE - 42}) rotate(${-12 + i * 6} 22 22) scale(2)" opacity=".2">` +
        `<g fill="none" stroke="${watermark}" stroke-width="1.3" stroke-linecap="round" stroke-linejoin="round">${arms}</g></g></g>`;
    }
    if (stroke) {
      body += `<rect x="${x + 0.5}" y="${y + 0.5}" width="${TILE - 1}" height="${TILE - 1}" rx="${TILE_R}" fill="none" stroke="${stroke}" stroke-opacity="0.22"/>`;
    }
  });
  return compose(body);
}

/** Tuile ALLUMÉE (partagée jour/nuit) : l'ambre du signal « allumé », texte sombre. */
export const tileActive = (): string => tiles("#fbbd63", 1, "#4a2400", "#4a2400");
/** Tuile ÉTEINTE, nuit : la vitre bleu de minuit du mur, texte clair. */
export const tileInactiveDark = (): string => tiles("#1c2b6a", 0.86, "#cfd6f2", "#cfd6f2");
/** Tuile ÉTEINTE, jour : le bois des chalets (le texte des tuiles éteintes est BLANC, codé en dur). */
export const tileInactiveLight = (): string => tiles("#6a4528", 0.94, "#2e1d14", "#fbf6f0");

/**
 * render-theme.ts — rend les images d'un thème dans `themes/<theme>/` :
 *   • `pics/` : les SOURCES attendues par `hmi/dev/pics` de NSPanel Easy (mêmes noms de fichiers),
 *     copiées par-dessus le dépôt amont avant `generate_images.sh` ;
 *   • `palette.json` : couleurs de texte RGB565 à reporter dans les substitutions ESPHome.
 *
 * Usage : node scripts/render-theme.ts [octobre|novembre|decembre]
 */
import { writeFileSync, mkdirSync, readFileSync, readdirSync, rmSync } from "node:fs";
import { join, dirname } from "node:path";
import { fileURLToPath } from "node:url";
import { PNG } from "pngjs";
import { renderPng } from "./lib.ts";
import * as octobre from "./themes/octobre.ts";
import * as novembre from "./themes/novembre.ts";
import * as decembre from "./themes/decembre.ts";

const THEMES = { octobre, novembre, decembre } as const;
const name = (process.argv[2] ?? "octobre") as keyof typeof THEMES;
const theme = THEMES[name];
if (!theme) throw new Error(`thème inconnu : ${name}`);

const root = join(dirname(fileURLToPath(import.meta.url)), "..", "themes", name);
const src = join(root, "pics");
mkdirSync(src, { recursive: true });
// Aucun reste d'un rendu précédent : `build.sh` s'arrête sur une source que l'amont ne connaît plus.
// (Fichier par fichier : un explorateur Windows ouvert sur le dossier bloque sa suppression.)
// `palette.json`, réécrit en dernier, dit à `build.sh` que le rendu est complet.
rmSync(join(root, "palette.json"), { force: true });
for (const file of readdirSync(src, { recursive: true }) as string[]) {
  if (file.endsWith(".png")) rmSync(join(src, file));
}

renderPng(theme.backgroundDark(), join(src, "background", "background_dark_landscape.png"));
renderPng(theme.backgroundLight(), join(src, "background", "background_light_landscape.png"), { dither: false });
renderPng(theme.backgroundSplash(), join(src, "background", "background_splash_landscape.png"));

// Tuiles des pages boutons, au format amont depuis v2026.11.19 : UNE source 100 × 100 par état
// (`buttons_pages/button_{dark,light}_{on,off}.png`), que `generate_images.sh` pose aux 8 positions
// sur le fond nuit (slots 46/47) ou jour (79/80). On découpe la 1re tuile (17,45) des calques pleine
// page des thèmes. Rendu pleine page PUIS découpe des pixels : un recadrage par `viewBox` fait
// paniquer resvg (geom.rs).
const tiles = join(src, "buttons_pages");
const tmp = join(root, ".tile-tmp.png");
mkdirSync(tiles, { recursive: true });
function firstTile(svg: string, file: string): void {
  renderPng(svg, tmp, { keepAlpha: true });
  const page = PNG.sync.read(readFileSync(tmp));
  const tile = new PNG({ width: 100, height: 100 });
  PNG.bitblt(page, tile, 17, 45, 100, 100, 0, 0);
  writeFileSync(join(tiles, file), PNG.sync.write(tile));
}
firstTile(theme.tileActive(), "button_dark_on.png");
firstTile(theme.tileActive(), "button_light_on.png");
firstTile(theme.tileInactiveDark(), "button_dark_off.png");
firstTile(theme.tileInactiveLight(), "button_light_off.png");
rmSync(tmp, { force: true });

writeFileSync(join(root, "palette.json"), JSON.stringify({ text: theme.TEXT, rgb565: theme.textRgb565 }, null, 2) + "\n");
console.log(`thème ${name} rendu dans ${root}`);

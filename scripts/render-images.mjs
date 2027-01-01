/** Draw every product picture into images/. Run after editing data/catalog.mjs or lib/art.mjs. */
import { writeFileSync } from "node:fs";
import { join } from "node:path";
import { COLORS, products } from "../data/catalog.mjs";
import { renderImage } from "../lib/art.mjs";

const out = join(import.meta.dirname, "..", "images");
let count = 0;
for (const { slug, art, colors } of products) {
	for (const color of colors) {
		for (const view of ["main", "detail"]) {
			writeFileSync(join(out, `${slug}-${color}-${view}.webp`), await renderImage(art, COLORS[color][1], view, 1600));
			count += 1;
		}
	}
}
console.log(`Rendered ${count} pictures.`);

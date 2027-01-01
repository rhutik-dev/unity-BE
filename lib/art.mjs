/**
 * Original product illustrations, drawn as SVG and rendered to WebP on request.
 * Every shape is tinted from the variant's colour, so new colours need no new files.
 */
import sharp from "sharp";

const clamp = (n) => Math.max(0, Math.min(255, Math.round(n)));

/** Mix towards white (k > 0) or black (k < 0). */
export function tone(hex, k) {
	const n = parseInt(hex.slice(1), 16);
	const target = k > 0 ? 255 : 0;
	const mix = (c) => clamp(c + (target - c) * Math.abs(k));
	const channels = [mix(n >> 16), mix((n >> 8) & 255), mix(n & 255)];
	return `#${channels.map((c) => c.toString(16).padStart(2, "0")).join("")}`;
}

const line = (d, color, width = 4, extra = "") =>
	`<path d="${d}" fill="none" stroke="${color}" stroke-width="${width}" stroke-linecap="round" stroke-linejoin="round" ${extra}/>`;
const fill = (d, color = "url(#body)", extra = "") => `<path d="${d}" fill="${color}" ${extra}/>`;

const TORSO =
	"M300 205 L195 250 Q165 262 155 295 L118 440 L205 468 L232 385 L232 620 Q232 640 252 640 L548 640 Q568 640 568 620 L568 385 L595 468 L682 440 L645 295 Q635 262 605 250 L500 205 Q400 275 300 205 Z";
const LONG =
	"M300 200 L205 240 Q170 255 160 300 L112 590 Q110 604 124 607 L178 616 Q190 618 193 605 L236 410 L236 630 Q236 645 252 645 L548 645 Q564 645 564 630 L564 410 L607 605 Q610 618 622 616 L676 607 Q690 604 688 590 L640 300 Q630 255 595 240 L500 200 Q400 265 300 200 Z";

const shoe = (d, l, lugs) => `
	${fill("M150 505 Q140 420 168 365 Q215 395 262 352 Q300 318 322 330 Q400 425 520 448 Q640 462 655 535 L655 560 L150 560 Z")}
	${fill("M150 505 Q140 420 168 365 Q190 378 214 376 Q222 470 210 560 L150 560 Z", d)}
	${fill("M520 448 Q640 462 655 535 L655 560 L500 560 Q482 490 520 448 Z", d, 'opacity=".55"')}
	${line("M318 372 L286 404 M350 403 L318 436 M386 428 L356 464", "#fff", 9)}
	${line("M262 352 Q300 440 268 556", l, 4, 'opacity=".7"')}
	<path d="M138 552 L664 552 Q680 590 645 606 L165 606 Q132 600 138 552 Z" fill="#F7F4EE"/>
	${line("M146 582 L664 582", "#D8D2C6", 4)}
	${lugs ? Array.from({ length: 13 }, (_, i) => `<rect x="${166 + i * 37}" y="602" width="24" height="15" rx="4" fill="#3A3A3C"/>`).join("") : ""}`;

/** Each entry: (base, dark, light) => svg markup in an 800x800 box. */
const ART = {
	tee: (c, d, l) => `${fill(TORSO)}${line("M300 205 Q400 275 500 205", d, 12)}${line("M232 385 L240 330 M568 385 L560 330", d, 4, 'opacity=".6"')}${line("M240 618 L560 618", d, 3, 'stroke-dasharray="8 7" opacity=".6"')}`,
	sweatshirt: (c, d, l) => `${fill(LONG)}${line("M300 203 Q400 268 500 203", d, 20)}${fill("M236 608 L564 608 L564 630 Q564 645 548 645 L252 645 Q236 645 236 630 Z", d)}${fill("M116 566 L112 590 Q110 604 124 607 L178 616 Q190 618 193 605 L198 582 Z", d)}${fill("M684 566 L688 590 Q690 604 676 607 L622 616 Q610 618 607 605 L602 582 Z", d)}${line("M236 410 L246 330 M564 410 L554 330", d, 4, 'opacity=".6"')}`,
	hoodie: (c, d, l) => `${fill(LONG)}${fill("M288 212 Q300 130 400 128 Q500 130 512 212 Q480 285 400 300 Q320 285 288 212 Z", d)}${fill("M330 212 Q340 165 400 163 Q460 165 470 212 Q445 262 400 270 Q355 262 330 212 Z", tone(c, -0.5))}${line("M372 288 L368 380 M428 288 L432 372", l, 7)}${fill("M300 480 L500 480 L530 585 L270 585 Z", d, 'opacity=".55"')}${line("M300 480 L270 585 M500 480 L530 585", d, 5)}${fill("M236 612 L564 612 L564 630 Q564 645 548 645 L252 645 Q236 645 236 630 Z", d)}${line("M236 410 L246 330 M564 410 L554 330", d, 4, 'opacity=".6"')}`,
	jacket: (c, d, l) => `${fill(LONG)}${fill("M300 200 L345 175 L400 250 L455 175 L500 200 L460 300 L400 250 L340 300 Z", d)}${line("M400 250 L400 645", d, 7)}${[[262, 345], [448, 345], [262, 490], [448, 490]].map(([x, y]) => `<rect x="${x}" y="${y}" width="92" height="98" rx="8" fill="${l}" opacity=".35"/><path d="M${x} ${y} h92 v24 l-46 14 l-46 -14 Z" fill="${d}"/><circle cx="${x + 46}" cy="${y + 26}" r="5" fill="#E8D9A8"/>`).join("")}${line("M236 410 L246 330 M564 410 L554 330", d, 4, 'opacity=".6"')}`,
	trousers: (c, d, l) => `${fill("M270 160 L530 160 L572 640 Q573 652 560 652 L462 652 Q450 652 448 640 L402 330 L352 640 Q350 652 338 652 L240 652 Q227 652 228 640 Z")}${fill("M270 160 L530 160 L534 200 L266 200 Z", d)}${line("M400 200 L402 330", d, 5)}${line("M290 205 Q288 255 262 268 M510 205 Q512 255 538 268", d, 5)}${line("M385 192 L372 262 M415 192 L424 250", l, 6)}${line("M300 290 L286 640 M500 290 L514 640", d, 3, 'opacity=".45"')}`,
	sneaker: (c, d, l) => shoe(d, l, false),
	runner: (c, d, l) => `${shoe(d, l, true)}${line("M300 540 Q400 470 510 540", l, 12, 'opacity=".8"')}${line("M330 545 Q410 500 480 545", "#fff", 7, 'opacity=".7"')}`,
	tote: (c, d, l) => `${line("M310 330 Q310 150 400 150 Q490 150 490 330", d, 20)}${fill("M215 310 L585 310 L612 640 Q613 655 598 655 L202 655 Q187 655 188 640 Z")}${fill("M215 310 L585 310 L588 345 L212 345 Z", d, 'opacity=".6"')}<text x="400" y="520" text-anchor="middle" font-family="Helvetica,Arial,sans-serif" font-weight="700" font-size="58" letter-spacing="3" fill="${d}">unity</text>${line("M310 318 L310 380 M490 318 L490 380", d, 20)}`,
	backpack: (c, d, l) => `${line("M345 190 Q345 130 400 130 Q455 130 455 190", d, 16)}${fill("M225 330 Q225 175 400 175 Q575 175 575 330 L590 610 Q590 660 540 660 L260 660 Q210 660 210 610 Z")}${fill("M178 420 Q178 400 200 400 L220 400 L212 600 L196 600 Q172 600 174 575 Z", d)}${fill("M622 420 Q622 400 600 400 L580 400 L588 600 L604 600 Q628 600 626 575 Z", d)}${line("M262 330 Q275 225 400 222 Q525 225 538 330", d, 7)}<rect x="262" y="420" width="276" height="190" rx="28" fill="${d}" opacity=".55"/>${line("M285 465 L515 465", l, 6)}<rect x="505" y="462" width="12" height="42" rx="6" fill="#E8D9A8"/><rect x="355" y="330" width="90" height="46" rx="6" fill="#F4EFE4"/><text x="400" y="361" text-anchor="middle" font-family="Helvetica,Arial,sans-serif" font-weight="700" font-size="24" fill="#2B2D33">unity</text>`,
	beanie: (c, d, l) => `<circle cx="400" cy="205" r="52" fill="${l}"/>${fill("M210 510 Q200 225 400 225 Q600 225 590 510 Z")}${[280, 325, 370, 430, 475, 520].map((x) => line(`M${400 + (x - 400) * 0.35} 240 Q${x} 330 ${400 + (x - 400) * 1.18} 505`, d, 5, 'opacity=".55"')).join("")}<rect x="190" y="490" width="420" height="120" rx="34" fill="${d}"/>${Array.from({ length: 11 }, (_, i) => line(`M${225 + i * 35} 508 L${225 + i * 35} 592`, c, 6, 'opacity=".7"')).join("")}`,
	cap: (c, d, l) => `${fill("M215 470 Q215 255 400 250 Q560 250 580 470 Z")}${fill("M395 470 Q560 440 690 520 Q712 540 680 545 Q540 515 400 530 Q250 530 215 500 L215 470 Z", d)}${line("M400 250 Q350 350 352 470 M400 250 Q490 340 488 462", d, 4, 'opacity=".7"')}<circle cx="402" cy="248" r="13" fill="${d}"/><circle cx="300" cy="345" r="6" fill="${d}"/><text x="421" y="410" text-anchor="middle" font-family="Helvetica,Arial,sans-serif" font-weight="700" font-size="40" fill="${l}">U</text>`,
	glasses: (c, d, l) => `${line("M182 390 Q140 380 128 420 M618 390 Q660 380 672 420", d, 16)}<circle cx="278" cy="420" r="104" fill="#4B5A5C" opacity=".88"/><circle cx="522" cy="420" r="104" fill="#4B5A5C" opacity=".88"/>${fill("M210 440 L300 335 L340 350 L235 485 Z", "#fff", 'opacity=".16"')}${fill("M454 440 L544 335 L584 350 L479 485 Z", "#fff", 'opacity=".16"')}<circle cx="278" cy="420" r="104" fill="none" stroke="url(#body)" stroke-width="22"/><circle cx="522" cy="420" r="104" fill="none" stroke="url(#body)" stroke-width="22"/>${line("M376 395 Q400 368 424 395", c, 18)}`,
	watch: (c, d, l) => `${fill("M335 120 L465 120 L480 290 L320 290 Z")}${fill("M320 510 L480 510 L465 690 L335 690 Z")}${line("M350 135 L340 275 M450 135 L460 275 M340 525 L350 675 M460 525 L450 675", d, 3, 'stroke-dasharray="9 7"')}${[590, 620, 650].map((y) => `<circle cx="400" cy="${y}" r="6" fill="${d}"/>`).join("")}<rect x="535" y="382" width="28" height="36" rx="7" fill="#9EA2A6"/><circle cx="400" cy="400" r="142" fill="url(#steel)"/><circle cx="400" cy="400" r="118" fill="#F6F2E8"/>${Array.from({ length: 12 }, (_, i) => `<rect x="397" y="294" width="6" height="${i % 3 ? 14 : 24}" fill="#2B2D33" transform="rotate(${i * 30} 400 400)"/>`).join("")}${line("M400 400 L352 350", "#2B2D33", 10)}${line("M400 400 L462 340", "#2B2D33", 7)}${line("M400 425 L400 312", "#C4532F", 3)}<circle cx="400" cy="400" r="9" fill="#2B2D33"/>`,
	mug: (c, d, l) => `<path d="M545 335 Q665 325 660 425 Q655 530 535 520" fill="none" stroke="${d}" stroke-width="34" stroke-linecap="round"/>${fill("M225 270 L555 270 L540 585 Q537 630 490 630 L290 630 Q243 630 240 585 Z")}<ellipse cx="390" cy="270" rx="165" ry="34" fill="${l}"/><ellipse cx="390" cy="274" rx="145" ry="25" fill="#4A2F22"/>${fill("M235 480 L545 480 L540 585 Q537 630 490 630 L290 630 Q243 630 240 585 Z", d, 'opacity=".45"')}${line("M345 215 Q325 185 345 155 M400 205 Q380 170 400 135 M452 215 Q432 185 452 155", "#fff", 9, 'opacity=".75"')}`,
	bottle: (c, d, l) => `<rect x="345" y="120" width="110" height="88" rx="16" fill="#3A3C40"/>${line("M365 140 L365 190 M390 140 L390 190 M415 140 L415 190 M437 140 L437 190", "#5A5D63", 5)}<rect x="352" y="205" width="96" height="26" fill="url(#steel)"/>${fill("M352 230 L448 230 Q505 255 505 320 L505 640 Q505 675 470 675 L330 675 Q295 675 295 640 L295 320 Q295 255 352 230 Z")}${fill("M322 320 Q322 280 345 265 L345 640 L322 640 Z", "#fff", 'opacity=".22"')}<text x="0" y="0" transform="translate(425 560) rotate(-90)" font-family="Helvetica,Arial,sans-serif" font-weight="700" font-size="54" letter-spacing="3" fill="${l}">unity</text>`,
	lamp: (c, d, l) => `<path d="M300 385 L545 385 L640 655 L205 655 Z" fill="#FFE9A8" opacity=".38"/><ellipse cx="400" cy="650" rx="135" ry="26" fill="${d}"/><ellipse cx="400" cy="641" rx="135" ry="24" fill="${c}"/>${line("M400 640 L400 300", d, 16)}${fill("M345 205 L500 205 L555 385 L290 385 Z")}<ellipse cx="422" cy="385" rx="133" ry="20" fill="#FFF3CC"/><rect x="390" y="172" width="64" height="38" rx="12" fill="${d}"/>${fill("M365 220 L395 220 L360 372 L318 372 Z", "#fff", 'opacity=".22"')}`,
	candle: (c, d, l) => `${fill("M400 165 Q442 225 425 262 Q400 292 375 262 Q358 225 400 165 Z", "#F2A33A")}${fill("M400 210 Q420 240 411 260 Q400 272 389 260 Q380 240 400 210 Z", "#FFE7A3")}${line("M400 262 L400 325", "#3A3A3C", 6)}<rect x="255" y="290" width="290" height="360" rx="30" fill="#fff" opacity=".4"/>${fill("M265 345 L535 345 L535 620 Q535 642 513 642 L287 642 Q265 642 265 620 Z")}<ellipse cx="400" cy="345" rx="135" ry="20" fill="${l}"/><rect x="305" y="430" width="190" height="130" rx="6" fill="#FBF8F1"/><text x="400" y="492" text-anchor="middle" font-family="Helvetica,Arial,sans-serif" font-weight="700" font-size="38" fill="#2B2D33">unity</text><text x="400" y="526" text-anchor="middle" font-family="Helvetica,Arial,sans-serif" font-size="18" letter-spacing="2" fill="#6B6B6B">CEDAR + FIG</text><rect x="255" y="290" width="290" height="360" rx="30" fill="none" stroke="#fff" stroke-width="5" opacity=".8"/>`,
	notebook: (c, d, l) => `<g transform="rotate(-7 400 400)"><rect x="252" y="162" width="322" height="490" rx="12" fill="#F4EFE2"/>${line("M566 180 L566 636 M560 184 L560 632", "#D6CDB8", 2)}<rect x="232" y="150" width="326" height="490" rx="14" fill="url(#body)"/><rect x="232" y="150" width="44" height="490" rx="14" fill="${d}"/><rect x="500" y="150" width="14" height="490" fill="${d}"/><rect x="320" y="245" width="140" height="74" rx="4" fill="#FBF8F1"/><text x="390" y="292" text-anchor="middle" font-family="Helvetica,Arial,sans-serif" font-weight="700" font-size="30" fill="#2B2D33">unity</text><path d="M420 638 L420 690 L432 678 L444 690 L444 638 Z" fill="#C4532F"/></g>`,
	headphones: (c, d, l) => `${line("M222 460 Q205 170 400 165 Q595 170 578 460", d, 40)}${line("M222 440 Q212 190 400 183 Q588 190 578 440", c, 20)}<rect x="196" y="395" width="52" height="60" rx="12" fill="url(#steel)"/><rect x="552" y="395" width="52" height="60" rx="12" fill="url(#steel)"/><rect x="248" y="415" width="62" height="200" rx="30" fill="#3A3A3E"/><rect x="490" y="415" width="62" height="200" rx="30" fill="#3A3A3E"/><rect x="172" y="425" width="96" height="180" rx="44" fill="url(#body)"/><rect x="532" y="425" width="96" height="180" rx="44" fill="url(#body)"/>${line("M196 470 L196 560 M604 470 L604 560", l, 7, 'opacity=".7"')}`,
	speaker: (c, d, l) => `${line("M330 190 Q400 120 470 190", d, 18)}<rect x="235" y="180" width="330" height="470" rx="120" fill="url(#body)"/><g fill="${d}" opacity=".55">${Array.from({ length: 13 }, (_, r) => Array.from({ length: 11 }, (_, k) => `<circle cx="${275 + k * 25}" cy="${300 + r * 24}" r="5"/>`).join("")).join("")}</g><ellipse cx="400" cy="226" rx="105" ry="26" fill="${d}"/>${line("M365 226 L385 226 M415 226 L435 226 M425 216 L425 236", "#fff", 5)}<rect x="355" y="575" width="90" height="38" rx="6" fill="#FBF8F1"/><text x="400" y="602" text-anchor="middle" font-family="Helvetica,Arial,sans-serif" font-weight="700" font-size="24" fill="#2B2D33">unity</text>`,
};

export function renderSvg(art, color, view = "main") {
	const draw = ART[art];
	if (!draw) return null;
	const dark = tone(color, -0.22);
	const light = tone(color, 0.35);
	const box = view === "detail" ? "190 190 420 420" : "0 0 800 800";
	const [top, bottom] = view === "detail" ? ["#E6E1D7", "#D9D3C7"] : ["#F4F1EB", "#E9E4DB"];
	return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="${box}" width="800" height="800">
<defs>
<linearGradient id="bg" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="${top}"/><stop offset="1" stop-color="${bottom}"/></linearGradient>
<linearGradient id="body" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="${tone(color, 0.14)}"/><stop offset=".55" stop-color="${color}"/><stop offset="1" stop-color="${tone(color, -0.12)}"/></linearGradient>
<linearGradient id="steel" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#E4E6E8"/><stop offset=".5" stop-color="#AEB2B6"/><stop offset="1" stop-color="#D2D5D8"/></linearGradient>
<filter id="blur" x="-50%" y="-200%" width="200%" height="500%"><feGaussianBlur stdDeviation="16"/></filter>
</defs>
<rect width="800" height="800" fill="url(#bg)"/>
<ellipse cx="400" cy="672" rx="235" ry="17" fill="#3B3226" opacity=".26" filter="url(#blur)"/>
${draw(color, dark, light)}
</svg>`;
}

const cache = new Map();

/** Rendered WebP, memoised per variant and size. */
export function renderImage(art, color, view, size) {
	const key = [art, color, view, size].join("|");
	if (!cache.has(key)) {
		const svg = renderSvg(art, color, view);
		if (!svg) return null;
		const density = Math.min(300, 72 * Math.max(1, size / 800));
		const job = sharp(Buffer.from(svg), { density }).resize(size, size).webp({ quality: 86 }).toBuffer();
		job.catch(() => cache.delete(key));
		cache.set(key, job);
	}
	return cache.get(key);
}

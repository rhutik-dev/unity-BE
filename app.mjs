import { existsSync, readFileSync } from "node:fs";
import { join } from "node:path";
import express from "express";
import sharp from "sharp";
import { buildSchema, execute, parse, validate } from "graphql";
import { COLORS, products } from "./data/catalog.mjs";
import { renderImage } from "./lib/art.mjs";
import { assistantHandler } from "./lib/assistant.mjs";
import { verifyToken } from "./lib/auth.mjs";
import { accountMutations, accountQueries } from "./resolvers/account.mjs";
import { catalogQueries } from "./resolvers/catalog.mjs";
import { checkoutMutations, checkoutQueries } from "./resolvers/checkout.mjs";

const schema = buildSchema(readFileSync(join(import.meta.dirname, "schema.graphql"), "utf8"));
const rootValue = {
	shop: { name: "Unity" },
	...catalogQueries,
	...checkoutQueries,
	...accountQueries,
	...checkoutMutations,
	...accountMutations,
};
const IMAGE_SIZES = [32, 64, 72, 128, 256, 512, 1024, 2048];

export const app = express();
app.disable("x-powered-by");

app.use((req, res, next) => {
	res.set("Access-Control-Allow-Origin", process.env.NEXT_PUBLIC_STOREFRONT_URL || "http://localhost:3000");
	res.set("Access-Control-Allow-Headers", "Content-Type, Authorization");
	res.vary("Origin");
	if (req.method === "OPTIONS") return res.sendStatus(204);
	next();
});

app.get("/health", (_req, res) => res.json({ ok: true, products: products.length }));

app.use("/static", express.static(join(import.meta.dirname, "public"), { maxAge: "1h" }));

app.get("/media/:slug/:color/:view/:file", async (req, res) => {
	const { slug, color, view, file } = req.params;
	const product = products.find((p) => p.slug === slug && p.colors.includes(color));
	const wanted = Number(/^(\d+)\.webp$/.exec(file)?.[1]);
	if (!product || !wanted || !["main", "detail"].includes(view)) return res.sendStatus(404);
	const size = IMAGE_SIZES.find((s) => s >= wanted) ?? IMAGE_SIZES.at(-1);
	// Pictures are pre-rendered (pnpm images) because servers often have no fonts for the labels.
	const ready = join(import.meta.dirname, "images", `${slug}-${color}-${view}.webp`);
	const image = existsSync(ready)
		? await sharp(ready).resize(size, size).webp({ quality: 86 }).toBuffer()
		: await renderImage(product.art, COLORS[color][1], view, size);
	if (!image) return res.sendStatus(404);
	res.type("webp").set("Cache-Control", "public, max-age=86400, s-maxage=2592000, stale-while-revalidate=604800").send(image);
});

app.post("/assistant", express.json({ limit: "20kb" }), assistantHandler);

app.post("/graphql/", express.json({ limit: "1mb" }), async (req, res) => {
	const { query, variables, operationName } = req.body ?? {};
	if (typeof query !== "string") return res.status(400).json({ errors: [{ message: "Missing query." }] });

	let document;
	try {
		document = parse(query, { maxTokens: 10_000 });
	} catch (error) {
		return res.status(400).json({ errors: [error] });
	}
	const invalid = validate(schema, document);
	if (invalid.length) return res.status(400).json({ errors: invalid });

	const token = req.get("authorization")?.replace(/^Bearer\s+/i, "");
	const appToken = process.env.SALEOR_APP_TOKEN;
	const contextValue = {
		user: token ? verifyToken(token, "access") : null,
		isApp: Boolean(appToken) && token === appToken,
	};
	const result = await execute({ schema, document, rootValue, contextValue, variableValues: variables, operationName });
	for (const error of result.errors ?? []) console.error("[unity-api]", error.message, error.path?.join("."));
	res.json(result);
});

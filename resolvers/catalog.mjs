import { COLORS, categories, collections, menus, pages, products } from "../data/catalog.mjs";
import { gid, money, taxed } from "../lib/ids.mjs";
import { db } from "../lib/store.mjs";

const publicUrl = () => new URL(process.env.NEXT_PUBLIC_SALEOR_API_URL).origin;
const editorJs = (...texts) =>
	JSON.stringify({
		time: 0,
		blocks: texts.map((text, i) =>
			text.heading
				? { id: `b${i}`, type: "header", data: { text: text.heading, level: 2 } }
				: { id: `b${i}`, type: "paragraph", data: { text } },
		),
		version: "2.24.3",
	});
const slugify = (value) => value.toLowerCase().replace(/\s+/g, "-");
/** The catalogue is English only; the storefront falls back to the base fields. */
const translation = () => null;

// --- pagination -------------------------------------------------------------

const cursorOf = (index) => Buffer.from(`cursor:${index}`).toString("base64");
const indexOf = (cursor) => Number(Buffer.from(cursor, "base64").toString("utf8").split(":")[1]);

export function connection(items, { first, after, last, before } = {}) {
	let start = after ? indexOf(after) + 1 : 0;
	let end = before ? indexOf(before) : items.length;
	if (!Number.isInteger(start) || !Number.isInteger(end)) throw new Error("Invalid cursor");
	if (first != null) end = Math.min(end, start + first);
	if (last != null) start = Math.max(start, end - last);
	const edges = items.slice(start, end).map((node, i) => ({ node, cursor: cursorOf(start + i) }));
	return {
		edges,
		totalCount: items.length,
		pageInfo: {
			hasNextPage: end < items.length,
			hasPreviousPage: start > 0,
			startCursor: edges[0]?.cursor ?? null,
			endCursor: edges.at(-1)?.cursor ?? null,
		},
	};
}

// --- products ---------------------------------------------------------------

function image(product, color, view, size) {
	if (product.image) return `${publicUrl()}${product.image}`;
	return `${publicUrl()}/media/${product.slug}/${color}/${view}/${Math.min(size || 1024, 2048)}.webp`;
}

const media = (product, color, view) => ({
	alt: `${product.name} in ${COLORS[color][0]}${view === "detail" ? ", close-up" : ""}`,
	type: "IMAGE",
	url: ({ size }) => image(product, color, view, size),
});

const COLOR = { slug: "color", name: "Color", inputType: "SWATCH", translation };
const SIZE = { slug: "size", name: "Size", inputType: "DROPDOWN", translation };
const MATERIAL = { slug: "material", name: "Material", inputType: "PLAIN_TEXT", translation };
const BESTSELLER = { slug: "bestseller", name: "Bestseller", inputType: "BOOLEAN", translation };

const value = (name, raw = "") => ({
	name,
	slug: slugify(name),
	value: raw,
	boolean: null,
	dateTime: null,
	file: null,
	translation,
});

export const stockOf = (variant) => Math.max(0, variant.baseStock - (db.sold[variant.id] ?? 0));

function buildVariant(product, source, color, size) {
	const key = [source.slug, color, size].filter(Boolean).join("-");
	const attributes = [
		{ attribute: COLOR, values: [value(COLORS[color][0], COLORS[color][1])] },
		...(size ? [{ attribute: SIZE, values: [value(size)] }] : []),
	];
	const variant = {
		id: gid("ProductVariant", key),
		name: [COLORS[color][0], size].filter(Boolean).join(" / "),
		sku: key.toUpperCase(),
		product,
		price: source.price,
		was: source.was ?? source.price,
		baseStock: source.stock,
		translation,
		media: [media(source, color, "main"), media(source, color, "detail")],
		pricing: { price: taxed(source.price), priceUndiscounted: taxed(source.was ?? source.price) },
		attributes: ({ variantSelection }) => (variantSelection === "NOT_VARIANT_SELECTION" ? [] : attributes),
		quantityAvailable: () => stockOf(variant),
	};
	return variant;
}

function buildProduct(source, index) {
	const attributes = [
		{ __typename: "AssignedPlainTextAttribute", attribute: MATERIAL, value: source.material, translation },
		{ __typename: "AssignedBooleanAttribute", attribute: BESTSELLER, value: Boolean(source.bestseller) },
	];
	const product = {
		source,
		id: gid("Product", source.slug),
		name: source.name,
		slug: source.slug,
		description: editorJs(source.description),
		seoTitle: source.name,
		seoDescription: source.description,
		created: new Date(Date.UTC(2026, 10, 1 + index)).toISOString(),
		translation,
		isAvailable: () => product.variants.some((variant) => stockOf(variant) > 0),
		productType: { slug: source.sizes ? "sized" : "simple" },
		thumbnail: ({ size }) => ({
			url: image(source, source.colors[0], "main", size),
			alt: source.name,
		}),
		media: source.colors.flatMap((color) => [media(source, color, "main"), media(source, color, "detail")]),
		pricing: {
			priceRange: { start: taxed(source.price), stop: taxed(source.price) },
			priceRangeUndiscounted: {
				start: taxed(source.was ?? source.price),
				stop: taxed(source.was ?? source.price),
			},
		},
		assignedAttribute: ({ slug }) => attributes.find((a) => a.attribute.slug === slug) ?? null,
		assignedAttributes: ({ limit }) => attributes.slice(0, limit),
		productVariants: (args) => connection(product.variants, args),
	};
	product.variants = source.colors.flatMap((color) =>
		(source.sizes ?? [null]).map((size) => buildVariant(product, source, color, size)),
	);
	return product;
}

const allProducts = products.map(buildProduct);
const productBySlug = new Map(allProducts.map((product) => [product.slug, product]));
export const variantById = new Map(
	allProducts.flatMap((product) => product.variants).map((variant) => [variant.id, variant]),
);
const variantBySku = new Map([...variantById.values()].map((variant) => [variant.sku, variant]));

// --- filtering and sorting --------------------------------------------------

const inRange = (price, range) =>
	!range || ((range.gte == null || price >= range.gte) && (range.lte == null || price <= range.lte));
const matchesId = (id, filter) =>
	!filter || ((filter.eq == null || filter.eq === id) && (!filter.oneOf || filter.oneOf.includes(id)));

function hasAttribute(product, { slug, values, boolean }) {
	if (boolean != null) return product.assignedAttribute({ slug })?.value === boolean;
	return product.variants.some((variant) =>
		variant
			.attributes({})
			.some((a) => a.attribute.slug === slug && a.values.some((v) => values?.includes(v.slug))),
	);
}

function matchesWhere(product, where) {
	if (!where) return true;
	const { price } = product.source;
	return (
		(!where.ids || where.ids.includes(product.id)) &&
		matchesId(product.category.id, where.category) &&
		(!where.collection ||
			allCollections.some((c) => matchesId(c.id, where.collection) && c.items.includes(product))) &&
		(where.isAvailable == null || where.isAvailable === product.isAvailable()) &&
		(!where.price ||
			(inRange(price, where.price.range) &&
				(where.price.eq == null || Number(where.price.eq) === price) &&
				(!where.price.oneOf || where.price.oneOf.map(Number).includes(price)))) &&
		(where.attributes ?? []).every((attribute) => hasAttribute(product, attribute)) &&
		(where.AND ?? []).every((clause) => matchesWhere(product, clause)) &&
		(!where.OR?.length || where.OR.some((clause) => matchesWhere(product, clause)))
	);
}

function matchesFilter(product, filter) {
	if (!filter) return true;
	return (
		(!filter.ids?.length || filter.ids.includes(product.id)) &&
		(!filter.slugs?.length || filter.slugs.includes(product.slug)) &&
		(!filter.categories?.length || filter.categories.includes(product.category.id)) &&
		(!filter.collections?.length ||
			allCollections.some((c) => filter.collections.includes(c.id) && c.items.includes(product))) &&
		(filter.isAvailable == null || filter.isAvailable === product.isAvailable()) &&
		inRange(product.source.price, filter.price) &&
		(!filter.search || searchScore(product, filter.search) > 0)
	);
}

/** Every word must match somewhere; name matches outrank category and description. */
function searchScore(product, search) {
	const { source, category } = product;
	const fields = [
		[source.name, 10],
		[category.name, 4],
		[`${source.material} ${source.colors.map((c) => COLORS[c][0]).join(" ")}`, 3],
		[source.description, 1],
	];
	let total = 0;
	for (const word of search.toLowerCase().split(/\s+/).filter(Boolean)) {
		const score = fields.reduce((sum, [text, weight]) => sum + (text.toLowerCase().includes(word) ? weight : 0), 0);
		if (!score) return 0;
		total += score;
	}
	return total;
}

const SORTERS = {
	NAME: (a, b) => a.name.localeCompare(b.name),
	PRICE: (a, b) => a.source.price - b.source.price,
	MINIMAL_PRICE: (a, b) => a.source.price - b.source.price,
	RATING: (a, b) => a.source.rating - b.source.rating,
	DATE: (a, b) => a.created.localeCompare(b.created),
};
for (const field of ["CREATED_AT", "PUBLISHED_AT", "PUBLICATION_DATE", "PUBLISHED", "LAST_MODIFIED", "LAST_MODIFIED_AT"]) {
	SORTERS[field] = SORTERS.DATE;
}

function listProducts(items, { filter, where, sortBy, search, ...page }) {
	let list = items.filter((product) => matchesFilter(product, filter) && matchesWhere(product, where));
	const query = search?.trim();
	if (query) {
		const scores = new Map(list.map((product) => [product, searchScore(product, query)]));
		list = list.filter((product) => scores.get(product) > 0).sort((a, b) => scores.get(b) - scores.get(a));
	}
	// RANK and COLLECTION keep the order built above (relevance / merchandised order).
	const sorter = SORTERS[sortBy?.field];
	if (sorter) list = list.toSorted((a, b) => (sortBy.direction === "DESC" ? -1 : 1) * sorter(a, b));
	return connection(list, page);
}

// --- categories, collections, pages, menus ----------------------------------

const group = (type, source, items) => ({
	id: gid(type, source.slug),
	name: source.name,
	slug: source.slug,
	description: editorJs(source.description),
	seoTitle: source.name,
	seoDescription: source.description,
	backgroundImage: null,
	translation,
	items,
	products: (args) => listProducts(items, args),
});

const allCategories = categories.map((category) =>
	group(
		"Category",
		category,
		allProducts.filter((product) => product.source.category === category.slug),
	),
);
const allCollections = collections.map((collection) =>
	group(
		"Collection",
		collection,
		collection.products.map((slug) => productBySlug.get(slug)),
	),
);
for (const category of allCategories) for (const product of category.items) product.category = category;

const allPages = pages.map((page) => ({
	id: gid("Page", page.slug),
	slug: page.slug,
	title: page.title,
	seoTitle: page.title,
	seoDescription: page.blocks[0],
	content: editorJs(...page.blocks),
	isPublished: true,
	pageType: { slug: "page" },
	assignedAttributes: [],
	translation,
}));

const bySlug = (list, slug) => list.find((item) => item.slug === slug) ?? null;

function menuItem(item, path, level = 0) {
	const category = item.category ? bySlug(allCategories, item.category) : null;
	const collection = item.collection ? bySlug(allCollections, item.collection) : null;
	const page = item.page ? bySlug(allPages, item.page) : null;
	return {
		id: gid("MenuItem", path),
		name: item.name ?? category?.name ?? collection?.name ?? page?.title,
		level,
		url: item.url ?? null,
		category,
		collection,
		page,
		translation,
		children: (item.children ?? []).map((child, i) => menuItem(child, `${path}-${i}`, level + 1)),
	};
}

export const catalogQueries = {
	product: ({ slug }) => productBySlug.get(slug) ?? null,
	productVariant: ({ id, sku }) => (id ? variantById.get(id) : variantBySku.get(sku)) ?? null,
	products: (args) => listProducts(allProducts, args),
	category: ({ slug }) => bySlug(allCategories, slug),
	categories: ({ filter, first }) =>
		connection(
			allCategories.filter(
				(c) => (!filter?.slugs || filter.slugs.includes(c.slug)) && (!filter?.ids || filter.ids.includes(c.id)),
			),
			{ first },
		),
	collection: ({ slug }) => bySlug(allCollections, slug),
	page: ({ slug }) => bySlug(allPages, slug),
	pages: ({ where, first }) =>
		connection(
			allPages.filter((p) => {
				const { eq, oneOf } = where?.slug ?? {};
				return (eq == null || eq === p.slug) && (!oneOf || oneOf.includes(p.slug));
			}),
			{ first },
		),
	menu: ({ slug }) =>
		menus[slug] ? { items: menus[slug].map((item, i) => menuItem(item, `${slug}-${i}`)) } : null,
};

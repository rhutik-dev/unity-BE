/**
 * Unity's static catalogue. Edit this file to change what the shop sells;
 * `pnpm dev` restarts the API when it is saved.
 *
 * `art` picks the illustration in lib/art.mjs. To use a real photo instead,
 * put it in public/ and set `image: "/static/my-photo.jpg"` on the product.
 */
export const COLORS = {
	ink: ["Ink", "#2B2D33"],
	sand: ["Sand", "#D9C7A7"],
	clay: ["Clay", "#B9603F"],
	moss: ["Moss", "#66724A"],
	sky: ["Sky", "#8FB3CC"],
	cloud: ["Cloud", "#FCFBF8"],
	navy: ["Navy", "#2C3E5E"],
	plum: ["Plum", "#6B4459"],
	sun: ["Sun", "#E0A93B"],
};

const CLOTHING = ["S", "M", "L", "XL"];
const SHOES = ["39", "40", "41", "42", "43", "44"];

export const categories = [
	{ slug: "apparel", name: "Apparel", description: "Everyday layers in honest fabrics." },
	{ slug: "footwear", name: "Footwear", description: "Shoes made for a lot of walking." },
	{ slug: "accessories", name: "Accessories", description: "The small things you reach for daily." },
	{ slug: "home", name: "Home", description: "Simple pieces for the table, desk and shelf." },
	{ slug: "audio", name: "Audio", description: "Clear sound without the clutter." },
];

/** price, optional `was` (shown as a sale), colors, sizes, stock per variant, rating for "best selling". */
export const products = [
	{ slug: "everyday-tee", name: "Everyday Tee", category: "apparel", art: "tee", price: 29, colors: ["clay", "cloud", "ink", "moss"], sizes: CLOTHING, stock: 40, rating: 4.9, bestseller: true, material: "Organic cotton", description: "A mid-weight tee with a clean collar that keeps its shape wash after wash. Cut straight, so it works on its own or under a jacket." },
	{ slug: "heavyweight-hoodie", name: "Heavyweight Hoodie", category: "apparel", art: "hoodie", price: 79, colors: ["moss", "ink", "plum"], sizes: CLOTHING, stock: 25, rating: 4.8, bestseller: true, material: "Brushed cotton fleece", description: "Thick brushed fleece with a double-layer hood and a roomy front pocket. Warm enough to skip the coat on most days." },
	{ slug: "crew-sweatshirt", name: "Crew Sweatshirt", category: "apparel", art: "sweatshirt", price: 59, was: 72, colors: ["sky", "sand", "navy"], sizes: CLOTHING, stock: 18, rating: 4.5, material: "Loopback cotton", description: "A classic crew in loopback cotton. Ribbed cuffs and hem hold their stretch, and the body sits just below the belt." },
	{ slug: "field-jacket", name: "Field Jacket", category: "apparel", art: "jacket", price: 149, colors: ["moss", "sand", "navy"], sizes: CLOTHING, stock: 12, rating: 4.7, material: "Waxed cotton", description: "Four pockets, a full zip and a light waxed finish that shrugs off a shower. Gets better looking with wear." },
	{ slug: "relaxed-trousers", name: "Relaxed Trousers", category: "apparel", art: "trousers", price: 89, colors: ["sand", "ink"], sizes: CLOTHING, stock: 20, rating: 4.3, material: "Cotton twill", description: "Easy through the leg with a gentle taper. The drawcord waist keeps them comfortable at a desk or on a train." },
	{ slug: "court-sneaker", name: "Court Sneaker", category: "footwear", art: "sneaker", price: 119, colors: ["navy", "cloud", "clay"], sizes: SHOES, stock: 10, rating: 4.8, bestseller: true, material: "Leather", description: "A low-profile leather sneaker with a stitched rubber cup sole. Goes with everything you already own." },
	{ slug: "trail-runner", name: "Trail Runner", category: "footwear", art: "runner", price: 109, was: 139, colors: ["sun", "moss", "ink"], sizes: SHOES, stock: 8, rating: 4.6, material: "Recycled mesh", description: "Breathable mesh upper, a grippy lugged sole and enough cushioning for long days on mixed ground." },
	{ slug: "canvas-tote", name: "Canvas Tote", category: "accessories", art: "tote", price: 39, colors: ["sand", "ink", "clay"], stock: 50, rating: 4.4, material: "Heavy canvas", description: "Heavy canvas with long handles and an inside pocket for keys. Folds flat and carries a full shop." },
	{ slug: "daypack", name: "Daypack", category: "accessories", art: "backpack", price: 98, colors: ["navy", "moss", "sun"], stock: 22, rating: 4.9, bestseller: true, material: "Recycled nylon", description: "A 20-litre pack with a padded laptop sleeve, a quick-access front pocket and straps that stay put." },
	{ slug: "ribbed-beanie", name: "Ribbed Beanie", category: "accessories", art: "beanie", price: 25, colors: ["clay", "ink", "moss", "sun"], stock: 60, rating: 4.5, material: "Merino wool", description: "Soft merino in a chunky rib. Turn the cuff once for a snug fit or twice for a shorter one." },
	{ slug: "six-panel-cap", name: "Six-Panel Cap", category: "accessories", art: "cap", price: 32, colors: ["navy", "sand", "clay"], stock: 35, rating: 4.2, material: "Washed cotton", description: "Washed cotton, a curved brim and an adjustable strap. Broken in from the first wear." },
	{ slug: "round-sunglasses", name: "Round Sunglasses", category: "accessories", art: "glasses", price: 85, colors: ["ink", "clay"], stock: 15, rating: 4.4, material: "Acetate", description: "Lightweight acetate frames with UV400 lenses. Includes a soft pouch." },
	{ slug: "field-watch", name: "Field Watch", category: "accessories", art: "watch", price: 185, colors: ["sand", "ink", "navy"], stock: 9, rating: 4.7, material: "Steel, canvas strap", description: "A legible 38 mm dial, a brushed steel case and a canvas strap you can swap without tools." },
	{ slug: "stoneware-mug", name: "Stoneware Mug", category: "home", art: "mug", price: 22, colors: ["sky", "clay", "cloud", "moss"], stock: 80, rating: 4.8, bestseller: true, material: "Stoneware", description: "Holds 350 ml, keeps its heat and fits the whole hand through the handle. Dishwasher safe." },
	{ slug: "insulated-bottle", name: "Insulated Bottle", category: "home", art: "bottle", price: 35, colors: ["moss", "sky", "ink", "sun"], stock: 45, rating: 4.6, material: "Stainless steel", description: "Double-walled steel that keeps drinks cold for 24 hours or hot for 12. Leak-proof lid, 600 ml." },
	{ slug: "desk-lamp", name: "Desk Lamp", category: "home", art: "lamp", price: 120, colors: ["sun", "ink", "cloud"], stock: 11, rating: 4.5, material: "Powder-coated steel", description: "A heavy base, a tilting shade and a warm dimmable light. Enough to work by, soft enough for evenings." },
	{ slug: "soy-candle", name: "Soy Candle", category: "home", art: "candle", price: 28, colors: ["cloud", "plum"], stock: 55, rating: 4.3, material: "Soy wax", description: "Cedar and fig in a reusable glass. Burns cleanly for around 45 hours." },
	{ slug: "linen-notebook", name: "Linen Notebook", category: "home", art: "notebook", price: 18, colors: ["clay", "navy", "moss"], stock: 90, rating: 4.4, material: "Linen, 100 gsm paper", description: "Lies flat when open, with 160 dotted pages that take a fountain pen without bleeding." },
	{ slug: "studio-headphones", name: "Studio Headphones", category: "audio", art: "headphones", price: 199, was: 229, colors: ["ink", "cloud", "sky"], stock: 14, rating: 4.9, bestseller: true, material: "Aluminium, vegan leather", description: "Over-ear headphones with noise cancelling, 40 hours of battery and cushions you can replace." },
	{ slug: "portable-speaker", name: "Portable Speaker", category: "audio", art: "speaker", price: 99, colors: ["clay", "ink", "sky"], stock: 0, rating: 4.6, material: "Woven fabric", description: "Room-filling sound from something the size of a mug. Splash-proof, with 15 hours of playtime." },
];

export const collections = [
	{ slug: "featured-products", name: "Featured", description: "What we are reaching for right now.", products: ["studio-headphones", "everyday-tee", "daypack", "court-sneaker", "stoneware-mug", "heavyweight-hoodie", "desk-lamp", "field-watch"] },
	{ slug: "sale", name: "Sale", description: "Good things at lower prices, while they last.", products: products.filter((p) => p.was).map((p) => p.slug) },
	{ slug: "new-in", name: "New in", description: "The latest additions to the shop.", products: ["portable-speaker", "trail-runner", "linen-notebook", "field-jacket", "round-sunglasses", "insulated-bottle"] },
];

/**
 * Questions and answers for the FAQ page and the shopping assistant. Keep them true: delivery
 * prices and times come from resolvers/checkout.mjs. `match` is used when the AI is unavailable.
 */
export const faqs = [
	{ q: "How long does delivery take?", match: /deliver|shipping time|how long|arrive/, a: "Within the US, standard delivery takes 3 to 5 days and express takes 1 to 2 days. International standard takes 7 to 14 days and international express takes 2 to 5 days." },
	{ q: "How much does shipping cost?", match: /shipping|postage/, a: "Standard shipping is free on orders of $75 or more. Below that it is $5.99 in the US and $12.99 internationally. Express is $14.99 in the US and $34.99 internationally." },
	{ q: "Which countries do you ship to?", match: /countr|international|abroad|ship to/, a: "We ship to 20 countries: the US, Canada, the UK, Ireland, Australia, New Zealand, India, Germany, France, Spain, Italy, the Netherlands, Poland, Sweden, Finland, Norway, Japan, South Korea, Singapore and the UAE." },
	{ q: "What is your return policy?", match: /return|refund|exchange/, a: "Returns are accepted within 30 days." },
	{ q: "How can I pay?", match: /\bpay|payment|credit card|debit|\bcod\b/, a: "This is a demo store, so payment is simulated. Checkout shows the payment as successful, but no card details are needed and nothing is charged." },
	{ q: "Do I need an account to order?", match: /account|guest|sign up|register/, a: "No, you can check out as a guest. With an account you can also see your past orders in one place." },
	{ q: "How do I find my order?", match: /track|(my|find|where).*order|order status/, a: "If you have an account, sign in and open Orders. If you checked out as a guest, use the order number shown on your confirmation page." },
	{ q: "Which sizes do you have?", match: /\bsizes?\b|sizing/, a: "Clothing comes in S, M, L and XL. Shoes come in EU sizes 39 to 44. Each product page shows which sizes are in stock." },
	{ q: "Do you have anything on sale?", match: /\bsale\b|discount|offer/, a: `Yes. On sale now: ${products.filter((p) => p.was).map((p) => `${p.name} at $${p.price} (was $${p.was})`).join(", ")}.`, products: products.filter((p) => p.was).map((p) => p.slug) },
	{ q: "Who do I contact for support?", match: /contact|support|help ?desk|speak to|complain/, a: "Rhutik Chaudhari is the contact for Unity support." },
	{ q: "What if an item is out of stock?", match: /out of stock|sold out|restock/, a: "Out-of-stock items are marked on the product page and cannot be ordered. Ask the shopping assistant for something similar that is available." },
];

export const pages = [
	{ slug: "faq", title: "Frequently asked questions", blocks: ["Quick answers about delivery, returns, payment and orders.", ...faqs.flatMap(({ q, a }) => [{ heading: q }, a])] },
	{ slug: "about", title: "About Unity", blocks: ["Unity is a demo store. It sells a small range of everyday goods for wearing, carrying and living with.", "Every product, price and order here is sample data served by the project's own Express backend."] },
	{ slug: "contact", title: "Contact and support", blocks: ["Questions about a product, an order or this store?", { heading: "Support contact" }, "Rhutik Chaudhari", { heading: "Quick answers" }, "Delivery, returns, payment and orders are covered in our FAQs. You can also use Ask Unity, the chat button on every shop page."] },
	{ slug: "shipping-returns", title: "Shipping and returns", blocks: ["Standard shipping is free on orders of $75 or more.", "Returns are accepted within 30 days.", "This is a demo store, so nothing is actually shipped."] },
	{ slug: "privacy", title: "Privacy policy", blocks: ["This demo keeps carts, accounts and orders in a file on the server it runs on. Payments are not real, so no card details are collected.", "Messages you type to the shopping assistant are sent to Groq, an AI provider, to write the answer. Please do not include personal details.", "Replace this text with your own policy before going live."] },
	{ slug: "terms", title: "Terms of service", blocks: ["This is a demo store. Orders are not fulfilled and payments are not real.", "Replace this text with your own terms before going live."] },
];

export const menus = {
	navbar: [
		...categories.slice(0, 4).map((c) => ({ category: c.slug })),
		{ category: "audio" },
		{ collection: "sale" },
	],
	footer: [
		{ name: "Shop", children: [...categories.map((c) => ({ category: c.slug }))] },
		{ name: "Collections", children: collections.map((c) => ({ collection: c.slug })) },
		{ name: "Unity", children: [{ page: "about" }, { page: "shipping-returns" }, { page: "faq" }, { page: "contact" }] },
	],
};

export const shipping = { freeFrom: 75, domestic: "US" };

/** Promo codes: percentage off the items total. */
export const promoCodes = { UNITY10: { name: "10% off", percent: 10 } };

import { promoCodes, shipping } from "../data/catalog.mjs";
import { addressErrors, countries, country, rulesFor, toAddress, viewAddress } from "../lib/address.mjs";
import { gid, money, newId, round, taxed } from "../lib/ids.mjs";
import { db, save } from "../lib/store.mjs";
import { connection, stockOf, variantById } from "./catalog.mjs";

const MAX_QUANTITY = 50;
/** Id the storefront recognises as its built-in test gateway. */
const DUMMY_GATEWAY = { id: "mirumee.payments.dummy", name: "Dummy payment", currencies: ["USD"], config: [] };

export const channel = {
	id: gid("Channel", "1"),
	name: "Unity",
	slug: process.env.NEXT_PUBLIC_DEFAULT_CHANNEL || "default",
	isActive: true,
	currencyCode: "USD",
	defaultCountry: country(shipping.domestic),
	countries,
};

// --- totals and delivery ----------------------------------------------------

const subtotalOf = (checkout) =>
	round(checkout.lines.reduce((sum, l) => sum + variantById.get(l.variantId).price * l.quantity, 0));

function methodsFor(checkout) {
	const domestic = checkout.shippingAddress?.countryCode === shipping.domestic;
	const free = subtotalOf(checkout) >= shipping.freeFrom;
	const method = (key, name, price, min, max) => ({
		id: gid("ShippingMethod", key),
		name,
		active: true,
		price: money(price),
		minimumDeliveryDays: min,
		maximumDeliveryDays: max,
	});
	return domestic
		? [method("standard", "Standard", free ? 0 : 5.99, 3, 5), method("express", "Express", 14.99, 1, 2)]
		: [
				method("intl-standard", "International standard", free ? 0 : 12.99, 7, 14),
				method("intl-express", "International express", 34.99, 2, 5),
			];
}

const selectedMethod = (checkout) =>
	checkout.shippingAddress ? methodsFor(checkout).find((m) => m.id === checkout.methodId) : undefined;

function totalsOf(checkout) {
	const subtotal = subtotalOf(checkout);
	const percent = promoCodes[checkout.promoCode]?.percent ?? 0;
	const discount = round((subtotal * percent) / 100);
	const delivery = selectedMethod(checkout)?.price.amount ?? 0;
	return { subtotal, discount, delivery, total: round(subtotal - discount + delivery) };
}

const shortages = (checkout) =>
	checkout.lines.filter((line) => line.quantity > stockOf(variantById.get(line.variantId)));

// --- views ------------------------------------------------------------------

function viewLine(line) {
	const variant = variantById.get(line.variantId);
	return {
		id: line.id,
		quantity: line.quantity,
		isGift: false,
		unitPrice: taxed(variant.price),
		undiscountedUnitPrice: money(variant.was),
		totalPrice: taxed(variant.price * line.quantity),
		variant,
	};
}

function viewCheckout(checkout) {
	const { subtotal, discount, delivery, total } = totalsOf(checkout);
	const method = selectedMethod(checkout);
	const promo = promoCodes[checkout.promoCode];
	const paid = checkout.charged;
	const status = paid >= total && (paid > 0 || total === 0) ? "FULL" : paid > 0 ? "PARTIAL" : "NONE";
	return {
		__typename: "Checkout",
		id: checkout.id,
		email: checkout.email,
		channel,
		user: checkout.userId ? { id: checkout.userId } : null,
		lines: checkout.lines.map(viewLine),
		subtotalPrice: taxed(subtotal),
		shippingPrice: taxed(delivery),
		totalPrice: taxed(total),
		discount: money(discount),
		discountName: promo?.name ?? null,
		translatedDiscountName: null,
		voucherCode: checkout.promoCode,
		giftCards: [],
		shippingAddress: viewAddress(checkout.shippingAddress),
		billingAddress: viewAddress(checkout.billingAddress),
		isShippingRequired: true,
		delivery: method ? { id: method.id, shippingMethod: method } : null,
		availablePaymentGateways: [DUMMY_GATEWAY],
		authorizeStatus: status,
		chargeStatus: status,
		metadata: Object.entries(checkout.metadata).map(([key, value]) => ({ key, value })),
		problems: shortages(checkout).map((line) => ({
			__typename: "CheckoutLineProblemInsufficientStock",
			availableQuantity: stockOf(variantById.get(line.variantId)),
			line: viewLine(line),
		})),
	};
}

export function viewOrder(order) {
	return {
		...order,
		channel,
		status: "UNFULFILLED",
		statusDisplay: "Unfulfilled",
		paymentStatus: "FULLY_CHARGED",
		chargeStatus: "FULL",
		authorizeStatus: "FULL",
		isPaid: true,
		shippingAddress: viewAddress(order.shippingAddress),
		billingAddress: viewAddress(order.billingAddress),
		deliveryMethod: { __typename: "ShippingMethod", ...order.method },
		subtotal: taxed(order.totals.subtotal),
		shippingPrice: taxed(order.totals.delivery),
		total: taxed(order.totals.total),
		totalCaptured: money(order.totals.total),
		totalBalance: money(0),
		discounts: order.totals.discount
			? [{ type: "VOUCHER", name: order.discountName, amount: money(order.totals.discount) }]
			: [],
		fulfillments: [],
		lines: order.lines.map((line) => {
			const variant = variantById.get(line.variantId) ?? null;
			return {
				...line,
				variant,
				unitPrice: taxed(line.unitPrice),
				undiscountedUnitPrice: taxed(line.undiscountedUnitPrice),
				totalPrice: taxed(line.unitPrice * line.quantity),
				thumbnail: ({ size }) =>
					variant ? { url: variant.media[0].url({ size }), alt: variant.media[0].alt } : null,
			};
		}),
	};
}

// --- mutations --------------------------------------------------------------

const error = (code, field, message) => ({ code, field, message });
const notFound = { checkout: null, errors: [error("NOT_FOUND", "id", "This checkout no longer exists.")] };

/** Load, change, save. `change` returns a list of errors, or nothing on success. */
function mutate(id, change) {
	const checkout = db.checkouts[id];
	if (!checkout) return notFound;
	const errors = change(checkout) ?? [];
	if (!errors.length) {
		checkout.updatedAt = new Date().toISOString();
		save();
	}
	return { checkout: viewCheckout(checkout), errors };
}

/** Apply line quantities all-or-nothing, so a failed update never leaves a half-changed cart. */
function setQuantities(checkout, changes) {
	const next = new Map(checkout.lines.map((line) => [line.variantId, { ...line }]));
	for (const { variantId, quantity, add } of changes) {
		const variant = variantById.get(variantId);
		if (!variant) return [error("PRODUCT_UNAVAILABLE_FOR_PURCHASE", "variantId", "This item is not available.")];
		const current = next.get(variantId);
		const wanted = add ? (current?.quantity ?? 0) + quantity : quantity;
		if (!Number.isInteger(quantity) || quantity < 0 || (add && quantity === 0)) {
			return [error("ZERO_QUANTITY", "quantity", "Quantity must be at least 1.")];
		}
		if (wanted === 0) {
			next.delete(variantId);
			continue;
		}
		if (wanted > MAX_QUANTITY) {
			return [error("QUANTITY_GREATER_THAN_LIMIT", "quantity", `You can buy up to ${MAX_QUANTITY} of each item.`)];
		}
		const available = stockOf(variant);
		if (wanted > available && wanted > (current?.quantity ?? 0)) {
			const message = available ? `Only ${available} left in stock.` : `${variant.product.name} is out of stock.`;
			return [error("INSUFFICIENT_STOCK", "quantity", message)];
		}
		next.set(variantId, { id: current?.id ?? newId("CheckoutLine"), variantId, quantity: wanted });
	}
	checkout.lines = [...next.values()];
}

function setAddress(key, { id, saveAddress, validationRules, ...args }, user) {
	return mutate(id, (checkout) => {
		const address = toAddress(args[key]);
		const errors = addressErrors(address, validationRules ?? {});
		if (errors.length) return errors;
		checkout[key] = address;
		if (key === "shippingAddress" && !selectedMethod(checkout)) checkout.methodId = null;
		if (saveAddress && user && checkout.userId === user.id) rememberAddress(user, address, key);
	});
}

function rememberAddress(user, address, key) {
	const same = (a) => Object.keys(address).every((k) => k === "id" || a[k] === address[k]);
	let saved = user.addresses.find(same);
	if (!saved) {
		saved = { ...address, id: newId("Address") };
		user.addresses.push(saved);
	}
	const slot = key === "shippingAddress" ? "defaultShippingAddressId" : "defaultBillingAddressId";
	user[slot] ??= saved.id;
}

function completeCheckout(id) {
	// A retry (double click, lost response) returns the order that was already placed.
	const existing = db.orders[db.completedCheckouts[id]];
	if (existing) return { order: viewOrder(existing), errors: [] };

	const checkout = db.checkouts[id];
	if (!checkout) return { order: null, errors: notFound.errors };
	const fail = (...args) => ({ order: null, errors: [error(...args)] });

	const totals = totalsOf(checkout);
	const method = selectedMethod(checkout);
	if (!checkout.lines.length) return fail("NO_LINES", "lines", "Your cart is empty.");
	if (!checkout.email) return fail("EMAIL_NOT_SET", "email", "Enter an email address.");
	if (!checkout.shippingAddress) return fail("SHIPPING_ADDRESS_NOT_SET", "shippingAddress", "Enter a shipping address.");
	if (!checkout.billingAddress) return fail("BILLING_ADDRESS_NOT_SET", "billingAddress", "Enter a billing address.");
	if (!method) return fail("SHIPPING_METHOD_NOT_SET", "shippingMethod", "Choose a shipping method.");
	const [short] = shortages(checkout);
	if (short) {
		const { product } = variantById.get(short.variantId);
		return fail("INSUFFICIENT_STOCK", "lines", `There is not enough stock left of ${product.name}.`);
	}
	if (checkout.charged < totals.total) return fail("CHECKOUT_NOT_FULLY_PAID", null, "The order has not been paid.");

	const order = {
		id: newId("Order"),
		number: String(db.nextOrderNumber++),
		created: new Date().toISOString(),
		userId: checkout.userId,
		userEmail: checkout.email,
		shippingAddress: checkout.shippingAddress,
		billingAddress: checkout.billingAddress,
		method,
		totals,
		discountName: promoCodes[checkout.promoCode]?.name ?? null,
		payment: { gateway: DUMMY_GATEWAY.name, amount: checkout.charged },
		lines: checkout.lines.map((line) => {
			const variant = variantById.get(line.variantId);
			return {
				id: newId("OrderLine"),
				variantId: line.variantId,
				quantity: line.quantity,
				productName: variant.product.name,
				variantName: variant.name,
				unitPrice: variant.price,
				undiscountedUnitPrice: variant.was,
			};
		}),
	};
	for (const line of checkout.lines) db.sold[line.variantId] = (db.sold[line.variantId] ?? 0) + line.quantity;
	db.orders[order.id] = order;
	db.completedCheckouts[id] = order.id;
	delete db.checkouts[id];
	save();
	return { order: viewOrder(order), errors: [] };
}

export const ordersOf = (user) =>
	Object.values(db.orders)
		.filter((order) => order.userId === user.id)
		.sort((a, b) => b.created.localeCompare(a.created))
		.map(viewOrder);

export const checkoutQueries = {
	channel: ({ slug }) => (slug === channel.slug ? channel : null),
	channels: () => [channel],
	checkout: ({ id }) => (db.checkouts[id] ? viewCheckout(db.checkouts[id]) : null),
	// Order ids are random, so knowing one is what grants access (as on the order page link).
	order: ({ id }) => (db.orders[id] ? viewOrder(db.orders[id]) : null),
	// Order numbers are guessable: only the storefront server may look orders up by number.
	orders: ({ where, first }, { isApp }) => {
		if (!isApp) throw new Error("Not allowed to list orders.");
		const number = where?.number?.eq;
		const found = Object.values(db.orders).filter((o) => number == null || o.number === String(number));
		return connection(found.map(viewOrder), { first });
	},
	addressValidationRules: ({ countryCode }) => rulesFor(countryCode),
};

export const checkoutMutations = {
	checkoutCreate: ({ input }) => {
		const checkout = {
			id: newId("Checkout"),
			email: input.email ?? null,
			userId: null,
			lines: [],
			shippingAddress: null,
			billingAddress: null,
			methodId: null,
			promoCode: null,
			charged: 0,
			metadata: Object.fromEntries((input.metadata ?? []).map(({ key, value }) => [key, value])),
			updatedAt: new Date().toISOString(),
		};
		const errors = setQuantities(
			checkout,
			input.lines.map((line) => ({ ...line, add: true })),
		);
		if (errors) return { checkout: null, errors };
		db.checkouts[checkout.id] = checkout;
		save();
		return { checkout: viewCheckout(checkout), errors: [] };
	},
	checkoutLinesAdd: ({ id, lines }) =>
		mutate(id, (checkout) =>
			setQuantities(
				checkout,
				lines.map(({ variantId, quantity }) => ({ variantId, quantity, add: true })),
			),
		),
	checkoutLinesUpdate: ({ id, lines }) =>
		mutate(id, (checkout) =>
			setQuantities(
				checkout,
				lines.map(({ lineId, variantId, quantity }) => {
					const line = checkout.lines.find((l) => (lineId ? l.id === lineId : l.variantId === variantId));
					return { variantId: line?.variantId ?? variantId, quantity: quantity ?? line?.quantity ?? 1 };
				}),
			),
		),
	checkoutLinesDelete: ({ id, linesIds }) =>
		mutate(id, (checkout) => {
			checkout.lines = checkout.lines.filter((line) => !linesIds.includes(line.id));
		}),
	checkoutEmailUpdate: ({ id, email }) =>
		mutate(id, (checkout) => {
			if (!/^\S+@\S+\.\S+$/.test(email)) return [error("INVALID", "email", "Enter a valid email address.")];
			checkout.email = email.trim();
		}),
	checkoutCustomerAttach: ({ id }, { user }) =>
		mutate(id, (checkout) => {
			if (!user) return [error("INVALID", null, "Sign in first.")];
			checkout.userId = user.id;
			checkout.email = user.email;
		}),
	checkoutCustomerDetach: ({ id }) =>
		mutate(id, (checkout) => {
			checkout.userId = null;
		}),
	checkoutShippingAddressUpdate: (args, { user }) => setAddress("shippingAddress", args, user),
	checkoutBillingAddressUpdate: (args, { user }) => setAddress("billingAddress", args, user),
	deliveryOptionsCalculate: ({ id }) => {
		const checkout = db.checkouts[id];
		if (!checkout) return { deliveries: [], errors: [error("NOT_FOUND", "id", "This checkout no longer exists.")] };
		const methods = checkout.shippingAddress ? methodsFor(checkout) : [];
		return { deliveries: methods.map((m) => ({ id: m.id, shippingMethod: m })), errors: [] };
	},
	checkoutDeliveryMethodUpdate: ({ id, deliveryMethodId }) =>
		mutate(id, (checkout) => {
			if (!checkout.shippingAddress) {
				return [error("SHIPPING_ADDRESS_NOT_SET", "shippingAddress", "Enter a shipping address first.")];
			}
			if (!methodsFor(checkout).some((m) => m.id === deliveryMethodId)) {
				return [error("DELIVERY_METHOD_NOT_APPLICABLE", "deliveryMethodId", "Choose another shipping method.")];
			}
			checkout.methodId = deliveryMethodId;
		}),
	checkoutAddPromoCode: ({ checkoutId, promoCode }) =>
		mutate(checkoutId, (checkout) => {
			const code = promoCode.trim().toUpperCase();
			if (!Object.hasOwn(promoCodes, code)) {
				return [error("INVALID", "promoCode", "This promo code is not valid.")];
			}
			checkout.promoCode = code;
		}),
	checkoutRemovePromoCode: ({ checkoutId }) =>
		mutate(checkoutId, (checkout) => {
			checkout.promoCode = null;
		}),
	updateMetadata: ({ id, input }) => {
		const checkout = db.checkouts[id];
		if (!checkout) return { item: null, errors: [error("NOT_FOUND", "id", "This checkout no longer exists.")] };
		for (const { key, value } of input) checkout.metadata[key] = value;
		save();
		return { item: viewCheckout(checkout), errors: [] };
	},

	// Dummy payment: nothing is charged and no provider is called. The checkout is simply
	// marked as paid for its current total, and the storefront then places the order.
	paymentGatewayInitialize: ({ id }) =>
		db.checkouts[id]
			? { gatewayConfigs: [{ id: DUMMY_GATEWAY.id, data: {}, errors: [] }], errors: [] }
			: { gatewayConfigs: [], errors: [error("NOT_FOUND", "id", "This checkout no longer exists.")] },
	transactionInitialize: ({ id, paymentGateway }) => {
		const checkout = db.checkouts[id];
		const empty = { transaction: null, transactionEvent: null, data: null };
		if (!checkout) return { ...empty, errors: [error("NOT_FOUND", "id", "This checkout no longer exists.")] };
		if (paymentGateway.id !== DUMMY_GATEWAY.id) {
			return { ...empty, errors: [error("INVALID", "paymentGateway", "Unknown payment method.")] };
		}
		checkout.charged = totalsOf(checkout).total;
		save();
		return {
			transaction: { id: newId("TransactionItem"), actions: [] },
			transactionEvent: { type: "CHARGE_SUCCESS", message: "Payment successful (dummy payment)" },
			data: {},
			errors: [],
		};
	},
	transactionProcess: () => ({
		transaction: null,
		transactionEvent: null,
		data: null,
		errors: [error("INVALID", "id", "Dummy payments complete immediately.")],
	}),
	checkoutComplete: ({ id }) => completeCheckout(id),
};

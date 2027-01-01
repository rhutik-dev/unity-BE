/**
 * Server-local storage. No database: everything lives in memory and is mirrored to
 * `.data/store.json`, so carts, accounts and orders survive a restart.
 * Delete that file (with the server stopped) to start from a clean shop.
 */
import { randomBytes } from "node:crypto";
import { existsSync, mkdirSync, readFileSync, renameSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";

const FILE = process.env.UNITY_DATA_FILE || join(import.meta.dirname, "..", ".data", "store.json");

const emptyState = () => ({
	secret: randomBytes(32).toString("hex"),
	nextOrderNumber: 1001,
	checkouts: Object.create(null),
	completedCheckouts: Object.create(null),
	orders: Object.create(null),
	users: Object.create(null),
	sold: Object.create(null),
});

function load() {
	if (!existsSync(FILE)) return emptyState();
	// A corrupt file throws here on purpose: silently resetting would wipe saved orders.
	const state = { ...emptyState(), ...JSON.parse(readFileSync(FILE, "utf8")) };
	// Null prototypes, so a client-supplied id such as "constructor" never matches anything.
	for (const key of ["checkouts", "completedCheckouts", "orders", "users", "sold"]) {
		state[key] = Object.assign(Object.create(null), state[key]);
	}
	return state;
}

export const db = load();

let timer = null;

export function flush() {
	if (timer) clearTimeout(timer);
	timer = null;
	mkdirSync(dirname(FILE), { recursive: true });
	const tmp = `${FILE}.tmp`;
	writeFileSync(tmp, JSON.stringify(db, null, "\t"), { mode: 0o600 });
	renameSync(tmp, FILE);
}

/** Schedule a write. Bursts of mutations share one write. */
export function save() {
	timer ??= setTimeout(flush, 50);
}

for (const signal of ["SIGINT", "SIGTERM"]) {
	process.on(signal, () => {
		if (timer) flush();
		process.exit(0);
	});
}

if (!existsSync(FILE)) flush();

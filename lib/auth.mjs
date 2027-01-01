import { createHmac, randomBytes, scryptSync, timingSafeEqual } from "node:crypto";
import { db } from "./store.mjs";

const ACCESS_TTL = 60 * 60;
const REFRESH_TTL = 60 * 60 * 24 * 30;
const RESET_TTL = 60 * 60;

const b64 = (value) => Buffer.from(JSON.stringify(value)).toString("base64url");
const sign = (body) => createHmac("sha256", process.env.UNITY_SECRET || db.secret).update(body).digest("base64url");

/** The auth SDK only attaches a token when `iss` equals the API URL it is calling. */
const issuer = () => process.env.NEXT_PUBLIC_SALEOR_API_URL;

function createToken(user, type, ttl) {
	const now = Math.floor(Date.now() / 1000);
	const body = `${b64({ alg: "HS256", typ: "JWT" })}.${b64({
		iss: issuer(),
		sub: user.id,
		type,
		ver: user.tokenVersion,
		iat: now,
		exp: now + ttl,
	})}`;
	return `${body}.${sign(body)}`;
}

export const accessToken = (user) => createToken(user, "access", ACCESS_TTL);
export const refreshToken = (user) => createToken(user, "refresh", REFRESH_TTL);
export const resetToken = (user) => createToken(user, "reset", RESET_TTL);

/** User for a valid token of the given type, otherwise null. */
export function verifyToken(token, type) {
	const parts = String(token ?? "").split(".");
	if (parts.length !== 3) return null;
	const expected = Buffer.from(sign(`${parts[0]}.${parts[1]}`));
	const actual = Buffer.from(parts[2]);
	if (expected.length !== actual.length || !timingSafeEqual(expected, actual)) return null;
	try {
		const payload = JSON.parse(Buffer.from(parts[1], "base64url").toString("utf8"));
		const user = db.users[payload.sub];
		const valid =
			payload.type === type && payload.exp > Date.now() / 1000 && user?.tokenVersion === payload.ver;
		return valid ? user : null;
	} catch {
		return null;
	}
}

export function hashPassword(password) {
	const salt = randomBytes(16).toString("hex");
	return `${salt}:${scryptSync(password, salt, 64).toString("hex")}`;
}

export function checkPassword(password, stored) {
	const [salt, hash] = stored.split(":");
	return timingSafeEqual(scryptSync(password, salt, 64), Buffer.from(hash, "hex"));
}

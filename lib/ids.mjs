import { randomUUID } from "node:crypto";

/** Opaque global ids (`base64("Type:key")`), the format the storefront expects. */
export const gid = (type, key) => Buffer.from(`${type}:${key}`, "utf8").toString("base64");
export const newId = (type) => gid(type, randomUUID());

export const round = (amount) => Math.round((amount + Number.EPSILON) * 100) / 100;
export const money = (amount) => ({ amount: round(amount), currency: "USD" });
export const taxed = (amount) => ({ gross: money(amount), net: money(amount), tax: money(0) });

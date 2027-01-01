import { readFileSync } from "node:fs";
import { join } from "node:path";
import { newId } from "./ids.mjs";

/** Address formats for the countries the shop ships to. */
const RULES = JSON.parse(readFileSync(join(import.meta.dirname, "../data/address-rules.json"), "utf8"));
const regionNames = new Intl.DisplayNames(["en"], { type: "region" });

export const country = (code) => ({ code, country: regionNames.of(code) });
export const countries = Object.keys(RULES).map(country);
export const rulesFor = (code) => RULES[code] ?? null;

const FIELDS = ["firstName", "lastName", "companyName", "streetAddress1", "streetAddress2", "city", "cityArea", "postalCode", "countryArea", "phone"];

/** Stored address for an AddressInput, keeping values the input leaves out. */
export function toAddress(input, previous) {
	const address = { id: previous?.id ?? newId("Address") };
	for (const field of FIELDS) address[field] = String(input[field] ?? previous?.[field] ?? "").trim();
	address.countryCode = input.country ?? previous?.countryCode ?? null;
	return address;
}

/** Field errors, shaped like CheckoutError / AccountError. */
export function addressErrors(address, { checkRequiredFields = true } = {}) {
	if (!address.countryCode) return [{ field: "country", code: "REQUIRED", message: "Select a country." }];
	const rules = RULES[address.countryCode];
	if (!rules) return [{ field: "country", code: "INVALID", message: "We do not ship to this country." }];
	if (!checkRequiredFields) return [];
	return rules.requiredFields
		.flatMap((field) => (field === "name" ? ["firstName", "lastName"] : [field]))
		.filter((field) => FIELDS.includes(field) && !address[field])
		.map((field) => ({ field, code: "REQUIRED", message: "This field is required." }));
}

export const viewAddress = (address) =>
	address ? { ...address, country: country(address.countryCode) } : null;

import { addressErrors, toAddress, viewAddress } from "../lib/address.mjs";
import { accessToken, checkPassword, hashPassword, refreshToken, resetToken, verifyToken } from "../lib/auth.mjs";
import { newId } from "../lib/ids.mjs";
import { db, save } from "../lib/store.mjs";
import { connection } from "./catalog.mjs";
import { ordersOf } from "./checkout.mjs";

const error = (code, field, message) => ({ code, field, message });
const signInRequired = { errors: [error("INVALID", null, "Sign in first.")] };
const normalise = (email) => email.trim().toLowerCase();
const findByEmail = (email) => Object.values(db.users).find((user) => user.email === normalise(email));

function viewUser(user) {
	const pick = (id) => viewAddress(user.addresses.find((address) => address.id === id));
	return {
		id: user.id,
		email: user.email,
		firstName: user.firstName,
		lastName: user.lastName,
		dateJoined: user.dateJoined,
		avatar: null,
		isActive: true,
		isConfirmed: true,
		addresses: user.addresses.map(viewAddress),
		defaultShippingAddress: pick(user.defaultShippingAddressId),
		defaultBillingAddress: pick(user.defaultBillingAddressId),
		orders: (args) => connection(ordersOf(user), args),
	};
}

function passwordErrors(password, field = "password") {
	return password.length < 8
		? [error("PASSWORD_TOO_SHORT", field, "Use at least 8 characters for your password.")]
		: [];
}

function setDefault(user, id, type) {
	user[type === "SHIPPING" ? "defaultShippingAddressId" : "defaultBillingAddressId"] = id;
}

const session = (user) => ({ token: accessToken(user), refreshToken: refreshToken(user), errors: [] });

export const accountQueries = {
	me: (_, { user }) => (user ? viewUser(user) : null),
};

export const accountMutations = {
	accountRegister: ({ input }) => {
		const email = normalise(input.email);
		const errors = passwordErrors(input.password);
		if (!/^\S+@\S+\.\S+$/.test(email)) errors.push(error("INVALID", "email", "Enter a valid email address."));
		if (findByEmail(email)) errors.push(error("UNIQUE", "email", "An account with this email already exists."));
		if (errors.length) return { user: null, requiresConfirmation: false, errors };
		const user = {
			id: newId("User"),
			email,
			password: hashPassword(input.password),
			tokenVersion: 1,
			firstName: input.firstName ?? "",
			lastName: input.lastName ?? "",
			dateJoined: new Date().toISOString(),
			addresses: [],
			defaultShippingAddressId: null,
			defaultBillingAddressId: null,
		};
		db.users[user.id] = user;
		save();
		return { user: viewUser(user), requiresConfirmation: false, errors: [] };
	},
	/** Accounts are active straight away, so there is nothing to confirm. */
	confirmAccount: () => ({
		user: null,
		errors: [error("INVALID", "token", "Accounts do not need confirming. You can sign in.")],
	}),
	tokenCreate: ({ email, password }) => {
		const user = findByEmail(email);
		if (!user || !checkPassword(password, user.password)) {
			const message = "Please, enter valid credentials";
			return { token: null, refreshToken: null, errors: [error("INVALID_CREDENTIALS", "email", message)] };
		}
		return session(user);
	},
	tokenRefresh: (args) => {
		const user = verifyToken(args.refreshToken, "refresh");
		return user
			? { token: accessToken(user), errors: [] }
			: { token: null, errors: [error("JWT_INVALID_TOKEN", "refreshToken", "Your session has expired.")] };
	},
	/** There is no mail server: the reset link is printed in the API's terminal. */
	requestPasswordReset: ({ email, redirectUrl }) => {
		const user = findByEmail(email);
		if (user) {
			const url = new URL(redirectUrl);
			url.searchParams.set("email", user.email);
			url.searchParams.set("token", resetToken(user));
			console.log(`\n[unity-api] Password reset link for ${user.email}:\n${url}\n`);
		}
		return { errors: [] };
	},
	setPassword: ({ email, token, password }) => {
		const user = verifyToken(token, "reset");
		const errors =
			user?.email === normalise(email)
				? passwordErrors(password)
				: [error("INVALID", "token", "This reset link is invalid or has expired.")];
		if (errors.length) return { token: null, refreshToken: null, errors };
		user.password = hashPassword(password);
		user.tokenVersion += 1; // signs out every other session and voids the link
		save();
		return session(user);
	},
	passwordChange: ({ oldPassword, newPassword }, { user }) => {
		if (!user) return signInRequired;
		if (!checkPassword(oldPassword ?? "", user.password)) {
			return { errors: [error("INVALID_CREDENTIALS", "oldPassword", "Your current password is not correct.")] };
		}
		const errors = passwordErrors(newPassword, "newPassword");
		if (!errors.length) {
			user.password = hashPassword(newPassword);
			save();
		}
		return { errors };
	},
	accountUpdate: ({ input }, { user }) => {
		if (!user) return signInRequired;
		user.firstName = input.firstName ?? user.firstName;
		user.lastName = input.lastName ?? user.lastName;
		save();
		return { user: viewUser(user), errors: [] };
	},
	accountRequestDeletion: (_, { user }) => {
		if (!user) return signInRequired;
		console.log(`\n[unity-api] ${user.email} asked for their account to be deleted.\n`);
		return { errors: [] };
	},
	accountAddressCreate: ({ input, type }, { user }) => {
		if (!user) return signInRequired;
		const address = toAddress(input);
		const errors = addressErrors(address);
		if (errors.length) return { user: viewUser(user), address: null, errors };
		user.addresses.push(address);
		if (type) setDefault(user, address.id, type);
		save();
		return { user: viewUser(user), address: viewAddress(address), errors: [] };
	},
	accountAddressUpdate: ({ id, input }, { user }) => {
		if (!user) return signInRequired;
		const index = user.addresses.findIndex((address) => address.id === id);
		if (index < 0) return { errors: [error("NOT_FOUND", "id", "This address no longer exists.")] };
		const address = toAddress(input, user.addresses[index]);
		const errors = addressErrors(address);
		if (errors.length) return { user: viewUser(user), address: null, errors };
		user.addresses[index] = address;
		save();
		return { user: viewUser(user), address: viewAddress(address), errors: [] };
	},
	accountAddressDelete: ({ id }, { user }) => {
		if (!user) return signInRequired;
		const address = user.addresses.find((a) => a.id === id);
		if (!address) return { errors: [error("NOT_FOUND", "id", "This address no longer exists.")] };
		user.addresses = user.addresses.filter((a) => a !== address);
		for (const slot of ["defaultShippingAddressId", "defaultBillingAddressId"]) {
			if (user[slot] === id) user[slot] = null;
		}
		save();
		return { user: viewUser(user), address: viewAddress(address), errors: [] };
	},
	accountSetDefaultAddress: ({ id, type }, { user }) => {
		if (!user) return signInRequired;
		if (!user.addresses.some((a) => a.id === id)) {
			return { errors: [error("NOT_FOUND", "id", "This address no longer exists.")] };
		}
		setDefault(user, id, type);
		save();
		return { user: viewUser(user), errors: [] };
	},
};

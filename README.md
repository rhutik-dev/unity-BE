# Unity backend

Express 5 API for the Unity shop. Static products, no database, dummy payment (nothing is charged).

```bash
cp .env.example .env
corepack enable pnpm
pnpm install
pnpm dev
```

Needs Node 24. Runs on http://localhost:4000 (`/graphql/`, `/media/...`, `/health`).

- `data/catalog.mjs`: products, categories, collections, menus, pages
- `resolvers/`: catalogue, cart and checkout, accounts
- `lib/store.mjs`: saves carts, accounts and orders to `.data/store.json`

No emails are sent. Password reset links are printed in the terminal.

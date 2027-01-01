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
- `lib/assistant.mjs`: shopping assistant (`POST /assistant`), using Groq with `GROQ_API_KEY`
- `lib/store.mjs`: saves carts, accounts and orders to `.data/store.json`

After changing a product or colour, run `pnpm images` to redraw the pictures in `images/`.

On Vercel (`api/index.mjs`) the storage is temporary: carts, accounts and orders can disappear at any time.

No emails are sent. Password reset links are printed in the terminal.

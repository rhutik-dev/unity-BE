/** Unity API: Express, static catalogue, file-backed storage. Run with `pnpm dev`. */
if (!process.env.NEXT_PUBLIC_SALEOR_API_URL) {
	console.error("Missing NEXT_PUBLIC_SALEOR_API_URL. Copy .env.example to .env first.");
	process.exit(1);
}
const { app } = await import("./app.mjs");

const { port } = new URL(process.env.NEXT_PUBLIC_SALEOR_API_URL);
const server = app.listen(Number(process.env.API_PORT || port || 4000), process.env.API_HOST || "localhost", (error) => {
	if (error) {
		console.error(`[unity-api] Could not start: ${error.message}`);
		process.exit(1);
	}
	console.log(`[unity-api] Ready on http://localhost:${server.address().port}`);
});

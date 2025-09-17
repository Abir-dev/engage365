import { Router } from "express";

const router = Router();

router.post("/", async (req, res) => {
	try {
		const { query } = req.body || {};
		return res.json({
			query,
			results: [
				{
					title: `Result for ${query}`,
					url: `https://example.com/search?q=${encodeURIComponent(query)}`,
					snippet: "Example web result snippet.",
				},
			],
			source: "web",
		});
	} catch (e) {
		return res.status(500).json({ status: 500, message: "search failed" });
	}
});

export default router;






import { Router } from "express";

const router = Router();

router.post("/", async (req, res) => {
	try {
		const { text, tab, context } = req.body || {};
		const responseText = tab === "project"
			? `Project Assistant: I can help with CRM topics. You said: "${text}"`
			: `General Assistant: Here's a response for: "${text}"`;

		return res.json({
			messages: [
				{
					id: Date.now().toString(),
					role: "assistant",
					text: responseText,
					tab: tab || "project",
					timestamp: Date.now(),
				},
			],
		});
	} catch (e) {
		return res.status(500).json({ status: 500, message: "chat failed" });
	}
});

export default router;






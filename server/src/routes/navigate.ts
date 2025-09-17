import { Router } from "express";

const router = Router();

router.post("/", async (req, res) => {
	try {
		const { input } = req.body || {};
		return res.json({
			success: true,
			route: "/dashboard",
			code: "// navigate('/dashboard')",
			message: "Defaulting to dashboard",
		});
	} catch (e) {
		return res.status(500).json({ status: 500, message: "navigate failed" });
	}
});

export default router;






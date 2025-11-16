import { Router } from "express";
import ZcashService from "../services/zcash.service";
import PrivacyService from "../services/privacy.service";

const router = Router();

const zcashService = new ZcashService({
  host: process.env.RPC_HOST || "localhost",
  port: Number(process.env.RPC_PORT || 8232),
  username: process.env.RPC_USER || "",
  password: process.env.RPC_PASSWORD || "",
}, process.env.LIGHTWALLETD_URL);

const privacyService = new PrivacyService();

router.get("/blockchain-info", async (_req, res) => {
  try {
    const info = await zcashService.getBlockchainInfo();
    res.json({ success: true, info });
  } catch (error: any) {
    res.status(500).json({ success: false, error: error?.message || "error" });
  }
});

router.post("/privacy-score", async (req, res) => {
  try {
    const txLike = req.body;
    const metrics = privacyService.calculatePrivacyScore(txLike);
    res.json({ success: true, privacy: metrics });
  } catch (error: any) {
    res.status(500).json({ success: false, error: error?.message || "error" });
  }
});

export default router;
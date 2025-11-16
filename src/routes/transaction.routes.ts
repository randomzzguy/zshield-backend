import { Router } from "express";
import ZcashService from "../services/zcash.service";
import PrivacyService from "../services/privacy.service";
import FeeOptimizationService from "../services/fee.service";

const router = Router();

const zcashService = new ZcashService({
  host: process.env.RPC_HOST || "localhost",
  port: Number(process.env.RPC_PORT || 8232),
  username: process.env.RPC_USER || "",
  password: process.env.RPC_PASSWORD || "",
}, process.env.LIGHTWALLETD_URL);

const privacyService = new PrivacyService();
const feeService = new FeeOptimizationService();

router.post("/analyze", async (req, res) => {
  try {
    const { txid } = req.body as { txid: string };
    const txData = await zcashService.analyzeTransaction(txid);
    const privacyMetrics = privacyService.calculatePrivacyScore(txData);
    res.json({ success: true, transaction: txData, privacy: privacyMetrics });
  } catch (error: any) {
    res.status(500).json({ success: false, error: error?.message || "error" });
  }
});

router.post("/fee-estimate", async (req, res) => {
  try {
    const { urgency, privacyMode } = req.body as { urgency: "low" | "medium" | "high"; privacyMode: boolean };
    const mempool = await zcashService.getMempoolTransactions();
    const mempoolSize = typeof mempool === "object" ? Object.keys(mempool).length : 0;
    const optimalFee = feeService.calculateOptimalFee({ urgency, privacyMode, mempoolSize });
    const broadcastRec = feeService.recommendBroadcastTime(new Date().getUTCHours());
    res.json({ success: true, recommendedFee: optimalFee, broadcastRecommendation: broadcastRec, mempoolSize });
  } catch (error: any) {
    res.status(500).json({ success: false, error: error?.message || "error" });
  }
});

router.post("/simulate", async (req, res) => {
  try {
    const { fromAddress, toAddress, amount, fee } = req.body as { fromAddress: string; toAddress: string; amount: number; fee: number };
    const simulation = {
      hasShieldedInputs: zcashService.isShieldedAddress(fromAddress),
      hasShieldedOutputs: zcashService.isShieldedAddress(toAddress),
      amount,
      fee,
      timestamp: Math.floor(Date.now() / 1000),
    };
    const privacyMetrics = privacyService.calculatePrivacyScore(simulation);
    res.json({ success: true, simulation, privacy: privacyMetrics });
  } catch (error: any) {
    res.status(500).json({ success: false, error: error?.message || "error" });
  }
});

router.post("/batch", async (req, res) => {
  try {
    const { transactions } = req.body as { transactions: Array<{ toAddress: string; amount: number }> };
    const combined = await feeService.batchTransactions(transactions || []);
    const savingsReport = feeService.analyzeBatchingOpportunity(transactions || []);
    res.json({ success: true, combined, savings: savingsReport });
  } catch (error: any) {
    res.status(500).json({ success: false, error: error?.message || "error" });
  }
});

router.post("/address-transactions", async (req, res) => {
  try {
    const { address } = req.body as { address: string };
    const txs = await zcashService.getAddressTransactions(address);
    const analyzed = await Promise.all(
      (txs || []).map(async (tx) => {
        const analysis = await zcashService.analyzeTransaction(tx.txid);
        const privacy = privacyService.calculatePrivacyScore(analysis);
        return { ...tx, analysis, privacy };
      })
    );
    const scores = analyzed.map((it) => it.privacy.overallScore);
    const avg = scores.length ? Math.round(scores.reduce((a, b) => a + b, 0) / scores.length) : 0;
    const patterns = privacyService.detectPassThrough(analyzed.map((it) => ({ timestamp: it.analysis.timestamp, amount: it.analysis.amount })));
    res.json({ success: true, address, transactions: analyzed, patterns, overallPrivacyScore: avg });
  } catch (error: any) {
    res.status(500).json({ success: false, error: error?.message || "error" });
  }
});

router.post("/quick-check", async (req, res) => {
  try {
    const { address } = req.body as { address: string };
    const recentTxs = await zcashService.getRecentTransactions(address, 10);
    if (!recentTxs.length) {
      return res.json({ privacyScore: 100, message: "Address has no transaction history" });
    }
    const scores = recentTxs.map((tx) => privacyService.calculatePrivacyScore(tx).overallScore);
    const avgScore = Math.round(scores.reduce((a, b) => a + b, 0) / scores.length);
    res.json({ privacyScore: avgScore, transactionCount: recentTxs.length, isShielded: zcashService.isShieldedAddress(address) });
  } catch (error: any) {
    res.status(500).json({ success: false, error: error?.message || "error" });
  }
});

router.post("/address-score", async (req, res) => {
  try {
    const { address } = req.body as { address: string };
    const recentTxs = await zcashService.getRecentTransactions(address, 10);
    const scores = recentTxs.map((tx) => privacyService.calculatePrivacyScore(tx).overallScore);
    const avgScore = scores.length ? Math.round(scores.reduce((a, b) => a + b, 0) / scores.length) : 100;
    res.json({ score: avgScore });
  } catch (error: any) {
    res.status(500).json({ success: false, error: error?.message || "error" });
  }
});

export default router;

class FeeOptimizationService {
  private readonly STANDARD_FEE = 0.0001;

  calculateOptimalFee(params: { urgency: "low" | "medium" | "high"; privacyMode: boolean; mempoolSize: number }): number {
    if (params.privacyMode) {
      return this.STANDARD_FEE;
    }
    switch (params.urgency) {
      case "low":
        return this.STANDARD_FEE * 0.5;
      case "medium":
        return this.STANDARD_FEE;
      case "high":
        return this.STANDARD_FEE * 2;
      default:
        return this.STANDARD_FEE;
    }
  }

  async batchTransactions(transactions: any[]) {
    const combined = {
      recipients: transactions.map((tx) => ({ address: tx.toAddress, amount: tx.amount })),
      totalAmount: transactions.reduce((sum: number, tx: any) => sum + (tx.amount || 0), 0),
      estimatedFee: this.STANDARD_FEE,
    };
    return combined;
  }

  analyzeBatchingOpportunity(pendingTransactions: any[]) {
    if (pendingTransactions.length < 2) {
      return { shouldBatch: false, savings: 0 };
    }
    const individualFees = pendingTransactions.length * this.STANDARD_FEE;
    const batchedFee = this.STANDARD_FEE;
    const savings = individualFees - batchedFee;
    return {
      shouldBatch: true,
      transactionCount: pendingTransactions.length,
      individualCost: individualFees,
      batchedCost: batchedFee,
      savings,
      savingsPercent: ((savings / individualFees) * 100).toFixed(2),
    };
  }

  recommendBroadcastTime(currentHour: number) {
    const highActivityHours = [14, 15, 16, 17, 18, 19, 20];
    const isHighActivity = highActivityHours.includes(currentHour);
    return {
      shouldBroadcastNow: isHighActivity,
      reasoning: isHighActivity ? "High network activity - good for privacy" : "Low network activity - consider waiting for better privacy",
      recommendedTime: !isHighActivity ? `Wait ${Math.min(...highActivityHours.map((h) => (h - currentHour + 24) % 24))} hours` : "Now",
    };
  }
}

export default FeeOptimizationService;
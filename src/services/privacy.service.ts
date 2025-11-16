interface PrivacyMetrics {
  overallScore: number;
  leakageRisks: string[];
  recommendations: string[];
  metadata: {
    timingAnalysis: string;
    amountAnalysis: string;
    frequencyAnalysis: string;
  };
}

class PrivacyService {
  calculatePrivacyScore(txData: any): PrivacyMetrics {
    let score = 100;
    const risks: string[] = [];
    const recommendations: string[] = [];

    if (!txData.hasShieldedInputs && !txData.hasShieldedOutputs) {
      score -= 50;
      risks.push("Fully transparent transaction - zero privacy");
      recommendations.push("Use shielded (z-address) for sender and receiver");
    } else if (!txData.hasShieldedInputs || !txData.hasShieldedOutputs) {
      score -= 25;
      risks.push("Partially shielded - some metadata leaked");
      recommendations.push("Shield both sending and receiving addresses");
    }

    const timing = this.analyzeTransactionTiming(txData.timestamp);
    if (timing.suspicious) {
      score -= 15;
      risks.push(timing.risk);
      recommendations.push("Wait for higher network activity before broadcasting");
    }

    const amount = this.analyzeAmount(txData.amount);
    if (amount.isRoundNumber) {
      score -= 10;
      risks.push("Round number amount can create linkability patterns");
      recommendations.push("Add small random amount to break patterns (e.g., 1.05 instead of 1.0)");
    }

    const feeAnalysis = this.analyzeFee(txData.fee);
    if (feeAnalysis.overpaying) {
      score -= 5;
      risks.push("Overpaying fees creates unique fingerprint");
      recommendations.push(`Use recommended fee: ${feeAnalysis.recommended} ZEC`);
    }

    return {
      overallScore: Math.max(0, score),
      leakageRisks: risks,
      recommendations,
      metadata: {
        timingAnalysis: timing.analysis,
        amountAnalysis: amount.analysis,
        frequencyAnalysis: "Normal",
      },
    };
  }

  private analyzeTransactionTiming(timestamp: number) {
    const hour = new Date((timestamp || Math.floor(Date.now() / 1000)) * 1000).getHours();
    const isLowActivity = hour >= 2 && hour <= 6;
    return {
      suspicious: isLowActivity,
      risk: isLowActivity ? "Broadcasting during low-activity hours increases linkability" : "",
      analysis: isLowActivity ? "Low network activity period" : "Normal activity period",
    };
  }

  private analyzeAmount(amount: number) {
    const a = typeof amount === "number" ? amount : 0;
    const isRoundNumber = a % 1 === 0 || a % 0.1 === 0;
    return {
      isRoundNumber,
      analysis: isRoundNumber ? `Round amount (${a}) can create patterns` : "Amount appears random",
    };
  }

  private analyzeFee(actualFee: number) {
    const recommendedFee = 0.0001;
    const isOverpaying = (actualFee || recommendedFee) > recommendedFee * 1.5;
    return {
      overpaying: isOverpaying,
      recommended: recommendedFee,
      analysis: isOverpaying ? "Fee significantly higher than network standard" : "Fee within normal range",
    };
  }

  detectPassThrough(userTransactions: any[]) {
    const passThrough = userTransactions.filter((tx, idx) => {
      if (idx === 0) return false;
      const prevTx = userTransactions[idx - 1];
      const timeDiff = (tx.timestamp || 0) - (prevTx.timestamp || 0);
      const amountMatch = Math.abs((tx.amount || 0) - (prevTx.amount || 0)) < 0.001;
      return timeDiff < 3600 && amountMatch;
    });
    return {
      detected: passThrough.length > 0,
      count: passThrough.length,
      warning: passThrough.length > 0 ? "Pass-through pattern detected - wait longer between transactions" : null,
    };
  }
}

export default PrivacyService;
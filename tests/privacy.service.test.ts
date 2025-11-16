import PrivacyService from "../src/services/privacy.service";

describe("PrivacyService", () => {
  const privacyService = new PrivacyService();

  test("should give high score for fully shielded transaction", () => {
    const txData = {
      hasShieldedInputs: true,
      hasShieldedOutputs: true,
      amount: 1.23456,
      fee: 0.0001,
      timestamp: Math.floor(Date.now() / 1000),
    };
    const result = privacyService.calculatePrivacyScore(txData);
    expect(result.overallScore).toBeGreaterThan(80);
  });

  test("should penalize transparent transactions", () => {
    const txData = {
      hasShieldedInputs: false,
      hasShieldedOutputs: false,
      amount: 1.0,
      fee: 0.0001,
      timestamp: Math.floor(Date.now() / 1000),
    };
    const result = privacyService.calculatePrivacyScore(txData);
    expect(result.overallScore).toBeLessThan(50);
    expect(result.leakageRisks.length).toBeGreaterThan(0);
  });
});
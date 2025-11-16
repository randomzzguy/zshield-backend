import request from "supertest";
import app from "../src/app";

describe("Health endpoint", () => {
  it("returns ok and lightwalletdUrl", async () => {
    const res = await request(app).get("/health");
    expect(res.status).toBe(200);
    expect(res.body).toHaveProperty("status", "ok");
    expect(res.body).toHaveProperty("lightwalletdUrl");
  });
});
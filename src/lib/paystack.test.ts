import { createHmac } from "node:crypto";
import { afterEach, describe, expect, it } from "vitest";
import { initializeTransaction, paystackConfigured, validWebhookSignature, verifyFor } from "./paystack";

describe("Paystack safety", () => {
  afterEach(() => {
    delete process.env.PAYSTACK_SECRET_KEY;
    delete process.env.PAYSTACK_LIVE_MODE;
  });
  it("accepts only webhooks signed with our secret key", () => {
    process.env.PAYSTACK_SECRET_KEY = "sk_test_abc";
    const body = JSON.stringify({ event: "charge.success", data: { reference: "HC-1" } });
    const good = createHmac("sha512", "sk_test_abc").update(body).digest("hex");
    const bad = createHmac("sha512", "someone_else").update(body).digest("hex");
    expect(validWebhookSignature(body, good)).toBe(true);
    expect(validWebhookSignature(body, bad)).toBe(false);
    expect(validWebhookSignature(body + " ", good)).toBe(false);
    expect(validWebhookSignature(body, null)).toBe(false);
  });
  it("refuses live keys unless live mode is switched on on purpose", () => {
    process.env.PAYSTACK_SECRET_KEY = "sk_live_xyz";
    expect(paystackConfigured()).toBe(false);
    process.env.PAYSTACK_LIVE_MODE = "true";
    expect(paystackConfigured()).toBe(true);
    process.env.PAYSTACK_SECRET_KEY = "sk_test_abc";
    delete process.env.PAYSTACK_LIVE_MODE;
    expect(paystackConfigured()).toBe(true);
  });
});

describe("free purchases (₦0) never reach Paystack", () => {
  it("goes straight to the return page with the reference", async () => {
    const tx = await initializeTransaction({ email: "a@b.co", amountKobo: 0, reference: "FM-abc123", callbackUrl: "https://x.test/family-check/done", metadata: {} });
    expect(tx.authorization_url).toBe("https://x.test/family-check/done?trxref=FM-abc123&reference=FM-abc123");
  });
  it("counts a ₦0 purchase as paid without asking Paystack", async () => {
    const tx = await verifyFor("FM-abc123", 0);
    expect(tx.status).toBe("success");
    expect(tx.currency).toBe("NGN");
  });
});

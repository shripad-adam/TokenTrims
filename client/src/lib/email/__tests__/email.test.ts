import { beforeEach, describe, expect, it, vi } from "vitest";
import {
  __resetEmailSecurityForTests,
  checkEmailRateLimit,
  isDuplicateEmailSubmission,
  recordEmailSubmission,
} from "@/lib/email/rateLimit";
import {
  buildReportEmailHtml,
  buildReportEmailSubject,
  buildReportEmailText,
} from "@/lib/email/templates";
import { escapeHtml, sendReportEmailSchema } from "@/lib/email/validation";

const sendMock = vi.fn();

vi.mock("resend", () => ({
  Resend: class {
    emails = {
      send: sendMock,
    };
  },
}));

import { POST } from "@/app/api/send-report/route";

describe("Email Capture & Resend Integration", () => {
  beforeEach(() => {
    __resetEmailSecurityForTests();
    sendMock.mockReset();
    process.env.RESEND_API_KEY = "re_test_key_123";
    process.env.RESEND_FROM_EMAIL = "reports@tokentrims.test";
  });

  it("validates email input and rejects invalid emails", () => {
    const valid = sendReportEmailSchema.safeParse({
      name: "Alex Rivera",
      email: "ALEX@COMPANY.COM",
      companyName: "Acme AI",
    });
    expect(valid.success).toBe(true);
    if (valid.success) {
      expect(valid.data.email).toBe("alex@company.com");
    }

    expect(
      sendReportEmailSchema.safeParse({
        name: "A",
        email: "not-an-email",
      }).success
    ).toBe(false);
  });

  it("escapes HTML and generates both HTML and plain-text email templates", () => {
    expect(escapeHtml("<script>alert('x')</script>")).toBe(
      "&lt;script&gt;alert(&#39;x&#39;)&lt;/script&gt;"
    );

    const data = {
      recipientName: "Alex <script>",
      companyName: "Acme & Co",
      reportTitle: "Q4 Report",
      workloadCount: 2,
      currentMonthlyCost: 1200,
      optimizedMonthlyCost: 400,
      monthlySavings: 800,
      annualSavings: 9600,
      savingsPercentage: 66.7,
      reportUrl: "https://tokentrims.example/report/abc",
      appOrigin: "https://tokentrims.example",
    };
    const html = buildReportEmailHtml(data);
    const text = buildReportEmailText(data);
    const subject = buildReportEmailSubject(data);

    expect(html).not.toContain("<script>");
    expect(html).toContain("&lt;script&gt;");
    expect(html).toContain("$9,600");
    expect(text).toContain("$9,600");
    expect(subject).toContain("66.7%");
  });

  it("handles Resend API success and failure cleanly", async () => {
    const payload = {
      name: "Alex Rivera",
      email: "alex@company.com",
      workloads: [
        {
          id: "wl-e1",
          label: "Chatbot",
          providerId: "openai",
          modelId: "gpt-6.3-astra",
          requestsPerMonth: 10000,
          avgInputTokens: 1000,
          avgOutputTokens: 300,
          taskType: "chat",
          qualityRequirement: "good-enough-is-fine",
          repeatedPrefixPct: 40,
          batchablePct: 0,
        },
      ],
    };

    sendMock.mockResolvedValueOnce({ data: { id: "email_123" }, error: null });
    const okRes = await POST(
      new Request("http://localhost:3000/api/send-report", {
        method: "POST",
        headers: { "Content-Type": "application/json", "x-forwarded-for": "1.1.1.1" },
        body: JSON.stringify(payload),
      })
    );
    expect(okRes.status).toBe(200);
    expect(sendMock).toHaveBeenCalledTimes(1);

    // Duplicate submission via POST /api/send-report is blocked by SharedSecurityStore (429)
    const dupRes = await POST(
      new Request("http://localhost:3000/api/send-report", {
        method: "POST",
        headers: { "Content-Type": "application/json", "x-forwarded-for": "1.1.1.2" },
        body: JSON.stringify(payload),
      })
    );
    expect(dupRes.status).toBe(429);
    expect(sendMock).toHaveBeenCalledTimes(1);

    // Sync helper check preserved
    recordEmailSubmission("other@company.com", "r1", 1000);
    expect(isDuplicateEmailSubmission("other@company.com", "r1", 2000)).toBe(true);

    // Resend error path
    sendMock.mockResolvedValueOnce({
      data: null,
      error: { message: "Domain not verified" },
    });
    const failRes = await POST(
      new Request("http://localhost:3000/api/send-report", {
        method: "POST",
        headers: { "Content-Type": "application/json", "x-forwarded-for": "2.2.2.2" },
        body: JSON.stringify({ ...payload, email: "second@company.com" }),
      })
    );
    expect(failRes.status).toBe(502);
  });

  it("enforces email rate limit per client", () => {
    for (let i = 0; i < 5; i++) {
      expect(checkEmailRateLimit("ip-email-1", 1000).allowed).toBe(true);
    }
    expect(checkEmailRateLimit("ip-email-1", 1000).allowed).toBe(false);
  });
});

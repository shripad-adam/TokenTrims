import { escapeHtml, sanitizeHeaderText } from "./validation";

export interface ReportEmailData {
  recipientName: string;
  companyName?: string;
  reportTitle: string;
  workloadCount: number;
  currentMonthlyCost: number;
  optimizedMonthlyCost: number;
  monthlySavings: number;
  annualSavings: number;
  savingsPercentage: number;
  reportUrl: string;
  appOrigin: string;
}

function formatUsd(amount: number): string {
  return amount.toLocaleString("en-US", {
    style: "currency",
    currency: "USD",
    minimumFractionDigits: amount >= 1000 ? 0 : 2,
    maximumFractionDigits: amount >= 1000 ? 0 : 2,
  });
}

export function buildReportEmailSubject(data: ReportEmailData): string {
  const pct = data.savingsPercentage.toFixed(1);
  return sanitizeHeaderText(
    `Your TokenTrims Report: Save ${formatUsd(data.annualSavings)}/yr (${pct}%)`
  );
}

export function buildReportEmailHtml(data: ReportEmailData): string {
  const safeName = escapeHtml(data.recipientName);
  const safeCompany = data.companyName ? escapeHtml(data.companyName) : "";
  const safeTitle = escapeHtml(data.reportTitle);
  const safeUrl = escapeHtml(data.reportUrl);
  const safeOrigin = escapeHtml(data.appOrigin);

  return `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="utf-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1" />
  <title>${escapeHtml(buildReportEmailSubject(data))}</title>
</head>
<body style="margin:0;padding:0;background-color:#f1f5f9;font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',Roboto,sans-serif;color:#0f172a;">
  <table role="presentation" width="100%" cellspacing="0" cellpadding="0" style="padding:32px 16px;">
    <tr>
      <td align="center">
        <table role="presentation" width="100%" cellspacing="0" cellpadding="0" style="max-width:600px;background-color:#ffffff;border-radius:12px;overflow:hidden;border:1px solid #e2e8f0;">
          <tr>
            <td style="background-color:#0b1220;padding:24px 32px;">
              <p style="margin:0;font-size:20px;font-weight:700;color:#ffffff;letter-spacing:-0.02em;">
                Token<span style="color:#2dd4bf;">Trims</span>
              </p>
              <p style="margin:6px 0 0;font-size:13px;color:#94a3b8;">
                Deterministic LLM Cost Optimization Report
              </p>
            </td>
          </tr>
          <tr>
            <td style="padding:32px;">
              <p style="margin:0 0 12px;font-size:16px;">Hi ${safeName}${safeCompany ? ` (${safeCompany})` : ""},</p>
              <p style="margin:0 0 20px;font-size:14px;line-height:1.6;color:#475569;">
                Here is your requested summary for <strong>${safeTitle}</strong> across ${data.workloadCount} workload${data.workloadCount === 1 ? "" : "s"}.
              </p>

              <table role="presentation" width="100%" cellspacing="0" cellpadding="0" style="border-collapse:separate;border-spacing:8px 0;margin:0 -8px 24px;">
                <tr>
                  <td width="50%" style="background-color:#f8fafc;border:1px solid #e2e8f0;border-radius:8px;padding:14px;">
                    <p style="margin:0;font-size:11px;text-transform:uppercase;color:#64748b;">Current Monthly</p>
                    <p style="margin:4px 0 0;font-size:20px;font-weight:700;color:#0b1220;">${formatUsd(data.currentMonthlyCost)}</p>
                  </td>
                  <td width="50%" style="background-color:#f0fdfa;border:1px solid #99f6e4;border-radius:8px;padding:14px;">
                    <p style="margin:0;font-size:11px;text-transform:uppercase;color:#0f766e;">Optimized Monthly</p>
                    <p style="margin:4px 0 0;font-size:20px;font-weight:700;color:#115e59;">${formatUsd(data.optimizedMonthlyCost)}</p>
                  </td>
                </tr>
              </table>

              <table role="presentation" width="100%" cellspacing="0" cellpadding="0" style="background-color:#0b1220;border-radius:8px;padding:18px 20px;margin-bottom:24px;">
                <tr>
                  <td>
                    <p style="margin:0;font-size:12px;color:#94a3b8;text-transform:uppercase;">Potential Monthly Savings</p>
                    <p style="margin:4px 0 0;font-size:24px;font-weight:700;color:#2dd4bf;">${formatUsd(data.monthlySavings)} <span style="font-size:14px;color:#e2e8f0;">(${data.savingsPercentage.toFixed(1)}%)</span></p>
                  </td>
                  <td align="right">
                    <p style="margin:0;font-size:12px;color:#94a3b8;text-transform:uppercase;">Projected Annual</p>
                    <p style="margin:4px 0 0;font-size:24px;font-weight:700;color:#ffffff;">${formatUsd(data.annualSavings)}</p>
                  </td>
                </tr>
              </table>

              <p style="margin:0 0 24px;text-align:center;">
                <a href="${safeUrl}" style="display:inline-block;background-color:#0f766e;color:#ffffff;text-decoration:none;font-size:14px;font-weight:600;padding:12px 24px;border-radius:8px;">
                  View Full Optimization Report
                </a>
              </p>

              <p style="margin:0;font-size:12px;line-height:1.6;color:#64748b;">
                Calculations use verified provider pricing and a sequential pipeline to prevent double-counting. Actual savings depend on traffic patterns, cache hit rates, and model evaluation.
              </p>
            </td>
          </tr>
          <tr>
            <td style="background-color:#f8fafc;border-top:1px solid #e2e8f0;padding:16px 32px;text-align:center;font-size:12px;color:#64748b;">
              <a href="${safeOrigin}" style="color:#0f766e;text-decoration:none;font-weight:600;">Explore TokenTrims</a> · Run a new analysis anytime without sign-in.
            </td>
          </tr>
        </table>
      </td>
    </tr>
  </table>
</body>
</html>`;
}

export function buildReportEmailText(data: ReportEmailData): string {
  return [
    `TokenTrims — AI Cost Optimization Report`,
    ``,
    `Hi ${data.recipientName}${data.companyName ? ` (${data.companyName})` : ""},`,
    ``,
    `Summary for: ${data.reportTitle} (${data.workloadCount} workload${data.workloadCount === 1 ? "" : "s"})`,
    `- Current Monthly Cost:   ${formatUsd(data.currentMonthlyCost)}`,
    `- Optimized Monthly Cost: ${formatUsd(data.optimizedMonthlyCost)}`,
    `- Monthly Savings:        ${formatUsd(data.monthlySavings)} (${data.savingsPercentage.toFixed(1)}%)`,
    `- Projected Annual:       ${formatUsd(data.annualSavings)} (monthly × 12)`,
    ``,
    `View full report: ${data.reportUrl}`,
    `Explore TokenTrims: ${data.appOrigin}`,
    ``,
    `Note: Calculations use verified provider pricing and a sequential anti-double-counting pipeline.`,
  ].join("\n");
}

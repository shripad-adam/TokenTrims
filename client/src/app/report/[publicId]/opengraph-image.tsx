import { ImageResponse } from "next/og";
import { getReportByPublicId } from "@/lib/firestore/getReport";

export const size = {
  width: 1200,
  height: 630,
};

export const contentType = "image/png";

function formatUsd(amount: number): string {
  return amount.toLocaleString("en-US", {
    style: "currency",
    currency: "USD",
    maximumFractionDigits: amount >= 1000 ? 0 : 2,
  });
}

export default async function OpenGraphImage(props: {
  params: Promise<{ publicId: string }>;
}) {
  const { publicId } = await props.params;
  const result = await getReportByPublicId(publicId);

  const hasReport = result.ok;
  const headline = hasReport
    ? `Save ${formatUsd(result.report.annualSavings)}/yr`
    : "LLM Cost Optimization Report";
  const subline = hasReport
    ? `${formatUsd(result.report.currentMonthlyCost)}/mo → ${formatUsd(result.report.optimizedMonthlyCost)}/mo (${result.report.savingsPercentage.toFixed(1)}% reduction)`
    : "Analyze your AI workloads with verified provider pricing.";
  const metaLine = hasReport
    ? `${result.report.workloadCount} workload${result.report.workloadCount === 1 ? "" : "s"} · Deterministic TokenTrims pipeline`
    : "OpenAI · Anthropic · Gemini · Mistral · DeepSeek · Groq · Together AI";

  return new ImageResponse(
    (
      <div
        style={{
          height: "100%",
          width: "100%",
          display: "flex",
          flexDirection: "column",
          justifyContent: "space-between",
          backgroundColor: "#0b1220",
          padding: "64px",
          color: "#ffffff",
          fontFamily: "sans-serif",
        }}
      >
        <div style={{ display: "flex", alignItems: "center", gap: "12px" }}>
          <div
            style={{
              width: "16px",
              height: "16px",
              borderRadius: "999px",
              backgroundColor: "#2dd4bf",
            }}
          />
          <span style={{ fontSize: "34px", fontWeight: 700, letterSpacing: "-0.02em" }}>
            Token<span style={{ color: "#2dd4bf" }}>Trims</span>
          </span>
        </div>

        <div style={{ display: "flex", flexDirection: "column", gap: "20px" }}>
          <span style={{ fontSize: "24px", color: "#94a3b8", textTransform: "uppercase" }}>
            Shared AI Cost Optimization Report
          </span>
          <span
            style={{
              fontSize: "76px",
              fontWeight: 700,
              lineHeight: 1.05,
              color: "#2dd4bf",
              letterSpacing: "-0.03em",
            }}
          >
            {headline}
          </span>
          <span style={{ fontSize: "30px", color: "#e2e8f0" }}>{subline}</span>
        </div>

        <div
          style={{
            display: "flex",
            justifyContent: "space-between",
            alignItems: "center",
            borderTop: "1px solid #1e293b",
            paddingTop: "24px",
            fontSize: "22px",
            color: "#94a3b8",
          }}
        >
          <span>{metaLine}</span>
          <span style={{ color: "#5eead4" }}>token-trims.vercel.app</span>
        </div>
      </div>
    ),
    { ...size }
  );
}

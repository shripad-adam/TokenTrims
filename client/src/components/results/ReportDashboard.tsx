"use client";

import { useState } from "react";
import Link from "next/link";
import {
  AlertCircle,
  BookmarkPlus,
  CheckCircle2,
  ExternalLink,
  Info,
  Loader2,
  Plus,
  TrendingDown,
} from "lucide-react";
import {
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Separator } from "@/components/ui/separator";
import { PROVIDER_BY_ID } from "@/constants/providers";
import type { PublicReportDTO } from "@/lib/firestore/reportTypes";
import type { WorkloadEntry } from "@/types/workload";
import { CopyReportLinkButton } from "./CopyReportLinkButton";
import { EmailCaptureForm } from "./EmailCaptureForm";

interface ReportDashboardProps {
  report: PublicReportDTO;
  /** True on /report/[publicId] read-only shared links. */
  isPublicView?: boolean;
  /** Confirmed workloads (present on /results to allow Save Report & Email recompute). */
  workloads?: WorkloadEntry[];
  routingSimplePct?: number;
  includeCommittedCapacity?: boolean;
}

function formatUsd(value: number): string {
  if (!Number.isFinite(value)) return "$0.00";
  if (Math.abs(value) >= 1000) {
    return value.toLocaleString("en-US", {
      style: "currency",
      currency: "USD",
      maximumFractionDigits: 0,
    });
  }
  return value.toLocaleString("en-US", {
    style: "currency",
    currency: "USD",
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  });
}

function formatRate(rate: number | null): string {
  if (rate === null) return "N/A";
  return `$${rate.toFixed(rate < 0.1 ? 3 : 2)}/M`;
}

function formatDate(iso: string): string {
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return iso;
  return date.toLocaleDateString("en-US", {
    year: "numeric",
    month: "short",
    day: "numeric",
  });
}

const LEVER_COLORS: Record<string, string> = {
  "model-downgrade": "#0f766e",
  "prompt-caching": "#0369a1",
  "batch-processing": "#4338ca",
  "smart-routing": "#b45309",
  "committed-capacity": "#475569",
};

export function ReportDashboard({
  report,
  isPublicView = false,
  workloads,
  routingSimplePct,
  includeCommittedCapacity,
}: ReportDashboardProps) {
  const [savedPublicId, setSavedPublicId] = useState<string | null>(
    isPublicView ? report.publicId : null
  );
  const [isSaving, setIsSaving] = useState(false);
  const [saveFeedback, setSaveFeedback] = useState<{
    kind: "idle" | "success" | "error";
    message: string;
  }>({ kind: "idle", message: "" });

  const handleSaveReport = async (makePublic: boolean) => {
    if (!workloads || workloads.length === 0) return;
    setIsSaving(true);
    setSaveFeedback({ kind: "idle", message: "" });

    try {
      const response = await fetch("/api/reports", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          workloads,
          reportTitle: report.reportTitle,
          routingSimplePct,
          includeCommittedCapacity,
          makePublic,
        }),
      });

      const payload = (await response.json().catch(() => null)) as
        | { publicId?: string; deduplicated?: boolean; error?: string }
        | null;

      if (!response.ok || !payload?.publicId) {
        setSaveFeedback({
          kind: "error",
          message:
            payload?.error ??
            "Could not save report to Firebase right now. Your results remain available here.",
        });
        return;
      }

      setSavedPublicId(payload.publicId);
      setSaveFeedback({
        kind: "success",
        message: payload.deduplicated
          ? "Report already saved in Firestore — sharing link is ready below."
          : makePublic
            ? "Report saved to Firestore with a shareable public link."
            : "Report saved privately to Firestore.",
      });
    } catch {
      setSaveFeedback({
        kind: "error",
        message: "Network error while saving report. Please try again.",
      });
    } finally {
      setIsSaving(false);
    }
  };

  const comparisonChartData = [
    {
      name: "Current Spend",
      amount: Number(report.currentMonthlyCost.toFixed(2)),
      color: "#0b1220",
    },
    {
      name: "Optimized Spend",
      amount: Number(report.optimizedMonthlyCost.toFixed(2)),
      color: "#0f766e",
    },
    {
      name: "Monthly Savings",
      amount: Number(report.monthlySavings.toFixed(2)),
      color: "#14b8a6",
    },
  ];

  const optimizationChartData = report.optimizationBreakdown.map((lever) => ({
    name: lever.label.replace(" (20% Assumption)", ""),
    savings: Number(lever.savingsAmount.toFixed(2)),
    pct: lever.contributionPct,
    color: LEVER_COLORS[lever.key] ?? "#475569",
  }));

  const publicUrlPath = savedPublicId ? `/report/${savedPublicId}` : null;

  return (
    <div className="space-y-8">
      {/* 2.1 Dashboard Header */}
      <div className="rounded-2xl border border-slate-200/90 bg-white p-6 shadow-xs">
        <div className="flex flex-col gap-4 lg:flex-row lg:items-end lg:justify-between">
          <div>
            <div className="flex flex-wrap items-center gap-2">
              <Badge variant="teal" className="text-[11px]">
                {isPublicView ? "Shared Public Report" : "Confirmed Analysis"}
              </Badge>
              <Badge variant="outline" className="font-mono text-[11px]">
                Generated {formatDate(report.createdAt)}
              </Badge>
              <Badge variant="secondary" className="text-[11px]">
                {report.workloadCount}{" "}
                {report.workloadCount === 1 ? "workload" : "workloads"}
              </Badge>
            </div>
            <h1 className="mt-3 text-2xl font-semibold tracking-tight text-[#0b1220] sm:text-3xl">
              Your AI Cost Optimization Report
            </h1>
            <p className="mt-1.5 text-sm text-slate-600 sm:text-base">
              Discover how much your application can save with intelligent model
              selection and workload optimization.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2.5">
            {!isPublicView && workloads && workloads.length > 0 && (
              <Button
                type="button"
                variant="teal"
                size="sm"
                disabled={isSaving}
                onClick={() => handleSaveReport(true)}
              >
                {isSaving ? (
                  <Loader2 className="h-3.5 w-3.5 animate-spin" />
                ) : (
                  <BookmarkPlus className="h-3.5 w-3.5" />
                )}
                Save Report
              </Button>
            )}

            {publicUrlPath && (
              <CopyReportLinkButton url={publicUrlPath} label="Copy Report Link" />
            )}

            <Button type="button" variant="default" size="sm" asChild>
              <Link href="/analyze">
                <Plus className="h-3.5 w-3.5" />
                Start New Analysis
              </Link>
            </Button>
          </div>
        </div>

        {saveFeedback.kind === "success" && (
          <div
            role="status"
            className="mt-4 flex flex-wrap items-center justify-between gap-2 rounded-lg border border-teal-200 bg-teal-50 px-3.5 py-2.5 text-xs text-teal-950"
          >
            <div className="flex items-center gap-2">
              <CheckCircle2 className="h-4 w-4 shrink-0 text-teal-700" />
              <span>{saveFeedback.message}</span>
            </div>
            {publicUrlPath && (
              <Link
                href={publicUrlPath}
                className="inline-flex items-center gap-1 font-semibold text-teal-800 hover:underline"
              >
                Open public link
                <ExternalLink className="h-3 w-3" />
              </Link>
            )}
          </div>
        )}

        {saveFeedback.kind === "error" && (
          <div
            role="alert"
            className="mt-4 flex items-start gap-2 rounded-lg border border-amber-200 bg-amber-50 px-3.5 py-2.5 text-xs text-amber-950"
          >
            <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-amber-700" />
            <span>{saveFeedback.message}</span>
          </div>
        )}
      </div>

      {/* 2.2 Summary Cards */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <Card className="border-slate-200/90 bg-white">
          <CardContent className="p-5">
            <p className="text-[11px] font-medium uppercase tracking-wider text-slate-500">
              Current Monthly Cost
            </p>
            <p className="mt-1.5 font-mono text-2xl font-semibold text-[#0b1220]">
              {formatUsd(report.currentMonthlyCost)}
            </p>
            <p className="mt-1 text-xs text-slate-500">
              Baseline list-price expenditure
            </p>
          </CardContent>
        </Card>

        <Card className="border-teal-200 bg-teal-50/50">
          <CardContent className="p-5">
            <p className="text-[11px] font-medium uppercase tracking-wider text-teal-800">
              Optimized Monthly Cost
            </p>
            <p className="mt-1.5 font-mono text-2xl font-semibold text-teal-950">
              {formatUsd(report.optimizedMonthlyCost)}
            </p>
            <p className="mt-1 flex items-center gap-1 text-xs font-medium text-teal-700">
              <TrendingDown className="h-3.5 w-3.5" />
              {report.savingsPercentage.toFixed(1)}% cost reduction
            </p>
          </CardContent>
        </Card>

        <Card className="border-slate-200/90 bg-white">
          <CardContent className="p-5">
            <p className="text-[11px] font-medium uppercase tracking-wider text-slate-500">
              Potential Monthly Savings
            </p>
            <p className="mt-1.5 font-mono text-2xl font-semibold text-teal-700">
              {formatUsd(report.monthlySavings)}
            </p>
            <p className="mt-1 text-xs text-slate-500">
              {report.savingsPercentage.toFixed(1)}% saved every month
            </p>
          </CardContent>
        </Card>

        <Card className="border-[#0b1220] bg-[#0b1220] text-white">
          <CardContent className="p-5">
            <p className="text-[11px] font-medium uppercase tracking-wider text-slate-400">
              Projected Annual Savings
            </p>
            <p className="mt-1.5 font-mono text-2xl font-semibold text-teal-300">
              {formatUsd(report.annualSavings)}
            </p>
            <p className="mt-1 text-xs text-slate-400">
              Monthly savings × 12
            </p>
          </CardContent>
        </Card>
      </div>

      {/* 2.3 Current vs Optimized Comparison & 2.6 Optimization Breakdown Charts */}
      <div className="grid grid-cols-1 gap-5 lg:grid-cols-2">
        <Card className="border-slate-200/90 bg-white">
          <CardHeader className="pb-2">
            <CardTitle className="text-sm font-semibold text-[#0b1220]">
              Current vs Optimized Monthly Spend
            </CardTitle>
            <CardDescription className="text-xs">
              Total savings: {formatUsd(report.monthlySavings)}/mo (
              {report.savingsPercentage.toFixed(1)}%)
            </CardDescription>
          </CardHeader>
          <CardContent className="h-72 pt-2">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart
                data={comparisonChartData}
                margin={{ top: 8, right: 16, left: 4, bottom: 16 }}
              >
                <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
                <XAxis dataKey="name" tick={{ fontSize: 11, fill: "#475569" }} />
                <YAxis
                  tick={{ fontSize: 10, fill: "#475569" }}
                  tickFormatter={(v) => `$${v}`}
                />
                <Tooltip
                  formatter={(value) => [
                    formatUsd(Number(value ?? 0)),
                    "Amount",
                  ]}
                />
                <Bar dataKey="amount" radius={[6, 6, 0, 0]}>
                  {comparisonChartData.map((entry) => (
                    <Cell key={entry.name} fill={entry.color} />
                  ))}
                </Bar>
              </BarChart>
            </ResponsiveContainer>
          </CardContent>
        </Card>

        <Card className="border-slate-200/90 bg-white">
          <CardHeader className="pb-2">
            <CardTitle className="text-sm font-semibold text-[#0b1220]">
              Incremental Savings by Optimization Lever
            </CardTitle>
            <CardDescription className="text-xs">
              Sequential pipeline — zero double-counting across levers.
            </CardDescription>
          </CardHeader>
          <CardContent className="h-72 pt-2">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart
                data={optimizationChartData}
                margin={{ top: 8, right: 16, left: 4, bottom: 24 }}
              >
                <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
                <XAxis
                  dataKey="name"
                  tick={{ fontSize: 10, fill: "#475569" }}
                  angle={-12}
                  textAnchor="end"
                  interval={0}
                />
                <YAxis
                  tick={{ fontSize: 10, fill: "#475569" }}
                  tickFormatter={(v) => `$${v}`}
                />
                <Tooltip
                  formatter={(value) => [
                    formatUsd(Number(value ?? 0)),
                    "Incremental Savings",
                  ]}
                />
                <Bar dataKey="savings" radius={[6, 6, 0, 0]}>
                  {optimizationChartData.map((entry) => (
                    <Cell key={entry.name} fill={entry.color} />
                  ))}
                </Bar>
              </BarChart>
            </ResponsiveContainer>
          </CardContent>
        </Card>
      </div>

      {/* 2.6 Optimization Breakdown Status List */}
      <Card className="border-slate-200/90 bg-white">
        <CardHeader className="pb-3">
          <CardTitle className="text-base text-[#0b1220]">
            Optimization Lever Breakdown
          </CardTitle>
          <CardDescription className="text-xs">
            Exact dollar contribution, share of total savings, and status for each
            sequential optimization technique.
          </CardDescription>
        </CardHeader>
        <CardContent className="overflow-x-auto">
          <table className="w-full min-w-[600px] text-left text-xs">
            <thead>
              <tr className="border-b border-slate-200 text-[11px] uppercase tracking-wider text-slate-500">
                <th className="py-2 pr-3 font-medium">Optimization Technique</th>
                <th className="py-2 px-3 font-medium">Status</th>
                <th className="py-2 px-3 font-medium text-right">Monthly Savings</th>
                <th className="py-2 px-3 font-medium text-right">% of Savings</th>
                <th className="py-2 pl-3 font-medium">Explanation</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {report.optimizationBreakdown.map((lever) => (
                <tr key={lever.key}>
                  <td className="py-2.5 pr-3 font-medium text-slate-800 whitespace-nowrap">
                    {lever.label}
                  </td>
                  <td className="py-2.5 px-3">
                    {lever.applied ? (
                      <Badge variant="teal" className="text-[10px]">
                        Applied
                      </Badge>
                    ) : (
                      <Badge variant="outline" className="text-[10px]">
                        Not applied
                      </Badge>
                    )}
                  </td>
                  <td className="py-2.5 px-3 text-right font-mono font-semibold text-teal-700">
                    {formatUsd(lever.savingsAmount)}
                  </td>
                  <td className="py-2.5 px-3 text-right font-mono text-slate-700">
                    {lever.contributionPct.toFixed(1)}%
                  </td>
                  <td className="py-2.5 pl-3 text-slate-500">{lever.reason}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </CardContent>
      </Card>

      {/* 2.4 Per-Workload Breakdown Table */}
      <Card className="border-slate-200/90 bg-white">
        <CardHeader className="pb-3">
          <CardTitle className="text-base text-[#0b1220]">
            Per-Workload Breakdown
          </CardTitle>
          <CardDescription className="text-xs">
            Detailed monthly spend and savings for each analyzed workload.
          </CardDescription>
        </CardHeader>
        <CardContent className="overflow-x-auto">
          <table className="w-full min-w-[760px] text-left text-xs">
            <thead>
              <tr className="border-b border-slate-200 text-[11px] uppercase tracking-wider text-slate-500">
                <th className="py-2 pr-3 font-medium">Workload Name</th>
                <th className="py-2 px-2 font-medium">Provider</th>
                <th className="py-2 px-2 font-medium">Current Model</th>
                <th className="py-2 px-2 font-medium">Recommended</th>
                <th className="py-2 px-2 font-medium text-right">Requests/mo</th>
                <th className="py-2 px-2 font-medium text-right">Current</th>
                <th className="py-2 px-2 font-medium text-right">Optimized</th>
                <th className="py-2 px-2 font-medium text-right">Savings</th>
                <th className="py-2 pl-2 font-medium text-right">%</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {report.workloadBreakdown.map((wl) => {
                const provider = PROVIDER_BY_ID[wl.providerId];
                return (
                  <tr key={wl.workloadId}>
                    <td className="py-3 pr-3 font-semibold text-slate-900">
                      {wl.label}
                    </td>
                    <td className="py-3 px-2 text-slate-600">
                      {provider?.shortName ?? wl.providerId}
                    </td>
                    <td className="py-3 px-2 text-slate-700">
                      {wl.currentModelName}
                    </td>
                    <td className="py-3 px-2 font-medium text-teal-700">
                      {wl.recommendedModelName}
                    </td>
                    <td className="py-3 px-2 text-right font-mono text-slate-600">
                      {wl.requestsPerMonth.toLocaleString()}
                    </td>
                    <td className="py-3 px-2 text-right font-mono text-slate-700">
                      {formatUsd(wl.currentMonthlyCost)}
                    </td>
                    <td className="py-3 px-2 text-right font-mono text-slate-900">
                      {formatUsd(wl.optimizedMonthlyCost)}
                    </td>
                    <td className="py-3 px-2 text-right font-mono font-semibold text-teal-700">
                      {formatUsd(wl.monthlySavings)}
                    </td>
                    <td className="py-3 pl-2 text-right font-mono font-semibold text-teal-700">
                      {wl.savingsPercentage.toFixed(1)}%
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </CardContent>
      </Card>

      {/* 2.5 Model Alternatives Comparison */}
      <div className="space-y-4">
        <h2 className="text-lg font-semibold text-[#0b1220]">
          Model Alternatives Comparison
        </h2>
        {report.modelRecommendations.map((rec) => (
          <Card key={rec.workloadId} className="border-slate-200/90 bg-white">
            <CardHeader className="pb-3">
              <CardTitle className="text-sm font-semibold text-[#0b1220]">
                {rec.workloadLabel}
              </CardTitle>
              <CardDescription className="text-xs">
                Current: {rec.currentModelName} · Recommended:{" "}
                <span className="font-semibold text-teal-700">
                  {rec.recommendedModelName}
                </span>
              </CardDescription>
            </CardHeader>
            <Separator />
            <CardContent className="overflow-x-auto pt-4">
              {rec.alternatives.length === 0 ? (
                <p className="text-xs text-slate-500">
                  Current model is already the lowest-cost verified option matching
                  this workload&apos;s quality requirement.
                </p>
              ) : (
                <table className="w-full min-w-[680px] text-left text-xs">
                  <thead>
                    <tr className="border-b border-slate-200 text-[11px] uppercase tracking-wider text-slate-500">
                      <th className="py-2 pr-3 font-medium">Model Name</th>
                      <th className="py-2 px-2 font-medium">Provider</th>
                      <th className="py-2 px-2 font-medium text-right">Input</th>
                      <th className="py-2 px-2 font-medium text-right">Output</th>
                      <th className="py-2 px-2 font-medium">Quality Tier</th>
                      <th className="py-2 px-2 font-medium text-right">Est. Cost</th>
                      <th className="py-2 pl-2 font-medium text-right">Est. Savings</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {rec.alternatives.map((alt) => {
                      const isRecommended =
                        alt.modelId === rec.recommendedModelId;
                      const provider = PROVIDER_BY_ID[alt.providerId];
                      return (
                        <tr
                          key={alt.modelId}
                          className={isRecommended ? "bg-teal-50/50" : undefined}
                        >
                          <td className="py-2.5 pr-3 font-medium text-slate-900">
                            <span className="inline-flex flex-wrap items-center gap-1.5">
                              {alt.displayName}
                              {isRecommended && (
                                <Badge variant="teal" className="text-[10px]">
                                  Recommended
                                </Badge>
                              )}
                            </span>
                          </td>
                          <td className="py-2.5 px-2 text-slate-600">
                            {provider?.shortName ?? alt.providerId}
                          </td>
                          <td className="py-2.5 px-2 text-right font-mono text-slate-700">
                            {formatRate(alt.inputPricePerM)}
                          </td>
                          <td className="py-2.5 px-2 text-right font-mono text-slate-700">
                            {formatRate(alt.outputPricePerM)}
                          </td>
                          <td className="py-2.5 px-2">
                            <Badge variant="outline" className="text-[10px]">
                              {alt.qualityTier}
                            </Badge>
                          </td>
                          <td className="py-2.5 px-2 text-right font-mono text-slate-900">
                            {formatUsd(alt.estimatedMonthlyCost)}
                          </td>
                          <td className="py-2.5 pl-2 text-right font-mono font-semibold text-teal-700">
                            {formatUsd(alt.estimatedSavings)}
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              )}
            </CardContent>
          </Card>
        ))}
      </div>

      {/* Conditional Savings Callout (Meterline >$1,000/mo or honest <$50/mo) */}
      {report.monthlySavings > 1000 && (
        <Card className="border-teal-300 bg-[#0b1220] text-white">
          <CardContent className="flex flex-col gap-4 p-6 sm:flex-row sm:items-center sm:justify-between">
            <div className="max-w-xl">
              <Badge variant="teal" className="mb-2 text-[11px]">
                High-Savings Opportunity
              </Badge>
              <h2 className="text-lg font-semibold text-white">
                You could save {formatUsd(report.annualSavings)}/year — capture even
                more with Meterline
              </h2>
              <p className="mt-1 text-xs leading-relaxed text-slate-300">
                Workloads saving over $1,000/month qualify for Meterline&apos;s
                committed-use capacity discounts and managed model-routing gateway
                (modeled here as an illustrative 20% assumption on remaining spend).
              </p>
            </div>
            <Button variant="teal" size="sm" asChild className="shrink-0">
              <a href="#email-report-section">Book a Meterline Review</a>
            </Button>
          </CardContent>
        </Card>
      )}

      {report.monthlySavings < 50 && (
        <Card className="border-slate-200 bg-slate-50">
          <CardContent className="flex flex-col gap-3 p-5 sm:flex-row sm:items-center sm:justify-between">
            <div>
              <p className="text-sm font-semibold text-[#0b1220]">
                Your stack is already cost-efficient
              </p>
              <p className="mt-0.5 text-xs text-slate-600">
                Estimated savings are under $50/month. We won&apos;t invent savings —
                leave your email below to be notified when provider prices drop for
                your stack.
              </p>
            </div>
            {!isPublicView && (
              <Button variant="outline" size="sm" asChild className="shrink-0">
                <a href="#email-report-section">Price-Drop Alerts</a>
              </Button>
            )}
          </CardContent>
        </Card>
      )}

      {/* Email Capture Section */}
      {!isPublicView && (
        <div id="email-report-section">
          <EmailCaptureForm
            reportPublicId={savedPublicId ?? undefined}
            workloads={workloads}
            routingSimplePct={routingSimplePct}
            includeCommittedCapacity={includeCommittedCapacity}
          />
        </div>
      )}

      {/* Calculation Assumptions */}
      <Card className="border-slate-200/90 bg-slate-50/70">
        <CardHeader className="pb-2">
          <div className="flex items-center gap-2">
            <Info className="h-4 w-4 text-teal-700" />
            <CardTitle className="text-sm text-[#0b1220]">
              Calculation Methodology &amp; Assumptions
            </CardTitle>
          </div>
          <CardDescription className="text-xs">
            Pricing database version: {report.pricingVersion} · Expires{" "}
            {formatDate(report.expiresAt)}
          </CardDescription>
        </CardHeader>
        <CardContent>
          <ul className="list-disc space-y-1 pl-4 text-xs text-slate-600">
            {report.calculationAssumptions.slice(0, 10).map((item, idx) => (
              <li key={idx}>{item}</li>
            ))}
          </ul>
        </CardContent>
      </Card>
    </div>
  );
}

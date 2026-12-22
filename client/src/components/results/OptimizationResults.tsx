"use client";

import {
  AlertTriangle,
  ArrowDownRight,
  CheckCircle2,
  ExternalLink,
  Info,
  SlidersHorizontal,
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
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Separator } from "@/components/ui/separator";
import { PROVIDER_BY_ID } from "@/constants/providers";
import type { OptimizationResult } from "@/lib/cost-engine";

interface OptimizationResultsProps {
  result: OptimizationResult;
  routingSimplePct: number;
  includeCommittedCapacity: boolean;
  onRoutingSplitChange: (pct: number) => void;
  onCommittedCapacityToggle: (enabled: boolean) => void;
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

export function OptimizationResults({
  result,
  routingSimplePct,
  includeCommittedCapacity,
  onRoutingSplitChange,
  onCommittedCapacityToggle,
}: OptimizationResultsProps) {
  const stageChartData = result.aggregateStages.map((stage) => ({
    name: stage.label.replace(" (20%)", ""),
    costAfter: Number(stage.costAfter.toFixed(2)),
    savings: Number(stage.incrementalSavings.toFixed(2)),
    key: stage.key,
  }));

  const leverChartData = [
    {
      name: "Downgrade",
      savings: Number(result.totalsByLever.modelDowngradeSavings.toFixed(2)),
      color: "#0f766e",
    },
    {
      name: "Caching",
      savings: Number(result.totalsByLever.cachingSavings.toFixed(2)),
      color: "#0369a1",
    },
    {
      name: "Batch",
      savings: Number(result.totalsByLever.batchSavings.toFixed(2)),
      color: "#4338ca",
    },
    {
      name: "Routing",
      savings: Number(result.totalsByLever.routingSavings.toFixed(2)),
      color: "#b45309",
    },
    {
      name: "Committed (20%)",
      savings: Number(result.totalsByLever.committedCapacitySavings.toFixed(2)),
      color: "#475569",
    },
  ];

  return (
    <section
      id="optimization-results"
      aria-label="Optimization Results"
      className="space-y-6 pt-2"
    >
      <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <div className="flex items-center gap-2">
            <Badge variant="teal" className="text-[11px]">
              Deterministic calculation
            </Badge>
            <Badge variant="outline" className="text-[11px]">
              No double-counting pipeline
            </Badge>
          </div>
          <h2 className="mt-2 text-2xl font-semibold tracking-tight text-[#0b1220]">
            Optimization Results
          </h2>
          <p className="mt-1 text-sm text-slate-600">
            Sequential expenditure analysis across {result.workloads.length}{" "}
            confirmed workload{result.workloads.length === 1 ? "" : "s"} using verified
            provider pricing.
          </p>
        </div>

        {/* Live Configurable Controls */}
        <div className="flex flex-wrap items-center gap-4 rounded-xl border border-slate-200 bg-white px-4 py-2.5 text-xs">
          <div className="flex items-center gap-2">
            <SlidersHorizontal className="h-3.5 w-3.5 text-teal-700" />
            <label htmlFor="routing-split-slider" className="font-medium text-slate-700">
              Routing split: {Math.round(routingSimplePct * 100)}% simple
            </label>
            <input
              id="routing-split-slider"
              type="range"
              min={0}
              max={100}
              step={5}
              value={Math.round(routingSimplePct * 100)}
              onChange={(e) => onRoutingSplitChange(Number(e.target.value) / 100)}
              className="h-1.5 w-24 cursor-pointer accent-teal-600"
            />
          </div>

          <label className="flex cursor-pointer items-center gap-2 font-medium text-slate-700">
            <input
              type="checkbox"
              checked={includeCommittedCapacity}
              onChange={(e) => onCommittedCapacityToggle(e.target.checked)}
              className="h-3.5 w-3.5 rounded accent-teal-600"
            />
            <span>Include 20% committed assumption</span>
          </label>
        </div>
      </div>

      {/* KPI Summary Cards */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <Card className="border-slate-200/90 bg-white">
          <CardContent className="p-5">
            <p className="text-[11px] font-medium uppercase tracking-wider text-slate-500">
              Current Monthly Cost
            </p>
            <p className="mt-1.5 font-mono text-2xl font-semibold text-[#0b1220]">
              {formatUsd(result.currentMonthlyCost)}
            </p>
            <p className="mt-1 text-xs text-slate-500">
              Baseline list-price spend
            </p>
          </CardContent>
        </Card>

        <Card className="border-teal-200 bg-teal-50/50">
          <CardContent className="p-5">
            <p className="text-[11px] font-medium uppercase tracking-wider text-teal-800">
              Optimized Monthly Cost
            </p>
            <p className="mt-1.5 font-mono text-2xl font-semibold text-teal-950">
              {formatUsd(result.optimizedMonthlyCost)}
            </p>
            <p className="mt-1 flex items-center gap-1 text-xs font-medium text-teal-700">
              <TrendingDown className="h-3.5 w-3.5" />
              {result.savingsPct.toFixed(1)}% total reduction
            </p>
          </CardContent>
        </Card>

        <Card className="border-slate-200/90 bg-white">
          <CardContent className="p-5">
            <p className="text-[11px] font-medium uppercase tracking-wider text-slate-500">
              Monthly Savings
            </p>
            <p className="mt-1.5 font-mono text-2xl font-semibold text-teal-700">
              {formatUsd(result.monthlySavings)}
            </p>
            <p className="mt-1 text-xs text-slate-500">
              Baseline minus final spend
            </p>
          </CardContent>
        </Card>

        <Card className="border-[#0b1220] bg-[#0b1220] text-white">
          <CardContent className="p-5">
            <p className="text-[11px] font-medium uppercase tracking-wider text-slate-400">
              Annual Savings
            </p>
            <p className="mt-1.5 font-mono text-2xl font-semibold text-teal-300">
              {formatUsd(result.annualSavings)}
            </p>
            <p className="mt-1 text-xs text-slate-400">
              Monthly savings × 12
            </p>
          </CardContent>
        </Card>
      </div>

      {/* Charts */}
      <div className="grid grid-cols-1 gap-5 lg:grid-cols-2">
        <Card className="border-slate-200/90 bg-white">
          <CardHeader className="pb-2">
            <CardTitle className="text-sm font-semibold text-[#0b1220]">
              Sequential Spend Reduction
            </CardTitle>
            <CardDescription className="text-xs">
              Remaining monthly expenditure after each optimization stage.
            </CardDescription>
          </CardHeader>
          <CardContent className="h-64 pt-2">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart
                data={stageChartData}
                margin={{ top: 8, right: 12, left: 4, bottom: 20 }}
              >
                <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
                <XAxis
                  dataKey="name"
                  tick={{ fontSize: 10, fill: "#475569" }}
                  angle={-15}
                  textAnchor="end"
                  interval={0}
                />
                <YAxis
                  tick={{ fontSize: 10, fill: "#475569" }}
                  tickFormatter={(v) => `$${v}`}
                />
                <Tooltip
                  formatter={(value) => [formatUsd(Number(value ?? 0)), "Monthly Spend"]}
                />
                <Bar dataKey="costAfter" radius={[4, 4, 0, 0]}>
                  {stageChartData.map((entry) => (
                    <Cell
                      key={entry.key}
                      fill={entry.key === "baseline" ? "#0b1220" : "#0f766e"}
                    />
                  ))}
                </Bar>
              </BarChart>
            </ResponsiveContainer>
          </CardContent>
        </Card>

        <Card className="border-slate-200/90 bg-white">
          <CardHeader className="pb-2">
            <CardTitle className="text-sm font-semibold text-[#0b1220]">
              Incremental Savings by Lever
            </CardTitle>
            <CardDescription className="text-xs">
              Non-overlapping monthly dollar savings captured at each step.
            </CardDescription>
          </CardHeader>
          <CardContent className="h-64 pt-2">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart
                data={leverChartData}
                margin={{ top: 8, right: 12, left: 4, bottom: 20 }}
              >
                <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
                <XAxis
                  dataKey="name"
                  tick={{ fontSize: 11, fill: "#475569" }}
                  interval={0}
                />
                <YAxis
                  tick={{ fontSize: 10, fill: "#475569" }}
                  tickFormatter={(v) => `$${v}`}
                />
                <Tooltip
                  formatter={(value) => [formatUsd(Number(value ?? 0)), "Incremental Savings"]}
                />
                <Bar dataKey="savings" radius={[4, 4, 0, 0]}>
                  {leverChartData.map((entry) => (
                    <Cell key={entry.name} fill={entry.color} />
                  ))}
                </Bar>
              </BarChart>
            </ResponsiveContainer>
          </CardContent>
        </Card>
      </div>

      {/* Unavailable optimization warnings */}
      {result.unavailableExplanations.length > 0 && (
        <div
          role="note"
          className="flex items-start gap-2.5 rounded-xl border border-amber-200 bg-amber-50 px-4 py-3 text-xs text-amber-950"
        >
          <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-amber-700" />
          <div className="space-y-1">
            <p className="font-semibold">Unavailable pricing / optimizations</p>
            <ul className="list-disc space-y-0.5 pl-4 text-amber-900">
              {result.unavailableExplanations.map((msg, idx) => (
                <li key={idx}>{msg}</li>
              ))}
            </ul>
          </div>
        </div>
      )}

      {/* Per-Workload Breakdowns */}
      <div className="space-y-4">
        <h3 className="text-lg font-semibold text-[#0b1220]">
          Per-Workload Breakdown
        </h3>

        {result.workloads.map((wl) => {
          const currentProvider = PROVIDER_BY_ID[wl.currentProviderId];
          const recProvider = wl.recommendedModel
            ? PROVIDER_BY_ID[wl.recommendedModel.providerId]
            : null;

          return (
            <Card key={wl.workloadId} className="border-slate-200/90 bg-white">
              <CardHeader className="pb-3">
                <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
                  <div>
                    <CardTitle className="text-base text-[#0b1220]">
                      {wl.label}
                    </CardTitle>
                    <CardDescription className="mt-0.5 text-xs">
                      Current:{" "}
                      <span className="font-medium text-slate-800">
                        {wl.currentModel?.displayName ?? "Unknown model"}
                      </span>{" "}
                      ({currentProvider.shortName})
                      {wl.recommendedModel &&
                        wl.recommendedModel.modelId !== wl.currentModel?.modelId && (
                          <>
                            {" "}
                            → Recommended:{" "}
                            <span className="font-medium text-teal-700">
                              {wl.recommendedModel.displayName}
                            </span>{" "}
                            ({recProvider?.shortName})
                          </>
                        )}
                    </CardDescription>
                  </div>
                  <div className="flex items-center gap-3">
                    <div className="text-right">
                      <p className="font-mono text-xs text-slate-500 line-through">
                        {formatUsd(wl.currentMonthlyCost)}/mo
                      </p>
                      <p className="font-mono text-base font-semibold text-teal-700">
                        {formatUsd(wl.optimizedMonthlyCost)}/mo
                      </p>
                    </div>
                    <Badge variant="teal" className="font-mono text-xs">
                      <ArrowDownRight className="mr-0.5 h-3 w-3" />
                      {wl.savingsPct.toFixed(1)}%
                    </Badge>
                  </div>
                </div>
              </CardHeader>

              <Separator />

              <CardContent className="space-y-5 pt-4">
                {/* Pipeline Stage Table */}
                <div className="overflow-x-auto">
                  <table className="w-full min-w-[540px] text-left text-xs">
                    <thead>
                      <tr className="border-b border-slate-200 text-[11px] uppercase tracking-wider text-slate-500">
                        <th className="py-2 pr-3 font-medium">Stage</th>
                        <th className="py-2 px-3 font-medium text-right">Before</th>
                        <th className="py-2 px-3 font-medium text-right">After</th>
                        <th className="py-2 px-3 font-medium text-right">Saved</th>
                        <th className="py-2 pl-3 font-medium">Details</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100">
                      {wl.stages.map((stage) => (
                        <tr key={stage.key}>
                          <td className="py-2 pr-3 font-medium text-slate-800 whitespace-nowrap">
                            {stage.step}. {stage.label}
                          </td>
                          <td className="py-2 px-3 text-right font-mono text-slate-600">
                            {formatUsd(stage.costBefore)}
                          </td>
                          <td className="py-2 px-3 text-right font-mono text-slate-900">
                            {formatUsd(stage.costAfter)}
                          </td>
                          <td className="py-2 px-3 text-right font-mono font-medium text-teal-700">
                            {stage.incrementalSavings > 0
                              ? `-${formatUsd(stage.incrementalSavings)}`
                              : "$0.00"}
                          </td>
                          <td className="py-2 pl-3 text-slate-500">{stage.reason}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>

                {/* Top Eligible Model Alternatives */}
                {wl.topAlternatives.length > 0 && (
                  <div className="space-y-2">
                    <p className="text-xs font-semibold uppercase tracking-wider text-slate-500">
                      Top Eligible Model Alternatives
                    </p>
                    <div className="grid grid-cols-1 gap-3 md:grid-cols-3">
                      {wl.topAlternatives.map((alt) => (
                        <div
                          key={alt.modelId}
                          className="rounded-lg border border-slate-200 bg-slate-50/60 p-3 text-xs"
                        >
                          <div className="flex items-start justify-between gap-2">
                            <p className="font-semibold text-[#0b1220]">
                              {alt.displayName}
                            </p>
                            <Badge variant="outline" className="shrink-0 text-[10px]">
                              {alt.qualityTier}
                            </Badge>
                          </div>
                          <p className="mt-1 font-mono text-[11px] text-slate-600">
                            {formatRate(alt.inputPricePerM)} in ·{" "}
                            {formatRate(alt.outputPricePerM)} out
                          </p>
                          <p className="mt-1.5 font-mono text-sm font-semibold text-teal-700">
                            {formatUsd(alt.estimatedMonthlyCost)}/mo{" "}
                            <span className="text-[11px] font-normal text-slate-500">
                              (saves {formatUsd(alt.estimatedSavings)})
                            </span>
                          </p>
                          <p className="mt-1.5 leading-relaxed text-slate-600">
                            {alt.tradeOffExplanation}
                          </p>
                          <a
                            href={alt.officialPricingUrl}
                            target="_blank"
                            rel="noreferrer"
                            className="mt-2 inline-flex items-center gap-1 text-[11px] font-medium text-teal-700 hover:underline"
                          >
                            Official pricing
                            <ExternalLink className="h-3 w-3" />
                          </a>
                        </div>
                      ))}
                    </div>
                  </div>
                )}
              </CardContent>
            </Card>
          );
        })}
      </div>

      {/* Assumptions & Methodology */}
      <Card className="border-slate-200/90 bg-slate-50/70">
        <CardHeader className="pb-2">
          <div className="flex items-center gap-2">
            <Info className="h-4 w-4 text-teal-700" />
            <CardTitle className="text-sm text-[#0b1220]">
              Optimization Sequence &amp; Assumptions
            </CardTitle>
          </div>
        </CardHeader>
        <CardContent className="grid grid-cols-1 gap-4 text-xs text-slate-600 md:grid-cols-2">
          <div>
            <p className="mb-1.5 font-semibold text-slate-800">
              Sequential Calculation Order
            </p>
            <ul className="space-y-1">
              {result.optimizationOrder.map((step) => (
                <li key={step} className="flex items-start gap-1.5">
                  <CheckCircle2 className="mt-0.5 h-3.5 w-3.5 shrink-0 text-teal-600" />
                  <span>{step}</span>
                </li>
              ))}
            </ul>
          </div>
          <div>
            <p className="mb-1.5 font-semibold text-slate-800">
              Key Assumptions &amp; Disclosures
            </p>
            <ul className="list-disc space-y-1 pl-4">
              {result.assumptions.slice(0, 8).map((item, idx) => (
                <li key={idx}>{item}</li>
              ))}
            </ul>
          </div>
        </CardContent>
      </Card>
    </section>
  );
}

import Link from "next/link";
import {
  ArrowRight,
  BarChart3,
  Clock,
  Layers,
  Repeat2,
  Sparkles,
} from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";

const PREVIEW_WORKLOADS = [
  {
    name: "Support Chat Assistant",
    provider: "Provider A",
    task: "Chat",
    quality: "Good Enough",
    prefixWidth: "64%",
    batchWidth: "20%",
    accent: "bg-teal-400",
  },
  {
    name: "Ticket Triage Pipeline",
    provider: "Provider B",
    task: "Classification",
    quality: "Cheapest Works",
    prefixWidth: "82%",
    batchWidth: "90%",
    accent: "bg-emerald-400",
  },
  {
    name: "Code Review Copilot",
    provider: "Provider C",
    task: "Code Gen",
    quality: "Frontier",
    prefixWidth: "48%",
    batchWidth: "15%",
    accent: "bg-sky-400",
  },
] as const;

export function Hero() {
  return (
    <section className="relative overflow-hidden border-b border-slate-200/80 bg-white">
      <div className="pointer-events-none absolute inset-0 bg-grid-slate [mask-image:radial-gradient(ellipse_at_top,black_35%,transparent_75%)]" />
      <div className="pointer-events-none absolute inset-x-0 top-0 h-px bg-gradient-to-r from-transparent via-teal-500/40 to-transparent" />

      <div className="relative mx-auto max-w-6xl px-4 pb-16 pt-14 sm:px-6 sm:pb-24 sm:pt-20">
        <div className="mx-auto max-w-3xl text-center">
          <Badge variant="teal" className="mb-5 px-3 py-1">
            <Sparkles className="h-3.5 w-3.5" />
            Optimize Your AI Costs. Not Your Intelligence.
          </Badge>

          <h1 className="text-4xl font-semibold tracking-tight text-[#0b1220] sm:text-5xl lg:text-6xl">
            Stop Overpaying for{" "}
            <span className="bg-gradient-to-r from-teal-700 to-emerald-600 bg-clip-text text-transparent">
              AI APIs.
            </span>
          </h1>

          <p className="mx-auto mt-5 max-w-2xl text-base leading-relaxed text-slate-600 sm:text-lg">
            Analyze your LLM workloads, discover cheaper models, and reduce your
            AI infrastructure costs without compromising quality.
          </p>

          <div className="mt-8 flex flex-col items-center justify-center gap-3 sm:flex-row">
            <Button variant="teal" size="lg" className="w-full sm:w-auto" asChild>
              <Link href="/analyze">
                Optimize My AI Costs
                <ArrowRight className="h-4 w-4" />
              </Link>
            </Button>
            <Button variant="outline" size="lg" className="w-full sm:w-auto" asChild>
              <Link href="#how-it-works">Explore How It Works</Link>
            </Button>
          </div>

          <p className="mt-4 text-xs text-slate-500">
            No sign-in required for workload modeling · Drafts saved locally in your browser
          </p>
        </div>

        {/* Custom Dashboard Preview Illustration (clearly labeled as UI preview) */}
        <div className="mx-auto mt-12 max-w-5xl sm:mt-16">
          <div className="overflow-hidden rounded-2xl border border-slate-200/90 bg-[#0b1220] shadow-[0_24px_70px_-20px_rgba(11,18,32,0.35)]">
            {/* Window Chrome */}
            <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-800/90 bg-[#0e1729] px-4 py-3 sm:px-5">
              <div className="flex items-center gap-2">
                <span className="h-2.5 w-2.5 rounded-full bg-slate-600" />
                <span className="h-2.5 w-2.5 rounded-full bg-slate-600" />
                <span className="h-2.5 w-2.5 rounded-full bg-slate-600" />
                <span className="ml-3 font-mono text-xs text-slate-400">
                  tokentrims / workload-overview
                </span>
              </div>
              <Badge variant="navy" className="font-mono text-[11px]">
                Concept Preview — Sample Layout
              </Badge>
            </div>

            {/* Preview Body */}
            <div className="relative bg-grid-navy p-4 sm:p-6">
              {/* Top Metric Placeholder Strip */}
              <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
                <div className="rounded-xl border border-slate-800 bg-slate-900/80 p-4">
                  <div className="flex items-center justify-between text-xs text-slate-400">
                    <span>Configured Workloads</span>
                    <Layers className="h-4 w-4 text-teal-400" />
                  </div>
                  <div className="mt-2 font-mono text-lg font-semibold text-white">
                    Multi-model input
                  </div>
                  <div className="mt-1 text-xs text-teal-300">
                    Available now on /analyze
                  </div>
                </div>

                <div className="rounded-xl border border-slate-800 bg-slate-900/80 p-4">
                  <div className="flex items-center justify-between text-xs text-slate-400">
                    <span>Prompt Caching Readiness</span>
                    <Repeat2 className="h-4 w-4 text-emerald-400" />
                  </div>
                  <div className="mt-2 font-mono text-lg font-semibold text-white">
                    Prefix % captured
                  </div>
                  <div className="mt-1 text-xs text-teal-300">
                    Provider cache rates modeled
                  </div>
                </div>

                <div className="rounded-xl border border-slate-800 bg-slate-900/80 p-4">
                  <div className="flex items-center justify-between text-xs text-slate-400">
                    <span>Batch Window Eligibility</span>
                    <Clock className="h-4 w-4 text-sky-400" />
                  </div>
                  <div className="mt-2 font-mono text-lg font-semibold text-white">
                    24h deferral %
                  </div>
                  <div className="mt-1 text-xs text-teal-300">
                    Deterministic cost engine live
                  </div>
                </div>
              </div>

              {/* Lower Preview Panels */}
              <div className="mt-4 grid grid-cols-1 gap-4 lg:grid-cols-12">
                {/* Workload Rows */}
                <div className="rounded-xl border border-slate-800 bg-slate-900/80 p-4 lg:col-span-8">
                  <div className="mb-3 flex items-center justify-between">
                    <span className="text-xs font-medium uppercase tracking-wider text-slate-400">
                      Sample Workload Profiles
                    </span>
                    <span className="text-[11px] text-slate-500">
                      Illustrative only
                    </span>
                  </div>
                  <div className="space-y-3">
                    {PREVIEW_WORKLOADS.map((item) => (
                      <div
                        key={item.name}
                        className="rounded-lg border border-slate-800/90 bg-slate-950/60 p-3"
                      >
                        <div className="flex flex-wrap items-center justify-between gap-2">
                          <div className="flex items-center gap-2.5">
                            <span className={`h-2 w-2 rounded-full ${item.accent}`} />
                            <span className="text-sm font-medium text-slate-100">
                              {item.name}
                            </span>
                          </div>
                          <div className="flex flex-wrap items-center gap-1.5 text-[11px]">
                            <span className="rounded-md border border-slate-700 bg-slate-800/80 px-2 py-0.5 text-slate-300">
                              {item.provider}
                            </span>
                            <span className="rounded-md border border-slate-700 bg-slate-800/80 px-2 py-0.5 text-slate-300">
                              {item.task}
                            </span>
                            <span className="rounded-md border border-teal-500/30 bg-teal-500/10 px-2 py-0.5 text-teal-300">
                              {item.quality}
                            </span>
                          </div>
                        </div>
                        <div className="mt-3 grid grid-cols-1 gap-2 sm:grid-cols-2">
                          <div>
                            <div className="mb-1 flex justify-between text-[11px] text-slate-400">
                              <span>Repeated Prefix Indicator</span>
                              <span className="font-mono text-slate-300">input</span>
                            </div>
                            <div className="h-1.5 w-full overflow-hidden rounded-full bg-slate-800">
                              <div
                                className="h-full rounded-full bg-teal-400"
                                style={{ width: item.prefixWidth }}
                              />
                            </div>
                          </div>
                          <div>
                            <div className="mb-1 flex justify-between text-[11px] text-slate-400">
                              <span>24h Batchable Indicator</span>
                              <span className="font-mono text-slate-300">queue</span>
                            </div>
                            <div className="h-1.5 w-full overflow-hidden rounded-full bg-slate-800">
                              <div
                                className="h-full rounded-full bg-emerald-400/90"
                                style={{ width: item.batchWidth }}
                              />
                            </div>
                          </div>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>

                {/* Planned Cost Comparison Slot */}
                <div className="flex flex-col justify-between rounded-xl border border-slate-800 bg-slate-900/80 p-4 lg:col-span-4">
                  <div>
                    <div className="flex items-center justify-between">
                      <span className="text-xs font-medium uppercase tracking-wider text-slate-400">
                        Optimization Engine
                      </span>
                      <BarChart3 className="h-4 w-4 text-teal-400" />
                    </div>
                    <p className="mt-2 text-xs leading-relaxed text-slate-400">
                      Illustrative layout preview. Verified pricing across 7 providers
                      powers live sequential monthly and annual charts on /results.
                    </p>
                  </div>

                  {/* Abstract non-numeric visual bars */}
                  <div className="my-5 flex items-end justify-between gap-2 rounded-lg border border-slate-800/80 bg-slate-950/60 px-4 py-5 h-32">
                    <div className="flex flex-1 flex-col items-center gap-1.5 h-full justify-end">
                      <div className="w-full rounded-t-md bg-slate-600/80 h-[88%]" />
                      <span className="font-mono text-[10px] text-slate-500">Current</span>
                    </div>
                    <div className="flex flex-1 flex-col items-center gap-1.5 h-full justify-end">
                      <div className="w-full rounded-t-md bg-teal-500/80 h-[56%]" />
                      <span className="font-mono text-[10px] text-slate-500">Tiered</span>
                    </div>
                    <div className="flex flex-1 flex-col items-center gap-1.5 h-full justify-end">
                      <div className="w-full rounded-t-md bg-emerald-400/90 h-[36%]" />
                      <span className="font-mono text-[10px] text-slate-500">Cached</span>
                    </div>
                  </div>

                  <Button
                    variant="outline"
                    size="sm"
                    className="w-full border-slate-700 bg-slate-800/60 text-slate-100 hover:bg-slate-800 hover:text-white"
                    asChild
                  >
                    <Link href="/analyze">
                      Start Describing Workloads
                      <ArrowRight className="h-3.5 w-3.5" />
                    </Link>
                  </Button>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}

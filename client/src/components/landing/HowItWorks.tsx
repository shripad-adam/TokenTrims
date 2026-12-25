import { ClipboardList, LineChart, Lightbulb } from "lucide-react";
import { Badge } from "@/components/ui/badge";

const STEPS = [
  {
    number: "01",
    icon: ClipboardList,
    status: "Available now",
    statusVariant: "teal" as const,
    title: "Describe your AI workloads",
    description:
      "Describe your app in plain English (extracted with Gemini) or enter each workload manually with provider, model, token sizes, caching, and batch signals.",
  },
  {
    number: "02",
    icon: LineChart,
    status: "Available now",
    statusVariant: "teal" as const,
    title: "Analyze your API costs",
    description:
      "After you review and confirm workloads, TokenTrims deterministically calculates baseline monthly and annual spend using verified provider rate cards.",
  },
  {
    number: "03",
    icon: Lightbulb,
    status: "Available now",
    statusVariant: "teal" as const,
    title: "Share your optimization plan",
    description:
      "Explore non-overlapping savings across model downgrade, caching, batching, and routing on /results, then save, share via public link, or email via Resend.",
  },
] as const;

export function HowItWorks() {
  return (
    <section
      id="how-it-works"
      className="border-b border-slate-200/80 bg-white py-16 sm:py-24"
    >
      <div className="mx-auto max-w-6xl px-4 sm:px-6">
        <div className="mx-auto max-w-2xl text-center">
          <p className="text-xs font-semibold uppercase tracking-wider text-teal-700">
            How It Works
          </p>
          <h2 className="mt-2 text-3xl font-semibold tracking-tight text-[#0b1220] sm:text-4xl">
            From raw token volume to an optimization plan
          </h2>
          <p className="mt-3 text-base leading-relaxed text-slate-600">
            A structured three-step workflow designed for engineering teams and founders.
            All three steps are live from workload intake through shareable reports.
          </p>
        </div>

        <div className="relative mt-12 grid grid-cols-1 gap-6 md:grid-cols-3">
          {/* Subtle connecting line on desktop */}
          <div
            aria-hidden="true"
            className="pointer-events-none absolute left-12 right-12 top-11 hidden h-px bg-gradient-to-r from-teal-200 via-slate-200 to-slate-200 md:block"
          />

          {STEPS.map((step) => {
            const Icon = step.icon;
            return (
              <div
                key={step.number}
                className="relative flex flex-col rounded-xl border border-slate-200/90 bg-slate-50/50 p-6 transition-colors hover:border-slate-300 hover:bg-white"
              >
                <div className="flex items-center justify-between">
                  <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-[#0b1220] text-teal-300 shadow-xs">
                    <Icon className="h-5 w-5" />
                  </div>
                  <span className="font-mono text-2xl font-semibold text-slate-200">
                    {step.number}
                  </span>
                </div>

                <div className="mt-5">
                  <Badge variant={step.statusVariant}>{step.status}</Badge>
                  <h3 className="mt-3 text-lg font-semibold tracking-tight text-[#0b1220]">
                    {step.title}
                  </h3>
                  <p className="mt-2 text-sm leading-relaxed text-slate-600">
                    {step.description}
                  </p>
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </section>
  );
}

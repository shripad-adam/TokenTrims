import {
  ArrowLeftRight,
  Clock,
  FileBarChart2,
  GitBranch,
  Repeat2,
  Sparkles,
} from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";

const FEATURES = [
  {
    icon: ArrowLeftRight,
    title: "Model Cost Comparison",
    description:
      "Compare equivalent model tiers side by side across 7 commercial APIs and hosted open-weight providers using verified rate cards.",
    badge: "Available",
  },
  {
    icon: Sparkles,
    title: "Smart Model Recommendations",
    description:
      "Match each workload's task type and quality tolerance to up to three cheaper verified alternatives with explicit trade-off notes.",
    badge: "Available",
  },
  {
    icon: Repeat2,
    title: "Prompt Caching Analysis",
    description:
      "Estimate caching savings on repeated system prompts and RAG prefixes using provider-specific cache read and write pricing.",
    badge: "Available",
  },
  {
    icon: Clock,
    title: "Batch Processing Savings",
    description:
      "Quantify workloads tolerant of 24-hour turnaround windows using official batch pricing without double-counting caching.",
    badge: "Available",
  },
  {
    icon: GitBranch,
    title: "Intelligent Model Routing",
    description:
      "Model configurable simple/complex traffic splits across remaining immediate requests to route easy queries to compact tiers.",
    badge: "Available",
  },
  {
    icon: FileBarChart2,
    title: "Monthly Cost Reports",
    description:
      "Generate shareable optimization reports with Recharts comparisons, monthly and annual projections, and Firestore persistence.",
    badge: "Available",
  },
] as const;

export function FeaturesSection() {
  return (
    <section
      id="features"
      className="border-b border-slate-200/80 bg-slate-50/70 py-16 sm:py-24"
    >
      <div className="mx-auto max-w-6xl px-4 sm:px-6">
        <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
          <div className="max-w-2xl">
            <p className="text-xs font-semibold uppercase tracking-wider text-teal-700">
              Platform Capabilities
            </p>
            <h2 className="mt-2 text-3xl font-semibold tracking-tight text-[#0b1220] sm:text-4xl">
              Built for disciplined AI cost engineering
            </h2>
            <p className="mt-3 text-base leading-relaxed text-slate-600">
              Every optimization lever runs through a deterministic TypeScript pipeline
              with verified pricing across 26 models and 7 providers—zero LLM math.
            </p>
          </div>
          <Badge variant="teal" className="self-start sm:self-auto">
            Live &amp; deterministic
          </Badge>
        </div>

        <div className="mt-10 grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-3">
          {FEATURES.map((feature) => {
            const Icon = feature.icon;
            return (
              <Card
                key={feature.title}
                className="group flex flex-col justify-between border-slate-200/90 bg-white transition-all duration-200 hover:-translate-y-0.5 hover:border-teal-200 hover:shadow-md"
              >
                <CardHeader className="pb-3">
                  <div className="flex items-start justify-between gap-3">
                    <div className="flex h-10 w-10 items-center justify-center rounded-lg border border-teal-100 bg-teal-50/80 text-teal-700 transition-colors group-hover:bg-teal-600 group-hover:text-white">
                      <Icon className="h-5 w-5" />
                    </div>
                    <Badge variant="teal" className="text-[11px]">
                      {feature.badge}
                    </Badge>
                  </div>
                  <CardTitle className="mt-4 text-base">{feature.title}</CardTitle>
                </CardHeader>
                <CardContent>
                  <p className="text-sm leading-relaxed text-slate-600">
                    {feature.description}
                  </p>
                </CardContent>
              </Card>
            );
          })}
        </div>
      </div>
    </section>
  );
}

import { AlertTriangle, Repeat, Scale } from "lucide-react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";

const PROBLEMS = [
  {
    icon: AlertTriangle,
    title: "Expensive models for simple tasks",
    description:
      "Teams default to flagship frontier models for classification, extraction, formatting, and short summaries where much lighter tiers meet the quality bar.",
  },
  {
    icon: Repeat,
    title: "Repeated prompts inflating token bills",
    description:
      "System instructions, tool schemas, and RAG context get re-sent on every request without tracking how much of each input is cacheable or reusable.",
  },
  {
    icon: Scale,
    title: "Limited cross-provider pricing visibility",
    description:
      "Developers rarely benchmark equivalent models across commercial APIs and hosted open-weight providers as new tiers launch and rate cards shift.",
  },
] as const;

export function ProblemSection() {
  return (
    <section
      id="why-tokentrims"
      className="border-b border-slate-200/80 bg-slate-50/70 py-16 sm:py-24"
    >
      <div className="mx-auto max-w-6xl px-4 sm:px-6">
        <div className="max-w-2xl">
          <p className="text-xs font-semibold uppercase tracking-wider text-teal-700">
            Why TokenTrims
          </p>
          <h2 className="mt-2 text-3xl font-semibold tracking-tight text-[#0b1220] sm:text-4xl">
            Where most LLM budgets quietly leak
          </h2>
          <p className="mt-3 text-base leading-relaxed text-slate-600">
            AI infrastructure spend grows fast once prototypes hit production traffic.
            TokenTrims starts by capturing the workload signals that drive unnecessary cost.
          </p>
        </div>

        <div className="mt-10 grid grid-cols-1 gap-5 md:grid-cols-3">
          {PROBLEMS.map((problem) => {
            const Icon = problem.icon;
            return (
              <Card
                key={problem.title}
                className="group border-slate-200/90 bg-white transition-all duration-200 hover:-translate-y-0.5 hover:border-teal-200 hover:shadow-md"
              >
                <CardHeader>
                  <div className="mb-2 flex h-10 w-10 items-center justify-center rounded-lg border border-slate-200 bg-slate-50 text-[#0b1220] transition-colors group-hover:border-teal-200 group-hover:bg-teal-50 group-hover:text-teal-700">
                    <Icon className="h-5 w-5" />
                  </div>
                  <CardTitle className="text-lg">{problem.title}</CardTitle>
                </CardHeader>
                <CardContent>
                  <p className="text-sm leading-relaxed text-slate-600">
                    {problem.description}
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

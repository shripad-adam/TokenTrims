import type { Metadata } from "next";
import Link from "next/link";
import { ArrowLeft } from "lucide-react";
import { Footer } from "@/components/layout/Footer";
import { Navbar } from "@/components/layout/Navbar";
import { Badge } from "@/components/ui/badge";
import { WorkloadForm } from "@/components/workload/WorkloadForm";

export const metadata: Metadata = {
  title: "Analyze Your AI Workload",
  description:
    "Tell us how your application uses AI models to discover potential cost savings.",
};

export default function AnalyzePage() {
  return (
    <div className="flex min-h-screen flex-col bg-slate-50/70">
      <Navbar />

      <main className="flex-1">
        <div className="border-b border-slate-200/80 bg-white">
          <div className="mx-auto max-w-5xl px-4 py-8 sm:px-6 sm:py-10">
            <Link
              href="/"
              className="inline-flex items-center gap-1.5 text-xs font-medium text-slate-500 transition-colors hover:text-[#0b1220]"
            >
              <ArrowLeft className="h-3.5 w-3.5" />
              Back to overview
            </Link>

            <div className="mt-4 flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
              <div>
                <h1 className="text-2xl font-semibold tracking-tight text-[#0b1220] sm:text-3xl">
                  Analyze Your AI Workload
                </h1>
                <p className="mt-1.5 text-sm text-slate-600 sm:text-base">
                  Tell us how your application uses AI models to discover
                  potential cost savings.
                </p>
              </div>
              <Badge variant="outline" className="self-start sm:self-auto">
                No sign-in required · Local draft
              </Badge>
            </div>
          </div>
        </div>

        <div className="mx-auto max-w-5xl px-4 py-8 sm:px-6 sm:py-10">
          <WorkloadForm />
        </div>
      </main>

      <Footer />
    </div>
  );
}

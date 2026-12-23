import type { Metadata } from "next";
import Link from "next/link";
import { ArrowLeft } from "lucide-react";
import { Footer } from "@/components/layout/Footer";
import { Navbar } from "@/components/layout/Navbar";
import { ResultsClientView } from "@/components/results/ResultsClientView";

export const metadata: Metadata = {
  title: "Your AI Cost Optimization Report | TokenTrims",
  description:
    "Discover how much your application can save with intelligent model selection and workload optimization.",
};

export default function ResultsPage() {
  return (
    <div className="flex min-h-screen flex-col bg-slate-50/70">
      <Navbar />

      <main className="flex-1">
        <div className="mx-auto max-w-6xl px-4 py-8 sm:px-6 sm:py-10">
          <Link
            href="/analyze"
            className="mb-5 inline-flex items-center gap-1.5 text-xs font-medium text-slate-500 transition-colors hover:text-[#0b1220]"
          >
            <ArrowLeft className="h-3.5 w-3.5" />
            Back to workload analyzer
          </Link>

          <ResultsClientView />
        </div>
      </main>

      <Footer />
    </div>
  );
}

import { Suspense } from "react";
import type { Metadata } from "next";
import Link from "next/link";
import { connection } from "next/server";
import { AlertTriangle, ArrowRight } from "lucide-react";
import { Footer } from "@/components/layout/Footer";
import { Navbar } from "@/components/layout/Navbar";
import { ReportDashboard } from "@/components/results/ReportDashboard";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { getReportByPublicId } from "@/lib/firestore/getReport";

export async function generateMetadata(props: {
  params: Promise<{ publicId: string }>;
}): Promise<Metadata> {
  const { publicId } = await props.params;
  const result = await getReportByPublicId(publicId);

  if (!result.ok) {
    return {
      title: "Shared AI Cost Optimization Report | TokenTrims",
      description:
        "View a shared TokenTrims LLM cost optimization report built with verified provider pricing.",
    };
  }

  const savings = result.report.annualSavings.toLocaleString("en-US", {
    style: "currency",
    currency: "USD",
    maximumFractionDigits: result.report.annualSavings >= 1000 ? 0 : 2,
  });
  const title = `Save ${savings}/yr (${result.report.savingsPercentage.toFixed(1)}%) — TokenTrims Report`;
  const description = `Deterministic LLM optimization across ${result.report.workloadCount} workload${result.report.workloadCount === 1 ? "" : "s"} using verified provider pricing.`;

  return {
    title,
    description,
    openGraph: {
      title,
      description,
      type: "website",
    },
    twitter: {
      card: "summary_large_image",
      title,
      description,
    },
  };
}

async function PublicReportLoader({
  params,
}: {
  params: Promise<{ publicId: string }>;
}) {
  await connection();
  const { publicId } = await params;
  const result = await getReportByPublicId(publicId);

  if (result.ok) {
    return <ReportDashboard report={result.report} isPublicView />;
  }

  return (
    <Card className="mx-auto max-w-lg border-amber-200 bg-white">
      <CardContent className="flex flex-col items-center justify-center px-6 py-14 text-center">
        <div className="flex h-12 w-12 items-center justify-center rounded-xl border border-amber-200 bg-amber-50 text-amber-700">
          <AlertTriangle className="h-6 w-6" />
        </div>
        <h1 className="mt-4 text-xl font-semibold text-[#0b1220]">
          Report Unavailable
        </h1>
        <p className="mt-2 text-sm text-slate-600">{result.message}</p>
        <div className="mt-6">
          <Button variant="teal" asChild>
            <Link href="/analyze">
              Start New Analysis
              <ArrowRight className="h-4 w-4" />
            </Link>
          </Button>
        </div>
      </CardContent>
    </Card>
  );
}

function PublicReportFallback() {
  return (
    <div className="space-y-5" aria-busy="true" aria-label="Loading shared report">
      <div className="h-36 animate-pulse rounded-2xl border border-slate-200 bg-slate-100/80" />
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
        {Array.from({ length: 4 }).map((_, i) => (
          <div
            key={i}
            className="h-28 animate-pulse rounded-xl border border-slate-200 bg-slate-100/80"
          />
        ))}
      </div>
      <div className="h-72 animate-pulse rounded-xl border border-slate-200 bg-slate-100/80" />
    </div>
  );
}

export default function PublicReportPage(props: {
  params: Promise<{ publicId: string }>;
}) {
  return (
    <div className="flex min-h-screen flex-col bg-slate-50/70">
      <Navbar />

      <main className="flex-1">
        <div className="mx-auto max-w-6xl px-4 py-8 sm:px-6 sm:py-10">
          <Suspense fallback={<PublicReportFallback />}>
            <PublicReportLoader params={props.params} />
          </Suspense>
        </div>
      </main>

      <Footer />
    </div>
  );
}

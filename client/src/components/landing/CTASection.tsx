import Link from "next/link";
import { ArrowRight } from "lucide-react";
import { Button } from "@/components/ui/button";

export function CTASection() {
  return (
    <section className="bg-white py-16 sm:py-24">
      <div className="mx-auto max-w-6xl px-4 sm:px-6">
        <div className="relative overflow-hidden rounded-2xl border border-slate-800 bg-[#0b1220] px-6 py-14 text-center shadow-lg sm:px-12 sm:py-16">
          <div className="pointer-events-none absolute inset-0 bg-grid-navy opacity-70" />
          <div className="pointer-events-none absolute -top-24 left-1/2 h-48 w-96 -translate-x-1/2 rounded-full bg-teal-500/20 blur-3xl" />

          <div className="relative mx-auto max-w-2xl">
            <h2 className="text-3xl font-semibold tracking-tight text-white sm:text-4xl">
              Ready to Stop Wasting Your AI Budget?
            </h2>
            <p className="mx-auto mt-4 max-w-xl text-base leading-relaxed text-slate-300">
              Start by capturing your active AI workloads in minutes. No account
              required—your inputs stay saved locally in your browser.
            </p>
            <div className="mt-8 flex justify-center">
              <Button variant="teal" size="lg" asChild>
                <Link href="/analyze">
                  Start Optimizing Now
                  <ArrowRight className="h-4 w-4" />
                </Link>
              </Button>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}

import Link from "next/link";
import { GitHubIcon, Logo } from "./Logo";

const GITHUB_URL = "https://github.com/shripad-adam/TokenTrims";

export function Footer() {
  return (
    <footer className="border-t border-slate-200 bg-[#0b1220] text-slate-300">
      <div className="mx-auto max-w-6xl px-4 py-12 sm:px-6">
        <div className="grid grid-cols-1 gap-8 md:grid-cols-12">
          <div className="md:col-span-5">
            <Logo inverted showTagline />
            <p className="mt-4 max-w-sm text-sm leading-relaxed text-slate-400">
              A developer-focused workspace for modeling AI API workloads, auditing
              token usage patterns, and planning lower-cost model architectures.
            </p>
          </div>

          <div className="md:col-span-3 md:col-start-7">
            <h3 className="text-xs font-semibold uppercase tracking-wider text-slate-400">
              Product
            </h3>
            <ul className="mt-4 space-y-2.5 text-sm">
              <li>
                <Link href="/#features" className="text-slate-300 transition-colors hover:text-teal-300">
                  Features
                </Link>
              </li>
              <li>
                <Link href="/#how-it-works" className="text-slate-300 transition-colors hover:text-teal-300">
                  How It Works
                </Link>
              </li>
              <li>
                <Link href="/#why-tokentrims" className="text-slate-300 transition-colors hover:text-teal-300">
                  Why TokenTrims
                </Link>
              </li>
              <li>
                <Link href="/analyze" className="text-slate-300 transition-colors hover:text-teal-300">
                  Analyze Workload
                </Link>
              </li>
            </ul>
          </div>

          <div className="md:col-span-3">
            <h3 className="text-xs font-semibold uppercase tracking-wider text-slate-400">
              Open Source
            </h3>
            <ul className="mt-4 space-y-2.5 text-sm">
              <li>
                <a
                  href={GITHUB_URL}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-2 text-slate-300 transition-colors hover:text-teal-300"
                >
                  <GitHubIcon className="h-4 w-4" />
                  shripad-adam/TokenTrims
                </a>
              </li>
              <li className="text-xs text-slate-500">
                Built with Next.js, TypeScript, Tailwind CSS &amp; Firebase.
              </li>
            </ul>
          </div>
        </div>

        <div className="mt-10 flex flex-col items-start justify-between gap-3 border-t border-slate-800/90 pt-6 text-xs text-slate-500 sm:flex-row sm:items-center">
          <p>© 2026 TokenTrims. All rights reserved.</p>
          <p>Day 1 Foundation Release — Pricing &amp; optimization engine coming next.</p>
        </div>
      </div>
    </footer>
  );
}

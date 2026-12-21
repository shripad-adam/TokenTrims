import { cn } from "@/lib/utils";

interface LogoProps {
  className?: string;
  inverted?: boolean;
  showTagline?: boolean;
}

export function Logo({ className, inverted = false, showTagline = false }: LogoProps) {
  return (
    <span className={cn("inline-flex items-center gap-2.5", className)}>
      <span
        className={cn(
          "flex h-8 w-8 shrink-0 items-center justify-center rounded-lg border shadow-xs",
          inverted
            ? "border-teal-400/30 bg-teal-500/15 text-teal-300"
            : "border-[#0b1220] bg-[#0b1220] text-teal-400"
        )}
        aria-hidden="true"
      >
        <svg
          width="18"
          height="18"
          viewBox="0 0 24 24"
          fill="none"
          xmlns="http://www.w3.org/2000/svg"
        >
          <rect x="3" y="5" width="18" height="3.2" rx="1.2" fill="currentColor" opacity="0.4" />
          <rect x="3" y="10.4" width="13.5" height="3.2" rx="1.2" fill="currentColor" opacity="0.72" />
          <rect x="3" y="15.8" width="9" height="3.2" rx="1.2" fill="currentColor" />
          <path
            d="M16.5 14.5L20 18M20 18L16.5 18M20 18L20 14.5"
            stroke="#2dd4bf"
            strokeWidth="2"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
        </svg>
      </span>
      <span className="flex flex-col leading-none">
        <span
          className={cn(
            "text-[15px] font-semibold tracking-tight",
            inverted ? "text-white" : "text-[#0b1220]"
          )}
        >
          Token<span className={inverted ? "text-teal-300" : "text-teal-600"}>Trims</span>
        </span>
        {showTagline && (
          <span
            className={cn(
              "mt-1 text-[11px] font-normal",
              inverted ? "text-slate-400" : "text-slate-500"
            )}
          >
            Optimize Your AI Costs. Not Your Intelligence.
          </span>
        )}
      </span>
    </span>
  );
}

export function GitHubIcon({ className }: { className?: string }) {
  return (
    <svg
      viewBox="0 0 24 24"
      fill="currentColor"
      aria-hidden="true"
      className={cn("h-4 w-4", className)}
    >
      <path d="M12 2C6.477 2 2 6.484 2 12.017c0 4.425 2.865 8.18 6.839 9.504.5.092.682-.217.682-.483 0-.237-.008-.868-.013-1.703-2.782.605-3.369-1.343-3.369-1.343-.454-1.158-1.11-1.466-1.11-1.466-.908-.62.069-.608.069-.608 1.003.07 1.53 1.032 1.53 1.032.892 1.53 2.341 1.088 2.91.832.092-.647.35-1.088.636-1.338-2.22-.253-4.555-1.113-4.555-4.951 0-1.093.39-1.988 1.029-2.688-.103-.253-.446-1.272.098-2.65 0 0 .84-.27 2.75 1.026A9.564 9.564 0 0 1 12 6.844a9.59 9.59 0 0 1 2.504.337c1.909-1.296 2.747-1.027 2.747-1.027.546 1.379.202 2.398.1 2.651.64.7 1.028 1.595 1.028 2.688 0 3.848-2.339 4.695-4.566 4.943.359.309.678.92.678 1.855 0 1.338-.012 2.419-.012 2.747 0 .268.18.58.688.482A10.02 10.02 0 0 0 22 12.017C22 6.484 17.522 2 12 2Z" />
    </svg>
  );
}

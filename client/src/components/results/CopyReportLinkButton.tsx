"use client";

import { useState } from "react";
import { Check, Link2 } from "lucide-react";
import { Button } from "@/components/ui/button";

interface CopyReportLinkButtonProps {
  url: string;
  label?: string;
  variant?: "outline" | "teal" | "default" | "ghost";
  size?: "sm" | "default";
}

export function CopyReportLinkButton({
  url,
  label = "Copy Report Link",
  variant = "outline",
  size = "sm",
}: CopyReportLinkButtonProps) {
  const [copied, setCopied] = useState(false);

  const handleCopy = async () => {
    try {
      const fullUrl = url.startsWith("http")
        ? url
        : `${window.location.origin}${url.startsWith("/") ? "" : "/"}${url}`;
      await navigator.clipboard.writeText(fullUrl);
      setCopied(true);
      setTimeout(() => setCopied(false), 2500);
    } catch {
      setCopied(false);
    }
  };

  return (
    <Button type="button" variant={variant} size={size} onClick={handleCopy}>
      {copied ? (
        <>
          <Check className="h-3.5 w-3.5 text-teal-600" />
          Copied!
        </>
      ) : (
        <>
          <Link2 className="h-3.5 w-3.5" />
          {label}
        </>
      )}
    </Button>
  );
}

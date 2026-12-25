"use client";

import { useState } from "react";
import { AlertCircle, CheckCircle2, Loader2, Mail } from "lucide-react";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { sendReportEmailSchema } from "@/lib/email/validation";
import type { WorkloadEntry } from "@/types/workload";

interface EmailCaptureFormProps {
  reportPublicId?: string;
  workloads?: WorkloadEntry[];
  routingSimplePct?: number;
  includeCommittedCapacity?: boolean;
}

export function EmailCaptureForm({
  reportPublicId,
  workloads,
  routingSimplePct,
  includeCommittedCapacity,
}: EmailCaptureFormProps) {
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [companyName, setCompanyName] = useState("");
  const [role, setRole] = useState("");
  const [monthlySpendBand, setMonthlySpendBand] = useState("");
  const [fieldErrors, setFieldErrors] = useState<{
    name?: string;
    email?: string;
    companyName?: string;
    role?: string;
  }>({});
  const [isSending, setIsSending] = useState(false);
  const [status, setStatus] = useState<{
    kind: "idle" | "success" | "error";
    message: string;
  }>({ kind: "idle", message: "" });
  const [sentEmailKey, setSentEmailKey] = useState<string | null>(null);

  const handleSubmit = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    setStatus({ kind: "idle", message: "" });

    const parsed = sendReportEmailSchema.safeParse({
      name,
      email,
      companyName,
      role,
      monthlySpendBand: monthlySpendBand || undefined,
      reportPublicId,
      workloads,
      routingSimplePct,
      includeCommittedCapacity,
    });

    if (!parsed.success) {
      const nextErrors: {
        name?: string;
        email?: string;
        companyName?: string;
        role?: string;
      } = {};
      for (const issue of parsed.error.issues) {
        const key = issue.path[0] as
          | "name"
          | "email"
          | "companyName"
          | "role"
          | undefined;
        if (key && !nextErrors[key]) {
          nextErrors[key] = issue.message;
        }
      }
      setFieldErrors(nextErrors);
      return;
    }

    setFieldErrors({});
    const currentKey = `${parsed.data.email}::${reportPublicId ?? "local"}`;
    if (sentEmailKey === currentKey) {
      setStatus({
        kind: "success",
        message: "This report was already sent to that email address in this session.",
      });
      return;
    }

    setIsSending(true);
    try {
      const response = await fetch("/api/send-report", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(parsed.data),
      });

      const payload = (await response.json().catch(() => null)) as
        | { message?: string; error?: string }
        | null;

      if (!response.ok) {
        setStatus({
          kind: "error",
          message:
            payload?.error ??
            "Unable to send the report email right now. Please try again later.",
        });
        return;
      }

      setSentEmailKey(currentKey);
      setStatus({
        kind: "success",
        message:
          payload?.message ??
          "Your optimization report has been sent to your email address.",
      });
    } catch {
      setStatus({
        kind: "error",
        message:
          "Network error while sending email. You can still copy or save your report link directly.",
      });
    } finally {
      setIsSending(false);
    }
  };

  return (
    <Card className="border-teal-200/80 bg-gradient-to-b from-teal-50/40 to-white">
      <CardHeader className="pb-3">
        <div className="flex items-center gap-2.5">
          <span className="flex h-9 w-9 items-center justify-center rounded-lg bg-[#0b1220] text-teal-300">
            <Mail className="h-4 w-4" />
          </span>
          <div>
            <CardTitle className="text-base text-[#0b1220]">
              Get Your AI Cost Optimization Report
            </CardTitle>
            <CardDescription className="text-xs text-slate-600">
              Enter your email address to receive your optimization report and savings
              summary.
            </CardDescription>
          </div>
        </div>
      </CardHeader>

      <CardContent>
        <form onSubmit={handleSubmit} noValidate className="space-y-4">
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
            <div className="space-y-1.5">
              <Label htmlFor="report-email-name">Name *</Label>
              <Input
                id="report-email-name"
                value={name}
                onChange={(e) => {
                  setName(e.target.value);
                  if (fieldErrors.name) {
                    setFieldErrors((prev) => ({ ...prev, name: undefined }));
                  }
                }}
                placeholder="Alex Rivera"
                aria-invalid={Boolean(fieldErrors.name)}
              />
              {fieldErrors.name && (
                <p className="text-xs text-rose-600" role="alert">
                  {fieldErrors.name}
                </p>
              )}
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="report-email-address">Email Address *</Label>
              <Input
                id="report-email-address"
                type="email"
                value={email}
                onChange={(e) => {
                  setEmail(e.target.value);
                  if (fieldErrors.email) {
                    setFieldErrors((prev) => ({ ...prev, email: undefined }));
                  }
                }}
                placeholder="alex@company.com"
                aria-invalid={Boolean(fieldErrors.email)}
              />
              {fieldErrors.email && (
                <p className="text-xs text-rose-600" role="alert">
                  {fieldErrors.email}
                </p>
              )}
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="report-email-company">Company (Optional)</Label>
              <Input
                id="report-email-company"
                value={companyName}
                onChange={(e) => {
                  setCompanyName(e.target.value);
                  if (fieldErrors.companyName) {
                    setFieldErrors((prev) => ({ ...prev, companyName: undefined }));
                  }
                }}
                placeholder="Acme AI"
                aria-invalid={Boolean(fieldErrors.companyName)}
              />
              {fieldErrors.companyName && (
                <p className="text-xs text-rose-600" role="alert">
                  {fieldErrors.companyName}
                </p>
              )}
            </div>
          </div>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div className="space-y-1.5">
              <Label htmlFor="report-email-role">Role (Optional)</Label>
              <Input
                id="report-email-role"
                value={role}
                onChange={(e) => {
                  setRole(e.target.value);
                  if (fieldErrors.role) {
                    setFieldErrors((prev) => ({ ...prev, role: undefined }));
                  }
                }}
                placeholder="Founder / Engineering Lead"
                aria-invalid={Boolean(fieldErrors.role)}
              />
              {fieldErrors.role && (
                <p className="text-xs text-rose-600" role="alert">
                  {fieldErrors.role}
                </p>
              )}
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="report-email-spend-band">
                Monthly LLM Spend Band (Optional)
              </Label>
              <select
                id="report-email-spend-band"
                value={monthlySpendBand}
                onChange={(e) => setMonthlySpendBand(e.target.value)}
                className="flex h-10 w-full rounded-md border border-slate-200 bg-white px-3 py-2 text-sm text-slate-900 focus:border-teal-600 focus:outline-none focus:ring-2 focus:ring-teal-600/20"
              >
                <option value="">Select spend range...</option>
                <option value="under-500">Under $500/mo</option>
                <option value="500-2000">$500 – $2,000/mo</option>
                <option value="2000-10000">$2,000 – $10,000/mo</option>
                <option value="10000-50000">$10,000 – $50,000/mo</option>
                <option value="over-50000">Over $50,000/mo</option>
              </select>
            </div>
          </div>

          <div className="flex flex-wrap items-center justify-between gap-3">
            <p className="text-[11px] text-slate-500">
              We only send this report when you click send — no spam or marketing lists.
            </p>
            <Button type="submit" variant="teal" disabled={isSending}>
              {isSending ? (
                <>
                  <Loader2 className="h-4 w-4 animate-spin" />
                  Sending...
                </>
              ) : (
                <>
                  <Mail className="h-4 w-4" />
                  Send My Report
                </>
              )}
            </Button>
          </div>

          {status.kind === "success" && (
            <div
              role="status"
              className="flex items-start gap-2 rounded-lg border border-teal-200 bg-teal-50 px-3.5 py-2.5 text-xs text-teal-950"
            >
              <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-teal-700" />
              <p>{status.message}</p>
            </div>
          )}

          {status.kind === "error" && (
            <div
              role="alert"
              className="flex items-start gap-2 rounded-lg border border-amber-200 bg-amber-50 px-3.5 py-2.5 text-xs text-amber-950"
            >
              <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-amber-700" />
              <p>{status.message}</p>
            </div>
          )}
        </form>
      </CardContent>
    </Card>
  );
}

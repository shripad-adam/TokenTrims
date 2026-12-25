import { NextResponse } from "next/server";
import { Resend } from "resend";
import {
  SecurityStoreUnavailableError,
  getClientIdentifier,
} from "@/lib/ai/security";
import { calculateOptimizedCost } from "@/lib/cost-engine";
import {
  acquireEmailDuplicateLockAsync,
  checkEmailRateLimitAsync,
  releaseEmailDuplicateLockAsync,
} from "@/lib/email/rateLimit";
import {
  buildReportEmailHtml,
  buildReportEmailSubject,
  buildReportEmailText,
  type ReportEmailData,
} from "@/lib/email/templates";
import { sendReportEmailSchema } from "@/lib/email/validation";
import { getReportByPublicId } from "@/lib/firestore/getReport";

function resolveSafeOrigin(request: Request): string {
  const envOrigin = process.env.NEXT_PUBLIC_APP_URL?.trim();
  if (envOrigin && /^https?:\/\//i.test(envOrigin)) {
    return envOrigin.replace(/\/+$/, "");
  }
  try {
    return new URL(request.url).origin;
  } catch {
    return "http://localhost:3000";
  }
}

/**
 * POST /api/send-report
 * Delivers an optimization report summary via Resend using strictly server-side
 * credentials, Zod validation, rate limiting, and duplicate-submission protection.
 */
export async function POST(request: Request) {
  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json(
      { error: "Invalid JSON request body.", code: "INVALID_REQUEST" },
      { status: 400 }
    );
  }

  const parsed = sendReportEmailSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      {
        error: parsed.error.issues[0]?.message ?? "Please check your email details.",
        code: "VALIDATION_ERROR",
      },
      { status: 400 }
    );
  }

  const { name, email, companyName, reportPublicId, workloads, routingSimplePct, includeCommittedCapacity } =
    parsed.data;

  // Rate limiting per client IP (persistent shared store in production)
  const clientId = getClientIdentifier(request.headers);
  let rateCheck;
  try {
    rateCheck = await checkEmailRateLimitAsync(clientId);
  } catch (error) {
    if (error instanceof SecurityStoreUnavailableError) {
      return NextResponse.json(
        {
          error:
            "Email delivery is temporarily unavailable because the shared rate-limit store is not configured on this server.",
          code: error.code,
        },
        { status: 503 }
      );
    }
    throw error;
  }
  if (!rateCheck.allowed) {
    return NextResponse.json(
      {
        error: `Too many email requests. Please wait ${rateCheck.retryAfterSeconds}s before trying again.`,
        code: "RATE_LIMITED",
      },
      {
        status: 429,
        headers: { "Retry-After": String(rateCheck.retryAfterSeconds) },
      }
    );
  }

  // Atomic duplicate delivery suppression across concurrent serverless instances
  const reportKey = reportPublicId ?? "local-draft";
  let acquiredLock = false;
  try {
    acquiredLock = await acquireEmailDuplicateLockAsync(email, reportKey);
  } catch (error) {
    if (error instanceof SecurityStoreUnavailableError) {
      return NextResponse.json(
        {
          error:
            "Email delivery is temporarily unavailable because the shared duplicate-protection store is not configured on this server.",
          code: error.code,
        },
        { status: 503 }
      );
    }
    throw error;
  }
  if (!acquiredLock) {
    return NextResponse.json(
      {
        error:
          "This report was already emailed to that address recently. Please check your inbox or wait a few minutes.",
        code: "DUPLICATE_SUBMISSION",
      },
      { status: 429 }
    );
  }

  const apiKey = process.env.RESEND_API_KEY?.trim();
  const fromEmail = process.env.RESEND_FROM_EMAIL?.trim();
  if (!apiKey || apiKey.startsWith("your_") || !fromEmail || fromEmail.startsWith("your_")) {
    await releaseEmailDuplicateLockAsync(email, reportKey).catch(() => undefined);
    return NextResponse.json(
      {
        error:
          "Email delivery is not configured on this server yet (missing RESEND_API_KEY or RESEND_FROM_EMAIL). You can still view and share your report directly.",
        code: "EMAIL_NOT_CONFIGURED",
      },
      { status: 503 }
    );
  }

  const appOrigin = resolveSafeOrigin(request);
  let emailData: ReportEmailData;

  if (reportPublicId) {
    const lookup = await getReportByPublicId(reportPublicId);
    if (!lookup.ok) {
      await releaseEmailDuplicateLockAsync(email, reportKey).catch(() => undefined);
      return NextResponse.json(
        { error: lookup.message, code: lookup.code },
        { status: lookup.code === "invalid_id" ? 400 : 404 }
      );
    }
    const r = lookup.report;
    emailData = {
      recipientName: name,
      companyName,
      reportTitle: r.reportTitle,
      workloadCount: r.workloadCount,
      currentMonthlyCost: r.currentMonthlyCost,
      optimizedMonthlyCost: r.optimizedMonthlyCost,
      monthlySavings: r.monthlySavings,
      annualSavings: r.annualSavings,
      savingsPercentage: r.savingsPercentage,
      reportUrl: `${appOrigin}/report/${r.publicId}`,
      appOrigin,
    };
  } else if (workloads && workloads.length > 0) {
    // Deterministically recompute server-side; never trust client-supplied cost strings
    const computed = calculateOptimizedCost(workloads, {
      routingSimplePct,
      includeCommittedCapacity,
    });
    emailData = {
      recipientName: name,
      companyName,
      reportTitle: `AI Cost Optimization Report (${workloads.length} ${
        workloads.length === 1 ? "Workload" : "Workloads"
      })`,
      workloadCount: workloads.length,
      currentMonthlyCost: computed.currentMonthlyCost,
      optimizedMonthlyCost: computed.optimizedMonthlyCost,
      monthlySavings: computed.monthlySavings,
      annualSavings: computed.annualSavings,
      savingsPercentage: computed.savingsPct,
      reportUrl: `${appOrigin}/results`,
      appOrigin,
    };
  } else {
    await releaseEmailDuplicateLockAsync(email, reportKey).catch(() => undefined);
    return NextResponse.json(
      {
        error: "Either a saved report link or confirmed workloads must be provided.",
        code: "MISSING_REPORT_DATA",
      },
      { status: 400 }
    );
  }

  try {
    const resend = new Resend(apiKey);
    const { data, error } = await resend.emails.send({
      from: fromEmail,
      to: [email],
      subject: buildReportEmailSubject(emailData),
      html: buildReportEmailHtml(emailData),
      text: buildReportEmailText(emailData),
    });

    if (error) {
      await releaseEmailDuplicateLockAsync(email, reportKey).catch(() => undefined);
      return NextResponse.json(
        {
          error:
            "The email service rejected this request. Please verify the sender domain and try again.",
          code: "RESEND_ERROR",
        },
        { status: 502 }
      );
    }

    return NextResponse.json({
      ok: true,
      emailId: data?.id ?? null,
      message: "Your optimization report has been sent to your email address.",
    });
  } catch {
    await releaseEmailDuplicateLockAsync(email, reportKey).catch(() => undefined);
    return NextResponse.json(
      {
        error: "Unable to send the report email right now. Please try again later.",
        code: "EMAIL_SEND_FAILED",
      },
      { status: 502 }
    );
  }
}

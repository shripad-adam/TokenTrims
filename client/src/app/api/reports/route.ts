import { NextResponse } from "next/server";
import { z } from "zod";
import { saveReport } from "@/lib/firestore/saveReport";
import { workloadsArraySchema } from "@/lib/validation";

const createReportRequestSchema = z.object({
  workloads: workloadsArraySchema
    .min(1, "At least one workload is required.")
    .max(50, "Maximum of 50 workloads per report."),
  reportTitle: z.string().trim().max(120).optional(),
  routingSimplePct: z.number().finite().min(0).max(1).optional(),
  includeCommittedCapacity: z.boolean().optional(),
  /** Client may request sharing link generation; server validates & sets TTL. */
  makePublic: z.boolean().optional(),
});

/**
 * POST /api/reports
 * Validates workloads with Zod, deterministically recomputes all costs server-side
 * (never trusts client-submitted totals), and saves to Firestore `reports`.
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

  const parsed = createReportRequestSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      {
        error: parsed.error.issues[0]?.message ?? "Invalid report payload.",
        code: "VALIDATION_ERROR",
      },
      { status: 400 }
    );
  }

  try {
    const saved = await saveReport(parsed.data.workloads, {
      reportTitle: parsed.data.reportTitle,
      routingSimplePct: parsed.data.routingSimplePct,
      includeCommittedCapacity: parsed.data.includeCommittedCapacity,
      isPublic: Boolean(parsed.data.makePublic),
    });

    return NextResponse.json(
      {
        reportId: saved.reportId,
        publicId: saved.publicId,
        publicUrl: `/report/${saved.publicId}`,
        deduplicated: saved.deduplicated,
        report: saved.report,
      },
      { status: saved.deduplicated ? 200 : 201 }
    );
  } catch (error) {
    const code =
      typeof error === "object" && error !== null && "code" in error
        ? String((error as { code?: unknown }).code)
        : "unknown";
    const message =
      error instanceof Error ? error.message : "Failed to save report.";

    if (message.includes("not configured")) {
      return NextResponse.json(
        {
          error:
            "Firebase report storage is not configured on this server yet. Your optimization calculations remain available locally.",
          code: "FIREBASE_NOT_CONFIGURED",
        },
        { status: 503 }
      );
    }

    if (code === "permission-denied") {
      return NextResponse.json(
        {
          error:
            "Firestore denied write permission (permission-denied). Deploy the updated firestore.rules to your Firebase project or enable rules for the `reports` collection.",
          code: "PERMISSION_DENIED",
        },
        { status: 403 }
      );
    }

    return NextResponse.json(
      {
        error: `Unable to save your report to Firestore (${code}). Please check your Firebase configuration and Firestore rules.`,
        code: "SAVE_FAILED",
      },
      { status: 500 }
    );
  }
}

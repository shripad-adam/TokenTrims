import { NextResponse } from "next/server";
import { getReportByPublicId } from "@/lib/firestore/getReport";

const STATUS_BY_CODE = {
  invalid_id: 400,
  not_found: 404,
  private: 403,
  expired: 410,
  unconfigured: 503,
  error: 500,
} as const;

/**
 * GET /api/reports/[publicId]
 * Safely retrieves a public, non-expired report by its unpredictable publicId.
 * Internal Firestore document IDs and private reports are never exposed.
 */
export async function GET(
  _request: Request,
  context: { params: Promise<{ publicId: string }> }
) {
  const { publicId } = await context.params;
  const result = await getReportByPublicId(publicId);

  if (!result.ok) {
    return NextResponse.json(
      { error: result.message, code: result.code },
      { status: STATUS_BY_CODE[result.code] }
    );
  }

  return NextResponse.json(
    { report: result.report },
    {
      status: 200,
      headers: {
        "Cache-Control": "public, max-age=60, stale-while-revalidate=300",
      },
    }
  );
}

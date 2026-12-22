import { NextResponse } from "next/server";
import {
  extractRequestSchema,
  extractionOutputSchema,
} from "@/lib/ai/extractionSchema";
import {
  EXTRACTION_SYSTEM_PROMPT,
  buildExtractionUserPrompt,
} from "@/lib/ai/prompts";
import {
  DAILY_SPEND_CAP_USD,
  checkRateLimit,
  extractJsonString,
  getClientIdentifier,
  getDailyUsageSnapshot,
  releaseBudgetReservation,
  reserveDailyBudget,
  settleBudgetReservation,
} from "@/lib/ai/security";

const REQUEST_TIMEOUT_MS = 25_000;
const DEFAULT_BASE_URL = "https://api.openai.com/v1";
const DEFAULT_MODEL = "gpt-4o-mini";

export async function POST(request: Request) {
  // 1. Validate request JSON and description length
  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json(
      {
        error: "Invalid JSON request body.",
        code: "INVALID_REQUEST",
      },
      { status: 400 }
    );
  }

  const parsedInput = extractRequestSchema.safeParse(body);
  if (!parsedInput.success) {
    const firstIssue = parsedInput.error.issues[0]?.message ?? "Invalid description.";
    return NextResponse.json(
      {
        error: firstIssue,
        code: "VALIDATION_ERROR",
      },
      { status: 400 }
    );
  }

  // 2. Per-client rate limiting
  const clientId = getClientIdentifier(request.headers);
  const rateCheck = checkRateLimit(clientId);
  if (!rateCheck.allowed) {
    return NextResponse.json(
      {
        error: `Too many extraction requests. Please wait ${rateCheck.retryAfterSeconds}s and try again, or enter your workloads manually.`,
        code: "RATE_LIMITED",
      },
      {
        status: 429,
        headers: { "Retry-After": String(rateCheck.retryAfterSeconds) },
      }
    );
  }

  // 3. Check server-side LLM configuration
  const apiKey = process.env.LLM_API_KEY?.trim();
  const baseUrl = (process.env.LLM_API_BASE_URL?.trim() || DEFAULT_BASE_URL).replace(
    /\/+$/,
    ""
  );
  const model = process.env.LLM_MODEL?.trim() || DEFAULT_MODEL;

  if (!apiKey || apiKey.startsWith("your_")) {
    return NextResponse.json(
      {
        error:
          "AI extraction is not configured on this server yet (missing LLM_API_KEY). Your description has been preserved — please enter workloads manually below.",
        code: "AI_NOT_CONFIGURED",
      },
      { status: 503 }
    );
  }

  // 4. Atomic daily $5.00 budget reservation (prevents concurrent overshoot)
  const budget = reserveDailyBudget();
  if (!budget.allowed) {
    return NextResponse.json(
      {
        error: `Daily AI extraction budget cap ($${DAILY_SPEND_CAP_USD.toFixed(2)}) has been reached. Please use manual workload entry below.`,
        code: "DAILY_BUDGET_EXCEEDED",
      },
      { status: 429 }
    );
  }

  // 5. Call configured OpenAI-compatible LLM provider with timeout protection
  const controller = new AbortController();
  const timeoutHandle = setTimeout(() => controller.abort(), REQUEST_TIMEOUT_MS);

  try {
    const response = await fetch(`${baseUrl}/chat/completions`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${apiKey}`,
      },
      body: JSON.stringify({
        model,
        temperature: 0,
        response_format: { type: "json_object" },
        messages: [
          { role: "system", content: EXTRACTION_SYSTEM_PROMPT },
          {
            role: "user",
            content: buildExtractionUserPrompt(parsedInput.data.description),
          },
        ],
      }),
      signal: controller.signal,
    });

    if (!response.ok) {
      releaseBudgetReservation(budget.reservation);

      if (response.status === 429) {
        return NextResponse.json(
          {
            error:
              "The AI provider rate-limited this request. Your description is safe — wait a moment or add workloads manually.",
            code: "UPSTREAM_RATE_LIMIT",
          },
          { status: 429 }
        );
      }

      return NextResponse.json(
        {
          error:
            "The AI extraction service returned an error. Your description is preserved — please retry or enter workloads manually.",
          code: "UPSTREAM_ERROR",
        },
        { status: 502 }
      );
    }

    const completion = (await response.json()) as {
      choices?: Array<{ message?: { content?: string } }>;
      usage?: { prompt_tokens?: number; completion_tokens?: number };
    };

    // Conservative usage accounting against the $5/day cap
    const promptTokens = completion.usage?.prompt_tokens ?? 1000;
    const completionTokens = completion.usage?.completion_tokens ?? 500;
    const conservativeCostUsd =
      (promptTokens * 1.0 + completionTokens * 3.0) / 1_000_000;
    settleBudgetReservation(budget.reservation, conservativeCostUsd);

    const rawContent = completion.choices?.[0]?.message?.content;
    if (typeof rawContent !== "string" || !rawContent.trim()) {
      return NextResponse.json(
        {
          error:
            "The AI provider returned an empty response. Please try again or enter your workloads manually.",
          code: "INVALID_AI_OUTPUT",
        },
        { status: 502 }
      );
    }

    // 6. Strict JSON parse + Zod schema validation
    let parsedJson: unknown;
    try {
      parsedJson = JSON.parse(extractJsonString(rawContent));
    } catch {
      return NextResponse.json(
        {
          error:
            "The AI returned malformed JSON. Your description is preserved — please try again or enter workloads manually.",
          code: "INVALID_AI_JSON",
        },
        { status: 502 }
      );
    }

    const validatedOutput = extractionOutputSchema.safeParse(parsedJson);
    if (!validatedOutput.success) {
      return NextResponse.json(
        {
          error:
            "The AI response did not match the required workload schema. Your description is preserved — please retry or use manual entry.",
          code: "SCHEMA_VALIDATION_FAILED",
        },
        { status: 502 }
      );
    }

    return NextResponse.json({
      data: validatedOutput.data,
      meta: {
        providerBaseUrl: baseUrl,
        modelUsed: model,
        dailyBudgetRemainingUsd: Number(
          getDailyUsageSnapshot().remainingUsd.toFixed(4)
        ),
      },
    });
  } catch (error) {
    releaseBudgetReservation(budget.reservation);

    if (error instanceof DOMException && error.name === "AbortError") {
      return NextResponse.json(
        {
          error:
            "AI extraction timed out after 25 seconds. Your description is preserved — please retry or enter workloads manually.",
          code: "TIMEOUT",
        },
        { status: 504 }
      );
    }

    return NextResponse.json(
      {
        error:
          "Unable to reach the AI extraction service. Your description is preserved — please use manual entry below.",
        code: "NETWORK_ERROR",
      },
      { status: 502 }
    );
  } finally {
    clearTimeout(timeoutHandle);
  }
}

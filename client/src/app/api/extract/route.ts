import { NextResponse } from "next/server";
import {
  extractRequestSchema,
  extractionOutputSchema,
  normalizeRawExtractionPayload,
} from "@/lib/ai/extractionSchema";
import {
  EXTRACTION_SYSTEM_PROMPT,
  buildExtractionUserPrompt,
} from "@/lib/ai/prompts";
import {
  DAILY_SPEND_CAP_USD,
  SecurityStoreUnavailableError,
  checkAiRateLimitAsync,
  extractJsonString,
  getClientIdentifier,
  getDailyUsageSnapshotAsync,
  releaseBudgetReservationAsync,
  reserveDailyBudgetAsync,
  settleBudgetReservationAsync,
} from "@/lib/ai/security";

const REQUEST_TIMEOUT_MS = 45_000;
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

  // 2. Per-client persistent rate limiting (fails closed in production if store missing)
  const clientId = getClientIdentifier(request.headers);
  let rateCheck;
  try {
    rateCheck = await checkAiRateLimitAsync(clientId);
  } catch (error) {
    if (error instanceof SecurityStoreUnavailableError) {
      return NextResponse.json(
        {
          error:
            "AI extraction is temporarily unavailable because the shared rate-limit and spend-cap store is not configured on this server.",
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
  const rawBaseUrl = (process.env.LLM_API_BASE_URL?.trim() || DEFAULT_BASE_URL).replace(
    /\/+$/,
    ""
  );
  // Google Gemini's OpenAI-compatible endpoint lives under `/v1beta/openai`
  const baseUrl =
    rawBaseUrl === "https://generativelanguage.googleapis.com/v1beta"
      ? `${rawBaseUrl}/openai`
      : rawBaseUrl;
  const model = process.env.LLM_MODEL?.trim() || DEFAULT_MODEL;

  const looksLikePlaceholder =
    !apiKey ||
    apiKey.startsWith("your_") ||
    apiKey.includes("...") ||
    apiKey.length < 20;

  if (looksLikePlaceholder) {
    return NextResponse.json(
      {
        error:
          "AI extraction is not configured with a valid LLM_API_KEY yet (the current value looks missing or like a placeholder such as sk-...). Update client/.env.local and restart the dev server, or enter workloads manually below.",
        code: "AI_NOT_CONFIGURED",
      },
      { status: 503 }
    );
  }

  // 4. Atomic daily $5.00 budget reservation (shared across serverless instances)
  let budget;
  try {
    budget = await reserveDailyBudgetAsync();
  } catch (error) {
    if (error instanceof SecurityStoreUnavailableError) {
      return NextResponse.json(
        {
          error:
            "AI extraction is temporarily unavailable because the shared spend-cap store is not configured on this server.",
          code: error.code,
        },
        { status: 503 }
      );
    }
    throw error;
  }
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

  const isGeminiEndpoint = baseUrl.includes("generativelanguage.googleapis.com");
  const requestPayload: Record<string, unknown> = {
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
  };

  // Gemini 2.5 thinking models can spend 20s+ reasoning on simple JSON parsing
  // unless reasoning effort is minimized.
  if (isGeminiEndpoint && model.includes("2.5")) {
    requestPayload.reasoning_effort = "none";
  }

  try {
    const response = await fetch(`${baseUrl}/chat/completions`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${apiKey}`,
      },
      body: JSON.stringify(requestPayload),
      signal: controller.signal,
    });

    if (!response.ok) {
      await releaseBudgetReservationAsync(budget.reservation).catch(() => undefined);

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

      if (response.status === 401 || response.status === 403) {
        return NextResponse.json(
          {
            error:
              "The AI provider rejected LLM_API_KEY (unauthorized). Please verify your API key in client/.env.local and restart the server, or enter workloads manually below.",
            code: "UPSTREAM_UNAUTHORIZED",
          },
          { status: 502 }
        );
      }

      if (response.status === 404) {
        return NextResponse.json(
          {
            error: `The AI provider returned 404 Not Found. Please verify LLM_API_BASE_URL and LLM_MODEL ("${model}") in client/.env.local.`,
            code: "UPSTREAM_NOT_FOUND",
          },
          { status: 502 }
        );
      }

      if (response.status === 503) {
        return NextResponse.json(
          {
            error: `The AI model ("${model}") is temporarily experiencing high demand (HTTP 503). Please retry in a moment or switch LLM_MODEL in client/.env.local to gemini-flash-lite-latest.`,
            code: "UPSTREAM_UNAVAILABLE",
          },
          { status: 503 }
        );
      }

      return NextResponse.json(
        {
          error: `The AI extraction service returned an error (HTTP ${response.status}). Your description is preserved — please retry or enter workloads manually.`,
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
    await settleBudgetReservationAsync(budget.reservation, conservativeCostUsd);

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

    const normalizedJson = normalizeRawExtractionPayload(parsedJson);
    const validatedOutput = extractionOutputSchema.safeParse(normalizedJson);
    if (!validatedOutput.success) {
      const issueSummary = validatedOutput.error.issues
        .slice(0, 2)
        .map((i) => `${i.path.join(".") || "root"}: ${i.message}`)
        .join("; ");
      return NextResponse.json(
        {
          error: `The AI response did not match the required workload schema (${issueSummary}). Your description is preserved — please retry or use manual entry.`,
          code: "SCHEMA_VALIDATION_FAILED",
        },
        { status: 502 }
      );
    }

    const snapshot = await getDailyUsageSnapshotAsync();
    return NextResponse.json({
      data: validatedOutput.data,
      meta: {
        providerBaseUrl: baseUrl,
        modelUsed: model,
        dailyBudgetRemainingUsd: Number(snapshot.remainingUsd.toFixed(4)),
      },
    });
  } catch (error) {
    await releaseBudgetReservationAsync(budget.reservation).catch(() => undefined);

    if (error instanceof DOMException && error.name === "AbortError") {
      return NextResponse.json(
        {
          error:
            "AI extraction timed out after 45 seconds. Your description is preserved — please retry or enter workloads manually.",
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

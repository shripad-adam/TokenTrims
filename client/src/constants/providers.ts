import type {
  ProviderDefinition,
  QualityRequirement,
  SelectOption,
  TaskType,
} from "@/types/workload";

export const PROVIDERS: readonly ProviderDefinition[] = [
  {
    id: "openai",
    name: "OpenAI",
    shortName: "OpenAI",
    category: "commercial-api",
    description: "GPT and reasoning model families via OpenAI API.",
    accentColor: "#0f766e",
  },
  {
    id: "anthropic",
    name: "Anthropic",
    shortName: "Anthropic",
    category: "commercial-api",
    description: "Claude model family via Anthropic Messages API.",
    accentColor: "#b45309",
  },
  {
    id: "google-gemini",
    name: "Google Gemini",
    shortName: "Gemini",
    category: "commercial-api",
    description: "Gemini model family via Google AI / Vertex APIs.",
    accentColor: "#0369a1",
  },
  {
    id: "mistral",
    name: "Mistral",
    shortName: "Mistral",
    category: "commercial-api",
    description: "Mistral commercial and open-weight models.",
    accentColor: "#c2410c",
  },
  {
    id: "deepseek",
    name: "DeepSeek",
    shortName: "DeepSeek",
    category: "commercial-api",
    description: "DeepSeek general and reasoning models.",
    accentColor: "#1d4ed8",
  },
  {
    id: "groq",
    name: "Groq",
    shortName: "Groq",
    category: "hosted-open-weight",
    description: "Fast hosted inference for open-weight models.",
    accentColor: "#0d9488",
  },
  {
    id: "together-ai",
    name: "Together AI",
    shortName: "Together",
    category: "hosted-open-weight",
    description: "Managed hosting for open-weight language models.",
    accentColor: "#4338ca",
  },
] as const;

export const PROVIDER_BY_ID: Record<ProviderDefinition["id"], ProviderDefinition> =
  Object.fromEntries(PROVIDERS.map((p) => [p.id, p])) as Record<
    ProviderDefinition["id"],
    ProviderDefinition
  >;

export const TASK_TYPE_OPTIONS: readonly SelectOption<TaskType>[] = [
  {
    value: "chat",
    label: "Chat",
    description: "Conversational assistants, support bots, or interactive Q&A.",
  },
  {
    value: "classification-extraction",
    label: "Classification / Extraction",
    description: "Labeling, routing, entity extraction, or structured JSON output.",
  },
  {
    value: "summarization",
    label: "Summarization",
    description: "Condensing articles, transcripts, tickets, or long documents.",
  },
  {
    value: "code-generation",
    label: "Code Generation",
    description: "Writing, refactoring, reviewing, or explaining source code.",
  },
  {
    value: "rag-qa",
    label: "RAG / Q&A",
    description: "Grounded answers over retrieved documents or knowledge bases.",
  },
  {
    value: "agentic-multi-step",
    label: "Agentic / Multi-step",
    description: "Tool-calling loops, planning workflows, or multi-turn automation.",
  },
] as const;

export const QUALITY_REQUIREMENT_OPTIONS: readonly SelectOption<QualityRequirement>[] = [
  {
    value: "must-stay-frontier",
    label: "Must Stay Frontier",
    description: "Highest accuracy and reasoning quality required for every request.",
  },
  {
    value: "good-enough-is-fine",
    label: "Good Enough Is Fine",
    description: "Open to strong mid-tier or distilled models with comparable output.",
  },
  {
    value: "cheapest-that-works",
    label: "Cheapest That Works",
    description: "Prioritize lowest token cost as long as basic task accuracy holds.",
  },
] as const;

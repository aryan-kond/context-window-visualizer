import type { TokenSegment } from "@/components/TokenBar";

export type Role = "system" | "user" | "assistant";
export type Strategy = "none" | "drop-oldest" | "keep-system";

export interface Message {
  id: string;
  role: Role;
  content: string;
}

export interface CountedMessage extends Message {
  tokens: number;
}

export interface WindowResult {
  kept: CountedMessage[];
  dropped: CountedMessage[];
}

// Shared by the usage bar and the timeline so a role always has the same color.
export const ROLE_COLOR: Record<Role, string> = {
  system: "bg-violet-500",
  user: "bg-sky-500",
  assistant: "bg-emerald-500",
};

export const STRATEGIES: { id: Strategy; label: string; hint: string }[] = [
  {
    id: "none",
    label: "No truncation",
    hint: "Everything is sent. Past the limit, a real API rejects the request.",
  },
  {
    id: "drop-oldest",
    label: "Drop oldest",
    hint: "The oldest messages fall out first, and the system prompt goes with them.",
  },
  {
    id: "keep-system",
    label: "Keep system prompt",
    hint: "The system prompt stays. The oldest chat messages fall out first.",
  },
];

/**
 * Decides which messages still fit in the window.
 * Walks from the newest message backwards and stops at the first one that does not fit,
 * so what survives is always an unbroken run of the most recent conversation.
 */
export function applyWindow(
  messages: CountedMessage[],
  max: number,
  strategy: Strategy,
): WindowResult {
  if (strategy === "none") return { kept: messages, dropped: [] };

  const pinned =
    strategy === "keep-system"
      ? messages.filter((m) => m.role === "system")
      : [];
  const rest =
    strategy === "keep-system"
      ? messages.filter((m) => m.role !== "system")
      : messages;

  let budget = max - pinned.reduce((sum, m) => sum + m.tokens, 0);
  const keptIds = new Set(pinned.map((m) => m.id));

  for (let i = rest.length - 1; i >= 0; i--) {
    if (rest[i].tokens > budget) break;
    budget -= rest[i].tokens;
    keptIds.add(rest[i].id);
  }

  return {
    kept: messages.filter((m) => keptIds.has(m.id)),
    dropped: messages.filter((m) => !keptIds.has(m.id)),
  };
}

// Example prices in rupees per million tokens. Real prices vary by model.
const INPUT_PER_MILLION = 250;
const OUTPUT_PER_MILLION = 1250;

export function buildSegments(kept: CountedMessage[]): TokenSegment[] {
  const sum = (role: Role) =>
    kept
      .filter((m) => m.role === role)
      .reduce((total, m) => total + m.tokens, 0);

  return [
    {
      id: "system",
      label: "System prompt",
      tokens: sum("system"),
      costPerMillion: INPUT_PER_MILLION,
      colorClass: ROLE_COLOR.system,
    },
    {
      id: "user",
      label: "User messages",
      tokens: sum("user"),
      costPerMillion: INPUT_PER_MILLION,
      colorClass: ROLE_COLOR.user,
    },
    {
      id: "assistant",
      label: "Assistant replies",
      tokens: sum("assistant"),
      costPerMillion: OUTPUT_PER_MILLION,
      colorClass: ROLE_COLOR.assistant,
    },
  ];
}

export const SYSTEM_PROMPT =
  "You are a concise web development mentor. Answer in two or three sentences and prefer concrete examples.";

export const SAMPLE_EXCHANGES: [string, string][] = [
  [
    "What's the difference between CSS grid and flexbox?",
    "Flexbox lays items out along one axis, while grid handles rows and columns together. Use flexbox for components like nav bars and grid for page-level layouts.",
  ],
  [
    "When should I use useReducer instead of useState?",
    "Reach for useReducer when state updates depend on each other or follow named actions. A chat history with add, trim and reset is a good fit.",
  ],
  [
    "How do I keep a React list from re-rendering everything?",
    "Give each item a stable key, memoize rows with React.memo, and avoid creating new props objects inline. Measure with the React profiler before optimizing.",
  ],
  [
    "What makes a page feel fast to a recruiter on a phone?",
    "Small bundles, a visible first paint in under a second, and no layout shift. Lazy-load heavy code like a tokenizer so the page appears immediately.",
  ],
  [
    "Should I write tests for a portfolio project?",
    "A few focused tests help. Cover the pure logic, like truncation, because it is easy to test and shows you think about edge cases.",
  ],
];

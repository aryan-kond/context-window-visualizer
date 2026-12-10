import * as React from "react";
import { MotionConfig } from "framer-motion";
import { Component as TokenBar } from "@/components/TokenBar";
import { MessageList } from "@/components/MessageList";
import { Intro } from "@/components/Intro";
import {
  SAMPLE_EXCHANGES,
  STRATEGIES,
  SYSTEM_PROMPT,
  applyWindow,
  buildSegments,
  type Message,
  type Role,
  type Strategy,
} from "@/lib/context";
import { countTokens, useTokenizerReady } from "@/lib/tokenizer";
import { cn } from "@/lib/utils";

const focusRing =
  "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-background";

// One size for every pill button: same height, same border, full width of its grid cell
const pill = cn(
  "inline-flex h-10 w-full items-center justify-center whitespace-nowrap rounded-full border px-5 text-sm font-medium transition-colors disabled:pointer-events-none disabled:opacity-50",
  focusRing,
);
const primaryBtn = cn(
  pill,
  "border-primary bg-primary text-primary-foreground hover:opacity-90",
);
const ghostBtn = cn(pill, "border-border hover:bg-muted");

// Same card style as the token bar so every box lines up
const card = "rounded-2xl border border-border bg-card p-5 shadow-sm sm:p-6";
const cardLabel =
  "text-xs font-medium uppercase tracking-wider text-muted-foreground";

const uid = () => crypto.randomUUID();

const pairToMessages = ([user, assistant]: [string, string]): Message[] => [
  { id: uid(), role: "user", content: user },
  { id: uid(), role: "assistant", content: assistant },
];

// The page opens with a small sample so first-time visitors see something
const initialMessages = (): Message[] => [
  { id: uid(), role: "system", content: SYSTEM_PROMPT },
  ...pairToMessages(SAMPLE_EXCHANGES[0]),
];

export default function App() {
  const [messages, setMessages] = React.useState<Message[]>(initialMessages);
  const [maxTokens, setMaxTokens] = React.useState(320);
  const [strategy, setStrategy] = React.useState<Strategy>("keep-system");
  const [draft, setDraft] = React.useState("");
  const [sampleIndex, setSampleIndex] = React.useState(1);

  const tokenizerReady = useTokenizerReady();

  // Recount when the exact tokenizer finishes loading.
  const counted = React.useMemo(
    () => messages.map((m) => ({ ...m, tokens: countTokens(m.content) })),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [messages, tokenizerReady],
  );

  const windowed = React.useMemo(
    () => applyWindow(counted, maxTokens, strategy),
    [counted, maxTokens, strategy],
  );
  const segments = React.useMemo(
    () => buildSegments(windowed.kept),
    [windowed.kept],
  );
  const droppedIds = React.useMemo(
    () => new Set(windowed.dropped.map((m) => m.id)),
    [windowed.dropped],
  );

  const used = windowed.kept.reduce((sum, m) => sum + m.tokens, 0);
  // Not shown on screen, but announced to screen readers when it changes
  const status =
    counted.length === 0
      ? "No messages yet."
      : used > maxTokens
        ? "Over the limit. A real API would reject this request."
        : windowed.dropped.length +
          " of " +
          counted.length +
          " messages are outside the window.";
  const activeStrategy = STRATEGIES.find((s) => s.id === strategy);

  const addMessage = (role: Role) => {
    const content = draft.trim();
    if (!content) return;
    setMessages((prev) => [...prev, { id: uid(), role, content }]);
    setDraft("");
  };

  const addSample = () => {
    setMessages((prev) => [
      ...prev,
      ...pairToMessages(
        SAMPLE_EXCHANGES[sampleIndex % SAMPLE_EXCHANGES.length],
      ),
    ]);
    setSampleIndex((i) => i + 1);
  };

  // Removes everything, including the sample, so utilization starts from zero
  const clear = () => {
    setMessages([]);
    setSampleIndex(0);
    setDraft("");
  };

  return (
    <MotionConfig reducedMotion="user">
      <main className="mx-auto w-full max-w-6xl px-4 py-8 sm:px-6 sm:py-12">
        <header className="text-center">
          <h1 className="text-3xl font-semibold tracking-tight sm:text-4xl">
            What fits in a context window?
          </h1>
          <p className="mx-auto mt-3 max-w-xl text-base text-muted-foreground">
            A model only sees what fits in its window. Add messages, shrink the
            window, and choose how the oldest ones get dropped.
          </p>
        </header>

        <div className="mt-8">
          <Intro />
        </div>

        {/* One grid, so the top two cards share a height and the bottom two share a height */}
        <div className="mt-8 grid gap-6 lg:grid-cols-[28rem_minmax(0,1fr)]">
          <TokenBar
            modelName="Demo model"
            maxTokens={maxTokens}
            segments={segments}
            className="max-w-none lg:col-start-1 lg:row-start-1"
          />

          <section
            aria-label="Controls"
            className={cn(card, "space-y-5 lg:col-start-1 lg:row-start-2")}
          >
            <div>
              <div className="flex items-baseline justify-between">
                <label htmlFor="window-size" className="text-sm font-medium">
                  Window size
                </label>
                <span className="text-sm tabular-nums text-muted-foreground">
                  {maxTokens.toLocaleString("en-US")} tokens
                </span>
              </div>
              <input
                id="window-size"
                type="range"
                min={128}
                max={4096}
                step={64}
                value={maxTokens}
                onChange={(e) => setMaxTokens(Number(e.target.value))}
                className="mt-2 w-full accent-primary"
              />
            </div>

            <div>
              <p className="text-sm font-medium">When the window is full</p>
              <div className="mt-2 grid gap-2">
                {STRATEGIES.map((s) => (
                  <button
                    key={s.id}
                    type="button"
                    aria-pressed={strategy === s.id}
                    onClick={() => setStrategy(s.id)}
                    className={cn(
                      pill,
                      strategy === s.id
                        ? "border-primary bg-primary text-primary-foreground"
                        : "border-border hover:bg-muted",
                    )}
                  >
                    {s.label}
                  </button>
                ))}
              </div>
              <p className="mt-3 text-sm text-muted-foreground">
                {activeStrategy?.hint}
              </p>
            </div>
          </section>

          <section
            aria-label="Conversation"
            className={cn(
              card,
              "flex flex-col gap-4 lg:col-start-2 lg:row-start-1",
            )}
          >
            <h2 className={cardLabel}>Conversation</h2>
            <p className="sr-only" aria-live="polite">
              {status}
            </p>
            <MessageList messages={counted} droppedIds={droppedIds} />
          </section>

          <section
            aria-label="Add messages"
            className={cn(
              card,
              "flex flex-col gap-4 lg:col-start-2 lg:row-start-2",
            )}
          >
            <label htmlFor="draft" className="text-sm font-medium">
              Add a message
            </label>
            <textarea
              id="draft"
              rows={3}
              value={draft}
              onChange={(e) => setDraft(e.target.value)}
              placeholder="Write a message to add to the conversation"
              className={cn(
                "min-h-24 flex-1 resize-none rounded-xl border border-border bg-background p-3 text-sm placeholder:text-muted-foreground",
                focusRing,
              )}
            />
            <div className="grid grid-cols-2 gap-2 sm:grid-cols-6">
              <button
                type="button"
                className={cn(ghostBtn, "sm:col-span-2")}
                disabled={!draft.trim()}
                onClick={() => addMessage("system")}
              >
                Add as system
              </button>
              <button
                type="button"
                className={cn(primaryBtn, "sm:col-span-2")}
                disabled={!draft.trim()}
                onClick={() => addMessage("user")}
              >
                Add as user
              </button>
              <button
                type="button"
                className={cn(ghostBtn, "sm:col-span-2")}
                disabled={!draft.trim()}
                onClick={() => addMessage("assistant")}
              >
                Add as assistant
              </button>
              <button
                type="button"
                className={cn(ghostBtn, "sm:col-span-3")}
                onClick={addSample}
              >
                Add sample exchange
              </button>
              <button
                type="button"
                className={cn(ghostBtn, "col-span-2 sm:col-span-3")}
                disabled={messages.length === 0}
                onClick={clear}
              >
                Clear conversation
              </button>
            </div>
          </section>
        </div>

        <footer className="mt-12 border-t border-border pt-6 text-xs text-muted-foreground">
          {tokenizerReady
            ? "Token counts use gpt-tokenizer and are approximate for other models."
            : "Token counts are estimates until the tokenizer finishes loading."}{" "}
          Cost uses example prices in rupees.
        </footer>
      </main>
    </MotionConfig>
  );
}

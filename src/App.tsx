import * as React from "react";
import { MotionConfig } from "framer-motion";
import { Component as TokenBar } from "@/components/TokenBar";
import { MessageList } from "@/components/MessageList";
import { Timeline } from "@/components/Timeline";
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
import { useTheme } from "@/lib/theme";
import { cn } from "@/lib/utils";

const focusRing =
  "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-background";
const primaryBtn = cn(
  "rounded-full bg-primary px-4 py-2 text-sm font-medium text-primary-foreground transition-opacity hover:opacity-90 disabled:opacity-50",
  focusRing,
);
const ghostBtn = cn(
  "rounded-full border border-border px-4 py-2 text-sm font-medium transition-colors hover:bg-muted disabled:opacity-50",
  focusRing,
);
const card = "rounded-2xl border border-border bg-card p-5";

const uid = () => crypto.randomUUID();

const pairToMessages = ([user, assistant]: [string, string]): Message[] => [
  { id: uid(), role: "user", content: user },
  { id: uid(), role: "assistant", content: assistant },
];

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

  const { theme, toggle } = useTheme();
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
  const status =
    used > maxTokens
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

  const reset = () => {
    setMessages(initialMessages());
    setSampleIndex(1);
    setDraft("");
  };

  return (
    <MotionConfig reducedMotion="user">
      <main className="mx-auto w-full max-w-6xl px-4 py-8 sm:px-6 sm:py-12">
        <header className="flex items-start justify-between gap-4">
          <div>
            <h1 className="text-3xl font-semibold tracking-tight sm:text-4xl">
              What fits in a context window?
            </h1>
            <p className="mt-3 max-w-xl text-base text-muted-foreground">
              A model only sees what fits in its window. Add messages, shrink
              the window, and choose how the oldest ones get dropped.
            </p>
          </div>
          <button
            type="button"
            className={cn(ghostBtn, "shrink-0")}
            aria-pressed={theme === "dark"}
            onClick={toggle}
          >
            {theme === "dark" ? "Light mode" : "Dark mode"}
          </button>
        </header>

        <div className="mt-8">
          <Intro />
        </div>

        <div className="mt-8 grid items-start gap-6 lg:grid-cols-[28rem_minmax(0,1fr)]">
          {/* Left column: stays in view while the conversation scrolls */}
          <div className="space-y-6 lg:sticky lg:top-6">
            <TokenBar
              modelName="Demo model"
              maxTokens={maxTokens}
              segments={segments}
              className="max-w-none"
            />

            <section aria-label="Controls" className={cn(card, "space-y-5")}>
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
                <div className="mt-2 flex flex-wrap gap-2">
                  {STRATEGIES.map((s) => (
                    <button
                      key={s.id}
                      type="button"
                      aria-pressed={strategy === s.id}
                      onClick={() => setStrategy(s.id)}
                      className={cn(
                        "rounded-full border px-4 py-2 text-sm transition-colors",
                        focusRing,
                        strategy === s.id
                          ? "border-primary bg-primary text-primary-foreground"
                          : "border-border hover:bg-muted",
                      )}
                    >
                      {s.label}
                    </button>
                  ))}
                </div>
                <p className="mt-2 text-sm text-muted-foreground">
                  {activeStrategy?.hint}
                </p>
              </div>
            </section>
          </div>

          {/* Right column: timeline, conversation and composer */}
          <div className="space-y-6">
            <Timeline
              messages={counted}
              droppedIds={droppedIds}
              maxTokens={maxTokens}
            />

            <section aria-label="Conversation" className="space-y-3">
              <div className="flex flex-wrap items-baseline justify-between gap-2">
                <h2 className="text-sm font-medium">Conversation</h2>
                <p className="text-sm text-muted-foreground" aria-live="polite">
                  {status}
                </p>
              </div>
              <MessageList messages={counted} droppedIds={droppedIds} />
            </section>

            <section
              aria-label="Add messages"
              className={cn(card, "space-y-3")}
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
                  "w-full resize-y rounded-xl border border-border bg-background p-3 text-sm placeholder:text-muted-foreground",
                  focusRing,
                )}
              />
              <div className="flex flex-wrap gap-2">
                <button
                  type="button"
                  className={primaryBtn}
                  disabled={!draft.trim()}
                  onClick={() => addMessage("user")}
                >
                  Add as user
                </button>
                <button
                  type="button"
                  className={ghostBtn}
                  disabled={!draft.trim()}
                  onClick={() => addMessage("assistant")}
                >
                  Add as assistant
                </button>
                <button type="button" className={ghostBtn} onClick={addSample}>
                  Add sample exchange
                </button>
                <button type="button" className={ghostBtn} onClick={reset}>
                  Reset
                </button>
              </div>
            </section>
          </div>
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

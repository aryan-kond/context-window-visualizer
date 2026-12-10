import * as React from "react";
import { AnimatePresence, motion, useReducedMotion } from "framer-motion";
import { cn } from "@/lib/utils";

/* ------------------------------------------------------------------ */
/* Types                                                               */
/* ------------------------------------------------------------------ */

export interface TokenSegment {
  id: string;
  label: string;
  tokens: number;
  /** Price in rupees for one million tokens of this kind. */
  costPerMillion: number;
  /** Tailwind background class that colours the bar segment, for example "bg-violet-500". */
  colorClass: string;
}

export interface ComponentProps {
  modelName: string;
  /** Size of the context window. */
  maxTokens: number;
  segments: TokenSegment[];
  /** Small heading above the bar. */
  title?: string;
  className?: string;
}

/* ------------------------------------------------------------------ */
/* Helpers                                                             */
/* ------------------------------------------------------------------ */

const fmtTokens = (n: number) => Math.round(n).toLocaleString("en-US");

// Tiny amounts keep four decimals, larger ones two
const fmtCost = (n: number) => "₹" + (n < 0.1 ? n.toFixed(4) : n.toFixed(2));

const fmtPercent = (n: number) =>
  (n > 0 && n < 0.1 ? "<0.1" : n.toFixed(n < 10 ? 1 : 0)) + "%";

const costOf = (s: TokenSegment) =>
  (Math.max(0, s.tokens) / 1_000_000) * s.costPerMillion;

/* ------------------------------------------------------------------ */
/* Component                                                           */
/* ------------------------------------------------------------------ */

export function Component({
  modelName,
  maxTokens,
  segments,
  title = "Context window",
  className,
}: ComponentProps) {
  const reduced = !!useReducedMotion();
  const [activeId, setActiveId] = React.useState<string | null>(null);
  const rootRef = React.useRef<HTMLElement>(null);

  // On touch screens there is no mouse leave, so a tap outside the card clears the highlight
  React.useEffect(() => {
    const onPointerDown = (e: PointerEvent) => {
      if (!rootRef.current?.contains(e.target as Node)) setActiveId(null);
    };
    document.addEventListener("pointerdown", onPointerDown);
    return () => document.removeEventListener("pointerdown", onPointerDown);
  }, []);

  const used = segments.reduce((sum, s) => sum + Math.max(0, s.tokens), 0);
  const totalCost = segments.reduce((sum, s) => sum + costOf(s), 0);
  const free = Math.max(0, maxTokens - used);
  const over = used > maxTokens;

  // If someone goes over the limit the bar still shows everything, scaled to what was used
  const scale = Math.max(maxTokens, used) || 1;
  const utilization = maxTokens > 0 ? (used / maxTokens) * 100 : 0;

  // Where each segment starts and how wide it is, as a percentage of the bar
  let cursor = 0;
  const laid = segments.map((s) => {
    const width = (Math.max(0, s.tokens) / scale) * 100;
    const start = cursor;
    cursor += width;
    return { segment: s, width, center: start + width / 2 };
  });

  const active = laid.find((l) => l.segment.id === activeId);

  const spring = reduced
    ? { duration: 0 }
    : { type: "spring" as const, stiffness: 140, damping: 22 };

  return (
    <section
      ref={rootRef}
      className={cn(
        "flex w-full max-w-2xl flex-col rounded-2xl border border-border bg-card p-5 text-foreground shadow-sm sm:p-6",
        className,
      )}
    >
      {/* Header: model, utilisation and cost */}
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div>
          <p className="text-xs font-medium uppercase tracking-wider text-muted-foreground">
            {title}
          </p>
          <p className="mt-2 text-sm text-muted-foreground">
            Model:{" "}
            <span className="font-medium text-foreground">{modelName}</span>
          </p>
        </div>

        <div className="flex items-start gap-6 text-right">
          <div>
            <p className="text-xs text-muted-foreground">
              <span className="underline underline-offset-4 decoration-muted-foreground/50">
                Utilization
              </span>
            </p>
            <p
              className={cn(
                "mt-1 text-2xl font-semibold tabular-nums leading-none",
                over
                  ? "text-red-500"
                  : utilization > 85
                    ? "text-amber-500"
                    : "text-foreground",
              )}
            >
              {fmtPercent(utilization)}
            </p>
          </div>
          <div>
            <p className="text-xs text-muted-foreground">
              <span className="underline underline-offset-4 decoration-muted-foreground/50">
                Estimated cost
              </span>
            </p>
            <p className="mt-1 text-2xl font-semibold tabular-nums leading-none">
              {fmtCost(totalCost)}
            </p>
          </div>
        </div>
      </div>

      {/* Totals */}
      <p className="mt-5 text-sm text-muted-foreground">
        <span className="font-semibold tabular-nums text-foreground">
          {fmtTokens(used)}
        </span>{" "}
        of <span className="tabular-nums">{fmtTokens(maxTokens)}</span> tokens
        {over && (
          <span className="ml-2 font-medium text-red-500">Over the limit</span>
        )}
      </p>

      {/* Multi-segment bar in a pill-shaped track */}
      <div className="mt-3 rounded-full bg-muted p-1.5">
        <div className="relative">
          <div
            role="group"
            aria-label="Token usage by category"
            className="flex h-9 gap-[3px]"
            onMouseLeave={() => setActiveId(null)}
          >
            {laid.map(({ segment, width }) => {
              const isActive = activeId === segment.id;
              const dimmed = activeId !== null && !isActive;
              return (
                <motion.button
                  key={segment.id}
                  type="button"
                  aria-label={
                    segment.label +
                    ": " +
                    fmtTokens(segment.tokens) +
                    " tokens, " +
                    fmtCost(costOf(segment))
                  }
                  onMouseEnter={() => setActiveId(segment.id)}
                  onFocus={() => setActiveId(segment.id)}
                  onBlur={() => setActiveId(null)}
                  onClick={() => setActiveId(segment.id)}
                  initial={{ width: 0 }}
                  animate={{
                    width: width + "%",
                    scaleY: isActive && !reduced ? 1.14 : 1,
                  }}
                  transition={spring}
                  style={{ minWidth: segment.tokens > 0 ? 6 : 0 }}
                  className={cn(
                    "h-full origin-center rounded-full transition-opacity duration-200 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-muted",
                    segment.colorClass,
                    dimmed ? "opacity-30" : "opacity-100",
                  )}
                />
              );
            })}
          </div>

          {/* Floating breakdown above the segment */}
          <AnimatePresence>
            {active && (
              <motion.div
                key="tip"
                aria-hidden="true"
                initial={
                  reduced ? { opacity: 0 } : { opacity: 0, y: 6, scale: 0.96 }
                }
                animate={{ opacity: 1, y: 0, scale: 1 }}
                exit={
                  reduced ? { opacity: 0 } : { opacity: 0, y: 4, scale: 0.96 }
                }
                transition={{ duration: reduced ? 0 : 0.14, ease: "easeOut" }}
                // Clamped so the tooltip never sticks out past the card edges
                style={{
                  left:
                    "clamp(100px, " + active.center + "%, calc(100% - 100px))",
                  x: "-50%",
                }}
                className="pointer-events-none absolute bottom-full z-10 mb-4 w-[200px] rounded-xl border border-border bg-card p-3 text-xs shadow-xl shadow-black/10 dark:shadow-black/50"
              >
                <p className="font-semibold">{active.segment.label}</p>
                <dl className="mt-2 space-y-1 text-muted-foreground">
                  <div className="flex justify-between gap-3">
                    <dt>Tokens</dt>
                    <dd className="font-medium tabular-nums text-foreground">
                      {fmtTokens(active.segment.tokens)}
                    </dd>
                  </div>
                  <div className="flex justify-between gap-3">
                    <dt>Of window</dt>
                    <dd className="font-medium tabular-nums text-foreground">
                      {fmtPercent(
                        maxTokens > 0
                          ? (active.segment.tokens / maxTokens) * 100
                          : 0,
                      )}
                    </dd>
                  </div>
                  <div className="flex justify-between gap-3">
                    <dt>Cost</dt>
                    <dd className="font-medium tabular-nums text-foreground">
                      {fmtCost(costOf(active.segment))}
                    </dd>
                  </div>
                </dl>
              </motion.div>
            )}
          </AnimatePresence>
        </div>
      </div>

      {/* Legend: bordered pills that also drive the highlight. mt-auto keeps it at the bottom when the card is stretched. */}
      <ul className="mt-auto grid gap-2 pt-4 sm:grid-cols-2">
        {segments.map((s) => {
          const isActive = activeId === s.id;
          return (
            <li key={s.id}>
              <button
                type="button"
                onMouseEnter={() => setActiveId(s.id)}
                onMouseLeave={() => setActiveId(null)}
                onFocus={() => setActiveId(s.id)}
                onBlur={() => setActiveId(null)}
                onClick={() => setActiveId(s.id)}
                className={cn(
                  "flex h-10 w-full items-center gap-2.5 rounded-full border px-4 text-left text-sm transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring",
                  isActive
                    ? "border-foreground/60 bg-muted"
                    : "border-foreground/30 hover:bg-muted/60",
                  activeId !== null && !isActive && "opacity-50",
                )}
              >
                <span className="min-w-0 flex-1 truncate">{s.label}</span>
                <span className="shrink-0 text-xs tabular-nums text-muted-foreground">
                  {fmtTokens(s.tokens)}
                </span>
              </button>
            </li>
          );
        })}
        <li className="flex h-10 items-center gap-2.5 rounded-full border border-foreground/30 px-4 text-sm text-muted-foreground">
          <span className="flex-1">Free</span>
          <span className="text-xs tabular-nums">{fmtTokens(free)}</span>
        </li>
      </ul>
    </section>
  );
}

export default Component;

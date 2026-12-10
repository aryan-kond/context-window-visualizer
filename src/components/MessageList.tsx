import * as React from "react";
import { motion } from "framer-motion";
import { cn } from "@/lib/utils";
import type { CountedMessage, Role } from "@/lib/context";

const ROLE_LABEL: Record<Role, string> = {
  system: "System",
  user: "User",
  assistant: "Assistant",
};

interface MessageListProps {
  messages: CountedMessage[];
  droppedIds: Set<string>;
}

export function MessageList({ messages, droppedIds }: MessageListProps) {
  const scrollRef = React.useRef<HTMLDivElement>(null);

  // Keep the newest message in view when one is added
  React.useEffect(() => {
    const el = scrollRef.current;
    if (!el) return;
    const reduce = window.matchMedia(
      "(prefers-reduced-motion: reduce)",
    ).matches;
    el.scrollTo({ top: el.scrollHeight, behavior: reduce ? "auto" : "smooth" });
  }, [messages.length]);

  return (
    <div className="relative min-h-[20rem] flex-1">
      <div ref={scrollRef} className="absolute inset-0 overflow-y-auto pr-1">
        <ol className="space-y-2" aria-label="Conversation">
          {messages.map((m) => {
            const outside = droppedIds.has(m.id);
            return (
              <motion.li
                key={m.id}
                initial={{ opacity: 0, y: 8 }}
                animate={{ opacity: outside ? 0.5 : 1, y: 0 }}
                transition={{ duration: 0.2 }}
                className={cn(
                  "rounded-xl border p-3 text-sm",
                  outside
                    ? "border-dashed border-border"
                    : "border-border bg-card",
                )}
              >
                <div className="flex items-center gap-2 text-xs text-muted-foreground">
                  <span className="font-medium text-foreground">
                    {ROLE_LABEL[m.role]}
                  </span>
                  <span className="tabular-nums">
                    {m.tokens.toLocaleString("en-US")} tokens
                  </span>
                  {outside && (
                    <span className="ml-auto font-medium">
                      Outside the window
                    </span>
                  )}
                </div>
                <p className="mt-1.5 whitespace-pre-wrap break-words">
                  {m.content}
                </p>
              </motion.li>
            );
          })}
        </ol>
      </div>
    </div>
  );
}

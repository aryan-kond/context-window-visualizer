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
      <div
        ref={scrollRef}
        className="absolute inset-0 overflow-y-auto [scrollbar-width:none] [&::-webkit-scrollbar]:hidden"
      >
        {messages.length === 0 ? (
          <div className="flex h-full items-center justify-center rounded-xl border border-dashed border-border p-6 text-center text-sm text-muted-foreground">
            No messages yet. Add one below, or use Add sample exchange.
          </div>
        ) : (
          // Extra height is shared evenly between messages. Use justify-start to pin them to the top instead.
          <ol
            className="flex min-h-full flex-col justify-evenly gap-3"
            aria-label="Conversation"
          >
            {messages.map((m) => {
              const outside = droppedIds.has(m.id);
              return (
                <motion.li
                  key={m.id}
                  initial={{ opacity: 0, y: 8 }}
                  animate={{ opacity: outside ? 0.5 : 1, y: 0 }}
                  transition={{ duration: 0.2 }}
                  className={cn(
                    "shrink-0 rounded-xl border p-4 text-sm",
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
        )}
      </div>
    </div>
  );
}

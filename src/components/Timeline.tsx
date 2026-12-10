import { motion } from "framer-motion";
import { cn } from "@/lib/utils";
import { ROLE_COLOR, type CountedMessage, type Role } from "@/lib/context";

const ROLE_LABEL: Record<Role, string> = {
  system: "System",
  user: "User",
  assistant: "Assistant",
};

interface TimelineProps {
  messages: CountedMessage[];
  droppedIds: Set<string>;
  maxTokens: number;
}

export function Timeline({ messages, droppedIds, maxTokens }: TimelineProps) {
  const total = messages.reduce((sum, m) => sum + m.tokens, 0);
  // Room left in the window, shown as an empty track after the last message
  const free = Math.max(0, maxTokens - total);
  const inWindow = messages.length - droppedIds.size;

  return (
    <section
      aria-label="Conversation timeline"
      className="rounded-2xl border border-border bg-card p-5"
    >
      <div className="flex flex-wrap items-baseline justify-between gap-2">
        <h2 className="text-sm font-medium">Conversation timeline</h2>
        <p className="text-sm tabular-nums text-muted-foreground">
          {inWindow} of {messages.length} messages in the window
        </p>
      </div>

      <div role="list" className="mt-4 flex h-12 gap-[3px]">
        {messages.map((m) => {
          const outside = droppedIds.has(m.id);
          const label =
            ROLE_LABEL[m.role] +
            ": " +
            m.tokens +
            " tokens" +
            (outside ? ", outside the window" : "");
          return (
            <motion.div
              key={m.id}
              role="listitem"
              title={label}
              aria-label={label}
              initial={{ flexGrow: 0, opacity: 0 }}
              animate={{ flexGrow: Math.max(m.tokens, 1), opacity: 1 }}
              transition={{ type: "spring", stiffness: 140, damping: 22 }}
              style={{ flexBasis: 0, flexShrink: 1, minWidth: 6 }}
              className={cn(
                "rounded-full border transition-colors duration-200",
                outside
                  ? "border-dashed border-muted-foreground/50 bg-transparent"
                  : cn("border-transparent", ROLE_COLOR[m.role]),
              )}
            />
          );
        })}
        {free > 0 && (
          <div
            aria-hidden="true"
            className="rounded-full bg-muted"
            style={{ flexGrow: free, flexBasis: 0 }}
          />
        )}
      </div>

      <p className="mt-3 text-xs text-muted-foreground">
        Each block is one message, sized by its tokens. Hollow blocks are
        outside the window.
      </p>
    </section>
  );
}

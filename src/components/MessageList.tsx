import { motion } from "framer-motion";
import { cn } from "@/lib/utils";
import type { CountedMessage, Role } from "@/lib/context";

const ROLE_LABEL: Record<Role, string> = {
  system: "System",
  user: "User",
  assistant: "Assistant",
};

// Same colors as the bar segments, so a message is easy to match to its share of the window.
const ROLE_MARKER: Record<Role, string> = {
  system: "bg-violet-500",
  user: "bg-sky-500",
  assistant: "bg-emerald-500",
};

interface MessageListProps {
  messages: CountedMessage[];
  droppedIds: Set<string>;
}

export function MessageList({ messages, droppedIds }: MessageListProps) {
  return (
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
              outside ? "border-dashed border-border" : "border-border bg-card",
            )}
          >
            <div className="flex items-center gap-2 text-xs text-muted-foreground">
              <span
                className={cn("h-4 w-1 rounded-full", ROLE_MARKER[m.role])}
                aria-hidden="true"
              />
              <span className="font-medium text-foreground">
                {ROLE_LABEL[m.role]}
              </span>
              <span className="tabular-nums">
                {m.tokens.toLocaleString("en-US")} tokens
              </span>
              {outside && (
                <span className="ml-auto font-medium">Outside the window</span>
              )}
            </div>
            <p className="mt-1.5 whitespace-pre-wrap break-words">
              {m.content}
            </p>
          </motion.li>
        );
      })}
    </ol>
  );
}

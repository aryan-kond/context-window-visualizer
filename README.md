# Context Window Visualizer

An interactive tool that shows what a language model can still "see" as a conversation grows. Add messages, shrink the window, and compare truncation strategies to watch older messages fall out.

**Live demo:** <add your Vercel or Netlify link>

![Screenshot](./docs/screenshot.png)

## What it shows

- A segmented bar of token usage by system prompt, user messages, and assistant replies, with utilization and estimated cost
- Three truncation strategies: no truncation, drop oldest, and keep the system prompt
- Messages that fall outside the window, dimmed and labeled in the conversation

## Stack

Vite, React, TypeScript, Tailwind CSS, shadcn/ui tokens, framer-motion, lucide-react, gpt-tokenizer.

## How it works

- `src/lib/context.ts` holds the pure logic. `applyWindow` walks from the newest message backwards and keeps the longest recent run that fits.
- `src/lib/tokenizer.ts` lazy-loads the tokenizer after first paint and falls back to a 4-characters-per-token estimate until it is ready.
- `src/components/TokenBar.tsx` renders the bar with keyboard and touch support and respects reduced motion.

## Limitations

- Token counts come from an OpenAI-style tokenizer, so they are approximate for other models.
- Prices are examples, and real billing also depends on caching and how history is resent each turn.
- Real models do not simply "forget" old text in the way the bar suggests. This tool simulates truncation by the application, not attention.

## Run locally

```bash
npm install
npm run dev
```

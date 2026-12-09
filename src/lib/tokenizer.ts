import { useEffect, useState } from "react";

type Encode = (text: string) => number[];

let encodeFn: Encode | null = null;
let loading: Promise<void> | null = null;

// The tokenizer is large, so it loads after first paint instead of in the main bundle.
function load(): Promise<void> {
  if (!loading) {
    loading = import("gpt-tokenizer")
      .then((m) => {
        encodeFn = m.encode;
      })
      .catch(() => {
        // Stay on the estimate if the chunk fails to load.
      });
  }
  return loading;
}

/** Exact count once the tokenizer has loaded, otherwise a rough 4-characters-per-token estimate. */
export function countTokens(text: string): number {
  if (!text) return 0;
  return encodeFn ? encodeFn(text).length : Math.ceil(text.length / 4);
}

/** Returns true once exact counting is available, so callers can recount. */
export function useTokenizerReady(): boolean {
  const [ready, setReady] = useState(encodeFn !== null);

  useEffect(() => {
    let cancelled = false;
    load().then(() => {
      if (!cancelled) setReady(encodeFn !== null);
    });
    return () => {
      cancelled = true;
    };
  }, []);

  return ready;
}

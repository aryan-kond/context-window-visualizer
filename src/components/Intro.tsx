const STEPS = [
  {
    title: "Fill the window",
    body: "Add a few sample exchanges and watch the bar fill up as tokens add up.",
    tags: ["Add sample exchange"],
  },
  {
    title: "Compare strategies",
    body: "Switch how the oldest messages are dropped and see what gets lost.",
    tags: ["Drop oldest", "Keep system prompt"],
  },
  {
    title: "Shrink the window",
    body: "Drag the slider down and see which messages fall outside.",
    tags: ["Window size"],
  },
];

export function Intro() {
  return (
    <section aria-label="How to try it">
      <h2 className="text-center text-xs font-medium uppercase tracking-wider text-muted-foreground">
        Try this
      </h2>
      <ul className="mt-4 grid gap-4 md:grid-cols-3">
        {STEPS.map((step) => (
          <li
            key={step.title}
            className="flex flex-col gap-3 rounded-2xl border border-border bg-card p-5 shadow-sm sm:p-6"
          >
            <p className="text-base font-semibold tracking-tight">
              {step.title}
            </p>
            <p className="text-sm text-muted-foreground">{step.body}</p>
            <div className="mt-auto flex flex-wrap gap-2 pt-2">
              {step.tags.map((tag) => (
                <span
                  key={tag}
                  className="rounded-full bg-muted px-3 py-1 text-xs font-medium text-muted-foreground"
                >
                  {tag}
                </span>
              ))}
            </div>
          </li>
        ))}
      </ul>
    </section>
  );
}

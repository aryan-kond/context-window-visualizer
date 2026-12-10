const STEPS = [
  {
    title: "Fill the window",
    body: "Click Add sample exchange a few times and watch the bar fill up.",
  },
  {
    title: "Compare strategies",
    body: "Switch between Drop oldest and Keep system prompt to see what gets lost.",
  },
  {
    title: "Shrink the window",
    body: "Drag the slider down and see which messages fall outside.",
  },
];

export function Intro() {
  return (
    <section aria-label="How to try it">
      <h2 className="text-sm font-medium">Try this</h2>
      <ol className="mt-3 grid divide-y divide-border overflow-hidden rounded-2xl border border-border bg-card md:grid-cols-3 md:divide-x md:divide-y-0">
        {STEPS.map((step, i) => (
          <li key={step.title} className="p-4">
            <p className="text-xs font-medium tabular-nums text-muted-foreground">
              {String(i + 1).padStart(2, "0")}
            </p>
            <p className="mt-1 text-sm font-medium">{step.title}</p>
            <p className="mt-1 text-sm text-muted-foreground">{step.body}</p>
          </li>
        ))}
      </ol>
    </section>
  );
}

export const sample = `import React from "react";

type Props = {
  title: string;
  count: number;
  onCountChange: (value: number) => void;
};

export default function CounterCard({
  title = "Weekly activity",
  count = 24,
  onCountChange,
}: Props) {
  return (
    <section className="counter-card">
      <div className="counter-icon" aria-hidden="true" />
      <p>{title}</p>
      <strong>{count}</strong>
      <button onClick={() => onCountChange?.(count + 1)}>
        + Add activity
      </button>
    </section>
  );
}
`

"use client";

import { useState } from "react";

export function PlotChangeForm() {
  const [change, setChange] = useState("");
  const [comingSoon, setComingSoon] = useState(false);

  function handleSubmit(event: React.FormEvent) {
    event.preventDefault();
    setComingSoon(true);
  }

  return (
    <section className="card-nook flex flex-col gap-3 p-6">
      <h2 className="text-xs font-medium tracking-wide text-gold uppercase">
        Change the future plot
      </h2>
      <p className="text-sm leading-relaxed text-ink-muted">
        We can&apos;t change what has already happened, but we can change the future.
      </p>
      <form onSubmit={handleSubmit} className="flex flex-col gap-3">
        <label className="flex flex-col gap-1.5 text-sm font-medium text-ink">
          What should change later in the story?
          <textarea
            value={change}
            onChange={(event) => setChange(event.target.value)}
            rows={3}
            placeholder="Describe the future change you want."
            className="input-nook resize-y"
          />
        </label>
        <button type="submit" className="btn-secondary w-fit">
          Update the future plot
        </button>
      </form>
      {comingSoon && <p className="text-sm text-ink-muted">Coming soon.</p>}
    </section>
  );
}

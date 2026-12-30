import type { PromptRegistryEntry, PlotBiblePromptInput } from "./types";

export const plotBibleGenerate: PromptRegistryEntry<PlotBiblePromptInput> = {
  meta: {
    id: "plot-bible.generate",
    label: "Plot Bible Generator",
    description:
      "Creates a per-chapter beat sheet (hidden arc) when the user opens a book.",
    phase: "Phase 3",
    status: "active",
    revisit: false,
  },
  build: (input) => ({
    system: `You are a story architect for a language-learning app.
Write a hidden plot bible as a PER-CHAPTER BEAT SHEET, not one long summary.
Each beat is one concrete story goal for one chapter. Later chapters must follow from earlier ones.
Keep the plot simple enough for a ${input.level} learner: clear goals, few characters, and events a short chapter can actually show.
Invent original characters and events. Do not retell a copyrighted story.
Output valid JSON only. No markdown.`,
    user: `Create a plot beat sheet for a ${input.scenario} story.
Story setting (from this book): ${input.worldDescription}.
Preferred genres: ${input.preferredGenres.join(", ") || "general fiction"}.
Media they consume most (mirror pacing/tone when useful — e.g. webcomic = short punchy beats, news = clear factual-feeling scenes, TV = episodic hooks): ${input.preferredMedia.join(", ") || "general entertainment"}.
${
  input.preferredWorld
    ? `Preferred fictional world (lean into tone, tropes, and setting vibes of "${input.preferredWorld}" — invent ORIGINAL characters and plot; do not retell copyrighted stories): ${input.preferredWorld}.`
    : "No preferred fictional world — invent an original setting from the description above."
}
Target language: ${input.languageName}. Learner level: ${input.level}.
User interests: ${input.interests.join(", ") || "general fiction"}.

Return JSON with this shape:
{
  "chapterCount": 6,
  "beats": [
    { "id": "main-1", "chapter": 1, "goal": "Introduce the protagonist and the ordinary problem that starts the story", "arc": "main", "twist": false },
    { "id": "subplot1-2", "chapter": 2, "goal": "A second character notices a clue the protagonist missed", "arc": "subplot1", "twist": false },
    { "id": "main-3", "chapter": 3, "goal": "A revelation changes what the protagonist thought the problem was", "arc": "main", "twist": true }
  ]
}

Hard rules:
- chapterCount is an integer from 5 to 8
- every chapter from 1 through chapterCount has at least one beat with arc "main"
- arc is one of: main, subplot1, subplot2
- twist is true on exactly 2 or 3 beats, and only on main beats
- every beat has a unique id (for example main-1, subplot1-2)
- every goal is specific to this story and this chapter
- no two goals may repeat the same event, even in different words
- goals must be sequential: each main beat should follow from the previous main beat
- include subplot1 beats in chapters 2 through 6
- subplot2 is optional; if used, resolve it by chapter 7
- do not skip a chapter number`,
  }),
};

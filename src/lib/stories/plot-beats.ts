import type { PlotBeat, PlotBible } from "@/lib/types";

export type PlotBibleDraft = {
  chapterCount: number;
  beats: PlotBeat[];
};

export function getBeatsForChapter(bible: PlotBible, chapterNumber: number): PlotBeat[] {
  return bible.beats
    .filter((b) => b.chapter === chapterNumber)
    .sort((a, b) => a.arc.localeCompare(b.arc));
}

function normalizeGoal(goal: string): string {
  return goal
    .toLowerCase()
    .replace(/[^a-z0-9\s]/g, " ")
    .replace(/\s+/g, " ")
    .trim();
}

/** Return the plot-rule problems in a generated beat sheet. Empty means it is usable. */
export function validatePlotBible(bible: PlotBibleDraft): string[] {
  const errors: string[] = [];
  const { chapterCount, beats } = bible;

  if (!Number.isInteger(chapterCount) || chapterCount < 5 || chapterCount > 8) {
    errors.push("chapterCount must be an integer from 5 to 8.");
  }

  if (beats.length === 0) {
    errors.push("The plot has no usable beats.");
    return errors;
  }

  const seenGoals = new Map<string, string>();
  const seenIds = new Set<string>();

  for (const beat of beats) {
    if (beat.chapter < 1 || beat.chapter > chapterCount) {
      errors.push(`Beat ${beat.id} is outside chapters 1–${chapterCount}.`);
    }
    if (seenIds.has(beat.id)) {
      errors.push(`Beat id ${beat.id} is repeated.`);
    }
    seenIds.add(beat.id);

    const goalKey = normalizeGoal(beat.goal);
    if (!goalKey) {
      errors.push(`Beat ${beat.id} has an empty goal.`);
      continue;
    }
    const previousId = seenGoals.get(goalKey);
    if (previousId) {
      errors.push(`Beat ${beat.id} repeats the goal from ${previousId}.`);
    } else {
      seenGoals.set(goalKey, beat.id);
    }

    if (beat.twist && beat.arc !== "main") {
      errors.push(`Beat ${beat.id} is a twist, but twists must be on the main arc.`);
    }
  }

  for (let chapter = 1; chapter <= chapterCount; chapter += 1) {
    const hasMain = beats.some((beat) => beat.chapter === chapter && beat.arc === "main");
    if (!hasMain) {
      errors.push(`Chapter ${chapter} is missing a main beat.`);
    }
  }

  const mainTwists = beats.filter((beat) => beat.arc === "main" && beat.twist).length;
  if (mainTwists < 2 || mainTwists > 3) {
    errors.push(`The main arc must have 2 or 3 twists, not ${mainTwists}.`);
  }

  return errors;
}

export function getPendingBeats(bible: PlotBible, completedBeatIds: string[]): PlotBeat[] {
  const done = new Set(completedBeatIds);
  return bible.beats.filter((b) => !done.has(b.id));
}

export function formatBeatsForPrompt(beats: PlotBeat[]): string {
  if (beats.length === 0) return "No specific beats — advance the story naturally.";
  return beats
    .map((b) => `- [${b.id}] (${b.arc}${b.twist ? ", twist" : ""}) ${b.goal}`)
    .join("\n");
}

import { generateFromPrompt, parseAIJson } from "@/lib/ai";
import { assertAiConfigured } from "@/lib/ai/assert-configured";
import { initLivingContext, savePlotBible, updateLivingContext } from "@/lib/db";
import type { PlotBeat, PlotBible, Story, UserLanguage } from "@/lib/types";
import { validatePlotBible } from "./plot-beats";

type PlotBibleAIResponse = {
  chapterCount?: number;
  beats?: Array<{
    id?: string;
    chapter?: number;
    goal?: string;
    arc?: string;
    twist?: boolean;
  }>;
};

const VALID_ARCS = new Set<PlotBeat["arc"]>(["main", "subplot1", "subplot2"]);
const MAX_PLOT_ATTEMPTS = 3;

function normalizeBeat(
  raw: NonNullable<PlotBibleAIResponse["beats"]>[number],
  index: number,
): PlotBeat | null {
  const chapter = Number(raw.chapter);
  const goal = typeof raw.goal === "string" ? raw.goal.trim() : "";
  const arc = raw.arc as PlotBeat["arc"];

  if (!chapter || chapter < 1 || !goal || !VALID_ARCS.has(arc)) return null;

  const id =
    typeof raw.id === "string" && raw.id.trim()
      ? raw.id.trim()
      : `${arc}-${chapter}-${index + 1}`;

  return {
    id,
    chapter,
    goal,
    arc,
    twist: raw.twist === true,
  };
}

function normalizePlotBible(
  raw: PlotBibleAIResponse,
): Omit<PlotBible, "id" | "storyId" | "generatedAt"> {
  const beats = (Array.isArray(raw.beats) ? raw.beats : [])
    .map((b, i) => normalizeBeat(b, i))
    .filter((b): b is PlotBeat => b !== null);

  const chapterCount = Math.min(
    8,
    Math.max(5, Number(raw.chapterCount) || Math.max(0, ...beats.map((b) => b.chapter)) || 6),
  );

  const clamped = beats.filter((b) => b.chapter >= 1 && b.chapter <= chapterCount);

  const seenIds = new Set<string>();
  const deduped = clamped.map((beat) => {
    let id = beat.id;
    let n = 2;
    while (seenIds.has(id)) {
      id = `${beat.id}-${n++}`;
    }
    seenIds.add(id);
    return { ...beat, id };
  });

  return { chapterCount, beats: deduped };
}

async function generateValidPlotBible(input: {
  story: Story;
  language: UserLanguage;
  interests: string[];
  preferredGenres: string[];
  preferredMedia: string[];
  preferredWorld: string | null;
}): Promise<Omit<PlotBible, "id" | "storyId" | "generatedAt">> {
  let lastProblem = "The model did not return a usable plot.";

  for (let attempt = 1; attempt <= MAX_PLOT_ATTEMPTS; attempt += 1) {
    try {
      const result = await generateFromPrompt("plot-bible.generate", {
        languageName: input.language.languageName,
        level: input.language.level,
        interests: input.interests,
        preferredGenres: input.preferredGenres,
        preferredMedia: input.preferredMedia,
        preferredWorld: input.preferredWorld,
        scenario: input.story.scenario === "fantasy" ? "fantasy" : "real life",
        worldDescription: input.story.worldDescription,
      });

      const parsed = parseAIJson<PlotBibleAIResponse>(result.text);
      const bibleData = normalizePlotBible(parsed);
      const problems = validatePlotBible(bibleData);

      if (problems.length === 0) {
        return bibleData;
      }

      lastProblem = problems.join(" ");
    } catch (err) {
      const message = err instanceof Error ? err.message : String(err ?? "");
      const isBadPlot =
        /JSON|Unexpected token|parse|invalid JSON/i.test(message);
      if (!isBadPlot) {
        throw err;
      }
      lastProblem = message;
    }
  }

  throw new Error(
    `Could not generate a valid plot after ${MAX_PLOT_ATTEMPTS} tries. ${lastProblem}`,
  );
}

/**
 * Calls the AI plot-bible prompt, saves the beat sheet, and seeds Living Context.
 * PlotBible is never returned to the client — call only from server actions.
 */
export async function generateAndSavePlotBible(input: {
  story: Story;
  language: UserLanguage;
  interests: string[];
  preferredGenres: string[];
  preferredMedia: string[];
  preferredWorld: string | null;
}): Promise<PlotBible> {
  assertAiConfigured();

  const bibleData = await generateValidPlotBible(input);
  const saved = await savePlotBible(input.story.id, bibleData);

  await initLivingContext(input.story.id);
  await updateLivingContext(input.story.id, {
    completedBeatIds: [],
    eventsSoFar: [],
  });

  return saved;
}

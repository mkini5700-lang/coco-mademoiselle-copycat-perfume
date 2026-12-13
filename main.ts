import { mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";

// Coco Mademoiselle, inspired-by blend (10 ml), built as six lines:
// a title, then five ordered steps in top / heart / base order from
// the fragrance's public notes — top: Sicilian orange, bergamot;
// heart: May rose, jasmine, lychee; base: patchouli, vetiver,
// vanilla, white musk. The fresh idea of its own: the citrus rests
// alone in the alcohol for an hour before the florals go in, so the
// top notes bloom instead of drowning — a two-stage blend rather than
// a rewritten label. Everything is drops in one small glass bottle
// with high-proof vodka: ordinary ingredients, household equipment,
// no lab gear, no long maceration (48 hours, not 4 weeks).
const TITLE = "Coco Mademoiselle, inspired-by blend (10 ml):";
const STEP_1 = "1. Pour 10 ml high-proof vodka into a small glass bottle.";
const STEP_2 =
  "2. Top first, alone: 4 drops Sicilian orange, 3 drops bergamot. Swirl and rest 1 hour — the citrus blooms instead of drowning.";
const STEP_3 =
  "3. Heart: 3 drops May rose oil, 2 drops jasmine, 2 drops lychee fragrance oil.";
const STEP_4 =
  "4. Base: 2 drops patchouli, 1 drop vetiver, 2 drops vanilla, 2 drops white musk oil.";
const STEP_5 =
  "5. Cap, shake, rest 48 hours in a cool dark drawer. Test on skin; add 1 drop orange if too sweet.";

const LINES = [TITLE, STEP_1, STEP_2, STEP_3, STEP_4, STEP_5] as const;

function buildRecipe(): string {
  return LINES.join("\n");
}

// The entry gate allows 1-800 characters of UTF-8 text, not only
// white space. This recipe is 492 characters.
const MIN_CHARS = 1;
const MAX_CHARS = 800;

// Every public note must appear, in the order the house describes it.
const TOP_NOTES = ["Sicilian orange", "bergamot"];
const HEART_NOTES = ["May rose", "jasmine", "lychee"];
const BASE_NOTES = ["patchouli", "vetiver", "vanilla", "white musk"];

const RECIPE = buildRecipe();

function fail(message: string): never {
  console.error(`error: ${message}`);
  process.exit(1);
}

function count(haystack: string, needle: string): number {
  return haystack.split(needle).length - 1;
}

function validate(recipe: string): void {
  const chars = [...recipe].length;
  if (chars < MIN_CHARS || chars > MAX_CHARS) {
    fail(`entry is ${chars} chars, gate is ${MIN_CHARS}-${MAX_CHARS}`);
  }
  if (recipe.trim().length === 0) {
    fail("entry must not be blank");
  }
  if (recipe !== LINES.join("\n")) {
    fail("entry steps did not compose cleanly");
  }
  // Five ordered, numbered steps a beginner can follow.
  const steps = recipe.split("\n").filter((l) => /^\d\. /.test(l));
  if (steps.length !== 5) {
    fail(`entry must have 5 ordered steps, found ${steps.length}`);
  }
  // Steps numbered 1 to 5 in order, not just five steps.
  const numbers = steps.map((s) => Number(/^(\d+)\. /.exec(s)?.[1]));
  for (let i = 0; i < numbers.length; i++) {
    if (numbers[i] !== i + 1) {
      fail(`entry steps must be numbered 1 to 5 in order, step ${i + 1} is ${numbers[i]}`);
    }
  }
  // All public notes present, in top / heart / base order.
  const lower = recipe.toLowerCase();
  const allNotes = [...TOP_NOTES, ...HEART_NOTES, ...BASE_NOTES];
  for (const note of allNotes) {
    if (!lower.includes(note.toLowerCase())) {
      fail(`entry is missing a public note: ${note}`);
    }
  }
  const positions = allNotes.map((n) => lower.indexOf(n.toLowerCase()));
  for (let i = 1; i < positions.length; i++) {
    if (positions[i] < positions[i - 1]) {
      fail("entry notes are out of top / heart / base order");
    }
  }
  // Simple quantities a beginner can measure: drops, millilitres.
  if (!recipe.includes("drops") || !recipe.includes("10 ml")) {
    fail("entry must give simple quantities in drops and ml");
  }
  // The fresh idea of its own: the citrus rests alone first.
  if (!recipe.includes("Top first, alone")) {
    fail("entry must hold its own idea: the citrus rests alone first");
  }
  // No lab gear, no long maceration: the rest is 48 hours, not weeks.
  if (/macerat|week/i.test(recipe)) {
    fail("entry must not require lab gear or long maceration");
  }
  // The ingredient quantities must add up: 7 drops top + 7 heart +
  // 7 base = 21 drops in the bottle (the optional "1 drop orange"
  // adjustment in step 5 is a tweak, not part of the blend).
  const blendSteps = [STEP_2, STEP_3, STEP_4].join(" ");
  const dropCounts = [...blendSteps.matchAll(/(\d+) drops?/g)].map((m) =>
    Number(m[1]),
  );
  const totalDrops = dropCounts.reduce((a, b) => a + b, 0);
  if (totalDrops !== 21) {
    fail(`entry blend must total 21 drops, found ${totalDrops}`);
  }
  // Exactly one em-dash: the single aside in step 2, where the citrus
  // blooms instead of drowning. The recipe explains; it never digresses.
  if (count(recipe, "—") !== 1) {
    fail("entry must hold exactly one em-dash, in the citrus rest step");
  }
}

function main(): void {
  validate(RECIPE);
  const dir = process.env.MAKEFUN_OUTPUT_DIR ?? "/output";
  mkdirSync(dir, { recursive: true });
  const target = join(dir, "entry.txt");
  writeFileSync(target, RECIPE, "utf8");
  if (readFileSync(target, "utf8") !== RECIPE) {
    fail("read-back mismatch: entry.txt does not hold the recipe");
  }
  console.log(`wrote ${[...RECIPE].length} chars to ${target}`);
}

main();

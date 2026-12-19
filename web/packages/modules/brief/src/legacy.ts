import { selectFields } from "../../../engines/constraints/src/index";
import {
  generateWords,
  DATASET_VERSION as LANGUAGE_DATASET_VERSION,
} from "../../../engines/language/src/legacy";

export const DATASET_VERSION = `brief-prompts-v2+${LANGUAGE_DATASET_VERSION}`;
export const BRIEF_VERSION = "brief-v2";
export const BRIEF_MODES = [
  "oddly specific",
  "realistic",
  "experimental",
  "redesign",
  "custom",
] as const;
export const DISCIPLINES = [
  "branding",
  "poster",
  "editorial",
  "packaging",
  "type",
  "photo",
  "web/UI",
  "motion",
  "3D",
  "album",
  "fashion",
  "environment",
] as const;
export type Discipline = (typeof DISCIPLINES)[number];
export const DELIVERABLES: Record<Discipline, readonly string[]> = {
  branding: ["Identity sheet", "Logo and stationery"],
  poster: ["A2 poster", "Three-poster series"],
  editorial: ["Eight-page publication", "Magazine spread"],
  packaging: ["Box dieline mockup", "Label system"],
  type: ["Display alphabet specimen", "Type specimen sheet"],
  photo: ["Six-image photo essay", "Three-image contact sheet"],
  "web/UI": ["Responsive landing page", "Three-screen interface"],
  motion: ["Ten-second looping animation", "Animated title sequence"],
  "3D": ["Rendered object study", "Three-view scene"],
  album: ["Album cover and back", "Sleeve and label"],
  fashion: ["Three-look collection sheet", "Textile repeat"],
  environment: ["Wayfinding plan", "Exhibition layout"],
};
export const BRIEF_FIELDS = [
  "name",
  "industry",
  "concept",
  "background",
  "audience",
  "personality",
  "positioning",
  "objective",
  "art direction",
  "palette",
  "typography",
  "motif",
  "constraints",
  "deliverables",
  "duration",
  "difficulty",
  "wildcard",
] as const;
// 17 fields specified by MODULES.md.
export type BriefField = (typeof BRIEF_FIELDS)[number];
export type BriefOutput = Record<BriefField, string>;
export interface BriefInputs {
  seed: string;
  mode: (typeof BRIEF_MODES)[number];
  discipline: Discipline;
  custom?: string;
}
export type BriefResult =
  | { ok: true; output: BriefOutput }
  | { ok: false; error: string };
export function generateBrief(
  input: BriefInputs,
  locks: Partial<BriefOutput> = {},
): BriefResult {
  if (
    !input ||
    typeof input.seed !== "string" ||
    !BRIEF_MODES.includes(input.mode) ||
    !DISCIPLINES.includes(input.discipline) ||
    (input.custom !== undefined && typeof input.custom !== "string") ||
    !locks ||
    typeof locks !== "object"
  )
    return { ok: false, error: "Invalid brief mode, discipline or seed." };
  for (const [key, value] of Object.entries(locks))
    if (
      !BRIEF_FIELDS.includes(key as BriefField) ||
      typeof value !== "string" ||
      value.length > 10000
    )
      return { ok: false, error: "Invalid locked field." };
  if (
    locks.deliverables !== undefined &&
    !DELIVERABLES[input.discipline].includes(locks.deliverables)
  )
    return {
      ok: false,
      error:
        "Unsatisfiable: locked deliverable does not belong to this discipline.",
    };
  if (
    locks.constraints?.toLowerCase().includes("full color") &&
    locks.palette?.toLowerCase().includes("monochrome")
  )
    return {
      ok: false,
      error: "Unsatisfiable: full color conflicts with monochrome.",
    };
  const pick = (field: string, items: readonly string[]): string => {
    const result = selectFields({
      seed: input.seed,
      domains: { [field]: items },
      maxAttempts: 1,
    });
    if (!result.ok) throw new Error("Empty original dataset domain");
    return result.value[field] ?? "";
  };
  const name = generateWords({ seed: input.seed, mode: "names", count: 1 });
  const angle =
    input.mode === "oddly specific"
      ? pick("concept", [
          "for a midnight market in a railway waiting room",
          "for a repair club that operates only on rainy Sundays",
          "for a tiny travelling library carried on a cargo bicycle",
          "for a listening festival in a disused swimming pool",
        ])
      : input.mode === "experimental"
        ? pick("concept", [
            "using repetition and unexpected scale",
            "using only fragments, interruptions and deliberate omissions",
            "turning a familiar daily ritual into an unfamiliar visual system",
            "combining a rigid modular system with one unpredictable element",
          ])
        : input.mode === "redesign"
          ? pick("concept", [
              "rethink an existing everyday service without losing its familiar cues",
              "give a long-running neighbourhood institution a new public voice",
              "make an overlooked public service welcoming to first-time users",
              "rework a familiar product for a completely different audience",
            ])
          : input.mode === "custom"
            ? input.custom?.trim() ||
              "explore your own local creative challenge"
            : pick("concept", [
                "for a small independent local business",
                "for a community initiative introducing a new shared service",
                "for a regional cultural event reaching beyond its usual audience",
                "for a specialist maker launching a carefully limited first collection",
                "for a neighbourhood organisation moving into a new shared space",
                "for a growing independent service that needs a clearer public offer",
              ]);
  const output: BriefOutput = {
    name: name.ok ? (name.words[0] ?? "Moss Works") : "Moss Works",
    industry: pick("industry", [
      "Community food",
      "Independent publishing",
      "Repair and reuse",
      "Arts education",
      "Local transport",
    ]),
    concept: `Create a ${input.discipline} project ${angle}.`,
    background: pick("background", [
      "A cooperative is opening its first shared space.",
      "An established workshop needs a clearer public identity.",
      "A small festival wants to welcome first-time visitors.",
    ]),
    audience: pick("audience", [
      "Curious local residents",
      "First-time visitors aged 18–35",
      "Families and community groups",
    ]),
    personality: pick("personality", [
      "Warm, practical and direct",
      "Confident, spare and precise",
      "Playful, curious and approachable",
    ]),
    positioning: pick("positioning", [
      "An accessible independent alternative to mass-market services.",
      "A specialist offer built around local knowledge rather than scale.",
      "An approachable first step for people who usually feel excluded.",
      "A small, considered alternative to disposable everyday choices.",
      "A shared cultural resource that puts participation ahead of prestige.",
      "A distinctive experience rooted in the character of its neighbourhood.",
    ]),
    objective: pick("objective", [
      "Make the offer understandable at first glance and give people a clear next action.",
      "Help first-time visitors recognise what is available and feel confident taking part.",
      "Make a new launch recognisable across a small, consistent set of touchpoints.",
      "Replace a confusing public message with a clear hierarchy and memorable visual cue.",
      "Give an overlooked local offer a reason to be noticed, remembered and revisited.",
      "Communicate a change of direction while retaining enough familiarity for existing users.",
    ]),
    "art direction": pick("direction", [
      "Bold flat shapes with generous negative space",
      "Tactile textures and restrained geometric structure",
      "Strong typographic hierarchy with one surprising detail",
    ]),
    palette: locks.constraints?.toLowerCase().includes("full color")
      ? "navy, coral and cream"
      : pick("palette", [
          "monochrome",
          "navy, coral and cream",
          "forest green and warm white",
        ]),
    typography: pick("typography", [
      "One sans-serif family with two weights",
      "A sturdy serif headline with plain sans-serif text",
      "Custom display lettering with a readable text face",
    ]),
    motif: pick("motif", [
      "A repeated doorway",
      "A broken circle",
      "An offset stripe",
    ]),
    constraints: locks.palette?.toLowerCase().includes("monochrome")
      ? "Use one type family"
      : pick("constraints", [
          "Use one type family",
          "No gradients",
          "Use a repeating module",
        ]),
    deliverables: pick("deliverables", DELIVERABLES[input.discipline]),
    duration: pick("duration", [
      "90 minutes",
      "Half a day",
      "Two working days",
    ]),
    difficulty: pick("difficulty", ["Beginner", "Intermediate", "Advanced"]),
    wildcard: pick("wildcard", [
      "Include one deliberate interruption",
      "Make an alternate version for a different audience",
      "Hide a small visual clue",
    ]),
  };
  return { ok: true, output: { ...output, ...locks } };
}
export function briefMarkdown(output: BriefOutput): string {
  return (
    "# " +
    output.name +
    "\n\n" +
    BRIEF_FIELDS.filter((f) => f !== "name")
      .map((f) => `## ${f}\n\n${output[f]}`)
      .join("\n\n") +
    "\n"
  );
}

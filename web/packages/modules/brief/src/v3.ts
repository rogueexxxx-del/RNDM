import { generateWords } from "../../../engines/language/src/index";
import {
  createRandom,
  deriveSeed,
} from "../../../engines/randomness/src/index";
import {
  type BriefInputs,
  type BriefOutput,
  type BriefResult,
  generateBrief as legacy,
} from "./legacy";
export const BRIEF_VERSION = "brief-v3";
export const DATASET_VERSION = "brief-profiles-v3+original-en-v2";
export type BriefVersion = "brief-v2" | "brief-v3";
export function briefDataset(version: BriefVersion): string {
  return version === "brief-v2"
    ? "brief-prompts-v2+original-en-v1"
    : DATASET_VERSION;
}
type Profile = Pick<
  BriefOutput,
  "industry" | "background" | "audience" | "objective" | "positioning"
> & { challenge: string };
const profile = (
  industry: string,
  background: string,
  audience: string,
  objective: string,
  positioning: string,
  challenge: string,
): Profile => ({
  industry,
  background,
  audience,
  objective,
  positioning,
  challenge,
});
export const INDUSTRY_PROFILES: readonly Profile[] = [
  profile(
    "Community food",
    "A neighbourhood food co-op is opening a shared pantry for seasonal produce.",
    "Local households and volunteer food growers",
    "Explain how to collect produce and join the pantry.",
    "Affordable seasonal food shared by neighbours, not a premium grocery service.",
    "make the pantry collection process visible",
  ),
  profile(
    "Independent publishing",
    "An independent press is launching a collection of local essays.",
    "Readers and first-time local authors",
    "Help readers discover the essay collection and attend its launch.",
    "Small-run publishing that gives local voices editorial care.",
    "connect individual essays through a recognisable collection",
  ),
  profile(
    "Repair and reuse",
    "A repair workshop is opening weekly sessions for broken household objects.",
    "Residents with damaged everyday objects and volunteer repairers",
    "Explain what can be repaired and how to book a workshop session.",
    "Practical repair skills instead of disposable replacements.",
    "show the journey from broken object to useful possession",
  ),
  profile(
    "Arts education",
    "A community art school is introducing affordable evening classes.",
    "Adult beginners and returning creative learners",
    "Make class levels and enrolment steps clear to new learners.",
    "A welcoming place to learn art without portfolio requirements.",
    "make a first art lesson feel approachable",
  ),
  profile(
    "Local transport",
    "A local bus cooperative is introducing a route connecting outlying villages.",
    "Village residents and commuters without cars",
    "Make the new route, timetable and fares easy to understand.",
    "Dependable shared travel designed around village needs.",
    "explain the new route at a glance",
  ),
  profile(
    "Independent music",
    "A rehearsal cooperative is launching shared rooms for local musicians.",
    "Local musicians and emerging bands",
    "Explain rehearsal room booking and invite bands to an open session.",
    "Affordable rehearsal space run by musicians for musicians.",
    "make shared rehearsal rooms easy to discover and book",
  ),
  profile(
    "Urban gardening",
    "A gardening collective is converting unused plots into community growing beds.",
    "Apartment residents and novice gardeners",
    "Invite residents to adopt a growing bed and attend an induction.",
    "Shared growing space with practical support for beginners.",
    "show how a neglected plot becomes a shared garden",
  ),
  profile(
    "Outdoor recreation",
    "A walking club is publishing accessible routes around a regional nature reserve.",
    "First-time walkers and mixed-mobility groups",
    "Help visitors choose a suitable route and prepare for their walk.",
    "Carefully described local walks rather than competitive adventure.",
    "communicate route accessibility without hiding practical limits",
  ),
  profile(
    "Circular fashion",
    "A clothing cooperative is launching a seasonal garment exchange.",
    "Residents seeking affordable clothing and textile repairers",
    "Explain garment condition rules and the exchange process.",
    "Useful clothes kept in circulation instead of fast-fashion turnover.",
    "make garment exchange understandable to first-time participants",
  ),
  profile(
    "Local heritage",
    "A volunteer museum is reopening its collection of neighbourhood oral histories.",
    "Local residents, school groups and history visitors",
    "Invite visitors to explore recorded stories and contribute their own.",
    "Everyday lived history rather than a collection of famous names.",
    "connect recorded voices to places in the neighbourhood",
  ),
  profile(
    "Community health",
    "A community wellbeing centre is introducing free non-clinical support groups.",
    "Residents seeking peer support and local carers",
    "Explain group schedules, privacy expectations and how to attend.",
    "Accessible peer connection, not a substitute for clinical treatment.",
    "make support groups welcoming without promising medical outcomes",
  ),
  profile(
    "Independent cinema",
    "A volunteer cinema is launching a season of overlooked independent films.",
    "Curious filmgoers and local discussion groups",
    "Help audiences discover the film season and book a screening.",
    "Shared film discovery and conversation beyond mainstream releases.",
    "connect diverse films into a recognisable screening season",
  ),
];
function requiresFullColor(text: string): boolean {
  return text
    .toLowerCase()
    .split(/[.;,!]|\bbut\b/)
    .some(
      (clause) =>
        /\bfull[ -]colou?r\b/.test(clause) &&
        !/\b(no|not|without|avoid|never)\b[^.;]*\bfull[ -]colou?r\b/.test(
          clause,
        ) &&
        !/\bfull[ -]colou?r\b\s+(?:is\s+)?(?:not\s+(?:required|needed|allowed)|optional|prohibited)/.test(
          clause,
        ),
    );
}
export function generateBrief(
  input: BriefInputs,
  locks: Partial<BriefOutput> = {},
  version: BriefVersion = BRIEF_VERSION,
): BriefResult {
  if (version === "brief-v2") return legacy(input, locks);
  if (version !== "brief-v3")
    return { ok: false, error: "Unsupported brief engine version." };
  const validationLocks =
    locks && typeof locks === "object" ? { ...locks } : locks;
  if (validationLocks && typeof validationLocks.constraints === "string")
    delete validationLocks.constraints;
  const base = legacy(input, validationLocks);
  if (!base.ok) return base;
  if (
    locks.constraints !== undefined &&
    (typeof locks.constraints !== "string" || locks.constraints.length > 10000)
  )
    return { ok: false, error: "Invalid locked field." };
  const fullColor = requiresFullColor(locks.constraints ?? "");
  if (fullColor && /monochrome/i.test(locks.palette ?? ""))
    return {
      ok: false,
      error: "Unsatisfiable: full color conflicts with monochrome.",
    };
  const contextFields = [
    "industry",
    "background",
    "audience",
    "objective",
    "positioning",
  ] as const;
  const owners = contextFields.flatMap((field) =>
    locks[field] === undefined
      ? []
      : INDUSTRY_PROFILES.filter((p) => p[field] === locks[field]),
  );
  if (new Set(owners.map((p) => p.industry)).size > 1)
    return {
      ok: false,
      error:
        "Unsatisfiable: locked context fields belong to incompatible industries.",
    };
  const rng = createRandom(deriveSeed(input.seed, "industry-profile-v3"));
  const selected =
    owners[0] ??
    INDUSTRY_PROFILES[rng.integer(0, INDUSTRY_PROFILES.length - 1)];
  if (!selected) throw new Error("Empty brief profiles");
  const { challenge, ...context } = selected;
  const name = generateWords({ seed: input.seed, mode: "names", count: 1 });
  const action =
    input.mode === "experimental"
      ? `experiment with repetition and unexpected scale to ${challenge}`
      : input.mode === "redesign"
        ? `redesign the existing public communication to ${challenge}`
        : input.mode === "oddly specific"
          ? `${challenge} using a portable display at a neighbourhood evening event`
          : challenge;
  const concept =
    input.mode === "custom" && input.custom !== undefined
      ? input.custom
      : `Create a ${input.discipline} project for ${selected.industry.toLowerCase()}: ${action}.`;
  return {
    ok: true,
    output: {
      ...base.output,
      ...context,
      name: name.ok ? (name.words[0] ?? base.output.name) : base.output.name,
      concept,
      ...(fullColor ? { palette: "navy, coral and cream" } : {}),
      ...locks,
    },
  };
}

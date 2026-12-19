/** Human-readable entropy adapter for generator UIs; the seeded PRNG remains pure.
 * Names are unique among this tab's issued names and the supplied history,
 * not a promise of global uniqueness across independent devices. */
const ADJECTIVES = [
  "Amber",
  "Quiet",
  "Velvet",
  "Cobalt",
  "Golden",
  "Silver",
  "Coral",
  "Mellow",
  "Brisk",
  "Soft",
  "Distant",
  "Hidden",
  "Wild",
  "Gentle",
  "Bright",
  "Lucid",
  "Wandering",
  "Lunar",
  "Solar",
  "Pale",
  "Copper",
  "Misty",
  "Dusky",
  "Vivid",
  "Crisp",
  "Calm",
  "Rustic",
  "Indigo",
  "Ivory",
  "Verdant",
  "Azure",
  "Sable",
] as const;
const SUBJECTS = [
  "Finch",
  "Moss",
  "Otter",
  "Kite",
  "Robin",
  "Fox",
  "Fern",
  "Lark",
  "Iris",
  "Crane",
  "Clover",
  "Wren",
  "Maple",
  "Heron",
  "Cedar",
  "Comet",
  "Reed",
  "Willow",
  "Sparrow",
  "Orchid",
  "Pebble",
  "Birch",
  "Lotus",
  "Aspen",
  "Raven",
  "Marten",
  "Poppy",
  "Falcon",
  "Aster",
  "Osprey",
  "Lynx",
  "Dove",
] as const;
const PLACES = [
  "Grove",
  "Harbor",
  "Meadow",
  "Cove",
  "Ridge",
  "Valley",
  "Garden",
  "Forest",
  "Orchard",
  "Marsh",
  "Hollow",
  "Brook",
  "Shore",
  "Island",
  "Field",
  "Glade",
  "Prairie",
  "Canyon",
  "Dune",
  "Glen",
  "Heath",
  "Hill",
  "Lagoon",
  "Lake",
  "Moor",
  "Plateau",
  "Spring",
  "Stream",
  "Summit",
  "Vale",
  "Wood",
  "Bay",
] as const;
const issued = new Set<string>();
let serial = 0;
function suffix(value: number) {
  let result = "";
  do {
    result = String.fromCharCode(65 + (value % 26)) + result;
    value = Math.floor(value / 26) - 1;
  } while (value >= 0);
  return result;
}
export function createNamedSeed(used: Iterable<string> = []): string {
  const unavailable = new Set<string>();
  let scanned = 0;
  for (const value of used) {
    if (++scanned > 10000) throw new Error("Seed history limit exceeded");
    unavailable.add(value);
  }
  if (issued.size >= 10000)
    throw new Error(
      "Seed-name tab limit reached; save your work and reload RNDM.",
    );
  const taken = (value: string) => issued.has(value) || unavailable.has(value);
  const words = new Uint32Array(3);
  let base = "Amber Finch Grove";
  for (let attempt = 0; attempt < 32; attempt++) {
    crypto.getRandomValues(words);
    base = `${ADJECTIVES[(words[0] ?? 0) % ADJECTIVES.length]} ${SUBJECTS[(words[1] ?? 0) % SUBJECTS.length]} ${PLACES[(words[2] ?? 0) % PLACES.length]}`;
    if (!taken(base)) {
      issued.add(base);
      return base;
    }
  }
  for (let attempt = 0; attempt <= issued.size + unavailable.size; attempt++) {
    const candidate = `${base} ${suffix(serial++)}`;
    if (!taken(candidate)) {
      issued.add(candidate);
      return candidate;
    }
  }
  throw new Error("Unable to allocate a unique seed name");
}

/** Reproducibility contract: change this ID whenever hashing or stream output changes. */
export const RANDOMNESS_VERSION = "fnv1a-utf16le-xorshift32-v1" as const;
export type Seed = string | number;
const SIZE = 0x100000000;

function encodeSeed(seed: Seed): string {
  if (typeof seed === "string") return `s:${seed}`;
  if (typeof seed !== "number" || !Number.isFinite(seed)) {
    throw new TypeError("Seed must be a string or finite number");
  }
  return `n:${Object.is(seed, -0) ? "-0" : String(seed)}`;
}

/** FNV-1a over explicitly little-endian UTF-16 code units; no locale/encoding dependency. */
export function hashSeed(seed: Seed): number {
  const text = encodeSeed(seed);
  let hash = 2166136261;
  for (let i = 0; i < text.length; i++) {
    const code = text.charCodeAt(i);
    hash = Math.imul(hash ^ (code & 255), 16777619);
    hash = Math.imul(hash ^ (code >>> 8), 16777619);
  }
  return hash >>> 0;
}

export function createRandom(seed: Seed) {
  let state = hashSeed(seed) || 0x6d2b79f5;
  const uint32 = (): number => {
    state ^= state << 13;
    state ^= state >>> 17;
    state ^= state << 5;
    return state >>> 0;
  };
  return {
    uint32,
    float: (): number => (uint32() - 1) / (SIZE - 1),
    integer: (min: number, max: number): number => {
      const span = max - min + 1;
      if (
        !Number.isSafeInteger(min) ||
        !Number.isSafeInteger(max) ||
        min > max ||
        span > SIZE - 1
      ) {
        throw new RangeError(
          "Expected safe integer bounds with span <= 4294967295",
        );
      }
      // xorshift32 visits 1..2^32-1, not 0..2^32-1.
      const limit = Math.floor((SIZE - 1) / span) * span;
      let value: number;
      do {
        value = uint32() - 1;
      } while (value >= limit);
      return min + (value % span);
    },
    boolean: (): boolean => uint32() % 2 === 0,
  };
}

/** Length-prefixed typed framing is injective before the finite hash step. */
export function deriveSeed(seed: Seed, field: string): string {
  const encoded = encodeSeed(seed);
  return `${RANDOMNESS_VERSION}:${encoded.length}:${encoded}${field.length}:${field}`;
}

/** Convert a natural-language prompt into a deterministic FNV-1a seed. */
/** The seed is deterministic, offline-first, and reproducible across runs. */
export function promptToSeed(prompt: string): Seed {
  // FNV-1a hash over the prompt, truncated to 32-bit for xorshift32 compatibility
  const hash = hashSeed(prompt);
  // Return as string seed that xorshift32 can consume
  return `prompt:${hash}`;
}

/** Own enumerable string keys, UTF-16 lexical order (never localeCompare). */
export function stableKeys<T extends object>(
  value: T,
): Array<Extract<keyof T, string>> {
  return Object.keys(value).sort() as Array<Extract<keyof T, string>>;
}

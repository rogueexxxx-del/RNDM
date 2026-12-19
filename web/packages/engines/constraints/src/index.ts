import {
  createRandom,
  deriveSeed,
  type Seed,
  stableKeys,
} from "../../randomness/src/index";

export const CONSTRAINTS_VERSION = "finite-fields-v1" as const;
export type Domains = Record<string, readonly unknown[]>;
export type Selection<D extends Domains> = { [K in keyof D]: D[K][number] };
export type SelectionResult<T> =
  | { ok: true; value: T; attempts: number }
  | {
      ok: false;
      reason:
        | "empty-domain"
        | "invalid-lock"
        | "incompatible-locks"
        | "attempt-limit";
      attempts: number;
      field?: string;
    };
export interface SelectionOptions<D extends Domains> {
  seed: Seed;
  domains: D;
  locks?: Partial<Selection<D>>;
  compatible?: (value: Readonly<Selection<D>>) => boolean;
  maxAttempts?: number;
}

/** Bounded deterministic sampling, not an exhaustive satisfiability solver. */
export function selectFields<D extends Domains>(
  options: SelectionOptions<D>,
): SelectionResult<Selection<D>> {
  const { seed, domains, compatible = () => true, maxAttempts = 128 } = options;
  const locks: Partial<Selection<D>> = options.locks ?? {};
  // Validate even when there are no fields or an early domain failure.
  deriveSeed(seed, "");
  if (!Number.isSafeInteger(maxAttempts) || maxAttempts < 1) {
    throw new RangeError("maxAttempts must be a positive safe integer");
  }
  const keys = stableKeys(domains);
  for (const field of Object.keys(locks)) {
    if (!Object.hasOwn(domains, field))
      return { ok: false, reason: "invalid-lock", attempts: 0, field };
  }
  const streams = new Map<string, ReturnType<typeof createRandom>>();
  let variable = false;
  for (const field of keys) {
    const domain = domains[field] ?? [];
    if (domain.length === 0)
      return { ok: false, reason: "empty-domain", attempts: 0, field };
    if (Object.hasOwn(locks, field)) {
      if (!domain.some((value) => Object.is(value, locks[field]))) {
        return { ok: false, reason: "invalid-lock", attempts: 0, field };
      }
    } else {
      variable ||= domain.length > 1;
      streams.set(field, createRandom(deriveSeed(seed, field)));
    }
  }
  for (let attempts = 1; attempts <= maxAttempts; attempts++) {
    const entries = keys.map((field) => {
      const domain = domains[field] ?? [];
      const value = Object.hasOwn(locks, field)
        ? locks[field]
        : domain[streams.get(field)?.integer(0, domain.length - 1) ?? 0];
      return [field, value] as const;
    });
    const value = Object.freeze(Object.fromEntries(entries)) as Selection<D>;
    if (compatible(value)) return { ok: true, value, attempts };
    if (!variable) return { ok: false, reason: "incompatible-locks", attempts };
  }
  return { ok: false, reason: "attempt-limit", attempts: maxAttempts };
}

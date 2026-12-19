# Finite field constraints

`selectFields({ seed, domains, locks?, compatible?, maxAttempts? })` infers field
value types from readonly candidate arrays. It returns `{ ok: true, value,
attempts }` or `{ ok: false, reason, attempts, field? }`. Default budget: 128.
Invalid seeds and nonpositive/noninteger budgets throw; domain/lock conflicts
are explicit failures. Exports also include `SelectionOptions`, `Selection`,
`SelectionResult`, `Domains`, and `CONSTRAINTS_VERSION = "finite-fields-v1"`.

Fields run in canonical UTF-16 order; each has its own derived PRNG stream.
Adding/reordering unrelated fields or locking one does not consume another's
stream. Global predicates can change the accepted attempt and therefore final
values; field independence applies to candidate streams, not arbitrary global
constraints. Domains retain caller order. Locks use own-property presence,
including 0/false/empty string/null/undefined, and must match a domain candidate
by Object.is (object candidates use identity). Unknown locks fail explicitly.

Each attempt samples all unlocked fields, then invokes the compatibility
predicate once on a shallow-frozen candidate. Inputs are never modified;
callers must treat nested candidate values as immutable. Predicates must be
pure and deterministic. Predicate exceptions propagate rather than being
misreported as unsatisfiability.

`empty-domain`, `invalid-lock`, and `incompatible-locks` are proven conflicts
(the latter includes singleton-only domains). `attempt-limit` is an explicit
unsatisfied bounded-search result, **not proof** no solution exists. Sampling
may repeat candidates; no unbounded retry or exhaustive Cartesian search.
An empty field set is one candidate and still passes the predicate.

Version any selection-order, derivation or sampling-policy changes; persist
both engine versions, dataset versions, inputs and resolved outputs for replay.
Manifest name: `@rndm/constraints`; nested workspace registration is left to
the integration owner. No dependencies or root configurations were changed.

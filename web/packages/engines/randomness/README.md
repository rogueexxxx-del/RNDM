# Deterministic randomness

`src/index.ts` exports `Seed`, `RANDOMNESS_VERSION`, `hashSeed(seed)`,
`deriveSeed(seed, field)`, `stableKeys(object)`, and `createRandom(seed)`.
The stream exposes `uint32()`, `float()` and inclusive `integer(min, max)`.

Version `fnv1a-utf16le-xorshift32-v1` hashes typed seed text (`s:` strings,
`n:` finite ECMAScript number text, negative zero preserved) using FNV-1a
on UTF-16LE bytes. Strings are not Unicode-normalized. Zero hash is replaced
by 0x6d2b79f5. Xorshift32 uses shifts 13, 17, 5 and unsigned 32-bit output.
It visits **1..4294967295**, so floats use `(uint32()-1)/4294967295` and
integers use rejection sampling on that same zero-based population, not
modulo on an assumed 2^32 population. Bounds must be safe integers with
inclusive span at most 4294967295. This is not cryptographic randomness.

Derived seeds use versioned, length-prefixed typed framing before hashing;
this avoids framing collisions, not the unavoidable collisions of 32-bit hashes.
Keys sort by UTF-16 code unit, never host locale; only own enumerable string
keys participate. Candidate array order in downstream consumers remains meaningful.

Persist the algorithm version, original inputs, dataset version and resolved
output. Any change to encoding, hashing, derivation, state, float conversion or
integer sampling requires a new version and retained old implementation for
old-seed replay. Golden vectors were independently calculated with Python
UTF-16LE bytes and masked integer FNV/xorshift operations.

The manifest names `@rndm/randomness`; root workspaces currently do not include
nested engine directories. Relative source imports work now; workspace wiring
is deliberately left to the integration owner (no root/lockfile modifications).

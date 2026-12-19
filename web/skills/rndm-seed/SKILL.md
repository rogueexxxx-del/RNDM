# RNDM Seed Generation Skill

**trigger**: `enable seed generation`, `disable seed generation`, `generate from prompt <prompt>`

**behavior**:
- **Off by default**: Feature requires explicit user enable
- **First-time enable**: Shows confirmation dialog: "Enable Seed Generation? This feature converts your prompts into deterministic FNV-1a seeds that feed the xorshift32 PRNG. No data leaves your device. Continue?"
- **Per-generation approval**: Before generating from a prompt, shows: "Generate from prompt: \"<prompt>\"? Seed will be stored locally. Continue?"
- **Prompt to seed**: `promptToSeed("<prompt>")` converts natural-language to deterministic FNV-1a seed, then `createRandom(seed)` feeds xorshift32 PRNG
- **Compatible with existing generation**: Seed feeds into existing TYPE/FORM/COLOR generation pipeline
- **Reproducible**: Same prompt → same seed → same output every time, stored locally
- **No network**: Runs entirely locally, no API keys, no external calls
- **Toggleable**: User can disable at any time via "Disable Seed Generation"

**Safety**:
- No network calls - runs entirely locally
- No overwriting user documents without explicit save
- All generated content reproducible with stored seed
- Feature off by default; user must explicitly enable
- User must approve each seed before generation proceeds
- Can be disabled at any time

**Integration**:
- Uses existing `promptToSeed`, `hashSeed`, `createRandom` from `packages/engines/randomness/src/index`
- Compatible with existing TYPE, FORM, COLOR generation pipeline
- Seed format: `prompt:<32-bit-hash>` feeds directly into `createRandom(seed)`
- Skill loads in `skills/` directory, discovered by skill system

**UI**: 
- Skills menu: "Seed Generation: Off/On"
- When on: Prompt input field appears in TYPE/FORM/Color apps
- Generate button next to prompt input
- Confirmation dialogs on first enable and per-generation
import {
  PROJECT_LIMITS,
  type ProjectBundle,
  validateProjectBundle,
} from "../../storage/src/projects";
export class ProjectArchiveError extends Error {
  constructor(message: string) {
    super(message);
    this.name = "ProjectArchiveError";
  }
}
const encoder = new TextEncoder(),
  decoder = new TextDecoder("utf-8", { fatal: true });
const MAX = PROJECT_LIMITS.bytes * 2,
  MAX_FILES = PROJECT_LIMITS.assets + PROJECT_LIMITS.experiments + 1;
function fail(message: string): never {
  throw new ProjectArchiveError(message);
}
function crc32(bytes: Uint8Array): number {
  let crc = 0xffffffff;
  for (const byte of bytes) {
    crc ^= byte;
    for (let i = 0; i < 8; i++) crc = (crc >>> 1) ^ (crc & 1 ? 0xedb88320 : 0);
  }
  return (crc ^ 0xffffffff) >>> 0;
}
async function sha(bytes: Uint8Array): Promise<string> {
  return Array.from(
    new Uint8Array(
      await crypto.subtle.digest("SHA-256", new Uint8Array(bytes).buffer),
    ),
    (v) => v.toString(16).padStart(2, "0"),
  ).join("");
}
function pathOK(name: string) {
  if (
    !/^(manifest\.json|assets\/[0-9a-f-]+\.json|experiments\/[0-9a-f-]+\.json)$/.test(
      name,
    )
  )
    fail("Unsafe or unsupported archive path");
}
interface Entry {
  path: string;
  data: Uint8Array;
}
function zip(entries: Entry[]): Uint8Array {
  const locals: Uint8Array[] = [],
    dirs: Uint8Array[] = [];
  let offset = 0;
  for (const { path, data } of entries) {
    const name = encoder.encode(path),
      crc = crc32(data),
      local = new Uint8Array(30 + name.length + data.length),
      v = new DataView(local.buffer);
    v.setUint32(0, 0x04034b50, true);
    v.setUint16(4, 20, true);
    v.setUint16(6, 0x800, true);
    v.setUint16(12, 0x21, true);
    v.setUint32(14, crc, true);
    v.setUint32(18, data.length, true);
    v.setUint32(22, data.length, true);
    v.setUint16(26, name.length, true);
    local.set(name, 30);
    local.set(data, 30 + name.length);
    locals.push(local);
    const dir = new Uint8Array(46 + name.length),
      d = new DataView(dir.buffer);
    d.setUint32(0, 0x02014b50, true);
    d.setUint16(4, 20, true);
    d.setUint16(6, 20, true);
    d.setUint16(8, 0x800, true);
    d.setUint16(14, 0x21, true);
    d.setUint32(16, crc, true);
    d.setUint32(20, data.length, true);
    d.setUint32(24, data.length, true);
    d.setUint16(28, name.length, true);
    d.setUint32(42, offset, true);
    dir.set(name, 46);
    dirs.push(dir);
    offset += local.length;
  }
  const centralSize = dirs.reduce((n, x) => n + x.length, 0),
    end = new Uint8Array(22),
    e = new DataView(end.buffer);
  e.setUint32(0, 0x06054b50, true);
  e.setUint16(8, entries.length, true);
  e.setUint16(10, entries.length, true);
  e.setUint32(12, centralSize, true);
  e.setUint32(16, offset, true);
  const out = new Uint8Array(offset + centralSize + 22);
  let cursor = 0;
  for (const chunk of [...locals, ...dirs, end]) {
    out.set(chunk, cursor);
    cursor += chunk.length;
  }
  return out;
}
function unzip(bytes: Uint8Array): Map<string, Uint8Array> {
  if (bytes.length < 22 || bytes.length > MAX) fail("Archive byte limit");
  const v = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength),
    end = bytes.length - 22;
  if (
    v.getUint32(end, true) !== 0x06054b50 ||
    v.getUint16(end + 20, true) !== 0 ||
    v.getUint16(end + 4, true) !== 0 ||
    v.getUint16(end + 6, true) !== 0
  )
    fail("Invalid ZIP end record");
  const count = v.getUint16(end + 10, true),
    size = v.getUint32(end + 12, true),
    start = v.getUint32(end + 16, true);
  if (
    count < 1 ||
    count > MAX_FILES ||
    v.getUint16(end + 8, true) !== count ||
    start + size !== end
  )
    fail("Invalid ZIP directory");
  const entries = new Map<string, Uint8Array>();
  let cursor = start,
    localEnd = 0,
    total = 0;
  for (let i = 0; i < count; i++) {
    if (cursor + 46 > end || v.getUint32(cursor, true) !== 0x02014b50)
      fail("Invalid central header");
    const flags = v.getUint16(cursor + 8, true),
      method = v.getUint16(cursor + 10, true),
      crc = v.getUint32(cursor + 16, true),
      compressed = v.getUint32(cursor + 20, true),
      length = v.getUint32(cursor + 24, true),
      names = v.getUint16(cursor + 28, true),
      extra = v.getUint16(cursor + 30, true),
      comment = v.getUint16(cursor + 32, true),
      offset = v.getUint32(cursor + 42, true);
    if (
      flags !== 0x800 ||
      method !== 0 ||
      compressed !== length ||
      extra !== 0 ||
      comment !== 0 ||
      v.getUint16(cursor + 34, true) !== 0
    )
      fail("Only unencrypted UTF-8 ZIP STORE entries supported");
    if (cursor + 46 + names > end || offset !== localEnd || offset + 30 > start)
      fail("Invalid ZIP offsets");
    const name = decoder.decode(
      bytes.subarray(cursor + 46, cursor + 46 + names),
    );
    pathOK(name);
    if (entries.has(name)) fail("Duplicate ZIP path");
    if (
      v.getUint32(offset, true) !== 0x04034b50 ||
      v.getUint16(offset + 6, true) !== flags ||
      v.getUint16(offset + 8, true) !== method ||
      v.getUint32(offset + 14, true) !== crc ||
      v.getUint32(offset + 18, true) !== length ||
      v.getUint32(offset + 22, true) !== length ||
      v.getUint16(offset + 26, true) !== names ||
      v.getUint16(offset + 28, true) !== 0
    )
      fail("Local and directory header mismatch");
    const dataStart = offset + 30 + names,
      dataEnd = dataStart + length;
    if (
      dataEnd > start ||
      decoder.decode(bytes.subarray(offset + 30, dataStart)) !== name
    )
      fail("Invalid local path or bounds");
    total += length;
    if (total > MAX) fail("Expanded archive limit");
    const data = bytes.slice(dataStart, dataEnd);
    if (crc32(data) !== crc) fail("ZIP CRC mismatch");
    entries.set(name, data);
    localEnd = dataEnd;
    cursor += 46 + names;
  }
  if (cursor !== end || localEnd !== start) fail("Unindexed ZIP data");
  return entries;
}
interface ManifestEntry {
  id: string;
  path: string;
  sha256: string;
}
/** Portable .rndm ZIP STORE. Deliberately no compression, blobs, previews or fonts. */
export async function exportProjectArchive(
  value: ProjectBundle,
): Promise<Uint8Array> {
  const bundle = validateProjectBundle(value),
    entries: Entry[] = [],
    assets: ManifestEntry[] = [],
    experiments: ManifestEntry[] = [];
  for (const [folder, items, index] of [
    ["assets", bundle.assets, assets],
    ["experiments", bundle.experiments, experiments],
  ] as const) {
    for (const item of items) {
      const data = encoder.encode(JSON.stringify(item)),
        path = `${folder}/${item.id}.json`;
      entries.push({ path, data });
      index.push({ id: item.id, path, sha256: await sha(data) });
    }
  }
  const manifest = {
    format: "rndm",
    schemaVersion: 2,
    project: bundle.project,
    assets,
    experiments,
  };
  entries.unshift({
    path: "manifest.json",
    data: encoder.encode(JSON.stringify(manifest)),
  });
  return zip(entries);
}
/** Fully stages and validates bytes. No database writes occur here. */
export async function parseProjectArchive(
  bytes: Uint8Array,
): Promise<ProjectBundle> {
  try {
    const entries = unzip(bytes),
      manifestBytes = entries.get("manifest.json");
    if (!manifestBytes) fail("Missing manifest");
    const m = JSON.parse(decoder.decode(manifestBytes));
    if (
      m?.format !== "rndm" ||
      m.schemaVersion !== 2 ||
      !Array.isArray(m.assets) ||
      !Array.isArray(m.experiments)
    )
      fail("Unsupported manifest");
    const used = new Set<string>(["manifest.json"]);
    async function read(index: unknown[], folder: string) {
      const result: unknown[] = [];
      for (const raw of index) {
        if (!raw || typeof raw !== "object") fail("Invalid index");
        const item = raw as Record<string, unknown>;
        if (
          typeof item.id !== "string" ||
          item.path !== `${folder}/${item.id}.json` ||
          typeof item.sha256 !== "string" ||
          !/^[a-f0-9]{64}$/.test(item.sha256)
        )
          fail("Invalid manifest entry");
        const path = item.path as string;
        if (used.has(path)) fail("Duplicate manifest entry");
        used.add(path);
        const data = entries.get(path);
        if (!data || (await sha(data)) !== item.sha256)
          fail("Missing entry or SHA-256 mismatch");
        const parsed = JSON.parse(decoder.decode(data));
        if (parsed.id !== item.id) fail("Manifest ID mismatch");
        result.push(parsed);
      }
      return result;
    }
    const assets = await read(m.assets, "assets"),
      experiments = await read(m.experiments, "experiments");
    if (used.size !== entries.size) fail("Unlisted ZIP entries");
    return validateProjectBundle({ project: m.project, assets, experiments });
  } catch (error) {
    if (error instanceof ProjectArchiveError) throw error;
    throw new ProjectArchiveError(
      error instanceof Error ? error.message : "Corrupt archive",
    );
  }
}
export function exportJson(value: unknown): string {
  return JSON.stringify(value, null, 2);
}
export function exportCsv(
  rows: readonly (readonly (string | number | boolean | null)[])[],
): string {
  return rows
    .map((row) =>
      row
        .map((value) => `"${String(value ?? "").replaceAll('"', '""')}"`)
        .join(","),
    )
    .join("\r\n");
}
export function exportText(text: string): Uint8Array {
  return encoder.encode(text);
}
export function exportMarkdown(text: string): Uint8Array {
  return exportText(text);
}

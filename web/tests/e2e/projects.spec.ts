import { expect, test } from "@playwright/test";

const storagePath =
  "/@fs/H:/RNDM/RNDM_Hermes_Pack/packages/storage/src/projects.ts";
const exportPath = "/@fs/H:/RNDM/RNDM_Hermes_Pack/packages/export/src/index.ts";

test("native v1 migration preserves records and corrupt upgrade rolls back", async ({
  page,
}) => {
  await page.goto("/");
  const result = await page.evaluate(async (storagePath) => {
    const { ProjectRepository } = await import(/* @vite-ignore */ storagePath);
    const remove = () =>
      new Promise<void>((resolve, reject) => {
        const r = indexedDB.deleteDatabase("rndm-projects");
        r.onsuccess = () => resolve();
        r.onerror = () => reject(r.error);
      });
    const now = new Date().toISOString(),
      pid = crypto.randomUUID(),
      aid = crypto.randomUUID();
    const project = {
      id: pid,
      schemaVersion: 1,
      title: "Legacy",
      createdAt: now,
      updatedAt: now,
      assetIds: [aid],
      boardIds: [],
      settings: { seed: 0 },
    };
    const asset = {
      id: aid,
      projectId: pid,
      kind: "note",
      revision: 1,
      payload: { text: "retained" },
      dependencies: [],
      provenance: null,
      thumbnailRef: null,
    };
    async function seed(corrupt: boolean) {
      await remove();
      await new Promise<void>((resolve, reject) => {
        const r = indexedDB.open("rndm-projects", 1);
        r.onupgradeneeded = () => {
          const projects = r.result.createObjectStore("projects", {
            keyPath: "id",
          });
          projects.add({ ...project, title: corrupt ? null : project.title });
          if (corrupt)
            projects.add({
              ...project,
              id: "00000000-0000-4000-8000-000000000001",
              title: "Valid first record",
              assetIds: [],
            });
          r.result.createObjectStore("assets", { keyPath: "id" }).add(asset);
        };
        r.onsuccess = () => {
          r.result.close();
          resolve();
        };
        r.onerror = () => reject(r.error);
      });
    }
    await seed(false);
    const good = new ProjectRepository();
    const migrated = await good.load(pid);
    good.close();
    await seed(true);
    const broken = new ProjectRepository();
    let code = "";
    try {
      await broken.list();
    } catch (e) {
      code = (e as { code: string }).code;
    }
    broken.close();
    const old = await new Promise<{
      version: number;
      title: unknown;
      retainedSchema: number;
      stores: string[];
    }>((resolve, reject) => {
      const r = indexedDB.open("rndm-projects", 1);
      r.onerror = () => reject(r.error);
      r.onsuccess = () => {
        const db = r.result;
        const store = db.transaction("projects").objectStore("projects");
        const retained = store.get("00000000-0000-4000-8000-000000000001");
        const get = store.get(pid);
        get.onsuccess = () => {
          resolve({
            version: db.version,
            title: get.result.title,
            retainedSchema: retained.result.schemaVersion,
            stores: Array.from(db.objectStoreNames),
          });
          db.close();
        };
      };
    });
    return {
      migrated: migrated?.project.schemaVersion,
      payload: migrated?.assets[0]?.payload,
      code,
      old,
    };
  }, storagePath);
  expect(result).toEqual({
    migrated: 2,
    payload: { text: "retained" },
    code: "corrupt",
    old: {
      version: 1,
      title: null,
      retainedSchema: 1,
      stores: ["assets", "projects"],
    },
  });
});

test("asset quota abort rolls back the queued project and validation rejects unknown refs", async ({
  page,
}) => {
  await page.goto("/");
  const result = await page.evaluate(async (storagePath) => {
    const { ProjectRepository } = await import(/* @vite-ignore */ storagePath);
    const repo = new ProjectRepository();
    await repo.list();
    const add = IDBObjectStore.prototype.add;
    IDBObjectStore.prototype.add = function (
      value: unknown,
      key?: IDBValidKey,
    ) {
      if (this.name === "assets")
        throw new DOMException("Injected quota", "QuotaExceededError");
      return key === undefined
        ? add.call(this, value)
        : add.call(this, value, key);
    };
    let quota = "";
    try {
      await repo.save({ title: "rollback", kind: "note", payload: "draft" });
    } catch (e) {
      quota = (e as { code: string }).code;
    } finally {
      IDBObjectStore.prototype.add = add;
    }
    const remaining = (await repo.list()).length;
    let refs = "";
    try {
      await repo.save({
        title: "bad",
        kind: "word",
        payload: {},
        experiment: {
          module: "word",
          engineVersion: "1",
          datasetVersion: "1",
          seed: 0,
          inputs: {},
          locks: {},
          output: {},
          parentId: crypto.randomUUID(),
        },
      });
    } catch (e) {
      refs = (e as { code: string }).code;
    }
    repo.close();
    return { quota, remaining, refs };
  }, storagePath);
  expect(result).toEqual({ quota: "quota", remaining: 0, refs: "corrupt" });
});

test("archive rejects corruption before writing and validates cyclic snapshots", async ({
  page,
}) => {
  await page.goto("/");
  const result = await page.evaluate(
    async ({ storagePath, exportPath }) => {
      const { ProjectRepository, validateProjectBundle } = await import(
        /* @vite-ignore */ storagePath
      );
      const { exportProjectArchive, parseProjectArchive } = await import(
        /* @vite-ignore */ exportPath
      );
      const repo = new ProjectRepository();
      const b = await repo.save({
        title: "Archive",
        kind: "note",
        payload: "unaltered",
      });
      const bytes = await exportProjectArchive(b);
      bytes[50] = (bytes[50] ?? 0) ^ 1;
      let corrupt = false;
      try {
        await parseProjectArchive(bytes);
      } catch {
        corrupt = true;
      }
      b.assets[0].dependencies = [b.assets[0].id];
      let cycle = false;
      try {
        validateProjectBundle(b);
      } catch {
        cycle = true;
      }
      const count = (await repo.list()).length;
      repo.close();
      return { corrupt, cycle, count };
    },
    { storagePath, exportPath },
  );
  expect(result).toEqual({ corrupt: true, cycle: true, count: 1 });
});
test("ZIP rejects repaired-CRC SHA corruption, unsafe paths, missing entries and compressed methods", async ({
  page,
}) => {
  await page.goto("/");
  const result = await page.evaluate(
    async ({ storagePath, exportPath }) => {
      const { ProjectRepository } = await import(
        /* @vite-ignore */ storagePath
      );
      const { exportProjectArchive, parseProjectArchive } = await import(
        /* @vite-ignore */ exportPath
      );
      const repo = new ProjectRepository();
      const b = await repo.save({
        title: "Validation",
        kind: "note",
        payload: "unaltered",
      });
      const second = { ...b.assets[0], id: crypto.randomUUID() };
      b.assets.push(second);
      b.project.assetIds.push(second.id);
      const original = await exportProjectArchive(b);
      repo.close();
      function crc(data: Uint8Array) {
        let c = 0xffffffff;
        for (const byte of data) {
          c ^= byte;
          for (let j = 0; j < 8; j++) c = (c >>> 1) ^ (c & 1 ? 0xedb88320 : 0);
        }
        return (c ^ 0xffffffff) >>> 0;
      }
      function entries(bytes: Uint8Array) {
        const v = new DataView(bytes.buffer);
        let cursor = v.getUint32(bytes.length - 6, true);
        const list: {
          central: number;
          local: number;
          name: string;
          start: number;
          end: number;
        }[] = [];
        while (v.getUint32(cursor, true) === 0x02014b50) {
          const n = v.getUint16(cursor + 28, true),
            local = v.getUint32(cursor + 42, true),
            start = local + 30 + n;
          list.push({
            central: cursor,
            local,
            name: new TextDecoder().decode(
              bytes.slice(cursor + 46, cursor + 46 + n),
            ),
            start,
            end: start + v.getUint32(cursor + 24, true),
          });
          cursor += 46 + n;
        }
        return list;
      }
      const rejected: string[] = [];
      for (const mode of [
        "sha",
        "path",
        "method",
        "missing",
        "duplicate",
        "refs",
      ]) {
        const bytes = original.slice(),
          v = new DataView(bytes.buffer),
          list = entries(bytes),
          asset = list[1],
          manifest = list[0];
        if (!asset || !manifest)
          throw new Error("Missing test fixture entries");
        if (mode === "sha") {
          const data = new TextDecoder().decode(
              bytes.slice(asset.start, asset.end),
            ),
            pos = data.indexOf("unaltered");
          bytes[asset.start + pos] = 120;
          const hash = crc(bytes.slice(asset.start, asset.end));
          v.setUint32(asset.local + 14, hash, true);
          v.setUint32(asset.central + 16, hash, true);
        }
        if (mode === "path") {
          bytes[asset.local + 30] = 47;
          bytes[asset.central + 46] = 47;
        }
        if (mode === "method") {
          v.setUint16(asset.local + 8, 8, true);
          v.setUint16(asset.central + 10, 8, true);
        }
        if (mode === "missing") {
          const data = new TextDecoder().decode(
            bytes.slice(manifest.start, manifest.end),
          );
          const changed = data.replaceAll(
            asset.name,
            asset.name.replace("assets/", "absent/"),
          );
          bytes.set(new TextEncoder().encode(changed), manifest.start);
          const hash = crc(bytes.slice(manifest.start, manifest.end));
          v.setUint32(manifest.local + 14, hash, true);
          v.setUint32(manifest.central + 16, hash, true);
        }
        if (mode === "duplicate") {
          const second = list[2];
          if (!second) throw new Error("fixture");
          const name = new TextEncoder().encode(asset.name);
          bytes.set(name, second.local + 30);
          bytes.set(name, second.central + 46);
        }
        if (mode === "refs") {
          const data = new TextDecoder().decode(
            bytes.slice(manifest.start, manifest.end),
          );
          const changed = data.replace(
            b.project.assetIds[0],
            crypto.randomUUID(),
          );
          bytes.set(new TextEncoder().encode(changed), manifest.start);
          const hash = crc(bytes.slice(manifest.start, manifest.end));
          v.setUint32(manifest.local + 14, hash, true);
          v.setUint32(manifest.central + 16, hash, true);
        }
        try {
          await parseProjectArchive(bytes);
        } catch {
          rejected.push(mode);
        }
      }
      return rejected;
    },
    { storagePath, exportPath },
  );
  expect(result).toEqual([
    "sha",
    "path",
    "method",
    "missing",
    "duplicate",
    "refs",
  ]);
});

test("immutable project snapshots survive reopen and portable ZIP round trip", async ({
  page,
}) => {
  await page.goto("/");
  const result = await page.evaluate(
    async ({ storagePath, exportPath }) => {
      const { ProjectRepository } = await import(
        /* @vite-ignore */ storagePath
      );
      const { exportProjectArchive, parseProjectArchive } = await import(
        /* @vite-ignore */ exportPath
      );
      const repo = new ProjectRepository();
      const bundle = await repo.save({
        title: "Brief",
        kind: "brief",
        payload: { text: "hello" },
        experiment: {
          module: "brief",
          engineVersion: "1",
          datasetVersion: "1",
          seed: 42,
          inputs: {},
          locks: {},
          output: { text: "hello" },
          parentId: null,
        },
      });
      const child = {
        ...bundle.experiments[0],
        id: crypto.randomUUID(),
        parentId: bundle.experiments[0].id,
      };
      bundle.experiments.push(child);
      const bytes = await exportProjectArchive(bundle);
      const parsed = await parseProjectArchive(bytes);
      const copy = await repo.importBundle(parsed);
      repo.close();
      const reopened = new ProjectRepository();
      const loaded = await reopened.load(copy.project.id);
      const original = await reopened.load(bundle.project.id);
      reopened.close();
      loaded.experiments.sort((a: { id: string }, b: { id: string }) =>
        a.id.localeCompare(b.id),
      );
      copy.experiments.sort((a: { id: string }, b: { id: string }) =>
        a.id.localeCompare(b.id),
      );
      return {
        magic: Array.from(bytes.slice(0, 4)),
        same: JSON.stringify(loaded) === JSON.stringify(copy),
        fresh:
          copy.project.id !== bundle.project.id &&
          copy.assets[0].id !== bundle.assets[0].id &&
          copy.experiments.every(
            (e: { id: string; projectId: string; parentId: string | null }) =>
              e.projectId === copy.project.id &&
              !bundle.experiments.some(
                (old: { id: string }) => old.id === e.id,
              ) &&
              (e.parentId === null ||
                copy.experiments.some(
                  (other: { id: string }) => other.id === e.parentId,
                )),
          ),
        immutable: original.experiments.length === 1,
        payload: loaded.assets[0].payload,
      };
    },
    { storagePath, exportPath },
  );
  expect(result).toEqual({
    magic: [80, 75, 3, 4],
    same: true,
    fresh: true,
    immutable: true,
    payload: { text: "hello" },
  });
});

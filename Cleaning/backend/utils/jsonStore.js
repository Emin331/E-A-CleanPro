// Local-development storage: one JSON file per collection in backend/data/.
// (In production the Redis engine in store.js is used instead.)

import { promises as fs } from "fs";
import crypto from "crypto";
import path from "path";
import { fileURLToPath } from "url";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const DATA_DIR = path.join(__dirname, "..", "data");

// One queue per file: every read-modify-write runs one after another, so two
// requests arriving at the same time can no longer overwrite each other.
const locks = new Map();
function withLock(fileName, task) {
    const prev = locks.get(fileName) || Promise.resolve();
    const run = prev.then(task);
    locks.set(fileName, run.catch(() => {}));
    return run;
}

async function ensureFile(fileName) {
    await fs.mkdir(DATA_DIR, { recursive: true });
    const filePath = path.join(DATA_DIR, fileName);
    try {
        await fs.access(filePath);
    } catch {
        await fs.writeFile(filePath, "[]", "utf-8");
    }
    return filePath;
}

async function readFileItems(filePath) {
    const raw = await fs.readFile(filePath, "utf-8");
    try {
        const data = JSON.parse(raw);
        if (!Array.isArray(data)) throw new Error("not an array");
        return data;
    } catch {
        // Never silently treat a damaged file as empty — the next write would
        // erase every saved record. Stop and let the error handler report it.
        throw new Error(`Data file ${path.basename(filePath)} is damaged — fix or restore it.`);
    }
}

// Write to a temp file first, then rename: the real file is never half-written.
async function writeFileItems(filePath, items) {
    const tmp = `${filePath}.${process.pid}.tmp`;
    await fs.writeFile(tmp, JSON.stringify(items, null, 2), "utf-8");
    await fs.rename(tmp, filePath);
}

// ensureFile runs inside the lock as well, so creating an empty file can never
// race with (and overwrite) the first real write.
export function readAll(fileName) {
    return withLock(fileName, async () => readFileItems(await ensureFile(fileName)));
}

export function appendOne(fileName, entry) {
    return withLock(fileName, async () => {
        const filePath = await ensureFile(fileName);
        const items = await readFileItems(filePath);
        const record = {
            id: Date.now().toString(36) + crypto.randomBytes(4).toString("hex"),
            createdAt: new Date().toISOString(),
            ...entry
        };
        items.push(record);
        await writeFileItems(filePath, items);
        return record;
    });
}

export function updateOne(fileName, id, patch) {
    return withLock(fileName, async () => {
        const filePath = await ensureFile(fileName);
        const items = await readFileItems(filePath);
        const index = items.findIndex((item) => item.id === id);

        if (index === -1) return null;

        items[index] = { ...items[index], ...patch };
        await writeFileItems(filePath, items);
        return items[index];
    });
}

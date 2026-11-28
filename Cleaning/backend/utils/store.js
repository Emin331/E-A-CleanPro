// One storage API for the whole backend, with two engines behind it:
//
//   * Upstash Redis  — used when its URL + token are set (production / Vercel).
//                      Vercel's file system is read-only, so data MUST live here.
//   * JSON files     — used locally when no Redis is configured (data/*.json).
//
// Routes only use the functions exported below and never care which engine runs.

import crypto from "crypto";
import { Redis } from "@upstash/redis";
import * as files from "./jsonStore.js";

// Vercel's Upstash integration names the variables KV_REST_API_*;
// a manual Upstash setup uses UPSTASH_REDIS_REST_*. Accept both.
const REDIS_URL = process.env.UPSTASH_REDIS_REST_URL || process.env.KV_REST_API_URL;
const REDIS_TOKEN = process.env.UPSTASH_REDIS_REST_TOKEN || process.env.KV_REST_API_TOKEN;

const redis = REDIS_URL && REDIS_TOKEN ? new Redis({ url: REDIS_URL, token: REDIS_TOKEN }) : null;
const PREFIX = "cleanpro:";

export const storageEngine = redis ? "redis" : "files";

// On Vercel there is no writable disk — refuse clearly instead of losing data.
function assertStorage() {
    if (!redis && process.env.VERCEL) {
        const err = new Error(
            "Database is not connected. Add an Upstash Redis database to this Vercel project (Storage tab)."
        );
        err.status = 503;
        err.expose = true;
        throw err;
    }
}

function newId() {
    return Date.now().toString(36) + crypto.randomBytes(4).toString("hex");
}

// ---------- records (bookings, contacts) ----------

export async function readAll(collection) {
    assertStorage();
    if (!redis) return files.readAll(`${collection}.json`);
    const values = await redis.hvals(PREFIX + collection);
    return values.map((v) => (typeof v === "string" ? JSON.parse(v) : v));
}

export async function appendOne(collection, entry) {
    assertStorage();
    if (!redis) return files.appendOne(`${collection}.json`, entry);
    const record = { id: newId(), createdAt: new Date().toISOString(), ...entry };
    await redis.hset(PREFIX + collection, { [record.id]: JSON.stringify(record) });
    return record;
}

export async function updateOne(collection, id, patch) {
    assertStorage();
    if (!redis) return files.updateOne(`${collection}.json`, id, patch);
    return withLock(`update:${collection}:${id}`, async () => {
        const raw = await redis.hget(PREFIX + collection, id);
        if (!raw) return null;
        const current = typeof raw === "string" ? JSON.parse(raw) : raw;
        const updated = { ...current, ...patch };
        await redis.hset(PREFIX + collection, { [id]: JSON.stringify(updated) });
        return updated;
    });
}

// ---------- lock: run one task at a time per key ----------
// Needed so two customers can't book the same slot at the same moment.
// Serverless functions run in many copies at once, so in production the lock
// lives in Redis; locally an in-process queue is enough.

const localQueues = new Map();

const RELEASE_SCRIPT =
    'if redis.call("get", KEYS[1]) == ARGV[1] then return redis.call("del", KEYS[1]) else return 0 end';

export async function withLock(key, task) {
    if (!redis) {
        const prev = localQueues.get(key) || Promise.resolve();
        const run = prev.then(task);
        const tail = run.catch(() => {});
        localQueues.set(key, tail);
        tail.then(() => {
            if (localQueues.get(key) === tail) localQueues.delete(key);
        });
        return run;
    }

    const lockKey = `${PREFIX}lock:${key}`;
    const token = crypto.randomBytes(8).toString("hex");
    const giveUpAt = Date.now() + 8000;

    while (!(await redis.set(lockKey, token, { nx: true, px: 10000 }))) {
        if (Date.now() > giveUpAt) {
            const err = new Error("The server is busy. Please try again in a moment.");
            err.status = 503;
            err.expose = true;
            throw err;
        }
        await new Promise((r) => setTimeout(r, 100));
    }

    try {
        return await task();
    } finally {
        await redis.eval(RELEASE_SCRIPT, [lockKey], [token]).catch(() => {});
    }
}

// ---------- counters that expire (rate limits, login attempts) ----------

const localCounters = new Map(); // key -> { count, expiresAt }

function pruneLocalCounters(now) {
    if (localCounters.size < 1000) return;
    for (const [k, v] of localCounters) if (v.expiresAt <= now) localCounters.delete(k);
}

// Adds 1 and returns the new count. The counter disappears windowSeconds
// after the FIRST hit.
export async function hit(key, windowSeconds) {
    if (redis) {
        const k = `${PREFIX}count:${key}`;
        const count = await redis.incr(k);
        if (count === 1) await redis.expire(k, windowSeconds);
        return count;
    }
    const now = Date.now();
    pruneLocalCounters(now);
    const entry = localCounters.get(key);
    if (!entry || entry.expiresAt <= now) {
        localCounters.set(key, { count: 1, expiresAt: now + windowSeconds * 1000 });
        return 1;
    }
    entry.count += 1;
    return entry.count;
}

// Current count (0 if none) and seconds until it resets.
export async function peek(key) {
    if (redis) {
        const k = `${PREFIX}count:${key}`;
        const [count, ttl] = await Promise.all([redis.get(k), redis.ttl(k)]);
        return { count: Number(count) || 0, secondsLeft: Math.max(0, ttl) };
    }
    const entry = localCounters.get(key);
    if (!entry || entry.expiresAt <= Date.now()) return { count: 0, secondsLeft: 0 };
    return { count: entry.count, secondsLeft: Math.ceil((entry.expiresAt - Date.now()) / 1000) };
}

export async function clear(key) {
    if (redis) await redis.del(`${PREFIX}count:${key}`);
    else localCounters.delete(key);
}

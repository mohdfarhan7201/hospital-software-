import { isRecords, Json, Op, stable } from "@/lib/syncOps";
import { getDb } from "./db";

/**
 * Lists of records get their own collection (one document per record) so they
 * can be browsed in MongoDB Compass; other values live in `app_state`.
 */
interface KeyDoc {
  _id: string;
  kind: "records" | "value";
}
type RecordDoc = { _id: string; _order: number; data: { id: string } };

export class Conflict extends Error {}

const keys = async () => (await getDb()).collection<KeyDoc>("app_keys");
const state = async () => (await getDb()).collection<{ _id: string; value: Json }>("app_state");
const records = async (key: string) =>
  (await getDb()).collection<RecordDoc>(`data_${key.replace(/[^A-Za-z0-9]/g, "_")}`);
const meta = async () => (await getDb()).collection<{ _id: string; n: number }>("app_meta");

export const revision = async () => (await (await meta()).findOne({ _id: "rev" }))?.n ?? 0;
export const bumpRevision = async () => {
  await (await meta()).updateOne({ _id: "rev" }, { $inc: { n: 1 } }, { upsert: true });
};

async function readKey(doc: KeyDoc): Promise<Json> {
  if (doc.kind === "value") return (await (await state()).findOne({ _id: doc._id }))?.value ?? null;
  const rows = await (await records(doc._id)).find().sort({ _order: 1 }).toArray();
  return rows.map((r) => r.data);
}

export async function readAll(canRead: (key: string) => boolean) {
  const docs = (await (await keys()).find().toArray()).filter((d) => canRead(d._id));
  const entries = await Promise.all(docs.map(async (d) => [d._id, await readKey(d)] as const));
  return Object.fromEntries(entries);
}

// One write at a time per key, so read-check-write cannot interleave.
const globalForLocks = globalThis as unknown as { nuvertosLocks?: Map<string, Promise<unknown>> };
const locks = (globalForLocks.nuvertosLocks ??= new Map());

function withLock<T>(key: string, task: () => Promise<T>): Promise<T> {
  const run = (locks.get(key) ?? Promise.resolve()).then(task, task);
  locks.set(key, run.catch(() => {}));
  return run;
}

function apply(current: Json, op: Op): Json {
  if (op.type === "value") {
    if (stable(current) !== stable(op.before)) throw new Conflict();
    return op.after;
  }
  if (op.type === "fields") {
    const map = { ...((current ?? {}) as Record<string, Json>) };
    for (const k of op.keys) {
      if (stable(map[k]) !== stable(op.before[k])) throw new Conflict();
      if (op.after[k] === undefined) delete map[k];
      else map[k] = op.after[k];
    }
    return map;
  }
  const list = (current ?? []) as { id: string }[];
  if (op.type === "delete") return list.filter((r) => r.id !== op.id);
  if (op.type === "insert") {
    if (list.some((r) => r.id === op.record.id)) throw new Conflict();
    return op.atStart ? [op.record, ...list] : [...list, op.record];
  }
  const index = list.findIndex((r) => r.id === op.after.id);
  if (index < 0 || stable(list[index]) !== stable(op.before)) throw new Conflict();
  return list.map((r, i) => (i === index ? op.after : r));
}

/** `init` is the browser's starting data, stored the first time a key is written. */
export function writeKey(key: string, init: Json, ops: Op[]) {
  return withLock(key, async () => {
    const keyCollection = await keys();
    let doc = await keyCollection.findOne({ _id: key });
    const current = doc ? await readKey(doc) : init;
    const next = ops.reduce(apply, current);

    if (!doc) {
      doc = { _id: key, kind: isRecords(current) && isRecords(next) ? "records" : "value" };
      if (doc.kind === "records") await (await records(key)).deleteMany({});
      await persist(doc, [], next);
      await keyCollection.insertOne(doc);
    } else {
      await persist(doc, current, next);
    }
    await bumpRevision();
  });
}

async function persist(doc: KeyDoc, before: Json, next: Json) {
  if (doc.kind === "value") {
    await (await state()).replaceOne({ _id: doc._id }, { value: next }, { upsert: true });
    return;
  }
  if (!isRecords(next)) throw new Error(`Invalid records for ${doc._id}`);
  const collection = await records(doc._id);
  const old = new Map((before as { id: string }[]).map((r) => [r.id, stable(r)]));
  const stored = await collection.find({}, { projection: { _order: 1 } }).toArray();
  const order = new Map(stored.map((r) => [r._id, r._order]));
  let low = stored.length ? Math.min(...stored.map((r) => r._order)) : 0;
  let high = stored.length ? Math.max(...stored.map((r) => r._order)) : 0;
  const firstStored = next.findIndex((r) => order.has(r.id));
  // New rows above the first stored one count down, the rest count up.
  for (let i = firstStored - 1; i >= 0; i--) order.set(next[i].id, --low);
  const writes = next
    .filter((r) => old.get(r.id) !== stable(r))
    .map((r) => {
      if (!order.has(r.id)) order.set(r.id, ++high);
      return { replaceOne: { filter: { _id: r.id }, replacement: { _order: order.get(r.id)!, data: r }, upsert: true } };
    });
  const kept = new Set(next.map((r) => r.id));
  const removed = [...old.keys()].filter((id) => !kept.has(id));
  if (writes.length) await collection.bulkWrite(writes);
  if (removed.length) await collection.deleteMany({ _id: { $in: removed } });
}

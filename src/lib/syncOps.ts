/** Change description shared by the browser store and the data API. */
export type Json = unknown;
type Row = { id: string };

export type Op =
  | { type: "insert"; record: Row; atStart: boolean }
  | { type: "update"; before: Row; after: Row }
  | { type: "delete"; id: string }
  | { type: "fields"; before: Record<string, Json>; after: Record<string, Json>; keys: string[] }
  | { type: "value"; before: Json; after: Json };

/** JSON with sorted object keys, so equal data always compares equal. */
export function stable(value: Json): string {
  if (Array.isArray(value)) return `[${value.map(stable).join(",")}]`;
  if (value && typeof value === "object") {
    const object = value as Record<string, Json>;
    return `{${Object.keys(object)
      .filter((k) => object[k] !== undefined)
      .sort()
      .map((k) => `${JSON.stringify(k)}:${stable(object[k])}`)
      .join(",")}}`;
  }
  return JSON.stringify(value) ?? "null";
}

export function isRecords(value: Json): value is Row[] {
  if (!Array.isArray(value)) return false;
  const ids = new Set<string>();
  return value.every((item) => {
    const id = (item as Row | null)?.id;
    if (typeof id !== "string" || ids.has(id)) return false;
    ids.add(id);
    return true;
  });
}

const isMap = (value: Json): value is Record<string, Json> =>
  !!value && typeof value === "object" && !Array.isArray(value);

export function diff(prev: Json, next: Json): Op[] {
  if (isRecords(prev) && isRecords(next)) {
    const before = new Map(prev.map((r) => [r.id, r]));
    const kept = new Set(next.map((r) => r.id));
    const firstOld = next.findIndex((r) => before.has(r.id));
    const ops: Op[] = prev.filter((r) => !kept.has(r.id)).map((r) => ({ type: "delete", id: r.id }));
    const added: Op[] = [];
    next.forEach((record, index) => {
      const old = before.get(record.id);
      if (!old) added.push({ type: "insert", record, atStart: index < firstOld });
      else if (stable(old) !== stable(record)) ops.push({ type: "update", before: old, after: record });
    });
    // Prepended rows are applied last-first so they keep their order.
    return [...ops, ...added.filter((o) => o.type === "insert" && !o.atStart), ...added.filter((o) => o.type === "insert" && o.atStart).reverse()];
  }
  if (isMap(prev) && isMap(next)) {
    const keys = Array.from(new Set([...Object.keys(prev), ...Object.keys(next)])).filter(
      (k) => stable(prev[k]) !== stable(next[k])
    );
    if (!keys.length) return [];
    const pick = (o: Record<string, Json>) => Object.fromEntries(keys.map((k) => [k, o[k]]));
    return [{ type: "fields", keys, before: pick(prev), after: pick(next) }];
  }
  return stable(prev) === stable(next) ? [] : [{ type: "value", before: prev, after: next }];
}

function object(value: unknown): value is Record<string, unknown> {
  return value !== null && typeof value === "object" && !Array.isArray(value);
}

export function equalDraftValue(left: unknown, right: unknown): boolean {
  if (left === right) return true;
  if (Array.isArray(left) && Array.isArray(right)) {
    return left.length === right.length && left.every((item, index) => equalDraftValue(item, right[index]));
  }
  if (object(left) && object(right)) {
    return Object.keys(left).length === Object.keys(right).length &&
      Object.keys(left).every((key) => Object.hasOwn(right, key) && equalDraftValue(left[key], right[key]));
  }
  return false;
}

function rebase(base: unknown, local: unknown, latest: unknown): unknown {
  if (equalDraftValue(base, local)) return latest;
  if (equalDraftValue(base, latest) || equalDraftValue(local, latest)) return local;
  if (object(base) && object(local) && object(latest)) return rebaseDraftData(base, local, latest);
  return local;
}

export function rebaseDraftData(base: Record<string, unknown>, local: Record<string, unknown>, latest: Record<string, unknown>) {
  const keys = new Set([...Object.keys(base), ...Object.keys(local), ...Object.keys(latest)]);
  return Object.fromEntries([...keys].flatMap((key) => {
    const merged = rebase(base[key], local[key], latest[key]);
    return merged === undefined ? [] : [[key, merged]];
  }));
}

export function changedValue<T>(base: T, local: T, latest: T) {
  return equalDraftValue(base, local) ? latest : local;
}

export function simultaneousChange(base: unknown, local: unknown, latest: unknown) {
  return !equalDraftValue(base, local) && !equalDraftValue(base, latest) && !equalDraftValue(local, latest);
}

export function retainImageSelection(data: Record<string, unknown>, path: string, id: string): boolean {
  const keys = path.split(".");
  const last = keys.pop()!;
  let cursor: unknown = data;
  for (const key of keys) {
    if (Array.isArray(cursor) && /^\d+$/.test(key)) cursor = cursor[Number(key)];
    else if (object(cursor) && Object.hasOwn(cursor, key)) cursor = cursor[key];
    else return false;
  }
  if (!object(cursor) || !Object.hasOwn(cursor, last)) return false;
  cursor[last] = id;
  return true;
}

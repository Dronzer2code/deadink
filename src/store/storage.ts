/**
 * One small IndexedDB table. localStorage stops at about 5 MB, and a book of
 * 100,000 entries needs more. In private mode everything stays in memory.
 */
const DATABASE = "deadink";
const TABLE = "stores";

const memory = new Map<string, unknown>();
let persistent = true;
let opening: Promise<IDBDatabase | null> | undefined;

function open(): Promise<IDBDatabase | null> {
  opening ??= new Promise((resolve) => {
    const fail = () => {
      persistent = false;
      resolve(null);
    };
    try {
      const request = indexedDB.open(DATABASE, 1);
      request.onupgradeneeded = () => request.result.createObjectStore(TABLE);
      request.onsuccess = () => resolve(request.result);
      request.onerror = fail;
      request.onblocked = fail;
    } catch {
      fail();
    }
  });
  return opening;
}

/** False once saving has failed: a reload will then lose the demo. */
export const canSave = () => persistent;

async function run<T>(mode: IDBTransactionMode, job: (table: IDBObjectStore) => IDBRequest<T>): Promise<T | undefined> {
  const database = await open();
  if (!database) return undefined;
  return new Promise((resolve, reject) => {
    const transaction = database.transaction(TABLE, mode);
    const request = job(transaction.objectStore(TABLE));
    transaction.oncomplete = () => resolve(request.result);
    transaction.onerror = transaction.onabort = () => reject(transaction.error ?? new Error("Storage failed"));
  });
}

export async function load<T>(key: string): Promise<T | null> {
  if (memory.has(key)) return memory.get(key) as T;
  return ((await run("readonly", (table) => table.get(key)).catch(() => undefined)) as T | undefined) ?? null;
}

export async function save(key: string, value: unknown): Promise<void> {
  try {
    await run("readwrite", (table) => table.put(value, key));
    if (persistent) memory.delete(key);
    else memory.set(key, value);
  } catch {
    persistent = false;
    memory.set(key, value);
  }
}

export async function erase(key: string): Promise<void> {
  memory.delete(key);
  await run("readwrite", (table) => table.delete(key)).catch(() => undefined);
}

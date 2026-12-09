// Browser storage for the design preview. The owner's entries stay on this device across reloads until the backend
// owns them, and nothing here is sent anywhere. IndexedDB is used because uploaded pictures do not fit localStorage.

const DB_NAME = "riyada-preview"
const STORE = "state"

function open(): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    if (typeof indexedDB === "undefined") { reject(new Error("IndexedDB unavailable")); return }
    const request = indexedDB.open(DB_NAME, 1)
    request.onupgradeneeded = () => { request.result.createObjectStore(STORE) }
    request.onsuccess = () => resolve(request.result)
    request.onerror = () => reject(request.error ?? new Error("IndexedDB unavailable"))
    request.onblocked = () => reject(new Error("IndexedDB blocked"))
  })
}

async function withStore<T>(mode: IDBTransactionMode, run: (store: IDBObjectStore) => IDBRequest<T>): Promise<T> {
  const db = await open()
  try {
    return await new Promise<T>((resolve, reject) => {
      const request = run(db.transaction(STORE, mode).objectStore(STORE))
      request.onsuccess = () => resolve(request.result)
      request.onerror = () => reject(request.error)
    })
  } finally {
    db.close()
  }
}

/** The value stored under a key, or null when nothing is stored or the browser refuses access. */
export async function readLocal<T>(key: string): Promise<T | null> {
  try {
    return (await withStore<T | undefined>("readonly", store => store.get(key) as IDBRequest<T | undefined>)) ?? null
  } catch {
    return null
  }
}

/** Stores a value; resolves to false when the browser refuses (private mode, quota), so the caller can tell the owner. */
export async function writeLocal<T>(key: string, value: T): Promise<boolean> {
  try {
    const db = await open()
    try {
      await new Promise<void>((resolve, reject) => {
        const transaction = db.transaction(STORE, "readwrite")
        transaction.objectStore(STORE).put(value, key)
        transaction.oncomplete = () => resolve()
        transaction.onerror = () => reject(transaction.error)
        transaction.onabort = () => reject(transaction.error)
      })
      return true
    } finally {
      db.close()
    }
  } catch {
    return false
  }
}

export async function removeLocal(key: string): Promise<void> {
  try {
    await withStore("readwrite", store => store.delete(key))
  } catch {
    // Nothing to remove when the browser refuses access.
  }
}

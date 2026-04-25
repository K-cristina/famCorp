const DB_NAME = "family-asset-mvp";
let DB_VERSION = 4;

const STORE_NAMES = {
  families: "families",
  members: "members",
  goals: "goals",
  accounts: "accounts",
  assets: "assets",
  liabilities: "liabilities",
  cashflows: "cashflows",
  analysisRuns: "analysis_runs",
  analysisOutputs: "analysis_outputs",
  assistantSessions: "assistant_sessions",
  assistantMessages: "assistant_messages",
  projectionSnapshots: "projection_snapshots",
} as const;

export type StoreName = (typeof STORE_NAMES)[keyof typeof STORE_NAMES];

export { STORE_NAMES };

export interface DBAdapter {
  init(): Promise<void>;
  clearAll(): Promise<void>;
  transaction<T>(fn: () => Promise<T>): Promise<T>;
}

/**
 * 在数据库上创建所有期望的 object store（仅创建不存在的）。
 */
function ensureSchema(db: IDBDatabase): void {
  if (!db.objectStoreNames.contains(STORE_NAMES.families)) {
    db.createObjectStore(STORE_NAMES.families, { keyPath: "id" });
  }

  if (!db.objectStoreNames.contains(STORE_NAMES.members)) {
    const store = db.createObjectStore(STORE_NAMES.members, { keyPath: "id" });
    store.createIndex("familyId", "familyId", { unique: false });
  }

  if (!db.objectStoreNames.contains(STORE_NAMES.goals)) {
    const store = db.createObjectStore(STORE_NAMES.goals, { keyPath: "id" });
    store.createIndex("familyId", "familyId", { unique: false });
  }

  if (!db.objectStoreNames.contains(STORE_NAMES.accounts)) {
    const store = db.createObjectStore(STORE_NAMES.accounts, { keyPath: "id" });
    store.createIndex("familyId", "familyId", { unique: false });
  }

  if (!db.objectStoreNames.contains(STORE_NAMES.assets)) {
    const store = db.createObjectStore(STORE_NAMES.assets, { keyPath: "id" });
    store.createIndex("familyId", "familyId", { unique: false });
  }

  if (!db.objectStoreNames.contains(STORE_NAMES.liabilities)) {
    const store = db.createObjectStore(STORE_NAMES.liabilities, { keyPath: "id" });
    store.createIndex("familyId", "familyId", { unique: false });
  }

  if (!db.objectStoreNames.contains(STORE_NAMES.cashflows)) {
    const store = db.createObjectStore(STORE_NAMES.cashflows, { keyPath: "id" });
    store.createIndex("familyId", "familyId", { unique: false });
  }

  if (!db.objectStoreNames.contains(STORE_NAMES.analysisRuns)) {
    const store = db.createObjectStore(STORE_NAMES.analysisRuns, { keyPath: "id" });
    store.createIndex("familyId", "familyId", { unique: false });
  }

  if (!db.objectStoreNames.contains(STORE_NAMES.analysisOutputs)) {
    const store = db.createObjectStore(STORE_NAMES.analysisOutputs, { keyPath: "id" });
    store.createIndex("familyId", "familyId", { unique: false });
    store.createIndex("analysisRunId", "analysisRunId", { unique: false });
  }

  if (!db.objectStoreNames.contains(STORE_NAMES.assistantSessions)) {
    const store = db.createObjectStore(STORE_NAMES.assistantSessions, { keyPath: "id" });
    store.createIndex("familyId", "familyId", { unique: false });
  }

  if (!db.objectStoreNames.contains(STORE_NAMES.assistantMessages)) {
    const store = db.createObjectStore(STORE_NAMES.assistantMessages, { keyPath: "id" });
    store.createIndex("sessionId", "sessionId", { unique: false });
    store.createIndex("familyId", "familyId", { unique: false });
  }

  if (!db.objectStoreNames.contains(STORE_NAMES.projectionSnapshots)) {
    const store = db.createObjectStore(STORE_NAMES.projectionSnapshots, { keyPath: "id" });
    store.createIndex("familyId", "familyId", { unique: false });
    store.createIndex("expiresAt", "expiresAt", { unique: false });
  }
}

/**
 * 列出所有期望存在的 store 名称，用于运行时检测缺失。
 */
const REQUIRED_STORES = Object.values(STORE_NAMES);

function openIndexedDb(version: number): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    const request = window.indexedDB.open(DB_NAME, version);

    request.onupgradeneeded = () => {
      ensureSchema(request.result);
    };

    request.onsuccess = () => {
      const db = request.result;
      db.onversionchange = () => {
        db.close();
      };
      resolve(db);
    };
    request.onblocked = () =>
      reject(
        new Error("IndexedDB upgrade was blocked. Please close other tabs or reload the page."),
      );
    request.onerror = () => reject(request.error ?? new Error("Failed to open IndexedDB"));
  });
}

function promisifyRequest<T>(request: IDBRequest<T>): Promise<T> {
  return new Promise((resolve, reject) => {
    request.onsuccess = () => resolve(request.result);
    request.onerror = () => reject(request.error ?? new Error("IndexedDB request failed"));
  });
}

export class IndexedDbAdapter implements DBAdapter {
  private dbPromise: Promise<IDBDatabase> | null = null;

  async init(): Promise<void> {
    if (!this.dbPromise) {
      this.dbPromise = openIndexedDb(DB_VERSION);
    }
    const db = await this.dbPromise;

    // 运行时检测：如果打开后发现缺少 store，自动触发升级
    const missing = REQUIRED_STORES.filter((s) => !db.objectStoreNames.contains(s));
    if (missing.length > 0) {
      console.warn(`[IndexedDB] Missing stores: ${missing.join(", ")}. Triggering upgrade...`);
      db.close();
      this.dbPromise = null;
      DB_VERSION += 1;
      this.dbPromise = openIndexedDb(DB_VERSION);
      await this.dbPromise;
    }
  }

  async clearAll(): Promise<void> {
    const db = await this.getDb();
    await Promise.all(
      Object.values(STORE_NAMES).map(
        (storeName) =>
          new Promise<void>((resolve, reject) => {
            if (!db.objectStoreNames.contains(storeName)) {
              resolve();
              return;
            }
            const transaction = db.transaction(storeName, "readwrite");
            const request = transaction.objectStore(storeName).clear();
            request.onerror = () =>
              reject(request.error ?? new Error(`Failed to clear ${storeName}`));
            transaction.oncomplete = () => resolve();
            transaction.onerror = () =>
              reject(transaction.error ?? new Error(`Failed to clear ${storeName}`));
          }),
      ),
    );
  }

  async transaction<T>(fn: () => Promise<T>): Promise<T> {
    await this.init();
    return fn();
  }

  async getById<T>(storeName: StoreName, id: string): Promise<T | null> {
    const db = await this.getDb();
    if (!db.objectStoreNames.contains(storeName)) return null;
    const transaction = db.transaction(storeName, "readonly");
    const request = transaction.objectStore(storeName).get(id);
    const result = await promisifyRequest<T | undefined>(request);
    return result ?? null;
  }

  async getAll<T>(storeName: StoreName): Promise<T[]> {
    const db = await this.getDb();
    if (!db.objectStoreNames.contains(storeName)) return [];
    const transaction = db.transaction(storeName, "readonly");
    const request = transaction.objectStore(storeName).getAll();
    return promisifyRequest<T[]>(request);
  }

  async getAllByIndex<T>(
    storeName: StoreName,
    indexName: string,
    value: IDBValidKey,
  ): Promise<T[]> {
    const db = await this.getDb();
    if (!db.objectStoreNames.contains(storeName)) return [];
    const transaction = db.transaction(storeName, "readonly");
    const request = transaction.objectStore(storeName).index(indexName).getAll(value);
    return promisifyRequest<T[]>(request);
  }

  async put<T>(storeName: StoreName, value: T): Promise<T> {
    const db = await this.getDb();
    const transaction = db.transaction(storeName, "readwrite");
    const request = transaction.objectStore(storeName).put(value);
    await promisifyRequest(request);
    return value;
  }

  async delete(storeName: StoreName, id: string): Promise<void> {
    const db = await this.getDb();
    if (!db.objectStoreNames.contains(storeName)) return;
    const transaction = db.transaction(storeName, "readwrite");
    const request = transaction.objectStore(storeName).delete(id);
    await promisifyRequest(request);
  }

  private async getDb(): Promise<IDBDatabase> {
    await this.init();
    return await (this.dbPromise as Promise<IDBDatabase>);
  }
}

export const indexedDbAdapter = new IndexedDbAdapter();

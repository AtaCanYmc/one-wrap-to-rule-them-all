import { WrapProjectSchema, type WrapProject } from '../schema/wrap.schema';

export interface DraftRecord {
  id: string;
  title: string;
  updatedAt: number;
  project: WrapProject;
}

const DB_NAME = 'onewrap-drafts-db';
const STORE_NAME = 'drafts';
const MAX_DRAFTS = 10;

function openDb(): Promise<IDBDatabase | null> {
  if (typeof indexedDB === 'undefined') return Promise.resolve(null);
  return new Promise((resolve) => {
    try {
      const req = indexedDB.open(DB_NAME, 1);
      req.onupgradeneeded = () => {
        const db = req.result;
        if (!db.objectStoreNames.contains(STORE_NAME)) {
          db.createObjectStore(STORE_NAME, { keyPath: 'id' });
        }
      };
      req.onsuccess = () => resolve(req.result);
      req.onerror = () => resolve(null);
    } catch {
      resolve(null);
    }
  });
}

export async function listDrafts(): Promise<DraftRecord[]> {
  const db = await openDb();
  if (!db) return [];
  return new Promise((resolve) => {
    try {
      const tx = db.transaction(STORE_NAME, 'readonly');
      const req = tx.objectStore(STORE_NAME).getAll();
      req.onsuccess = () => {
        const rows = (req.result as DraftRecord[] | undefined) ?? [];
        const valid = rows
          .filter((r) => WrapProjectSchema.safeParse(r.project).success)
          .sort((a, b) => b.updatedAt - a.updatedAt)
          .slice(0, MAX_DRAFTS);
        resolve(valid);
      };
      req.onerror = () => resolve([]);
    } catch {
      resolve([]);
    }
  });
}

export async function saveDraft(project: WrapProject): Promise<void> {
  const db = await openDb();
  if (!db) return;
  const record: DraftRecord = {
    id: project.id,
    title: project.title,
    updatedAt: Date.now(),
    project,
  };
  await new Promise<void>((resolve) => {
    try {
      const tx = db.transaction(STORE_NAME, 'readwrite');
      tx.objectStore(STORE_NAME).put(record);
      tx.oncomplete = () => resolve();
      tx.onerror = () => resolve();
    } catch {
      resolve();
    }
  });
}

export async function deleteDraft(id: string): Promise<void> {
  const db = await openDb();
  if (!db) return;
  await new Promise<void>((resolve) => {
    try {
      const tx = db.transaction(STORE_NAME, 'readwrite');
      tx.objectStore(STORE_NAME).delete(id);
      tx.oncomplete = () => resolve();
      tx.onerror = () => resolve();
    } catch {
      resolve();
    }
  });
}

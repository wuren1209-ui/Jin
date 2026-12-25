export interface SaveData {
  id: string;
  jobId: string;
  name: string;
  baseLevel: number;
  baseExp: number;
  baseExpMax: number;
  jobLevel: number;
  jobExp: number;
  jobExpMax: number;
  statPoints: number;
  skillPoints: number;
  zeny?: number;
    refineLevel?: number;
  inventory?: Record<string, number>;
  stats: {
    baseLevel: number;
    str: number;
    agi: number;
    vit: number;
    int: number;
    dex: number;
    luk: number;
    weaponAtk: number;
    baseAspd: number;
    def: number;
    softDef: number;
  };
  updatedAt: number;
}

const DB_NAME = 'RagnarokLegacyDB';
const DB_VERSION = 1;
const STORE_NAME = 'player_save';

export class SaveManager {
  private static dbPromise: Promise<IDBDatabase> | null = null;

  private static getDB(): Promise<IDBDatabase> {
    if (!this.dbPromise) {
      this.dbPromise = new Promise((resolve, reject) => {
        const req = indexedDB.open(DB_NAME, DB_VERSION);
        req.onupgradeneeded = (e) => {
          const db = (e.target as IDBOpenDBRequest).result;
          if (!db.objectStoreNames.contains(STORE_NAME)) {
            db.createObjectStore(STORE_NAME, { keyPath: 'id' });
          }
        };
        req.onsuccess = () => resolve(req.result);
        req.onerror = () => reject(req.error);
      });
    }
    return this.dbPromise;
  }

  static async save(data: SaveData): Promise<void> {
    try {
      const db = await this.getDB();
      await new Promise<void>((resolve, reject) => {
        const tx = db.transaction(STORE_NAME, 'readwrite');
        tx.objectStore(STORE_NAME).put({ ...data, updatedAt: Date.now() });
        tx.oncomplete = () => resolve();
        tx.onerror = () => reject(tx.error);
      });
    } catch (err) {
      console.warn('存檔失敗:', err);
    }
  }

  static async load(id = 'main_char'): Promise<SaveData | null> {
    try {
      const db = await this.getDB();
      return await new Promise<SaveData | null>((resolve, reject) => {
        const tx = db.transaction(STORE_NAME, 'readonly');
        const req = tx.objectStore(STORE_NAME).get(id);
        req.onsuccess = () => resolve(req.result || null);
        req.onerror = () => reject(req.error);
      });
    } catch {
      return null;
    }
  }
}

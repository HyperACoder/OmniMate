export type Category =
  | "Pathology"
  | "Blood tests"
  | "Imaging"
  | "Treatment records"
  | "Discharge summaries"
  | "Other";
export type StoredDocument = {
  id: string;
  name: string;
  category: Category;
  uploadedAt: string;
  status: string;
  mime: string;
  size: number;
  pages?: { page: number; text: string }[];
  summary?: string;
  file?: Blob;
};
export type CareItem = {
  id: string;
  title: string;
  type: string;
  date: string;
  time?: string;
  location?: string;
  notes?: string;
  dose?: string;
  schedule?: string;
};
export type JournalEntry = {
  id: string;
  date: string;
  mood: string;
  symptoms: string;
  note: string;
  sleep: string;
  energy: string;
};
export type ChatMessage = {
  id: string;
  role: "user" | "assistant";
  text: string;
  at: string;
};
type TableName = "documents" | "timeline" | "journal" | "messages" | "settings";
const DB = "omnim8-local-v1";
function openDB(): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    const req = indexedDB.open(DB, 1);
    req.onupgradeneeded = () => {
      const d = req.result;
      for (const s of [
        "documents",
        "timeline",
        "journal",
        "messages",
        "settings",
      ])
        if (!d.objectStoreNames.contains(s))
          d.createObjectStore(s, { keyPath: "id" });
    };
    req.onsuccess = () => resolve(req.result);
    req.onerror = () => reject(req.error);
  });
}
export async function all<T>(table: TableName): Promise<T[]> {
  const d = await openDB();
  return new Promise((res, rej) => {
    const r = d.transaction(table, "readonly").objectStore(table).getAll();
    r.onsuccess = () => res(r.result as T[]);
    r.onerror = () => rej(r.error);
  });
}
export async function put<T extends { id: string }>(
  table: TableName,
  value: T
): Promise<void> {
  const d = await openDB();
  return new Promise((res, rej) => {
    const r = d.transaction(table, "readwrite").objectStore(table).put(value);
    r.onsuccess = () => res();
    r.onerror = () => rej(r.error);
  });
}
export async function remove(table: TableName, id: string): Promise<void> {
  const d = await openDB();
  return new Promise((res, rej) => {
    const r = d.transaction(table, "readwrite").objectStore(table).delete(id);
    r.onsuccess = () => res();
    r.onerror = () => rej(r.error);
  });
}
export async function getSetting<T>(id: string): Promise<T | undefined> {
  const d = await openDB();
  return new Promise((res, rej) => {
    const r = d
      .transaction("settings", "readonly")
      .objectStore("settings")
      .get(id);
    r.onsuccess = () => res(r.result?.value as T);
    r.onerror = () => rej(r.error);
  });
}
export async function setSetting<T>(id: string, value: T) {
  return put("settings", { id, value });
}
export async function clearAll() {
  const d = await openDB();
  await Promise.all(
    ["documents", "timeline", "journal", "messages", "settings"].map(
      table =>
        new Promise<void>((res, rej) => {
          const r = d
            .transaction(table, "readwrite")
            .objectStore(table)
            .clear();
          r.onsuccess = () => res();
          r.onerror = () => rej(r.error);
        })
    )
  );
}

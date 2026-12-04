import {
  ANALYSIS_VERSION,
  type AudioAnalysis,
  type LibraryTrack,
  type StoredTrack,
} from "./model";
import { decodeFile } from "./pcm";

let database: Promise<IDBDatabase> | undefined;
function openCache() {
  if (database) return database;
  database = new Promise<IDBDatabase>((resolve, reject) => {
    const request = indexedDB.open("character-studio-audio", 2);
    request.onupgradeneeded = () => {
      const db = request.result;
      if (!db.objectStoreNames.contains("tracks"))
        db.createObjectStore("tracks", { keyPath: "key" }).createIndex(
          "used",
          "used",
        );
      if (!db.objectStoreNames.contains("library"))
        db.createObjectStore("library");
    };
    request.onsuccess = () => resolve(request.result);
    request.onerror = () => reject(request.error);
  });
  return database;
}
export async function cachedTrack(
  hash: string,
): Promise<StoredTrack | undefined> {
  try {
    const db = await openCache();
    return await new Promise((resolve, reject) => {
      const r = db
        .transaction("tracks")
        .objectStore("tracks")
        .get(ANALYSIS_VERSION + ":" + hash);
      r.onsuccess = () => resolve(r.result);
      r.onerror = () => reject(r.error);
    });
  } catch {
    return undefined;
  }
}
async function remember(track: StoredTrack) {
  try {
    const db = await openCache();
    await new Promise<void>((resolve, reject) => {
      const tx = db.transaction("tracks", "readwrite");
      const store = tx.objectStore("tracks");
      store.put(track);
      let count = 0;
      const cursor = store.index("used").openKeyCursor(null, "prev");
      cursor.onsuccess = () => {
        const item = cursor.result;
        if (item) {
          if (++count > 4) store.delete(item.primaryKey);
          item.continue();
        }
      };
      tx.oncomplete = () => resolve();
      tx.onerror = () => reject(tx.error);
      tx.onabort = () => reject(tx.error);
    });
  } catch {
    /* Private browsing and exhausted storage still permit this edit in memory. */
  }
}
function runAnalysis(wav: Blob, signal: AbortSignal): Promise<AudioAnalysis> {
  signal.throwIfAborted();
  return new Promise((resolve, reject) => {
    const worker = new Worker(
      new URL("./analysis.worker.ts", import.meta.url),
      { type: "module" },
    );
    const stop = () => {
      worker.terminate();
      signal.removeEventListener("abort", cancel);
    };
    const cancel = () => {
      stop();
      reject(new DOMException("Cancelled", "AbortError"));
    };
    signal.addEventListener("abort", cancel, { once: true });
    worker.onmessage = ({ data }) => {
      stop();
      if (data.error) reject(new Error(data.error));
      else resolve(data.result);
    };
    worker.onerror = () => {
      stop();
      reject(
        new Error(
          "Audio analysis could not finish. Reopen the track to retry.",
        ),
      );
    };
    worker.postMessage(wav);
  });
}
export async function loadTrack(
  file: File,
  signal: AbortSignal,
  expectedHash?: string,
): Promise<StoredTrack> {
  signal.throwIfAborted();
  const rawHash = await crypto.subtle.digest(
    "SHA-256",
    await file.arrayBuffer(),
  );
  const hash = Array.from(new Uint8Array(rawHash), (x) =>
    x.toString(16).padStart(2, "0"),
  ).join("");
  signal.throwIfAborted();
  if (expectedHash && hash !== expectedHash) {
    throw new Error("This file differs from the saved soundtrack. Choose the original file to relink it.");
  }
  const cached = await cachedTrack(hash);
  signal.throwIfAborted();
  if (cached) return cached;
  return analyseTrack(await decodeFile(file, signal), hash, signal);
}

async function analyseTrack(wav: Blob, hash: string, signal: AbortSignal): Promise<StoredTrack> {
  const analysis = await runAnalysis(wav, signal);
  const track = {
    ...analysis,
    wav,
    hash,
    key: ANALYSIS_VERSION + ":" + hash,
    used: Date.now(),
  };
  void remember(track);
  return track;
}

// Variations identify the original WAV by its file hash. Both shipped
// encodings contain the same PCM samples and share its analysis cache.
export const demoHash = "80297ab50d8ff7a413fed739fd43532b7e79730944326e018ea1c8cbd67bcae2";
export async function loadDemoTrack(signal: AbortSignal): Promise<StoredTrack> {
  const cached = await cachedTrack(demoHash);
  signal.throwIfAborted();
  if (cached) return cached;
  async function fetchAudio(extension: "flac" | "wav") {
    const name = "tidal-drift." + extension;
    const response = await fetch("/audio/" + name, { signal });
    if (!response.ok) throw new Error("The example track is unavailable. Import a local audio file.");
    return new File([await response.blob()], name, { type: "audio/" + extension });
  }
  let wav: Blob;
  try {
    wav = await decodeFile(await fetchAudio("flac"), signal);
  } catch {
    signal.throwIfAborted();
    return loadTrack(await fetchAudio("wav"), signal, demoHash);
  }
  return analyseTrack(wav, demoHash, signal);
}
export const isAudio = (name: string) =>
  /\.(mp3|flac|wav|wave|m4a|ogg|opus|aiff?|aac)$/i.test(name);
export interface DirectoryEntry {
  kind: "directory";
  name: string;
  values(): AsyncIterable<
    DirectoryEntry | { kind: "file"; name: string; getFile(): Promise<File> }
  >;
  queryPermission?(descriptor: { mode: "read" }): Promise<PermissionState>;
  requestPermission?(descriptor: { mode: "read" }): Promise<PermissionState>;
}
export async function rememberFolder(handle: DirectoryEntry | null) {
  try {
    const db = await openCache();
    const tx = db.transaction("library", "readwrite");
    if (handle) tx.objectStore("library").put(handle, "root");
    else tx.objectStore("library").delete("root");
  } catch {
    /* Some browsers permit selecting directories without persisting handles. */
  }
}
export async function lastFolder(): Promise<DirectoryEntry | null> {
  try {
    const db = await openCache();
    return await new Promise((resolve, reject) => {
      const request = db
        .transaction("library")
        .objectStore("library")
        .get("root");
      request.onsuccess = () => resolve(request.result || null);
      request.onerror = () => reject(request.error);
    });
  } catch {
    return null;
  }
}
export type PickerWindow = Window & {
  showDirectoryPicker?: (opts: { mode: "read" }) => Promise<DirectoryEntry>;
};
export async function scanFolder(handle: DirectoryEntry) {
  const items: LibraryTrack[] = [];
  async function visit(dir: DirectoryEntry, path: string) {
    for await (const entry of dir.values()) {
      const id = path + entry.name;
      if (entry.kind === "directory") await visit(entry, id + "/");
      else if (isAudio(entry.name))
        items.push({ id, name: entry.name, file: () => entry.getFile() });
    }
  }
  await visit(handle, handle.name + "/");
  return items.sort((a, b) => a.id.localeCompare(b.id));
}
export const localFiles = (files: File[]) =>
  files
    .filter((f) => isAudio(f.name))
    .map((f) => ({
      id: f.webkitRelativePath || f.name,
      name: f.name,
      file: async () => f,
    }))
    .sort((a, b) => a.id.localeCompare(b.id));

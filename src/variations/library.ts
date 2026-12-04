import type { AudioSnapshot } from "../audio/model";
import { normalizeInkScore } from "../art/inkScore";
import {
  openProjectDatabase,
  readStored,
  restoreInks,
  type Project,
  type Variation,
} from "../project";

type Composition = Pick<
  Project,
  | "aspect"
  | "artworkFrame"
  | "includeCode"
  | "codeMode"
  | "codeHighlight"
  | "codeScrollHighlight"
  | "codeBand"
  | "codeFontSize"
  | "split"
  | "showStatus"
  | "duration"
  | "fps"
>;
export interface SavedVariation extends Variation {
  projectTitle?: string;
  presetTitle?: boolean;
  composition?: Partial<Composition>;
  audio?: AudioSnapshot;
  position?: number;
  preview?: { audio: number; values: Record<string, number> };
}

export const libraryReadError =
  "This browser could not open your saved library. Check that site storage is available, then reload.";

export function storageError(error: unknown) {
  return error instanceof DOMException && error.name === "QuotaExceededError"
    ? "This browser’s storage is full. Free some space and try again."
    : "The change could not be saved. Check that this site can store data, then try again.";
}

function collection(value: unknown): SavedVariation[] {
  if (value === undefined) return [];
  if (!Array.isArray(value)) throw new Error(libraryReadError);
  return value.map((item: SavedVariation) => {
    if (!item?.edit) throw new Error(libraryReadError);
    const edit = restoreInks(item.scene, item.edit);
    return { ...item, edit: edit.inkScore === undefined ? edit : { ...edit, inkScore: normalizeInkScore(edit.inkScore) } };
  });
}

export async function readVariations() {
  return collection(await readStored("variations"));
}

export type LibraryChange = { add: SavedVariation[] } | { remove: string };

// A single read/write transaction also serializes changes made in other tabs.
export async function changeLibrary(change: LibraryChange) {
  const db = await openProjectDatabase();
  return new Promise<{ items: SavedVariation[]; count: number }>(
    (resolve, reject) => {
      const tx = db.transaction("library", "readwrite");
      const store = tx.objectStore("library");
      const request = store.get("variations");
      let items: SavedVariation[] = [];
      let count = 0;
      let failure: unknown;
      request.onsuccess = () => {
        try {
          const existing = collection(request.result);
          if ("add" in change) {
            const ids = new Set(existing.map((item) => item.key));
            items = [...existing];
            for (const item of change.add) {
              if (ids.has(item.key)) continue;
              items.push(item);
              ids.add(item.key);
              count++;
            }
          } else {
            items = existing.filter((item) => item.key !== change.remove);
            count = existing.length - items.length;
          }
          if (count) store.put(items, "variations");
        } catch (error) {
          failure = error;
          tx.abort();
        }
      };
      tx.oncomplete = () => resolve({ items, count });
      tx.onabort = () => reject(failure ?? tx.error);
    },
  );
}

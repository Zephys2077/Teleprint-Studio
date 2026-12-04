import { useEffect, useRef, useState } from "react";
import {
  changeLibrary,
  libraryReadError,
  readVariations,
  storageError,
  type LibraryChange,
  type SavedVariation,
} from "./library";

export function useVariationLibrary(
  initial: SavedVariation[],
  initialError: string,
) {
  const [items, setItems] = useState(initial);
  const [error, setError] = useState(initialError);
  const channel = useRef<BroadcastChannel | null>(null);
  useEffect(() => {
    let active = true;
    const refresh = async () => {
      try {
        const saved = await readVariations();
        if (active) {
          setItems(saved);
          setError("");
        }
      } catch {
        if (active) setError(libraryReadError);
      }
    };
    try {
      channel.current = new BroadcastChannel("glyph-studio/variations");
      channel.current.onmessage = refresh;
    } catch {
      // Returning to the tab still refreshes its library in restricted contexts.
    }
    window.addEventListener("focus", refresh);
    return () => {
      active = false;
      channel.current?.close();
      channel.current = null;
      window.removeEventListener("focus", refresh);
    };
  }, []);
  async function update(change: LibraryChange) {
    let result;
    try {
      result = await changeLibrary(change);
    } catch (cause) {
      throw new Error(storageError(cause));
    }
    setItems(result.items);
    setError("");
    channel.current?.postMessage("changed");
    return result.count;
  }
  return { items, error, update };
}

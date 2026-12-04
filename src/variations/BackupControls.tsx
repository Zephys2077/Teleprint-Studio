import { useRef, useState } from "react";
import { Icon } from "../Icons";
import { downloadBackup, readBackup } from "./backup";
import { readVariations, type SavedVariation } from "./library";
import "./library.css";

export function BackupControls({
  count,
  error,
  onImport,
}: {
  count: number;
  error: string;
  onImport: (items: SavedVariation[]) => Promise<number>;
}) {
  const input = useRef<HTMLInputElement>(null);
  const [busy, setBusy] = useState("");
  const [status, setStatus] = useState("");
  const [problem, setProblem] = useState("");
  async function action(message: string, work: () => Promise<string>) {
    setBusy(message);
    setStatus("");
    setProblem("");
    try {
      setStatus(await work());
    } catch (cause) {
      setProblem(
        cause instanceof Error
          ? cause.message
          : "The backup operation could not finish.",
      );
    } finally {
      setBusy("");
    }
  }
  function importFile(file: File) {
    void action("Reading backup…", async () => {
      const items = await readBackup(file);
      const added = await onImport(items);
      const skipped = items.length - added;
      if (!items.length) return "This backup contains no variations.";
      if (!added) return skipped === 1 ? "This variation is already in your library." : "All " + skipped + " variations are already in your library.";
      return (
        "Imported " +
        added +
        (added === 1 ? " variation." : " variations.") +
        (skipped
          ? " " +
            skipped +
            (skipped === 1 ? " was" : " were") +
            " already in your library."
          : "")
      );
    });
  }
  return (
    <div className="variation-storage">
      <div className="variation-storage-copy">
        <h2>On this device</h2>
        <p>
          Variations live in this browser. Export a backup before clearing site data
          or moving devices. It includes your edits, film cuts, images and audio cues.
          Keep the original audio files to reconnect them.
        </p>
      </div>
      <div className="variation-storage-actions">
        <button
          type="button"
          className="outline"
          disabled={Boolean(busy) || count === 0}
          onClick={() =>
            void action("Preparing backup…", async () => {
              downloadBackup(await readVariations());
              return "Backup download started.";
            })
          }
        >
          <Icon name="export" size={15} /> Export backup
        </button>
        <button
          type="button"
          className="outline"
          disabled={Boolean(busy)}
          onClick={() => input.current?.click()}
        >
          <Icon name="folder" size={15} /> Import backup
        </button>
        <input
          ref={input}
          type="file"
          hidden
          accept=".json,application/json"
          aria-label="Import variation backup"
          onChange={(event) => {
            const file = event.currentTarget.files?.[0];
            event.currentTarget.value = "";
            if (file) importFile(file);
          }}
        />
      </div>
      {(problem || error) && (
        <p className="variation-feedback error" role="alert">
          {problem || error}
        </p>
      )}
      <span className="variation-feedback" role="status">
        {busy || status}
      </span>
    </div>
  );
}

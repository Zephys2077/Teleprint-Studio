import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import {
  ANALYSIS_HZ,
  clamp,
  features,
  initialSettings,
  readSettings,
  routeOf,
  sampleCurve,
  silence,
  smoothedRoute,
  sourceAt,
} from "./model";
import type {
  AudioRoute,
  AudioSettings,
  AudioSnapshot,
  Feature,
  FeatureValues,
  LibraryTrack,
  SceneControl,
  StoredTrack,
  TrackReference,
} from "./model";
import {
  cachedTrack,
  lastFolder,
  loadDemoTrack,
  loadTrack,
  localFiles,
  rememberFolder,
  scanFolder,
  type DirectoryEntry,
  type PickerWindow,
} from "./library";
import { toAudioBuffer } from "./pcm";
import { StudioTransport } from "./transport";

const storageKey = "glyph-studio.audio.v1";
function readSnapshot(): AudioSnapshot | null {
  try {
    const saved = JSON.parse(localStorage.getItem(storageKey) || "null");
    return saved && typeof saved === "object" && !Array.isArray(saved) ? saved : null;
  } catch {
    return null;
  }
}
function readMarkers(value: unknown): number[] {
  return Array.isArray(value) ? value.filter(Number.isFinite) : [];
}
function readTrackReference(track?: TrackReference | null): TrackReference | null {
  return track && typeof track.id === "string" && typeof track.name === "string" &&
    typeof track.hash === "string" && /^[a-f0-9]{64}$/i.test(track.hash) ? track : null;
}
const demoTrack = {
  id: "example/tidal-drift.wav",
  name: "Tidal drift.wav",
};
interface Loaded {
  ref: TrackReference;
  record: StoredTrack;
  buffer: AudioBuffer;
}
const errorText = (error: unknown) =>
  error instanceof Error ? error.message : "Unable to open the audio file.";
const sceneFeatures: Record<string, Feature> = {
  aurora: "mid",
  koi: "mid",
  rose: "onset",
  moth: "treble",
};
export function useStudioAudio(
  duration = 20,
  initialTime = 0,
  presetId = "jellyfish",
  editorOpen = true,
) {
  const [editorVisited, setEditorVisited] = useState(editorOpen);
  useEffect(() => { if (editorOpen) setEditorVisited(true); }, [editorOpen]);
  const [saved] = useState(readSnapshot);
  const [clock] = useState(() => new StudioTransport(duration, initialTime));
  const [timing, setSettingsState] = useState<AudioSettings>(() =>
    readSettings(saved?.settings),
  );
  const initialRoutes =
    saved?.routes ??
    (saved ? { [presetId]: routeOf(readSettings(saved.settings)) } : {});
  const [routes, setRoutes] =
    useState<Record<string, AudioRoute>>(initialRoutes);
  const settings = useMemo(
    () =>
      readSettings({
        ...timing,
        ...routeOf(initialSettings),
        ...routes[presetId],
      }),
    [timing, routes, presetId],
  );
  const presetRef = useRef(presetId);
  presetRef.current = presetId;
  const [markers, setMarkers] = useState<number[]>(() =>
    readMarkers(saved?.markers),
  );
  const [reference, setReference] = useState<TrackReference | null>(
    () => readTrackReference(saved?.track),
  );
  const [loaded, setLoaded] = useState<Loaded | null>(null);
  const [tracks, setTracks] = useState<LibraryTrack[]>([]);
  const [folderName, setFolderName] = useState("");
  const [busy, setBusy] = useState("");
  const [error, setError] = useState("");
  const [playing, setPlaying] = useState(false);
  const [muted, setMutedState] = useState(true);
  const [loopPreview, setLoopPreviewState] = useState(true);
  const [, setTick] = useState(0);
  const directory = useRef<DirectoryEntry | null>(null);
  const pending = useRef<AbortController | null>(null);
  const folderEpoch = useRef(0);
  const [hydrated, setHydrated] = useState(false);
  const loadedRef = useRef(loaded);
  loadedRef.current = loaded;
  const referenceRef = useRef(reference);
  referenceRef.current = reference;
  const folderInput = useRef<HTMLInputElement>(null);
  const fileInput = useRef<HTMLInputElement>(null);

  const newTask = useCallback(() => {
    pending.current?.abort();
    const ctl = new AbortController();
    pending.current = ctl;
    setError("");
    return ctl;
  }, []);
  const commit = useCallback(
    async (
      record: StoredTrack,
      ref: TrackReference,
      ctl: AbortController,
      keep: boolean,
    ) => {
      const buffer = await toAudioBuffer(record.wav);
      ctl.signal.throwIfAborted();
      setLoaded({ ref, record, buffer });
      setReference(ref);
      setSettingsState((s) => {
        const last = keep ? s.trimEnd : record.duration;
        const trimStart = keep
          ? clamp(s.trimStart, 0, Math.max(0, record.duration - 0.01))
          : 0;
        return {
          ...s,
          trimStart,
          trimEnd: clamp(
            last || record.duration,
            Math.min(trimStart + 0.01, record.duration),
            record.duration,
          ),
        };
      });
    },
    [],
  );
  const select = useCallback(
    async (entry: LibraryTrack | typeof demoTrack, keep = false, expectedHash?: string) => {
      const ctl = newTask();
      setBusy("Analyzing " + entry.name);
      try {
        const record = "file" in entry
          ? await loadTrack(await entry.file(), ctl.signal, expectedHash)
          : await loadDemoTrack(ctl.signal);
        await commit(
          record,
          { id: entry.id, name: entry.name, hash: record.hash },
          ctl,
          keep || record.hash === referenceRef.current?.hash,
        );
      } catch (e) {
        if (!ctl.signal.aborted) setError(errorText(e));
      } finally {
        if (!ctl.signal.aborted) setBusy("");
      }
    },
    [commit, newTask],
  );
  const loadDemo = useCallback(() => select(demoTrack), [select]);
  const restore = useCallback(
    async (snapshot: AudioSnapshot) => {
      const ctl = newTask();
      setBusy("");
      const ref = readTrackReference(snapshot.track);
      setSettingsState(readSettings(snapshot.settings));
      setRoutes(
        snapshot.routes || {
          [presetRef.current]: routeOf(readSettings(snapshot.settings)),
        },
      );
      setMarkers(readMarkers(snapshot.markers));
      setReference(ref);
      if (!ref) {
        setLoaded(null);
        return;
      }
      if (loadedRef.current?.ref.hash === ref.hash) return;
      setLoaded(null);
      setBusy("Restoring audio");
      try {
        const record = await cachedTrack(ref.hash);
        ctl.signal.throwIfAborted();
        if (record) await commit(record, ref, ctl, true);
        else if (ref.id === demoTrack.id) await select(demoTrack, true);
        else setError("Relink " + ref.name + " to restore this soundtrack.");
      } catch (e) {
        if (!ctl.signal.aborted) setError(errorText(e));
      } finally {
        if (!ctl.signal.aborted) setBusy("");
      }
    },
    [newTask, commit, select],
  );
  useEffect(() => {
    if (!editorVisited) return;
    let alive = true;
    const epoch = folderEpoch.current;
    void (async () => {
      const handle = await lastFolder();
      if (!alive || epoch !== folderEpoch.current || !handle) return;
      directory.current = handle;
      setFolderName(handle.name);
      if ((await handle.queryPermission?.({ mode: "read" })) === "granted") {
        const files = await scanFolder(handle);
        if (alive && epoch === folderEpoch.current) setTracks(files);
      }
    })().catch(() => {});
    // A variation opened directly from the gallery may already be restoring its soundtrack.
    const initial = pending.current ? Promise.resolve() : saved ? restore(saved) : loadDemo();
    void initial.finally(() => {
      if (alive) setHydrated(true);
    });
    return () => {
      alive = false;
      pending.current?.abort();
      ++folderEpoch.current;
      clock.dispose();
    };
  }, [clock, saved, restore, loadDemo, editorVisited]);
  const snapshot = useCallback(
    (): AudioSnapshot => ({
      settings: { ...settings },
      markers: [...markers],
      track: reference,
      routes: { ...routes },
    }),
    [settings, markers, reference, routes],
  );
  useEffect(() => {
    if (!hydrated || busy) return;
    try {
      localStorage.setItem(storageKey, JSON.stringify(snapshot()));
    } catch {
      /* Restricted storage. */
    }
  }, [snapshot, busy, hydrated]);
  useEffect(() => {
    clock.configure(loaded?.buffer || null, settings);
  }, [
    clock,
    loaded,
    settings.trimStart,
    settings.trimEnd,
    settings.offset,
    settings.loop,
  ]);
  useEffect(() => {
    clock.resize(duration);
  }, [clock, duration]);

  const pause = useCallback(() => {
    clock.pause();
    setPlaying(false);
    setTick((x) => x + 1);
  }, [clock]);
  const play = useCallback(async (until: number | null = null, loopFrom: number | null = null) => {
    clock.endRange();
    clock.rangeEnd = until;
    clock.loopStart = loopFrom;
    try {
      await clock.play();
      setPlaying(clock.running);
    } catch (e) {
      setError(errorText(e));
    }
  }, [clock]);
  const seek = useCallback(
    (time: number) => {
      clock.endRange();
      clock.seek(time);
      setTick((x) => x + 1);
    },
    [clock],
  );
  const currentTime = useCallback(() => clock.time(), [clock]);
  const suspendPlayback = useCallback(() => {
    const time = clock.time();
    const { running, rangeEnd, loopStart } = clock;
    pause();
    return () => {
      pause();
      const end = Math.min(rangeEnd ?? clock.duration, clock.duration);
      const validLoop = loopStart !== null && loopStart < end;
      const position = validLoop && time >= end ? loopStart : Math.min(time, end);
      seek(position);
      if (running && position < end)
        void play(rangeEnd === null ? null : end, validLoop ? loopStart : null);
    };
  }, [clock, pause, play, seek]);
  const previewRange = useCallback((start: number, end: number, still?: number) => {
    pause();
    if (still !== undefined) {
      seek(still);
      return;
    }
    seek(start);
    void play(end);
  }, [pause, play, seek]);
  const loopRange = useCallback((start: number, end: number) => {
    const from = clamp(start, 0, clock.duration);
    const to = Math.max(from, end);
    if (to <= from) return;
    pause();
    seek(from);
    void play(to, from);
  }, [clock, pause, play, seek]);
  const setMuted = useCallback(
    async (value: boolean) => {
      setMutedState(value);
      try {
        await clock.mute(value);
      } catch (e) {
        setMutedState(true);
        void clock.mute(true);
        setError(errorText(e));
      }
    },
    [clock],
  );
  const setLoopPreview = useCallback(
    (value: boolean) => {
      clock.repeat = value;
      setLoopPreviewState(value);
    },
    [clock],
  );
  useEffect(() => {
    if (!playing) return;
    let frame = 0;
    const tick = () => {
      if (!clock.running) return;
      const t = clock.rawTime();
      if (clock.loopStart !== null) {
        frame = requestAnimationFrame(tick);
        return;
      }
      if (clock.rangeEnd !== null && t >= clock.rangeEnd) {
        const end = clock.rangeEnd;
        pause();
        seek(end);
        return;
      }
      if (t >= clock.duration) {
        if (clock.repeat) clock.seek(t % clock.duration);
        else {
          pause();
          return;
        }
      }
      frame = requestAnimationFrame(tick);
    };
    frame = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(frame);
  }, [playing, clock, pause, seek]);

  const importFiles = useCallback(
    async (files: File[], folder = false, relinkFile = false) => {
      const library = localFiles(files);
      if (!library.length) {
        setError("Choose a folder or files containing audio.");
        return;
      }
      if (folder) {
        ++folderEpoch.current;
        directory.current = null;
        setFolderName(library[0].id.split("/")[0]);
        void rememberFolder(null);
      }
      setTracks((prev) =>
        folder
          ? library
          : Array.from(
              new Map([...prev, ...library].map((e) => [e.id, e])).values(),
            ),
      );
      const old = referenceRef.current;
      const sameName = old ? library.filter(track => track.name === old.name) : [];
      const relink = old && (library.find(track => track.id === old.id) ??
        (sameName.length === 1 ? sameName[0] : undefined));
      await select(
        relink || library[0],
        !!relink || relinkFile || (!!old && !loadedRef.current),
        relinkFile ? old?.hash : undefined,
      );
    },
    [select],
  );
  const rescan = useCallback(
    async (handle: DirectoryEntry, refreshing = false) => {
      const turn = ++folderEpoch.current;
      try {
        const library = await scanFolder(handle);
        if (folderEpoch.current !== turn) return;
        directory.current = handle;
        setTracks(library);
        setFolderName(handle.name);
        void rememberFolder(handle);
        if (!library.length) {
          setError("This folder contains no supported audio files.");
          return;
        }
        const old = referenceRef.current;
        const match = old && library.find((item) => item.id === old.id);
        if (refreshing && old && !match) {
          setError(
            "The source moved. Relink " + old.name + " to refresh this track.",
          );
          return;
        }
        await select(match || library[0], !!match);
      } catch (e) {
        if (folderEpoch.current === turn) setError(errorText(e));
      }
    },
    [select],
  );
  const openFolder = useCallback(async () => {
    const picker = (window as PickerWindow).showDirectoryPicker;
    if (!picker) {
      folderInput.current?.click();
      return;
    }
    try {
      const handle = await picker.call(window, { mode: "read" });
      await rescan(handle);
    } catch (e) {
      if (e instanceof DOMException && e.name === "AbortError") return;
      folderInput.current?.click();
    }
  }, [rescan]);
  const refresh = useCallback(async () => {
    const handle = directory.current;
    if (!handle) {
      await openFolder();
      return;
    }
    try {
      if (
        handle.requestPermission &&
        (await handle.requestPermission({ mode: "read" })) !== "granted"
      ) {
        setError("Choose the folder again to resume reading its tracks.");
        return;
      }
      await rescan(handle, true);
    } catch (e) {
      setError(errorText(e));
    }
  }, [rescan, openFolder]);
  const selectTrack = useCallback(
    (id: string) => {
      const item = tracks.find((t) => t.id === id);
      if (item) return select(item);
      if (id === demoTrack.id) return select(demoTrack);
    },
    [tracks, select],
  );
  const clear = useCallback(() => {
    pending.current?.abort();
    setLoaded(null);
    setReference(null);
    setBusy("");
    setError("");
    setSettingsState((s) => ({ ...s, trimStart: 0, trimEnd: 0 }));
  }, []);
  const setSettings = useCallback((delta: Partial<AudioSettings>) => {
    const scene = presetRef.current;
    setRoutes((items) => ({
      ...items,
      [scene]: routeOf(
        readSettings({
          ...routeOf(initialSettings),
          ...items[scene],
          ...delta,
        }),
      ),
    }));
    setSettingsState((s) => {
      const next = readSettings({ ...s, ...delta });
      const d = loadedRef.current?.record.duration;
      if (d) {
        next.trimStart = clamp(next.trimStart, 0, Math.max(0, d - 0.01));
        next.trimEnd = clamp(
          next.trimEnd || d,
          Math.min(d, next.trimStart + 0.01),
          d,
        );
      }
      return next;
    });
  }, []);
  const addMarker = useCallback(
    (t = clock.time()) => {
      const point = Number(clamp(t, 0, clock.duration).toFixed(3));
      setMarkers((m) =>
        m.some((v) => Math.abs(point - v) < 0.015)
          ? m
          : [...m, point].sort((a, b) => a - b),
      );
    },
    [clock],
  );
  const removeMarker = useCallback(
    (t: number) => setMarkers((m) => m.filter((v) => v !== t)),
    [],
  );

  const record = loaded?.record;
  const resolvedFeature =
    settings.feature === "auto"
      ? sceneFeatures[presetId] || "bass"
      : settings.feature;
  const route = useMemo(
    () => smoothedRoute(record?.curves[resolvedFeature], settings),
    [
      record,
      resolvedFeature,
      settings.attack,
      settings.release,
      settings.threshold,
      settings.sensitivity,
    ],
  );
  const featuresAt = useCallback(
    (t: number): FeatureValues => {
      const time = record ? sourceAt(t, settings, record.duration) : null;
      if (!record || time === null) return { ...silence };
      return Object.fromEntries(
        features.map((k) => [
          k,
          sampleCurve(record.curves[k], time * ANALYSIS_HZ),
        ]),
      ) as FeatureValues;
    },
    [record, settings],
  );
  const envelope = useCallback(
    (t: number) => {
      if (!settings.enabled) return 0;
      const time = record ? sourceAt(t, settings, record.duration) : null;
      let level = time === null ? 0 : sampleCurve(route, time * ANALYSIS_HZ);
      if (resolvedFeature === "onset")
        for (const m of markers) {
          const s = t - m;
          if (s >= 0 && s < 2)
            level = Math.max(
              level,
              Math.exp(-s / Math.max(0.015, settings.release)),
            );
        }
      return level;
    },
    [record, settings, markers, route, resolvedFeature],
  );
  const reactiveValue = useCallback(
    (t: number) =>
      settings.target
        ? 0
        : envelope(t) * settings.depth * (settings.invert ? -1 : 1),
    [settings, envelope],
  );
  const modulateValues = useCallback(
    (values: Record<string, number>, controls: SceneControl[], t: number) => {
      if (!settings.target || !controls.length || !settings.enabled)
        return values;
      const control = controls.find((c) => c.key === settings.target);
      if (!control) return values;
      const base = values[control.key];
      if (!Number.isFinite(base)) return values;
      const delta =
        envelope(t) *
        settings.depth *
        (control.max - control.min) *
        (settings.invert ? -1 : 1);
      return delta
        ? {
            ...values,
            [control.key]: clamp(base + delta, control.min, control.max),
          }
        : values;
    },
    [settings, envelope],
  );
  const waveAt = useCallback(
    (t: number) => {
      if (!record) return 0;
      const time = sourceAt(t, settings, record.duration);
      return time === null
        ? 0
        : sampleCurve(
            record.waveform,
            (time / record.duration) * (record.waveform.length - 1),
          );
    },
    [record, settings],
  );

  return {
    settings,
    setSettings,
    markers,
    addMarker,
    removeMarker,
    playing,
    muted,
    setMuted,
    play,
    pause,
    seek,
    currentTime,
    suspendPlayback,
    previewRange,
    loopRange,
    loopingRange: clock.loopStart !== null && playing,
    loopPreview,
    setLoopPreview,
    tracks,
    folderName,
    selectTrack,
    importFiles,
    openFolder,
    refresh,
    loadDemo,
    clear,
    folderInput,
    fileInput,
    busy,
    error,
    featuresAt,
    resolvedFeature,
    reactiveValue,
    modulateValues,
    waveAt,
    waveform: record?.waveform || [],
    selectedName: reference?.name || null,
    selectedId: reference?.id || "",
    wav: record?.wav || null,
    trackDuration: record?.duration || 0,
    duration,
    snapshot,
    restore,
  };
}
export type StudioAudio = ReturnType<typeof useStudioAudio>;

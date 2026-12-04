import { clamp, initialSettings, sourceAt, type AudioSettings } from "./model";
import { forEachSoundSpan } from "./selection";

/** A clock that advances independently of React rendering or dropped preview frames. */
export class StudioTransport {
  private context?: AudioContext;
  private node?: AudioBufferSourceNode;
  private buffer: AudioBuffer | null = null;
  private settings = initialSettings;
  private position: number;
  private anchor = 0;
  private onAudioClock = false;
  private generation = 0;
  private loopBuffer?: AudioBuffer;
  duration: number;
  rangeEnd: number | null = null;
  loopStart: number | null = null;
  running = false;
  muted = true;
  repeat = true;
  constructor(duration: number, initial: number) {
    this.duration = duration;
    this.position = clamp(initial, 0, duration);
  }
  private now() {
    return this.onAudioClock && this.context
      ? this.context.currentTime
      : performance.now() / 1000;
  }
  rawTime() {
    return this.position + (this.running ? this.now() - this.anchor : 0);
  }
  time() {
    const t = this.rawTime();
    if (this.running && this.loopStart !== null && this.rangeEnd !== null && t >= this.rangeEnd)
      return this.loopStart + (t - this.loopStart) % (this.rangeEnd - this.loopStart);
    return clamp(t, 0, Math.min(this.duration, this.rangeEnd ?? this.duration));
  }
  endRange() {
    this.rangeEnd = null;
    this.loopStart = null;
    this.loopBuffer = undefined;
  }
  private stopNode() {
    if (this.node) {
      try {
        this.node.stop();
      } catch {
        /* Already ended. */
      }
      this.node.disconnect();
      this.node = undefined;
    }
  }
  seek(time: number) {
    this.stopNode();
    this.position = clamp(time, 0, this.duration);
    this.onAudioClock =
      !!this.context && this.context.state === "running" && !this.muted;
    this.anchor = this.now();
    if (
      !this.running ||
      this.muted ||
      !this.buffer ||
      !this.context ||
      !this.onAudioClock
    )
      return;
    const s = this.settings;
    if (this.loopStart !== null && this.rangeEnd !== null) {
      const rate = this.buffer.sampleRate;
      if (!this.loopBuffer) {
        const first = Math.round(this.loopStart * rate);
        const count = Math.max(1, Math.round(this.rangeEnd * rate) - first);
        const loop = this.context.createBuffer(this.buffer.numberOfChannels, count, rate);
        const channels = Array.from({ length: loop.numberOfChannels }, (_, i) => ({
          source: this.buffer!.getChannelData(i), output: loop.getChannelData(i),
        }));
        forEachSoundSpan(first, count, this.buffer.length, rate, s, (src, dest, n) => {
          for (const channel of channels)
            channel.output.set(channel.source.subarray(src, src + n), dest);
        });
        this.loopBuffer = loop;
      }
      const source = this.context.createBufferSource();
      source.buffer = this.loopBuffer;
      source.loop = true;
      source.connect(this.context.destination);
      this.anchor = this.context.currentTime;
      source.start(this.anchor, Math.max(0, this.position - this.loopStart) % this.loopBuffer.duration);
      this.node = source;
      return;
    }
    const wait = Math.max(0, s.offset - this.position);
    const offset = sourceAt(this.position + wait, s, this.buffer.duration);
    const duration = Math.min(this.rangeEnd ?? this.duration, this.duration) - this.position - wait;
    if (offset === null || duration <= 0) return;
    const source = this.context.createBufferSource();
    source.buffer = this.buffer;
    source.loop = s.loop;
    source.loopStart = s.trimStart;
    source.loopEnd = s.trimEnd || this.buffer.duration;
    source.connect(this.context.destination);
    const available = s.loop
      ? duration
      : Math.min(duration, source.loopEnd - offset);
    if (available > 0) {
      source.start(this.context.currentTime + wait, offset, available);
      this.node = source;
    } else source.disconnect();
  }
  configure(buffer: AudioBuffer | null, settings: AudioSettings) {
    this.loopBuffer = undefined;
    this.buffer = buffer;
    this.settings = settings;
    this.seek(this.time());
  }
  resize(duration: number) {
    const t = this.time();
    if (this.rangeEnd !== null && this.rangeEnd > duration) this.endRange();
    this.duration = Math.max(0.01, duration);
    this.seek(t);
  }
  private async enableSound() {
    this.context ??= new AudioContext({ sampleRate: 48000 });
    if (this.context.state === "suspended") await this.context.resume();
  }
  async play() {
    const turn = ++this.generation;
    if (!this.muted && this.buffer) await this.enableSound();
    if (this.generation !== turn) return;
    const position = this.time();
    this.running = true;
    this.seek(position >= this.duration ? 0 : position);
  }
  pause() {
    ++this.generation;
    this.position = this.time();
    this.endRange();
    this.running = false;
    this.stopNode();
  }
  async mute(value: boolean) {
    const t = this.time();
    this.muted = value;
    this.seek(t);
    const turn = ++this.generation;
    if (!value) {
      await this.enableSound();
      if (turn === this.generation) this.seek(this.time());
    }
  }
  dispose() {
    this.pause();
    const ctx = this.context;
    this.context = undefined;
    if (ctx && ctx.state !== "closed") void ctx.close().catch(() => {});
  }
}

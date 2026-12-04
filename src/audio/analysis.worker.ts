import { analysePCM } from "./analyse";

self.onmessage = async ({ data }: MessageEvent<Blob>) => {
  try {
    const result = analysePCM(await data.arrayBuffer());
    self.postMessage({ result });
  } catch (reason) {
    self.postMessage({
      error:
        reason instanceof Error ? reason.message : "Audio analysis failed.",
    });
  }
};

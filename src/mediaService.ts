type MediaService = { decode: boolean; video: boolean };

const browserOnly: MediaService = { decode: false, video: false };
let cached: { until: number; capabilities: MediaService } | undefined;
let checking: Promise<MediaService> | undefined;

async function checkLocalService(): Promise<MediaService> {
  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), 2500);
  try {
    const response = await fetch("/api/health", {
      signal: controller.signal,
      cache: "no-store",
      redirect: "error",
    });
    if (!response.ok || !response.headers.get("content-type")?.includes("application/json"))
      return browserOnly;
    const data = await response.json();
    return data?.ready === true
      ? { decode: data.decode === true, video: data.video === true }
      : browserOnly;
  } catch {
    return browserOnly;
  } finally {
    clearTimeout(timeout);
  }
}

export async function getMediaService(): Promise<MediaService> {
  if (!["localhost", "127.0.0.1", "[::1]"].includes(location.hostname))
    return browserOnly;
  if (cached && performance.now() < cached.until) return cached.capabilities;
  checking ??= checkLocalService().then(capabilities => {
    cached = { capabilities, until: performance.now() + (capabilities.video ? 30_000 : 5_000) };
    checking = undefined;
    return capabilities;
  });
  return checking;
}

export async function getExportMode(): Promise<"local" | "browser"> {
  return (await getMediaService()).video ? "local" : "browser";
}

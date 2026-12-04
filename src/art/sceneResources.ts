/** An installed resource is read synchronously while drawing. Concurrent requests
 * share a single load, and a failed request leaves the slot available for retry. */
export function sceneResources<T>(loaders: Record<string, () => Promise<T>>, initial: Record<string, T> = {}) {
  const installed = new Map(Object.entries(initial));
  const pending = new Map<string, Promise<void>>();
  function prepare(key: string) {
    if (installed.has(key) || !Object.hasOwn(loaders, key)) return;
    let request = pending.get(key);
    if (!request) {
      request = loaders[key]().then(value => { installed.set(key, value); })
        .finally(() => pending.delete(key));
      pending.set(key, request);
    }
    return request;
  }
  return { get: (key: string) => installed.get(key), prepare };
}

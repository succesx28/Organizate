/**
 * Small in-memory sliding-window limiter for expensive or sensitive actions
 * (search, reveal). Suitable for a single server process (VPS); a shared store
 * would be needed for several instances. Keys never contain personal data.
 */
const buckets = new Map<string, number[]>();

export class Rate_Limit_Error extends Error {
  constructor() {
    super("Rate limit exceeded");
    this.name = "Rate_Limit_Error";
  }
}

export function consume_rate_limit(key: string, options: { max: number; window_ms: number }, now = Date.now()): void {
  const window_start = now - options.window_ms;
  const hits = (buckets.get(key) ?? []).filter((timestamp) => timestamp > window_start);
  if (hits.length >= options.max) {
    buckets.set(key, hits);
    throw new Rate_Limit_Error();
  }
  hits.push(now);
  buckets.set(key, hits);
  if (buckets.size > 10_000) {
    for (const [bucket_key, values] of buckets) {
      if (values.every((timestamp) => timestamp <= window_start)) buckets.delete(bucket_key);
    }
  }
}

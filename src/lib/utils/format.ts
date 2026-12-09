const default_time_zone = "America/Lima";

/** "07/12/2026 16:20" in the firm's time zone (stored values are UTC). */
export function format_date_time(value: Date | string, time_zone = default_time_zone): string {
  return new Intl.DateTimeFormat("es-PE", {
    dateStyle: "short",
    timeStyle: "short",
    timeZone: time_zone,
  }).format(new Date(value));
}

/** Date-only values (DATE columns) are formatted in UTC to avoid shifting the day. */
export function format_date(value: Date | string): string {
  return new Intl.DateTimeFormat("es-PE", { dateStyle: "medium", timeZone: "UTC" }).format(new Date(value));
}

export function format_count(value: number): string {
  return new Intl.NumberFormat("es-PE").format(value);
}

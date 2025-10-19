export function parseDate(value?: unknown): Date | undefined {
  if (value === null || value === undefined) return undefined;
  try {
    if (value instanceof Date) {
      return isNaN(value.getTime()) ? undefined : value;
    }
    if (typeof value === "string") {
      const trimmed = value.trim();
      if (!trimmed) return undefined;
      // Handle YYYY-MM-DD safely in local time
      if (/^\d{4}-\d{2}-\d{2}$/.test(trimmed)) {
        const [y, m, d] = trimmed.split("-").map((v) => parseInt(v, 10));
        const dt = new Date(y, (m || 1) - 1, d || 1);
        return isNaN(dt.getTime()) ? undefined : dt;
      }
      const dt = new Date(trimmed);
      return isNaN(dt.getTime()) ? undefined : dt;
    }
    if (typeof value === "number") {
      const dt = new Date(value);
      return isNaN(dt.getTime()) ? undefined : dt;
    }
  } catch {
    return undefined;
  }
  return undefined;
}

export function safeFormatDate(value?: unknown, empty = "-"): string {
  const d = parseDate(value);
  if (!d) return empty;
  try {
    return new Intl.DateTimeFormat("it-IT", {
      day: "2-digit",
      month: "short",
      year: "numeric",
    }).format(d);
  } catch {
    return empty;
  }
}

export function safeFormatDateTime(value?: unknown, empty = ""): string {
  const d = parseDate(value);
  if (!d) return empty;
  try {
    return new Intl.DateTimeFormat("it-IT", {
      day: "2-digit",
      month: "short",
      year: "numeric",
      hour: "2-digit",
      minute: "2-digit",
    }).format(d);
  } catch {
    return empty;
  }
}

export function safeToDateInputValue(value?: unknown): string {
  const d = parseDate(value);
  if (!d) return "";
  // Use local date parts to avoid timezone surprises
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, "0");
  const dd = String(d.getDate()).padStart(2, "0");
  return `${y}-${m}-${dd}`;
}
export interface Reading {
  id: string;
  title: string;
  author: string;
  type: string;
  url: string;
}

export interface CoverRecord {
  title: string;
  images: string[];
  attempts: { source: string; result: string }[];
}

export type CoverCatalog = Record<string, CoverRecord>;

export function safeURL(value: string): string {
  try {
    const url = new URL(value.trim());
    return ["https:", "http:"].includes(url.protocol) && !url.username && !url.password ? url.href : "";
  } catch { return ""; }
}

export function readingID(title: string, author: string): string {
  const identity = `${title.trim().toLowerCase()}|${author.trim().toLowerCase()}`;
  let hash = 2166136261;
  for (const char of identity) hash = Math.imul(hash ^ char.charCodeAt(0), 16777619);
  return (hash >>> 0).toString(36);
}

export function filterReadings(readings: Reading[], category: string, query: string): Reading[] {
  const terms = query.toLocaleLowerCase().trim().split(/\s+/).filter(Boolean);
  return readings.filter(reading =>
    (category === "All" || reading.type === category) &&
    terms.every(term => `${reading.title} ${reading.author} ${reading.type}`.toLocaleLowerCase().includes(term))
  );
}

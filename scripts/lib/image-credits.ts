/**
 * Image credits from source metadata (REFACTOR_NOTES W15). Pure: turns a Wikimedia Commons
 * `extmetadata` record or a Library of Congress item into a credits.json entry plus the reasons
 * a human must look before it ships.
 */
export type CreditEntry = {
  file: string;
  sourceUrl: string;
  author: string;
  license: string;
  title?: string;
  date?: string;
  /** Why a human must check this image before it ships (empty: nothing suspicious found). */
  review?: string[];
  /** Who checked the review items (set by hand after looking). */
  reviewedBy?: string;
};

type Meta = Record<string, { value?: string } | undefined>;

const stripHtml = (s: string | undefined) =>
  (s ?? "")
    .replace(/<[^>]*>/g, " ")
    .replace(/&amp;/g, "&")
    .replace(/&quot;/g, '"')
    .replace(/&#0?39;/g, "'")
    .replace(/&nbsp;/g, " ")
    .replace(/\s+/g, " ")
    .trim()
    .replace(/^(.+?) \1$/, "$1"); // Commons often repeats the name ("Unknown author Unknown author")

/** First 4-digit year (1000–2099) in a date string. */
export const yearOf = (date: string | undefined): number | undefined => {
  const m = (date ?? "").match(/\b(1[0-9]{3}|20[0-9]{2})\b/);
  return m ? Number(m[1]) : undefined;
};

const FREE = /public domain|^pd\b|pd-|cc0|cc[ -]by(?![ -]nc)(?![ -]nd)|no known (copyright )?restrictions/i;

/** Review flags shared by every source. */
export const reviewFlags = (c: { author: string; license: string; date?: string; credit?: string; description?: string }): string[] => {
  const out: string[] = [];
  if (!c.author || /unknown|anonymous|unbekannt|^\?$/i.test(c.author)) out.push("author unknown: look for a signature or a modern style before trusting the licence");
  if (!c.date) out.push("no creation date");
  const year = yearOf(c.date);
  if (year !== undefined && year > 1930) out.push(`created ${year} (after 1930): public-domain status is unlikely, verify`);
  if (/\b(copy|reproduction|after|reconstruction|replica)\b/i.test(c.credit ?? "")) out.push("credit mentions a copy/reproduction: the copy may have its own author");
  if (!FREE.test(c.license)) out.push(`licence "${c.license || "missing"}" is not public domain / CC0 / CC BY`);
  if (/\b(painting|oil on|illustration|artwork|poster)\b/i.test(c.description ?? "") && out.some((f) => f.startsWith("author unknown"))) {
    out.push("unsigned-looking artwork: paintings and posters are often later works, check closely");
  }
  return out;
};

/** Commons imageinfo (with extmetadata) → credit entry. */
export const fromCommons = (file: string, title: string, meta: Meta): CreditEntry => {
  const author = stripHtml(meta.Artist?.value) || stripHtml(meta.Credit?.value);
  const license = stripHtml(meta.LicenseShortName?.value) || stripHtml(meta.UsageTerms?.value);
  const date = stripHtml(meta.DateTimeOriginal?.value) || undefined;
  const entry: CreditEntry = {
    file,
    sourceUrl: `https://commons.wikimedia.org/wiki/${encodeURIComponent(title.replace(/ /g, "_")).replace(/%3A/g, ":")}`,
    author: author || "unknown",
    license: license + (meta.LicenseUrl?.value ? ` (${meta.LicenseUrl.value})` : ""),
    title: stripHtml(meta.ObjectName?.value) || title.replace(/^File:/, ""),
    ...(date ? { date } : {}),
  };
  const review = reviewFlags({ author, license, date, credit: stripHtml(meta.Credit?.value), description: stripHtml(meta.ImageDescription?.value) });
  return review.length ? { ...entry, review } : entry;
};

/** Library of Congress item JSON (`?fo=json`) → credit entry. LOC "no known restrictions" is preferred. */
export const fromLoc = (
  file: string,
  url: string,
  item: { title?: string; date?: string; contributor_names?: string[]; creator?: string; rights_advisory?: string[] | string },
): CreditEntry => {
  const rights = [item.rights_advisory ?? []].flat().join(" ");
  const author = item.contributor_names?.[0] ?? item.creator ?? "";
  const license = /no known restrictions/i.test(rights) ? "Public domain (Library of Congress: no known restrictions on publication)" : rights || "unknown";
  const entry: CreditEntry = { file, sourceUrl: url, author: author || "unknown", license, ...(item.title ? { title: item.title } : {}), ...(item.date ? { date: item.date } : {}) };
  const review = reviewFlags({ author, license, date: item.date });
  return review.length ? { ...entry, review } : entry;
};

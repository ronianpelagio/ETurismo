// eslint-disable-next-line prettier/prettier
export const esc = (value: unknown) =>
  String(value ?? "")
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");

export const titleCase = (value: string) =>
  value.replace(/_/g, " ").replace(/\b\w/g, (c) => c.toUpperCase());

const VISIT_TYPE_LABELS: Record<string, string> = {
  solo: "Solo",
  couple: "Couple",
  family: "Family",
  group: "Group",
  school: "School",
};

const visitTypeLabel = (value: string | null | undefined) =>
  value ? (VISIT_TYPE_LABELS[value] ?? titleCase(value)) : "Not specified";

export const formatDate = (value: string | Date) =>
  new Date(value).toLocaleDateString("en-US", {
    month: "short",
    day: "2-digit",
    year: "numeric",
  });

export const formatTime = (value: string | Date) =>
  new Date(value).toLocaleTimeString("en-US", {
    hour: "2-digit",
    minute: "2-digit",
  });

// Plain YYYY-MM-DD values are read as UTC so the day never shifts.
export const formatRangeDay = (value: string) =>
  new Date(value).toLocaleDateString("en-US", {
    month: "long",
    day: "numeric",
    year: "numeric",
    timeZone: "UTC",
  });

export const percent = (part: number, whole: number) =>
  whole ? `${((part / whole) * 100).toFixed(1)}%` : "0.0%";

export const average = (values: number[]) =>
  values.length ? values.reduce((a, b) => a + b, 0) / values.length : 0;

export const num = (label: string, width?: string): Column => ({
  label,
  width,
  align: "right",
});

export const emptyNote = `<p class="empty">No data for this period.</p>`;

// ─── Tables ───────────────────────────────────────────────────────────────────

export type Column = { label: string; align?: "right" | "center"; width?: string };

export const table = (
  columns: Column[],
  body: string[][],
  total?: string[],
  className = "",
) => {
  const cell = (tag: "th" | "td", value: string, i: number) =>
    `<${tag} class="${columns[i].align ?? ""}">${value}</${tag}>`;

  return `
    <table class="data ${className}">
      <colgroup>${columns
        .map((c) => `<col${c.width ? ` style="width:${c.width}"` : ""}>`)
        .join("")}</colgroup>
      <thead><tr>${columns.map((c, i) => cell("th", c.label, i)).join("")}</tr></thead>
      <tbody>
        ${body.map((r) => `<tr>${r.map((v, i) => cell("td", v, i)).join("")}</tr>`).join("")}
        ${total ? `<tr class="total">${total.map((v, i) => cell("td", v, i)).join("")}</tr>` : ""}
      </tbody>
    </table>`;
};

// ─── Graphs ───────────────────────────────────────────────────────────────────
// Inline SVG in a single dark gray, so they stay readable on black-and-white
// printers. Every graph sits above a table that holds the exact figures.

const INK = "#3f3f3f";
const GRID = "#d4d4d4";
const WIDTH = 510; // close to the printable width of A4, in points

const svg = (height: number, content: string) =>
  `<svg class="chart" viewBox="0 0 ${WIDTH} ${height}" width="100%" font-family="Arial, Helvetica, sans-serif" font-size="8" fill="#111">${content}</svg>`;

const shorten = (text: string, max: number) =>
  text.length > max ? `${text.slice(0, max - 1)}…` : text;

/** Horizontal bars: one per category, labelled with its value. */
export function barChart(entries: [string, number][]): string {
  const max = Math.max(0, ...entries.map(([, n]) => n));
  if (!max) return "";
  const row = 15;
  const left = 130;
  const span = WIDTH - left - 40;

  return svg(
    entries.length * row + 2,
    entries
      .map(([label, n], i) => {
        const y = i * row + 3;
        const w = (n / max) * span;
        return `<text x="${left - 6}" y="${y + 7.5}" text-anchor="end">${esc(shorten(label, 28))}</text>
          <rect x="${left}" y="${y}" width="${w}" height="10" fill="${INK}"/>
          <text x="${left + w + 4}" y="${y + 7.5}">${n.toLocaleString()}</text>`;
      })
      .join("") +
      `<line x1="${left}" y1="0" x2="${left}" y2="${entries.length * row + 2}" stroke="#111" stroke-width="0.75"/>`,
  );
}

const DAY_MS = 24 * 60 * 60 * 1000;
const utcLabel = (day: string, options: Intl.DateTimeFormatOptions) =>
  new Date(day).toLocaleDateString("en-US", { ...options, timeZone: "UTC" });

/**
 * Columns over time from YYYY-MM-DD values. Missing days count as zero, and
 * periods longer than two months are totalled by month to stay readable.
 */
export function timeChart(points: { day: string; value: number }[]): string {
  if (!points.length) return "";
  const byDay = new Map(points.map((p) => [p.day.slice(0, 10), p.value]));
  const days = [...byDay.keys()].sort();
  const all: string[] = [];
  for (
    let t = Date.parse(days[0]);
    t <= Date.parse(days[days.length - 1]);
    t += DAY_MS
  )
    all.push(new Date(t).toISOString().slice(0, 10));

  const monthly = all.length > 62;
  const buckets = new Map<string, number>();
  all.forEach((d) => {
    const key = monthly ? `${d.slice(0, 7)}-01` : d;
    buckets.set(key, (buckets.get(key) ?? 0) + (byDay.get(d) ?? 0));
  });
  const data = [...buckets.entries()];
  const max = Math.max(...data.map(([, n]) => n));
  if (!max) return "";

  // Round the axis up to a multiple of 4 so every gridline is a whole number
  const top = Math.ceil(max / 4) * 4;
  const left = 30;
  const height = 120;
  const base = 108;
  const plot = 96;
  const slot = (WIDTH - left) / data.length;
  const barWidth = Math.min(slot * 0.7, 28);
  const every = Math.ceil(data.length / 10);

  const grid = [0, 1, 2, 3, 4]
    .map((i) => {
      const y = base - (plot * i) / 4;
      return `<line x1="${left}" y1="${y}" x2="${WIDTH}" y2="${y}" stroke="${i ? GRID : "#111"}" stroke-width="0.75"/>
        <text x="${left - 5}" y="${y + 3}" text-anchor="end">${((top * i) / 4).toLocaleString()}</text>`;
    })
    .join("");

  const columns = data
    .map(([key, n], i) => {
      const x = left + i * slot + (slot - barWidth) / 2;
      const h = (n / top) * plot;
      const label =
        i % every === 0
          ? `<text x="${x + barWidth / 2}" y="${height - 2}" text-anchor="middle">${utcLabel(key, monthly ? { month: "short", year: "2-digit" } : { month: "short", day: "numeric" })}</text>`
          : "";
      return `<rect x="${x}" y="${base - h}" width="${barWidth}" height="${h}" fill="${INK}"/>${label}`;
    })
    .join("");

  return `${monthly ? `<p class="note">Graph shows monthly totals.</p>` : ""}${svg(height, grid + columns)}`;
}

// ─── Document ─────────────────────────────────────────────────────────────────

export type ReportDocumentOptions = {
  title: string;
  code: string; // short code used in the report number, e.g. "FB"
  periodLabel: string;
  dateFrom: string;
  dateTo: string;
  preparedBy?: string;
  extraMeta?: [string, string][];
  body: string;
};

export function buildReportDocument(options: ReportDocumentOptions): string {
  const { title, code, periodLabel, dateFrom, dateTo, preparedBy, extraMeta, body } =
    options;

  const now = new Date();
  const pad = (n: number) => String(n).padStart(2, "0");
  const reportNo = `ETR-${code}-${now.getFullYear()}${pad(now.getMonth() + 1)}${pad(now.getDate())}-${pad(now.getHours())}${pad(now.getMinutes())}`;

  const meta: [string, string][] = [
    ["Report No.", reportNo],
    ["Date Generated", `${formatDate(now)}, ${formatTime(now)}`],
    [
      "Reporting Period",
      `${periodLabel} (${formatRangeDay(dateFrom)} to ${formatRangeDay(dateTo)})`,
    ],
    ["Prepared By", preparedBy || "—"],
    ...(extraMeta ?? []),
  ];

  return `<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8">
<title>${reportNo} ${esc(title)}</title>
<style>
  @page {
    size: A4 portrait;
    margin: 16mm 14mm 18mm;
    @bottom-left { content: "${reportNo}"; font: 8pt Arial, sans-serif; color: #555; }
    @bottom-right { content: "Page " counter(page) " of " counter(pages); font: 8pt Arial, sans-serif; color: #555; }
  }
  * { box-sizing: border-box; }
  body { margin: 0; font: 9.5pt/1.4 Arial, Helvetica, sans-serif; color: #111; background: #fff;
         -webkit-print-color-adjust: exact; print-color-adjust: exact; }
  header { text-align: center; border-bottom: 2.5pt double #111; padding-bottom: 8pt; }
  header .org { font-size: 18pt; font-weight: bold; letter-spacing: 2pt; }
  header h1 { margin: 2pt 0 0; font-size: 12pt; text-transform: uppercase; letter-spacing: .5pt; }
  h2 { font-size: 10.5pt; text-transform: uppercase; margin: 16pt 0 6pt; padding-bottom: 3pt;
       border-bottom: 1pt solid #111; break-after: avoid; }
  .note { margin: 0 0 5pt; color: #444; font-size: 8.5pt; break-after: avoid; }
  table { width: 100%; border-collapse: collapse; }
  .meta { margin-top: 8pt; }
  .meta td { padding: 2pt 0; vertical-align: top; }
  .meta td:first-child { width: 105pt; font-weight: bold; }
  .data th, .data td { border: .5pt solid #777; padding: 3.5pt 5pt; text-align: left;
                       vertical-align: top; overflow-wrap: anywhere; }
  .data th { background: #e8e8e8; font-size: 8pt; text-transform: uppercase; }
  .data .right { text-align: right; font-variant-numeric: tabular-nums; }
  .data .center { text-align: center; }
  .data thead { display: table-header-group; }
  .data tr { break-inside: avoid; }
  .data .total td { font-weight: bold; background: #f3f3f3; }
  .register { table-layout: fixed; font-size: 8.5pt; }
  .register th { font-size: 7pt; overflow-wrap: normal; padding-left: 3pt; padding-right: 3pt; }
  .comment + .comment { margin-top: 3pt; }
  .comment { white-space: pre-wrap; }
  .muted { color: #555; font-size: 7.5pt; }
  .chart { display: block; margin: 2pt 0 7pt; break-inside: avoid; }
  .empty { color: #555; font-style: italic; }
  .signatures { display: flex; gap: 24pt; margin-top: 36pt; break-inside: avoid; }
  .signatures div { flex: 1; }
  .signatures .line { border-bottom: .75pt solid #111; height: 30pt; }
  .signatures p { margin: 3pt 0 0; font-size: 8.5pt; }
  .end { text-align: center; margin-top: 18pt; font-size: 8pt; color: #555; }
</style>
</head>
<body>
  <header>
    <div class="org">ETURISMO</div>
    <h1>${esc(title)}</h1>
  </header>

  <table class="meta"><tbody>
    ${meta.map(([k, v]) => `<tr><td>${k}</td><td>: ${esc(v)}</td></tr>`).join("")}
  </tbody></table>

  ${body}

  <div class="signatures">
    ${["Prepared by", "Reviewed by", "Approved by"]
      .map(
        (role) =>
          `<div><strong>${role}:</strong><div class="line"></div><p>Signature over printed name</p><p>Date: ______________</p></div>`,
      )
      .join("")}
  </div>

  <div class="end">*** End of Report ***</div>
</body>
</html>`;
}

// ─── Printing ─────────────────────────────────────────────────────────────────

export function printHtmlDocument(html: string): void {
  const iframe = document.createElement("iframe");
  iframe.setAttribute("aria-hidden", "true");
  iframe.style.cssText =
    "position:fixed;right:0;bottom:0;width:0;height:0;border:0;";

  iframe.onload = () => {
    const win = iframe.contentWindow;
    if (!win) return;

    // The browser uses the page title as the default "Save as PDF" file name.
    const previousTitle = document.title;
    document.title = win.document.title;

    win.onafterprint = () => {
      document.title = previousTitle;
      iframe.remove();
    };
    win.focus();
    win.print();
  };

  // Remove any leftover frame from an earlier print.
  document.getElementById("report-print-frame")?.remove();
  iframe.id = "report-print-frame";
  iframe.srcdoc = html;
  document.body.appendChild(iframe);
}
/**
 * Pure helpers shared across the ADX-101 PM tool: date parsing and formatting,
 * timeline percentage maths, drag snapping, currency formatting, and the
 * activity cost roll-up.
 *
 * No dependencies, no React, no DOM. Everything here is a pure function except
 * where a function is explicitly given `new Date()` by its caller.
 *
 * Dates are handled in LOCAL time throughout. `parseDate("2024-01-15")` builds
 * `new Date(2024, 0, 15)` rather than letting the Date constructor treat the
 * string as UTC, which would shift the bar by a day in western time zones.
 */

/* ------------------------------------------------------------------ *
 * Timeline window
 * ------------------------------------------------------------------ */

/**
 * The chart window is a user setting, not a constant: a programme that starts in
 * 2026 should not be squeezed into a third of the chart because the seed data
 * happened to begin in 2024. These are only the defaults a fresh install starts
 * from; the live window lives in App state and is persisted.
 */
export const DEFAULT_WINDOW = { start: "2024-01-01", end: "2029-01-01" };

/**
 * Resolve a window to Dates plus its span. Every position calculation goes
 * through this, so a malformed window degrades to the default rather than
 * producing NaN positions and an empty-looking chart.
 *
 * @param {{start: string, end: string}} window
 * @returns {{start: Date, end: Date, spanMs: number}}
 */
export function windowBounds(window) {
  const start = parseDate(window?.start) ?? parseDate(DEFAULT_WINDOW.start);
  let end = parseDate(window?.end) ?? parseDate(DEFAULT_WINDOW.end);
  // A window that is inverted or empty would divide by zero or negative.
  if (!(end > start)) end = new Date(start.getFullYear() + 1, start.getMonth(), start.getDate());
  return { start, end, spanMs: end - start };
}

/**
 * Calendar years the axis should label, derived from the window rather than
 * fixed, so narrowing the window drops years instead of leaving blank columns.
 *
 * @param {{start: string, end: string}} window
 * @returns {number[]}
 */
export function axisYears(window) {
  const { start, end } = windowBounds(window);
  // A window ending exactly on 1 Jan does not need that year drawn.
  const lastYear = end.getMonth() === 0 && end.getDate() === 1
    ? end.getFullYear() - 1
    : end.getFullYear();
  const years = [];
  for (let year = start.getFullYear(); year <= lastYear; year += 1) years.push(year);
  return years;
}

/**
 * The smallest whole-month window that contains everything dated, padded by a
 * month at each end so bars do not touch the chart edges. Used by "Fit to data".
 *
 * @param {Array<{start?: string, end?: string, date?: string}>} items
 * @param {{start: string, end: string}} fallback - returned when nothing parses.
 * @returns {{start: string, end: string}}
 */
export function fitWindowToData(items, fallback = DEFAULT_WINDOW) {
  const dates = [];
  for (const item of items ?? []) {
    for (const field of ["start", "end", "date"]) {
      const parsed = parseDate(item?.[field]);
      if (parsed) dates.push(parsed);
    }
  }
  if (!dates.length) return fallback;
  const min = new Date(Math.min(...dates));
  const max = new Date(Math.max(...dates));
  return {
    start: toISODate(new Date(min.getFullYear(), min.getMonth() - 1, 1)),
    end: toISODate(new Date(max.getFullYear(), max.getMonth() + 2, 1)),
  };
}

/* ------------------------------------------------------------------ *
 * Date parsing and formatting
 * ------------------------------------------------------------------ */

/**
 * Parse an ISO date string ("YYYY-MM-DD", or a longer ISO stamp) into a local
 * Date at midnight. Anything after the first 10 characters is ignored.
 *
 * @param {string|null|undefined} value
 * @returns {Date|null} null for an empty value.
 */
export function parseDate(value) {
  if (!value) return null;
  const [year, month, day] = String(value).slice(0, 10).split("-").map(Number);
  return new Date(year, (month || 1) - 1, day || 1);
}

/**
 * Format a Date back to "YYYY-MM-DD" in local time. This is the storage format
 * for every date in the app, so it is the inverse of `parseDate`.
 *
 * @param {Date} date
 * @returns {string}
 */
export function toISODate(date) {
  const pad = (n) => String(n).padStart(2, "0");
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}`;
}

/**
 * Human-readable date for labels and tooltips, e.g. "Jan 15, 2026".
 * Accepts a Date or an ISO string.
 *
 * @returns {string} an em dash for a missing or unparseable date.
 */
export function formatDate(value) {
  const date = value instanceof Date ? value : parseDate(value);
  return date
    ? date.toLocaleDateString("en-US", { month: "short", day: "numeric", year: "numeric" })
    : "—";
}

/**
 * Whole days from `from` to `to`. Negative when `to` is earlier.
 * Either argument may be a Date or an ISO string.
 *
 * Rounded rather than floored so a DST boundary inside the range cannot knock
 * the answer down by one.
 *
 * @returns {number}
 */
export function daysBetween(from, to) {
  const start = from instanceof Date ? from : parseDate(from);
  const end = to instanceof Date ? to : parseDate(to);
  return Math.round((end - start) / 864e5);
}

/* ------------------------------------------------------------------ *
 * Timeline percentage maths
 * ------------------------------------------------------------------ */

/**
 * Position of a date within the chart window, as a percentage of chart width.
 * Used for bar `left`/`width`, the year axis, milestone dots and the TODAY line.
 *
 * Not clamped: a date outside the window gives a value below 0 or above 100,
 * which is what lets an out-of-window activity still render (and be seen to be
 * out of window) rather than being silently pinned to the edge.
 *
 * @param {Date|string} value - a Date or an ISO date string.
 * @returns {number} percentage, 0 if the value cannot be parsed.
 */
export function timelinePct(value, window = DEFAULT_WINDOW) {
  const date = value instanceof Date ? value : parseDate(value);
  if (!date) return 0;
  const { start, spanMs } = windowBounds(window);
  return ((date - start) / spanMs) * 100;
}

/* ------------------------------------------------------------------ *
 * Drag-release snapping
 * ------------------------------------------------------------------ */

/**
 * Snap a date to the nearest month boundary. Stage bars use this on mouse-up,
 * because a stage that starts "on the 7th" is noise at program level.
 *
 * A date exactly mid-month rounds DOWN, to the first of its own month.
 *
 * @param {Date} date
 * @returns {Date} midnight on the 1st of the nearer month.
 */
export function snapToMonth(date) {
  const monthStart = new Date(date.getFullYear(), date.getMonth(), 1);
  const nextMonthStart = new Date(date.getFullYear(), date.getMonth() + 1, 1);
  return date - monthStart <= nextMonthStart - date ? monthStart : nextMonthStart;
}

/**
 * Snap a date to the day: strip the time of day, keep the calendar date.
 * Activity bars use this on mouse-up, since activity dates are planned to the day.
 *
 * @param {Date} date
 * @returns {Date} local midnight on the same date.
 */
export function snapToDay(date) {
  return new Date(date.getFullYear(), date.getMonth(), date.getDate());
}

/* ------------------------------------------------------------------ *
 * Currency formatting
 * ------------------------------------------------------------------ */

/**
 * Compact money for KPI values, chart ticks and tooltips: "$12.1M", "$850K", "$0".
 *
 * The magnitude decides the unit but the signed value is what gets printed, so a
 * negative input renders as "$-1.2M". Call sites that expect a negative (e.g. an
 * over-allocation) negate the argument and add their own wording instead.
 *
 * @param {number} value
 * @param {number} [digits=1] - decimal places in the millions form; charts pass 0.
 * @returns {string} an em dash for null/undefined/NaN.
 */
export function formatCompactCurrency(value, digits = 1) {
  if (value == null || Number.isNaN(value)) return "—";
  const magnitude = Math.abs(value);
  if (magnitude >= 1e6) return `$${(value / 1e6).toFixed(digits)}M`;
  if (magnitude >= 1e3) return `$${Math.round(value / 1e3)}K`;
  return `$${value}`;
}

/**
 * Exact money with thousands separators: "$1,150,000". Used in tables and as the
 * sub-line under a compact KPI figure.
 *
 * @param {number|string|null} value - a missing value reads as 0, not as blank.
 * @returns {string}
 */
export function formatCurrency(value) {
  return `$${Number(value || 0).toLocaleString("en-US")}`;
}

/* ------------------------------------------------------------------ *
 * Coercion for imported data
 * ------------------------------------------------------------------ */

/**
 * Coerce an arbitrary spreadsheet cell value to an ISO "YYYY-MM-DD" string.
 * Accepts a Date, an Excel serial number, an already-ISO string, or a locale
 * string such as "1/15/2026".
 *
 * Excel serials are days since 30 Dec 1899; 25569 is the offset to the Unix
 * epoch. The serial is converted through UTC and then re-read as a local
 * calendar date, so a workbook cell never drifts a day either way.
 *
 * @param {*} value
 * @param {string} [fallback=""] - returned when the value is empty or unparseable,
 *   which is how an import skips a bad row instead of failing the whole file.
 * @returns {string}
 */
export function coerceDate(value, fallback = "") {
  if (value == null || value === "") return fallback;
  if (value instanceof Date && !Number.isNaN(+value)) return toISODate(value);

  if (typeof value === "number") {
    const asUTC = new Date(Math.round((value - 25569) * 864e5));
    return toISODate(new Date(asUTC.getUTCFullYear(), asUTC.getUTCMonth(), asUTC.getUTCDate()));
  }

  const text = String(value).trim();
  if (/^\d{4}-\d{2}-\d{2}/.test(text)) return text.slice(0, 10);

  const parsed = new Date(text);
  return Number.isNaN(+parsed) ? fallback : toISODate(parsed);
}

/**
 * Coerce a spreadsheet cell to a non-negative amount. Accepts a plain number or
 * hand-typed currency text like "$1,150,000"; everything that is not a digit, a
 * dot or a minus sign is stripped.
 *
 * Missing or unreadable values become 0, so a workbook predating the budget and
 * spent columns still imports.
 *
 * @param {*} value
 * @returns {number}
 */
export function coerceCurrency(value) {
  if (typeof value === "number") return Number.isFinite(value) ? Math.max(0, value) : 0;
  if (value == null || value === "") return 0;
  const parsed = Number(String(value).replace(/[^0-9.-]/g, ""));
  return Number.isFinite(parsed) ? Math.max(0, parsed) : 0;
}

/* ------------------------------------------------------------------ *
 * Roll-ups and small list helpers
 * ------------------------------------------------------------------ */

/**
 * Roll activity costs up per stage and for the whole program. Activities are the
 * single source of truth for money, so the Budget tab, the allocated-vs-spend
 * chart and the Overview "Spent to Date" KPI all come through here.
 *
 * Every stage in `stageOrder` gets a zeroed entry first, so a stage with no
 * activities still appears in the table and on the chart. An activity whose
 * stage is not in `stageOrder` gets an entry created on demand rather than being
 * dropped, so its money is never lost from the totals.
 *
 * @param {Array<{stage: string, budget: number, spent: number}>} activities
 * @param {string[]} stageOrder
 * @returns {{byStage: Object<string, {allocated: number, spent: number, count: number}>,
 *            allocated: number, spent: number}}
 */
export function rollUpCosts(activities, stageOrder) {
  const byStage = {};
  for (const stageId of stageOrder) {
    byStage[stageId] = { allocated: 0, spent: 0, count: 0 };
  }

  let allocated = 0;
  let spent = 0;

  for (const activity of activities) {
    const activityBudget = Number(activity.budget) || 0;
    const activitySpent = Number(activity.spent) || 0;
    allocated += activityBudget;
    spent += activitySpent;

    if (!byStage[activity.stage]) {
      byStage[activity.stage] = { allocated: 0, spent: 0, count: 0 };
    }
    byStage[activity.stage].allocated += activityBudget;
    byStage[activity.stage].spent += activitySpent;
    byStage[activity.stage].count += 1;
  }

  return { byStage, allocated, spent };
}

/**
 * Initials for a team member avatar: "Dr. Jane Q. Roe" -> "JQ".
 * A leading "Dr"/"Dr." is dropped, then the first two name parts are used.
 *
 * @param {string} name
 * @returns {string}
 */
export function initials(name) {
  return name
    .replace(/^Dr\.?\s+/i, "")
    .split(/\s+/)
    .slice(0, 2)
    .map((part) => part[0])
    .join("")
    .toUpperCase();
}

/**
 * Next free numeric id for a list: one past the highest id present.
 * Used when adding an activity, a milestone or a task.
 *
 * @param {Array<{id: number|string}>} items
 * @returns {number} 1 for an empty list.
 */
export function nextId(items) {
  return items.reduce((max, item) => Math.max(max, Number(item.id) || 0), 0) + 1;
}

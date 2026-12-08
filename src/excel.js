// SheetJS read/write for the linked workbook.
//
// Workbook format (README "Excel sync"), three managed sheets:
//   Stages      id, label, start, end
//   Activities  id, stage, label, start, end, budget, spent   (alias: Subitems)
//   Milestones  id, stage, label, date, status
//
// Column headers must match exactly and live in row 1; sheet names are matched
// case-insensitively. Any sheet the app does not manage is left untouched.

import * as XLSX from "xlsx";


const DEFAULT_EXPORT_FILENAME = "ADX-101-timeline.xlsx";

const MILESTONE_STATUSES = ["complete", "in_progress", "upcoming"];

// Fallback stage for a row whose `stage` cell is missing or unrecognised. The
// row is kept rather than dropped, because the label and dates are still useful.
// Rows whose stage cannot be resolved are parked on the first stage rather than
// dropped, so a typo in a workbook never silently loses work. Which stage that is
// depends on the programme, so it is derived from the live list, not hardcoded.

// Canonical sheet name -> the other names the importer accepts for it. The
// write-back removes every alias so a workbook cannot end up with both
// "Activities" and "Subitems" after a sync.
const SHEET_ALIASES = {
  Stages: ["stages"],
  Activities: ["activities", "Subitems", "subitems"],
  Milestones: ["milestones"],
};

// Column order and column widths (characters) per managed sheet.
const SHEET_COLUMNS = {
  Stages: {
    header: ["id", "label", "start", "end"],
    widths: [12, 34, 12, 12],
  },
  Activities: {
    header: ["id", "stage", "label", "start", "end", "budget", "spent"],
    widths: [6, 12, 40, 12, 12, 13, 13],
  },
  Milestones: {
    header: ["id", "stage", "label", "date", "status"],
    widths: [6, 12, 36, 12, 13],
  },
};

// --- local date helpers -----------------------------------------------------
// These duplicate equivalents in utils.js on purpose: excel.js is imported by
// the hook and by tests that do not otherwise need the timeline maths, and the
// coercion below is the only date work this module does. Fold them into
// utils.js if the names there settle.

function parseIsoDate(value) {
  if (!value) return null;
  const [year, month, day] = String(value).slice(0, 10).split("-").map(Number);
  return new Date(year, (month || 1) - 1, day || 1);
}

function toIsoDate(date) {
  const pad = (n) => String(n).padStart(2, "0");
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}`;
}

/**
 * Coerce whatever a cell holds into a `YYYY-MM-DD` string.
 *
 * Accepts a real Date (SheetJS `cellDates`), an Excel serial number, an ISO
 * string, or anything `Date` can parse, which covers locale text like
 * "1/15/2026". Returns `fallback` when the value cannot be read, so the caller
 * can drop that one row instead of failing the whole import.
 */
export function coerceDate(value, fallback = "") {
  if (value == null || value === "") return fallback;
  if (value instanceof Date && !Number.isNaN(+value)) return toIsoDate(value);

  // Excel serial: days since 1899-12-30, read in UTC then rebuilt as a local
  // calendar date so the day does not shift west of Greenwich.
  if (typeof value === "number") {
    const asUtc = new Date(Math.round((value - 25569) * 864e5));
    return toIsoDate(
      new Date(asUtc.getUTCFullYear(), asUtc.getUTCMonth(), asUtc.getUTCDate())
    );
  }

  const text = String(value).trim();
  if (/^\d{4}-\d{2}-\d{2}/.test(text)) return text.slice(0, 10);

  const parsed = new Date(text);
  return Number.isNaN(+parsed) ? fallback : toIsoDate(parsed);
}

/**
 * Coerce a budget/spent cell into a non-negative number.
 *
 * Accepts a plain number or hand-typed currency text such as "$1,150,000".
 * Anything missing or unreadable becomes 0, so a workbook written before the
 * cost columns existed still imports.
 */
export function coerceMoney(value) {
  if (typeof value === "number") return Number.isFinite(value) ? Math.max(0, value) : 0;
  if (value == null || value === "") return 0;
  const parsed = Number(String(value).replace(/[^0-9.-]/g, ""));
  return Number.isFinite(parsed) ? Math.max(0, parsed) : 0;
}

// --- writing ----------------------------------------------------------------

function sheetFromRows(rows, sheetName) {
  const { header, widths } = SHEET_COLUMNS[sheetName];
  const sheet = XLSX.utils.json_to_sheet(rows, { header });
  sheet["!cols"] = widths.map((wch) => ({ wch }));
  return sheet;
}

/** Build a fresh three-sheet workbook from the app's current state. */
export function buildWorkbook(stages, activities, milestones) {
  const workbook = XLSX.utils.book_new();

  // `active` is deliberately not written: stage on/off is a local UI choice.
  const stageRows = stages.map((stage) => ({
    id: stage.id,
    label: stage.label ?? stage.id,
    start: stage.start,
    end: stage.end,
  }));

  const activityRows = activities.map((activity) => ({
    id: activity.id,
    stage: activity.stage,
    label: activity.label,
    start: activity.start,
    end: activity.end,
    budget: Number(activity.budget) || 0,
    spent: Number(activity.spent) || 0,
  }));

  const milestoneRows = milestones.map((milestone) => ({
    id: milestone.id,
    stage: milestone.stage,
    label: milestone.label,
    date: milestone.date,
    status: milestone.status,
  }));

  XLSX.utils.book_append_sheet(workbook, sheetFromRows(stageRows, "Stages"), "Stages");
  XLSX.utils.book_append_sheet(
    workbook,
    sheetFromRows(activityRows, "Activities"),
    "Activities"
  );
  XLSX.utils.book_append_sheet(
    workbook,
    sheetFromRows(milestoneRows, "Milestones"),
    "Milestones"
  );

  return workbook;
}

/** The three-sheet workbook as an ArrayBuffer, ready for a file write. */
export function writeWorkbookBuffer(stages, activities, milestones) {
  return XLSX.write(buildWorkbook(stages, activities, milestones), {
    type: "array",
    bookType: "xlsx",
  });
}

/** Browser download of the three-sheet workbook ("Export .xlsx"). */
export function exportWorkbook(
  stages,
  activities,
  milestones,
  filename = DEFAULT_EXPORT_FILENAME
) {
  XLSX.writeFile(buildWorkbook(stages, activities, milestones), filename);
}

/**
 * Rewrite only the three managed sheets inside an existing workbook.
 *
 * Any other sheet in the file survives untouched. Formulas and formatting
 * *inside* the managed sheets do not: they are replaced with plain values.
 * An unreadable or empty existing file falls back to a fresh workbook.
 */
export function mergeIntoWorkbook(existingBuffer, stages, activities, milestones) {
  let workbook = null;
  try {
    if (existingBuffer && existingBuffer.byteLength) {
      workbook = XLSX.read(existingBuffer, { type: "array" });
    }
  } catch {
    workbook = null;
  }

  if (!workbook || !workbook.SheetNames?.length) {
    return writeWorkbookBuffer(stages, activities, milestones);
  }

  const fresh = buildWorkbook(stages, activities, milestones);

  for (const canonicalName of Object.keys(SHEET_ALIASES)) {
    for (const existingName of matchingSheetNames(workbook, canonicalName)) {
      if (existingName === canonicalName) continue;
      delete workbook.Sheets[existingName];
      workbook.SheetNames = workbook.SheetNames.filter((n) => n !== existingName);
    }
    workbook.Sheets[canonicalName] = fresh.Sheets[canonicalName];
    if (!workbook.SheetNames.includes(canonicalName)) {
      workbook.SheetNames.push(canonicalName);
    }
  }

  return XLSX.write(workbook, { type: "array", bookType: "xlsx" });
}

// --- reading ----------------------------------------------------------------

/** Every sheet name in the workbook that is this managed sheet or one of its aliases. */
function matchingSheetNames(workbook, canonicalName) {
  const accepted = new Set(
    [canonicalName, ...SHEET_ALIASES[canonicalName]].map((n) => n.toLowerCase())
  );
  return workbook.SheetNames.filter((name) => accepted.has(String(name).toLowerCase()));
}

function findSheet(workbook, canonicalName) {
  for (const name of matchingSheetNames(workbook, canonicalName)) {
    if (workbook.Sheets[name]) return workbook.Sheets[name];
  }
  return null;
}

function rowsOf(sheet) {
  return XLSX.utils.sheet_to_json(sheet, { defval: "" });
}

/**
 * Keep the trimmed stage id if it is one of this programme's stages, otherwise
 * fall back to the first one.
 *
 * `validIds` comes from live state because stages can now be renamed, added and
 * removed; validating against a fixed map would reject every stage the user added.
 * An empty list means we cannot tell, so the value is passed through untouched
 * rather than rewritten to something arbitrary.
 */
function coerceStageId(value, validIds = []) {
  const id = String(value || "").trim();
  if (!validIds.length) return id;
  return validIds.includes(id) ? id : validIds[0];
}

/**
 * Read a linked/imported workbook into the three app slices.
 *
 * Every slice is independent: a sheet that is missing, empty, or entirely
 * unreadable comes back as `null`, and the caller leaves that part of the app
 * state alone. Within a sheet, a row that cannot be read is skipped rather
 * than failing the import.
 */
export function readWorkbook(arrayBuffer, validStageIds = []) {
  const workbook = XLSX.read(arrayBuffer, { type: "array", cellDates: true });
  const result = { stages: null, subitems: null, milestones: null };

  const stageSheet = findSheet(workbook, "Stages");
  if (stageSheet) {
    // Dates only. Which stages are toggled on is a local UI choice and is
    // never overwritten by an import, so no `active` is read or returned.
    const stages = rowsOf(stageSheet)
      .map((row) => ({
        id: String(row.id || "").trim(),
        start: coerceDate(row.start),
        end: coerceDate(row.end),
      }))
      .filter(
        (stage) =>
          (!validStageIds.length || validStageIds.includes(stage.id)) &&
          stage.start &&
          stage.end &&
          parseIsoDate(stage.start) <= parseIsoDate(stage.end)
      );
    if (stages.length) result.stages = stages;
  }

  const activitySheet = findSheet(workbook, "Activities");
  if (activitySheet) {
    const activities = rowsOf(activitySheet)
      .map((row, index) => ({
        id: Number(row.id) || index + 1,
        stage: coerceStageId(row.stage, validStageIds),
        label: String(row.label || "").trim(),
        start: coerceDate(row.start),
        end: coerceDate(row.end),
        budget: coerceMoney(row.budget),
        spent: coerceMoney(row.spent),
      }))
      .filter((activity) => activity.label && activity.start && activity.end);
    if (activities.length) result.subitems = activities;
  }

  const milestoneSheet = findSheet(workbook, "Milestones");
  if (milestoneSheet) {
    const milestones = rowsOf(milestoneSheet)
      .map((row, index) => ({
        id: Number(row.id) || index + 1,
        stage: coerceStageId(row.stage, validStageIds),
        label: String(row.label || "").trim(),
        date: coerceDate(row.date),
        status: MILESTONE_STATUSES.includes(String(row.status).trim())
          ? String(row.status).trim()
          : "upcoming",
      }))
      .filter((milestone) => milestone.label && milestone.date);
    if (milestones.length) result.milestones = milestones;
  }

  return result;
}

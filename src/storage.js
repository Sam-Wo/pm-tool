/**
 * localStorage persistence for the ADX-101 PM tool.
 *
 * Everything the user can edit - stages, activities, milestones, tasks and the
 * dark-mode flag - is written to one key in the current browser. There is no
 * server and no shared state: two reviewers never see each other's changes.
 *
 * The saved blob carries a schema version. A blob written by an older build is
 * discarded wholesale on load, and each slice is shape-checked on top of that,
 * so a schema change cannot leave someone stuck on broken saved state with no
 * way back to the example data except clearing their browser.
 *
 * Every entry point swallows its own errors. localStorage throws in private
 * browsing and when the quota is full, and neither is worth taking the app down
 * for: a failed save just means this browser does not remember.
 */

/** The one key everything is stored under. */
export const STORAGE_KEY = "adx101-pm-tool";

/**
 * Schema version of the persisted blob. Bump this whenever the shape of a saved
 * slice changes; `loadState` then treats every older save as absent.
 */
export const STORAGE_VERSION = 1;

/**
 * Read the persisted state.
 *
 * @returns {object|null} the saved blob (`{ v, savedAt, stages, subitems,
 *   milestones, tasks, dark }`), or null when there is nothing saved, the save
 *   is from an older schema version, or it cannot be read or parsed.
 */
export function loadState() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw);
    // A blob from a different schema version is treated as no save at all.
    if (!parsed || parsed.v !== STORAGE_VERSION) return null;
    return parsed;
  } catch {
    return null;
  }
}

/**
 * Write the state, stamping it with the schema version and the save time. The
 * header's "saved locally HH:MM" reads back the `savedAt` this writes.
 *
 * @param {object} state - the slices to persist, e.g.
 *   `{ stages, subitems, milestones, tasks, dark }`.
 * @returns {boolean} true if the write succeeded. Callers use this to decide
 *   whether to update the "saved locally" time, so a failed save stays visible
 *   as a stale timestamp rather than a lie.
 */
export function saveState(state) {
  try {
    localStorage.setItem(
      STORAGE_KEY,
      JSON.stringify({ v: STORAGE_VERSION, savedAt: Date.now(), ...state })
    );
    return true;
  } catch {
    return false;
  }
}

/**
 * Drop the saved state. Behind the header's "reset to example data" link; the
 * caller re-seeds its own React state afterwards.
 */
export function clearState() {
  try {
    localStorage.removeItem(STORAGE_KEY);
  } catch {
    // Nothing to do: if it cannot be removed it also could not be written.
  }
}

/**
 * Take one slice out of a loaded blob, or fall back to the seed data if the
 * saved value no longer has the shape this build expects.
 *
 * The check is deliberately cheap: the slice must be a non-empty array, and -
 * when `requiredField` is given - every element must define that field. That is
 * enough to catch a renamed or restructured record without walking every key, and
 * an empty array is rejected too, since there is no way to tell an intentionally
 * emptied list from a slice that failed to migrate.
 *
 * @param {object|null} persisted - the blob from `loadState`, or null.
 * @param {string} key - which slice to take, e.g. "stages".
 * @param {Array} seed - example data to use when the slice is missing or wrong.
 * @param {string} [requiredField] - a field every element must define, e.g. "start".
 * @returns {Array} the persisted slice, or `seed`.
 */
export function hydrateSlice(persisted, key, seed, requiredField) {
  const slice = persisted?.[key];
  if (!Array.isArray(slice) || slice.length === 0) return seed;
  if (requiredField && !slice.every((item) => item && item[requiredField] !== undefined)) {
    return seed;
  }
  return slice;
}

/**
 * The record equivalent of `hydrateSlice`, for a slice that is one object rather
 * than a list - currently just the program record.
 *
 * Any key the saved record is missing falls back to the seed's value, so adding
 * a field to the program in a later build does not strand anyone on a save that
 * predates it. That is also why adding `program` to the blob did NOT need a
 * STORAGE_VERSION bump: an older save simply has no `program` key and gets the
 * seed, while everything the user had already edited is kept.
 *
 * @param {object|null} persisted - the blob from `loadState`, or null.
 * @param {string} key - which slice to take, e.g. "program".
 * @param {object} seed - example data to fall back to, per missing key.
 * @returns {object} the persisted record merged over the seed.
 */
export function hydrateRecord(persisted, key, seed) {
  const record = persisted?.[key];
  if (!record || typeof record !== "object" || Array.isArray(record)) return seed;
  const merged = { ...seed };
  for (const field of Object.keys(seed)) {
    if (typeof record[field] === "string" && record[field].trim() !== "") {
      merged[field] = record[field];
    }
  }
  return merged;
}

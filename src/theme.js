/**
 * Colour palettes and status colour maps for the ADX-101 PM tool.
 *
 * A theme is a flat object of colour tokens. `App` picks one and passes it down
 * to every component as a `theme` prop; components read tokens by name
 * (`theme.textMuted`, `theme.border`, ...), so the token names here are fixed.
 *
 * Both palettes carry a `mode` token ("light" / "dark"). That is not decoration:
 * `badgeStyle` uses `theme.mode` to look up the matching badge palette, so a
 * component only ever needs the theme object itself.
 *
 * Light is the default (see App).
 */

/** Light palette. Default. */
export const LIGHT_THEME = {
  mode: "light",
  bg: "#F7F8FC",
  card: "#FFFFFF",
  surface: "#F1F3F9",
  border: "#DDE3EE",
  borderMid: "#C4CEDF",
  navBg: "#FFFFFF",
  textPrimary: "#0F172A",
  textSecondary: "#64748B",
  textMuted: "#94A3B8",
  shadow: "0 1px 2px rgba(15,23,42,.06), 0 1px 12px rgba(15,23,42,.04)",
  grid: "#E7ECF5",
};

/** Dark palette. Same token names as LIGHT_THEME, token for token. */
export const DARK_THEME = {
  mode: "dark",
  bg: "#0D1117",
  card: "#131925",
  surface: "#0F1419",
  border: "#1E2840",
  borderMid: "#2A3652",
  navBg: "#10151F",
  textPrimary: "#E0E6F0",
  textSecondary: "#7B8BA8",
  textMuted: "#4B5673",
  shadow: "0 1px 2px rgba(0,0,0,.4)",
  grid: "#1B2337",
};

/**
 * Pick a palette.
 *
 * @param {"light"|"dark"|boolean} mode - "dark" or true selects the dark palette.
 * @returns {object} one of LIGHT_THEME / DARK_THEME.
 */
export function getTheme(mode) {
  return mode === "dark" || mode === true ? DARK_THEME : LIGHT_THEME;
}

/**
 * Badge colours, per theme mode, as [background, foreground] pairs.
 *
 * Several status vocabularies share this one map: milestones use
 * complete / in_progress / upcoming, CRO contracts use active / pending /
 * complete, and tasks use done / in_progress / pending. Synonyms are repeated
 * verbatim rather than aliased so a lookup never has to normalise first.
 */
export const BADGE_COLORS = {
  light: {
    complete: ["#DCFCE7", "#16A34A"],
    done: ["#DCFCE7", "#16A34A"],
    active: ["#DCFCE7", "#16A34A"],
    in_progress: ["#FEF9C3", "#CA8A04"],
    upcoming: ["#F1F5F9", "#64748B"],
    pending: ["#F1F5F9", "#64748B"],
  },
  dark: {
    complete: ["#173322", "#34D399"],
    done: ["#173322", "#34D399"],
    active: ["#173322", "#34D399"],
    in_progress: ["#2E2108", "#FBBF24"],
    upcoming: ["#141E34", "#4B6388"],
    pending: ["#141E34", "#4B6388"],
  },
};

/**
 * Inline style for a status badge: `{ background, color }`.
 * An unknown status falls back to the neutral "upcoming" pair rather than
 * rendering an unstyled badge.
 *
 * @param {object} theme - a palette (its `mode` selects the badge set).
 * @param {string} status - complete | done | active | in_progress | upcoming | pending.
 */
export function badgeStyle(theme, status) {
  const palette = BADGE_COLORS[theme.mode];
  const [background, color] = palette[status] || palette.upcoming;
  return { background, color };
}

/**
 * Milestone dot colours on the Gantt chart and in the detail card.
 * Same three statuses in both modes: the dots sit on coloured stage tracks,
 * so they are not theme-dependent.
 */
export const STATUS_COLORS = {
  complete: "#22C55E",
  in_progress: "#F59E0B",
  upcoming: "#94A3B8",
};

/** Task priority dot colours. Mode-independent, as above. */
export const PRIORITY_COLORS = {
  high: "#EF4444",
  medium: "#F59E0B",
  low: "#64748B",
};

/** Sort weight for task priority: high first, low last. */
export const PRIORITY_ORDER = {
  high: 0,
  medium: 1,
  low: 2,
};

/** Human-readable text inside a status badge, keyed by raw status value. */
export const STATUS_LABELS = {
  complete: "Complete",
  in_progress: "In progress",
  upcoming: "Upcoming",
  pending: "Pending",
  done: "Done",
  active: "Active",
};

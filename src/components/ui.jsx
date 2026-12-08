/**
 * Shared presentational primitives.
 *
 * Every export takes a `theme` prop and reads colour tokens off it by name
 * (`card`, `border`, `surface`, `textPrimary`, `textSecondary`, `textMuted`,
 * `borderMid`, `shadow`, `mode`). Nothing here holds state or imports program
 * data, so these stay safe to use from any tab.
 */

/**
 * Badge background/foreground pairs, keyed by theme mode then status.
 * Kept local so ui.jsx has no module dependencies at all; it mirrors the
 * badge palette in theme.js.
 */
const BADGE_COLORS = {
  light: {
    complete: ['#DCFCE7', '#16A34A'],
    done: ['#DCFCE7', '#16A34A'],
    active: ['#DCFCE7', '#16A34A'],
    in_progress: ['#FEF9C3', '#CA8A04'],
    upcoming: ['#F1F5F9', '#64748B'],
    pending: ['#F1F5F9', '#64748B'],
  },
  dark: {
    complete: ['#173322', '#34D399'],
    done: ['#173322', '#34D399'],
    active: ['#173322', '#34D399'],
    in_progress: ['#2E2108', '#FBBF24'],
    upcoming: ['#141E34', '#4B6388'],
    pending: ['#141E34', '#4B6388'],
  },
};

/** Human labels for the status values a Badge can be given. */
const STATUS_LABELS = {
  complete: 'Complete',
  in_progress: 'In progress',
  upcoming: 'Upcoming',
  pending: 'Pending',
  done: 'Done',
  active: 'Active',
};

/** Unknown statuses fall back to the neutral "upcoming" pair. */
function badgeStyle(theme, status) {
  const palette = BADGE_COLORS[theme.mode];
  const [background, color] = palette[status] || palette.upcoming;
  return { background, color };
}

/**
 * Panel surface. `pad` sets the padding; pass `pad={0}` when the panel holds a
 * full-bleed table and supplies its own padding. Extra props land on the div.
 */
export function Card({ theme, children, style, pad = 18, ...rest }) {
  return (
    <div
      {...rest}
      style={{
        background: theme.card,
        border: `1px solid ${theme.border}`,
        borderRadius: 12,
        padding: pad,
        boxShadow: theme.shadow,
        ...style,
      }}
    >
      {children}
    </div>
  );
}

/** Headline number in a Card, with an optional coloured spine down the left edge. */
export function KPI({ theme, label, value, sub, accent }) {
  return (
    <Card theme={theme} style={{ position: 'relative', overflow: 'hidden' }}>
      {accent && (
        <div
          style={{
            position: 'absolute',
            left: 0,
            top: 0,
            bottom: 0,
            width: 3,
            background: accent,
          }}
        />
      )}
      <div
        style={{
          fontSize: 11,
          fontWeight: 700,
          letterSpacing: '.07em',
          textTransform: 'uppercase',
          color: theme.textMuted,
        }}
      >
        {label}
      </div>
      <div
        style={{
          fontSize: 27,
          fontWeight: 700,
          color: theme.textPrimary,
          marginTop: 8,
          lineHeight: 1.1,
        }}
      >
        {value}
      </div>
      {sub && (
        <div style={{ fontSize: 12, color: theme.textSecondary, marginTop: 5 }}>
          {sub}
        </div>
      )}
    </Card>
  );
}

/** Status pill. Falls back to a label for the status when no children are given. */
export function Badge({ theme, status, children }) {
  return (
    <span
      style={{
        ...badgeStyle(theme, status),
        display: 'inline-block',
        padding: '3px 9px',
        borderRadius: 20,
        fontSize: 11,
        fontWeight: 700,
        whiteSpace: 'nowrap',
      }}
    >
      {children || STATUS_LABELS[status] || status}
    </span>
  );
}

/** Horizontal bar. `value` is a percentage and is clamped to 0-100. */
export function Progress({ theme, value, color, height = 6 }) {
  return (
    <div
      style={{
        background: theme.surface,
        borderRadius: 99,
        height,
        overflow: 'hidden',
        width: '100%',
      }}
    >
      <div
        style={{
          width: `${Math.max(0, Math.min(100, value))}%`,
          height: '100%',
          background: color,
          borderRadius: 99,
          transition: 'width .3s ease',
        }}
      />
    </div>
  );
}

export function Button({ theme, children, variant = 'default', style, ...rest }) {
  const variants = {
    default: {
      background: theme.card,
      color: theme.textPrimary,
      border: `1px solid ${theme.borderMid}`,
    },
    primary: {
      background: '#4F7BF7',
      color: '#fff',
      border: '1px solid #4F7BF7',
    },
    subtle: {
      background: theme.surface,
      color: theme.textSecondary,
      border: `1px solid ${theme.border}`,
    },
    ghost: {
      background: 'transparent',
      color: theme.textSecondary,
      border: '1px solid transparent',
    },
  };

  return (
    <button
      {...rest}
      style={{
        ...variants[variant],
        borderRadius: 8,
        padding: '7px 13px',
        fontSize: 12.5,
        fontWeight: 600,
        cursor: 'pointer',
        display: 'inline-flex',
        alignItems: 'center',
        gap: 6,
        ...style,
      }}
    >
      {children}
    </button>
  );
}

/** Table header cell. */
export function TH({ theme, children, align = 'left', style }) {
  return (
    <th
      style={{
        textAlign: align,
        padding: '10px 12px',
        fontSize: 11,
        fontWeight: 700,
        letterSpacing: '.05em',
        textTransform: 'uppercase',
        color: theme.textMuted,
        borderBottom: `1px solid ${theme.border}`,
        whiteSpace: 'nowrap',
        ...style,
      }}
    >
      {children}
    </th>
  );
}

/** Table body cell. */
export function TD({ theme, children, align = 'left', style }) {
  return (
    <td
      style={{
        textAlign: align,
        padding: '11px 12px',
        fontSize: 13,
        color: theme.textPrimary,
        borderBottom: `1px solid ${theme.border}`,
        ...style,
      }}
    >
      {children}
    </td>
  );
}

import React, { useEffect, useRef, useState } from 'react';
import { STAGES_META } from '../data.js';
import { STATUS_COLORS, STATUS_LABELS } from '../theme.js';
import {
  DEFAULT_WINDOW,
  windowBounds,
  axisYears,
  parseDate,
  toISODate,
  timelinePct,
  snapToMonth,
  snapToDay,
  formatDate,
  daysBetween,
  formatCompactCurrency,
} from '../utils.js';

// The chart window is a user setting (see utils.js DEFAULT_WINDOW). Every bar
// position is a percentage of whatever window is currently set, and the axis
// labels are derived from it, so narrowing the window drops years rather than
// leaving empty columns.

// Track geometry, in pixels. A track is one stage: its own bar, then one row per
// activity, then the milestone dots.
const LABEL_COLUMN_WIDTH = 116;
const STAGE_BAR_TOP = 8;
const STAGE_BAR_HEIGHT = 22;
const ACTIVITY_TOP = 36; // first activity row, measured from the top of the track
const ACTIVITY_ROW_HEIGHT = 18;
const ACTIVITY_BAR_HEIGHT = 13;
const TRACK_BOTTOM_PADDING = 22; // room under the last activity row for the milestone dots

// A drag may never shrink a bar below one week.
const MIN_DURATION_MS = 7 * 864e5;

const trackHeight = (activityCount) =>
  ACTIVITY_TOP + activityCount * ACTIVITY_ROW_HEIGHT + TRACK_BOTTOM_PADDING;

// Milestone dots sit just under the last activity row, inside the bottom padding.
const milestoneTop = (activityCount) => ACTIVITY_TOP + activityCount * ACTIVITY_ROW_HEIGHT + 2;

/**
 * Work out where a bar should sit mid-drag.
 *
 * `drag.msPerPx` converts horizontal pixels into milliseconds, so a pointer delta
 * becomes a date delta without ever reading back the rendered bar position.
 * Dragging the body shifts both dates; dragging an edge moves only that date and
 * is stopped by MIN_DURATION_MS against the other, fixed, end.
 */
function computeDragDates(drag, clientX) {
  const deltaMs = (clientX - drag.startX) * drag.msPerPx;
  let start = drag.origStart;
  let end = drag.origEnd;

  if (drag.mode === 'move') {
    start += deltaMs;
    end += deltaMs;
  } else if (drag.mode === 'start') {
    start = Math.min(drag.origStart + deltaMs, drag.origEnd - MIN_DURATION_MS);
  } else {
    end = Math.max(drag.origEnd + deltaMs, drag.origStart + MIN_DURATION_MS);
  }

  // Clamp to the chart edges captured at mousedown, not to a fixed window.
  start = Math.max(start, drag.minMs);
  end = Math.min(end, drag.maxMs);

  return { kind: drag.kind, id: drag.id, mode: drag.mode, start, end };
}

/** A small coloured dot. ui.jsx's export list is fixed, so this lives here. */
export function Dot({ color, size = 9, style }) {
  return (
    <span
      style={{
        display: 'inline-block',
        width: size,
        height: size,
        borderRadius: '50%',
        background: color,
        flex: '0 0 auto',
        ...style,
      }}
    />
  );
}

/** The grab strip at either end of a bar. `thin` is the activity-sized variant. */
function DragHandle({ side, thin, onMouseDown }) {
  return (
    <div
      onMouseDown={onMouseDown}
      style={{
        position: 'absolute',
        [side]: -3,
        top: 0,
        bottom: 0,
        width: thin ? 7 : 9,
        cursor: 'ew-resize',
      }}
    >
      <div
        style={{
          position: 'absolute',
          [side]: thin ? 3 : 4,
          top: thin ? 3 : 6,
          bottom: thin ? 3 : 6,
          width: 2,
          background: 'rgba(255,255,255,.75)',
          borderRadius: 2,
        }}
      />
    </div>
  );
}

/** The card that opens below the chart when an activity bar or milestone dot is clicked. */
function DetailCard({ theme, selected, onClose }) {
  const { kind, item } = selected;
  const stage = stageMeta[item.stage];

  const relativeToToday = (date) => {
    const days = daysBetween(new Date(), date);
    return days >= 0 ? `in ${days} days` : `${Math.abs(days)} days ago`;
  };

  return (
    <div
      style={{
        marginTop: 14,
        border: `1px solid ${theme.border}`,
        background: theme.surface,
        borderRadius: 10,
        padding: 14,
        display: 'flex',
        gap: 14,
        alignItems: 'flex-start',
      }}
    >
      {kind === 'milestone' ? (
        <Dot color={STATUS_COLORS[item.status]} size={10} style={{ marginTop: 5 }} />
      ) : (
        <span
          style={{
            width: 14,
            height: 9,
            background: `${stage.color}CC`,
            border: `1px solid ${stage.color}`,
            borderRadius: 3,
            marginTop: 4,
            flex: '0 0 auto',
          }}
        />
      )}

      <div style={{ flex: 1 }}>
        <div style={{ fontSize: 14, fontWeight: 700, color: theme.textPrimary }}>{item.label}</div>
        <div style={{ fontSize: 12, color: theme.textSecondary, marginTop: 4 }}>
          {kind === 'milestone' ? (
            <>
              {stage.label} · milestone · {formatDate(item.date)} · {STATUS_LABELS[item.status]} ·{' '}
              {relativeToToday(item.date)}
            </>
          ) : (
            <>
              {stage.label} · activity · {formatDate(item.start)} to {formatDate(item.end)} ·{' '}
              {daysBetween(item.start, item.end)} days · ends {relativeToToday(item.end)}
              <br />
              {formatCompactCurrency(item.budget)} allocated · {formatCompactCurrency(item.spent)} spent
              {Number(item.budget) > 0 &&
                ` · ${Math.round((Number(item.spent) / Number(item.budget)) * 100)}% utilized`}
            </>
          )}
        </div>
      </div>

      <button
        onClick={onClose}
        style={{
          background: 'none',
          border: 'none',
          color: theme.textMuted,
          cursor: 'pointer',
          fontSize: 16,
          lineHeight: 1,
        }}
      >
        ×
      </button>
    </div>
  );
}

/**
 * The Gantt chart. Presentational: it owns nothing but the in-flight drag, and
 * reports finished drags through onStageDates / onSubDates as ISO date strings.
 */
export default function Gantt({
  theme,
  stages,
  subitems,
  milestones,
  onStageDates,
  onSubDates,
  selected,
  onSelect,
  // The visible date range, and the live stage metadata. Both are App state now:
  // the window because a programme should not be stuck with the seed's years, and
  // the metadata because stages can be renamed, recoloured, added and removed.
  window: chartWindow = DEFAULT_WINDOW,
  stageMeta = STAGES_META,
}) {
  const bounds = windowBounds(chartWindow);
  const years = axisYears(chartWindow);
  const trackAreaRef = useRef(null);
  // The drag origin (pixels and dates at mousedown). A ref, because the window
  // listeners below are registered once per drag and must not close over stale state.
  const dragRef = useRef(null);
  // The latest computed dates, mirrored into a ref so mouseup can read them
  // without waiting for a re-render.
  const liveDatesRef = useRef(null);
  const [liveDates, setLiveDates] = useState(null);
  const [dragging, setDragging] = useState(false);

  useEffect(() => {
    if (!dragging) return undefined;

    const handleMouseMove = (event) => {
      const drag = dragRef.current;
      if (!drag) return;
      const next = computeDragDates(drag, event.clientX);
      liveDatesRef.current = next;
      setLiveDates(next);
    };

    const handleMouseUp = () => {
      const result = liveDatesRef.current;
      if (result) {
        // Snapping happens only on release, so the bar tracks the pointer freely
        // while dragging. Stages land on the nearest month boundary, activities on
        // the day they were dropped.
        const snap = result.kind === 'stage' ? snapToMonth : snapToDay;
        const start = toISODate(snap(new Date(result.start)));
        const end = toISODate(snap(new Date(result.end)));
        if (result.kind === 'stage') onStageDates(result.id, start, end);
        else onSubDates(result.id, start, end);
      }
      dragRef.current = null;
      liveDatesRef.current = null;
      setLiveDates(null);
      setDragging(false);
      document.body.style.cursor = '';
    };

    window.addEventListener('mousemove', handleMouseMove);
    window.addEventListener('mouseup', handleMouseUp);
    return () => {
      window.removeEventListener('mousemove', handleMouseMove);
      window.removeEventListener('mouseup', handleMouseUp);
    };
  }, [dragging, onStageDates, onSubDates]);

  function startDrag(event, kind, item, mode) {
    event.preventDefault();
    event.stopPropagation();
    // The track area is the 100% that every percentage is measured against, so its
    // pixel width is what turns a pointer delta into a span of time.
    const trackWidth = trackAreaRef.current?.clientWidth || 1;
    dragRef.current = {
      kind,
      id: item.id,
      mode,
      startX: event.clientX,
      msPerPx: bounds.spanMs / trackWidth,
      minMs: +bounds.start,
      maxMs: +bounds.end,
      origStart: +parseDate(item.start),
      origEnd: +parseDate(item.end),
    };
    liveDatesRef.current = {
      kind,
      id: item.id,
      mode,
      start: dragRef.current.origStart,
      end: dragRef.current.origEnd,
    };
    setLiveDates(liveDatesRef.current);
    setDragging(true);
    document.body.style.cursor = mode === 'move' ? 'grabbing' : 'ew-resize';
  }

  // Bar position, preferring the in-flight drag dates over the stored ones so the
  // bar follows the pointer before any state has changed.
  const barGeometry = (kind, item) => {
    const isLive = liveDates && liveDates.kind === kind && liveDates.id === item.id;
    const startMs = isLive ? liveDates.start : +parseDate(item.start);
    const endMs = isLive ? liveDates.end : +parseDate(item.end);
    const rawLeft = ((startMs - bounds.start) / bounds.spanMs) * 100;
    const rawWidth = ((endMs - startMs) / bounds.spanMs) * 100;
    const left = Math.max(0, rawLeft);
    const right = Math.min(100, rawLeft + rawWidth);
    return {
      live: isLive,
      startMs,
      endMs,
      // Visible when it overlaps the window at all. Zero-width overlaps count, so
      // a milestone-like single day on the edge still shows.
      visible: rawLeft + rawWidth >= 0 && rawLeft <= 100,
      clippedStart: rawLeft < 0,
      clippedEnd: rawLeft + rawWidth > 100,
      left,
      width: Math.max(0, right - left),
    };
  };

  const todayPct = timelinePct(new Date(), chartWindow);
  const isSelected = (kind, id) => selected && selected.kind === kind && selected.item.id === id;

  return (
    <div style={{ userSelect: dragging ? 'none' : 'auto' }}>
      {/* Year axis */}
      <div style={{ display: 'flex', marginBottom: 4 }}>
        <div style={{ width: LABEL_COLUMN_WIDTH, flex: `0 0 ${LABEL_COLUMN_WIDTH}px` }} />
        <div style={{ position: 'relative', flex: 1, height: 22 }}>
          {years.map((year) => {
            const left = timelinePct(new Date(year, 0, 1), chartWindow);
            return (
              <div
                key={year}
                style={{
                  position: 'absolute',
                  left: `${left}%`,
                  width: `${timelinePct(new Date(year + 1, 0, 1), chartWindow) - left}%`,
                  borderLeft: `1px solid ${theme.border}`,
                  fontSize: 11,
                  fontWeight: 700,
                  color: theme.textMuted,
                  paddingLeft: 6,
                  letterSpacing: '.04em',
                }}
              >
                {year}
              </div>
            );
          })}
        </div>
      </div>

      <div style={{ display: 'flex' }}>
        {/* Row labels */}
        <div style={{ width: LABEL_COLUMN_WIDTH, flex: `0 0 ${LABEL_COLUMN_WIDTH}px` }}>
          {stages.map((stage) => {
            const activities = subitems.filter((activity) => activity.stage === stage.id);
            return (
              <div
                key={stage.id}
                style={{
                  height: trackHeight(activities.length),
                  paddingRight: 10,
                  paddingTop: STAGE_BAR_TOP + 3,
                }}
              >
                <div
                  title={stageMeta[stage.id].label}
                  style={{
                    display: 'flex',
                    alignItems: 'center',
                    gap: 7,
                    fontSize: 12,
                    fontWeight: 700,
                    color: theme.textSecondary,
                    // The label column is a fixed width, so a long stage name is cut
                    // rather than allowed to push the chart out of alignment.
                    whiteSpace: 'nowrap',
                    overflow: 'hidden',
                    textOverflow: 'ellipsis',
                  }}
                >
                  <Dot color={stageMeta[stage.id].color} size={8} />
                  <span
                    style={{ overflow: 'hidden', textOverflow: 'ellipsis' }}
                  >
                    {stageMeta[stage.id].label}
                  </span>
                </div>
                <div
                  style={{ fontSize: 10, color: theme.textMuted, marginTop: 3, paddingLeft: 15 }}
                >
                  {activities.length} {activities.length === 1 ? 'activity' : 'activities'}
                </div>
              </div>
            );
          })}
        </div>

        {/* Plot area */}
        <div ref={trackAreaRef} style={{ position: 'relative', flex: 1 }}>
          {years.map((year) => (
            <div
              key={year}
              style={{
                position: 'absolute',
                left: `${timelinePct(new Date(year, 0, 1), chartWindow)}%`,
                top: 0,
                bottom: 0,
                borderLeft: `1px solid ${theme.grid}`,
              }}
            />
          ))}

          {todayPct >= 0 && todayPct <= 100 && (
            <div style={{ position: 'absolute', left: `${todayPct}%`, top: -2, bottom: 0, zIndex: 8 }}>
              <div style={{ width: 2, height: '100%', background: '#EF4444', opacity: 0.85 }} />
              <div
                style={{
                  position: 'absolute',
                  top: -18,
                  left: -18,
                  fontSize: 9,
                  fontWeight: 800,
                  letterSpacing: '.08em',
                  color: '#EF4444',
                }}
              >
                TODAY
              </div>
            </div>
          )}

          {stages.map((stage) => {
            const meta = stageMeta[stage.id];
            const activities = subitems.filter((activity) => activity.stage === stage.id);
            const stageBar = barGeometry('stage', stage);
            const dotsTop = milestoneTop(activities.length);
            // The stored stage window, used to flag activities that fall outside it.
            const stageStart = parseDate(stage.start);
            const stageEnd = parseDate(stage.end);

            return (
              <div
                key={stage.id}
                style={{ position: 'relative', height: trackHeight(activities.length) }}
              >
                {/* Track backdrop */}
                <div
                  style={{
                    position: 'absolute',
                    left: 0,
                    right: 0,
                    top: 2,
                    bottom: 6,
                    background: theme.surface,
                    opacity: 0.55,
                    borderRadius: 8,
                  }}
                />

                {/* Stage bar */}
                <div
                  onMouseDown={(event) => startDrag(event, 'stage', stage, 'move')}
                  title={`${meta.label} — drag to shift, drag an edge to resize`}
                  style={{
                    position: 'absolute',
                    left: `${stageBar.left}%`,
                    width: `${Math.max(stageBar.width, 0.4)}%`,
                    top: STAGE_BAR_TOP,
                    height: STAGE_BAR_HEIGHT,
                    background: meta.color,
                    borderRadius: 6,
                    cursor: 'grab',
                    boxShadow: stageBar.live
                      ? `0 0 0 2px ${theme.card}, 0 0 0 4px ${meta.color}55`
                      : 'none',
                    display: 'flex',
                    alignItems: 'center',
                    zIndex: 4,
                  }}
                >
                  <DragHandle
                    side="left"
                    onMouseDown={(event) => startDrag(event, 'stage', stage, 'start')}
                  />
                  <DragHandle
                    side="right"
                    onMouseDown={(event) => startDrag(event, 'stage', stage, 'end')}
                  />
                  <span
                    style={{
                      fontSize: 10.5,
                      fontWeight: 700,
                      color: 'rgba(255,255,255,.95)',
                      padding: '0 14px',
                      whiteSpace: 'nowrap',
                      overflow: 'hidden',
                      textOverflow: 'ellipsis',
                      pointerEvents: 'none',
                    }}
                  >
                    {meta.label}
                  </span>
                </div>

                {/* Activity bars */}
                {activities.map((activity, index) => {
                  const bar = barGeometry('sub', activity);
                  // Entirely outside the chart window: nothing to draw. The activity
                  // still exists and still shows on the Budget tab; only the bar is gone.
                  if (!bar.visible) return null;
                  // Never auto-corrected: either the stage or the activity may be wrong.
                  const outsideStage =
                    parseDate(activity.start) < stageStart || parseDate(activity.end) > stageEnd;
                  const picked = isSelected('sub', activity.id);

                  return (
                    <div
                      key={activity.id}
                      onMouseDown={(event) => startDrag(event, 'sub', activity, 'move')}
                      onClick={() => onSelect(picked ? null : { kind: 'sub', item: activity })}
                      title={`${activity.label} — ${formatDate(activity.start)} to ${formatDate(
                        activity.end
                      )} — ${formatCompactCurrency(activity.spent)} of ${formatCompactCurrency(
                        activity.budget
                      )} spent${outsideStage ? ' (outside the stage window)' : ''}`}
                      style={{
                        position: 'absolute',
                        left: `${bar.left}%`,
                        width: `${Math.max(bar.width, 0.3)}%`,
                        top: ACTIVITY_TOP + index * ACTIVITY_ROW_HEIGHT,
                        height: ACTIVITY_BAR_HEIGHT,
                        background: `${meta.color}CC`,
                        borderRadius: 4,
                        border: outsideStage ? '1px dashed #EF4444' : `1px solid ${meta.color}`,
                        cursor: 'grab',
                        display: 'flex',
                        alignItems: 'center',
                        zIndex: 4,
                        boxShadow:
                          picked || bar.live
                            ? `0 0 0 2px ${theme.card}, 0 0 0 3px ${meta.color}`
                            : 'none',
                      }}
                    >
                      <DragHandle
                        side="left"
                        thin
                        onMouseDown={(event) => startDrag(event, 'sub', activity, 'start')}
                      />
                      <DragHandle
                        side="right"
                        thin
                        onMouseDown={(event) => startDrag(event, 'sub', activity, 'end')}
                      />
                      <span
                        style={{
                          fontSize: 9,
                          fontWeight: 700,
                          color: '#fff',
                          padding: '0 8px',
                          whiteSpace: 'nowrap',
                          overflow: 'hidden',
                          textOverflow: 'ellipsis',
                          pointerEvents: 'none',
                          letterSpacing: '.01em',
                        }}
                      >
                        {activity.label}
                      </span>
                    </div>
                  );
                })}

                {/* Live date label, rendered in whichever track owns the dragged bar */}
                {liveDates &&
                  ((liveDates.kind === 'stage' && liveDates.id === stage.id) ||
                    (liveDates.kind === 'sub' &&
                      activities.some((activity) => activity.id === liveDates.id))) && (
                    <div
                      style={{
                        position: 'absolute',
                        left: `${((liveDates.start - bounds.start) / bounds.spanMs) * 100}%`,
                        top: -6,
                        zIndex: 20,
                        background: theme.textPrimary,
                        color: theme.card,
                        fontSize: 10.5,
                        fontWeight: 700,
                        padding: '3px 8px',
                        borderRadius: 6,
                        whiteSpace: 'nowrap',
                      }}
                    >
                      {formatDate(new Date(liveDates.start))} → {formatDate(new Date(liveDates.end))}
                      <span style={{ opacity: 0.6, fontWeight: 600 }}>
                        {'  '}({daysBetween(new Date(liveDates.start), new Date(liveDates.end))}d)
                      </span>
                    </div>
                  )}

                {/* Milestone dots */}
                {milestones
                  .filter((milestone) => milestone.stage === stage.id)
                  .map((milestone) => {
                    const left = timelinePct(milestone.date, chartWindow);
                    if (left < 0 || left > 100) return null;
                    const picked = isSelected('milestone', milestone.id);

                    return (
                      <div
                        key={milestone.id}
                        // Swallow the mousedown so clicking a dot never starts a bar drag.
                        onMouseDown={(event) => event.stopPropagation()}
                        onClick={() =>
                          onSelect(picked ? null : { kind: 'milestone', item: milestone })
                        }
                        title={`${milestone.label} — ${formatDate(milestone.date)}`}
                        style={{
                          position: 'absolute',
                          left: `${left}%`,
                          top: dotsTop,
                          width: picked ? 13 : 10,
                          height: picked ? 13 : 10,
                          marginLeft: picked ? -6.5 : -5,
                          borderRadius: '50%',
                          background: STATUS_COLORS[milestone.status] || STATUS_COLORS.upcoming,
                          border: `2px solid ${theme.card}`,
                          boxShadow: picked
                            ? `0 0 0 2px ${STATUS_COLORS[milestone.status] || '#94A3B8'}`
                            : 'none',
                          cursor: 'pointer',
                          zIndex: 6,
                        }}
                      />
                    );
                  })}
              </div>
            );
          })}
        </div>
      </div>

      {/* Legend */}
      <div
        style={{
          display: 'flex',
          gap: 18,
          marginTop: 14,
          flexWrap: 'wrap',
          alignItems: 'center',
        }}
      >
        {[
          ['Complete', STATUS_COLORS.complete],
          ['In progress', STATUS_COLORS.in_progress],
          ['Upcoming', STATUS_COLORS.upcoming],
        ].map(([label, color]) => (
          <span
            key={label}
            style={{
              display: 'flex',
              alignItems: 'center',
              gap: 6,
              fontSize: 11.5,
              color: theme.textSecondary,
            }}
          >
            <Dot color={color} size={8} /> {label}
          </span>
        ))}

        <span
          style={{
            display: 'flex',
            alignItems: 'center',
            gap: 6,
            fontSize: 11.5,
            color: theme.textSecondary,
          }}
        >
          <span style={{ width: 2, height: 11, background: '#EF4444', display: 'inline-block' }} />{' '}
          Today
        </span>

        <span
          style={{
            display: 'flex',
            alignItems: 'center',
            gap: 6,
            fontSize: 11.5,
            color: theme.textSecondary,
          }}
        >
          <span
            style={{
              width: 14,
              height: 8,
              border: '1px dashed #EF4444',
              borderRadius: 3,
              display: 'inline-block',
            }}
          />{' '}
          Activity outside its stage window
        </span>

        <span style={{ fontSize: 11.5, color: theme.textMuted, marginLeft: 'auto' }}>
          Drag any bar to shift it, drag its edges to resize. Stages snap to months, activities to
          days.
        </span>
      </div>

      {selected && <DetailCard theme={theme} selected={selected} onClose={() => onSelect(null)} />}
    </div>
  );
}

import React, { useRef, useState } from 'react';
import { Card, Button } from './ui.jsx';
import Gantt, { Dot } from './Gantt.jsx';
import { parseDate, toISODate, nextId } from '../utils.js';
import { exportWorkbook } from '../excel.js';

/** Small uppercase heading used at the top of each panel, with an optional right slot. */
function SectionTitle({ theme, children, right }) {
  return (
    <div
      style={{
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'space-between',
        marginBottom: 14,
      }}
    >
      <div
        style={{
          fontSize: 13,
          fontWeight: 700,
          letterSpacing: '.04em',
          textTransform: 'uppercase',
          color: theme.textSecondary,
        }}
      >
        {children}
      </div>
      {right}
    </div>
  );
}

/** Shared styling for the editor's inputs and selects. */
function inputStyle(theme, overrides) {
  return {
    background: theme.mode === 'light' ? '#FFFFFF' : theme.surface,
    border: `1px solid ${theme.border}`,
    color: theme.textPrimary,
    borderRadius: 7,
    padding: '6px 8px',
    fontSize: 12.5,
    outline: 'none',
    width: '100%',
    ...overrides,
  };
}

const COMPACT_FIELD = { padding: '4px 6px', fontSize: 11 };

const MILESTONE_STATUSES = ['complete', 'in_progress', 'upcoming'];

/**
 * The Timeline tab: Excel toolbar, the editable stage / activity / milestone panel,
 * and the Gantt chart. All data lives in App; every edit here goes back up through
 * the setter props.
 */
export default function Timeline({
  theme,
  stages,
  subitems,
  milestones,
  setStages,
  setSubitems,
  setMilestones,
  excel,
  // Stage metadata is live state now (stages can be renamed, added and removed),
  // and the chart window is a user setting rather than a fixed five years.
  stageMeta,
  window: chartWindow,
  onWindowChange,
  onFitWindow,
  onUpdateStage,
  onAddStage,
  onRemoveStage,
}) {
  // The activity bar or milestone dot whose detail card is open, as { kind, item }.
  const [selected, setSelected] = useState(null);
  // Stage rows start collapsed: activities are numerous.
  const [expanded, setExpanded] = useState({});
  const fileInputRef = useRef(null);

  // The chart only shows stages that are toggled on (on the Overview tab), along
  // with their activities and milestones. The editor below shows everything.
  const activeStages = stages.filter((stage) => stage.active);
  const activeStageIds = new Set(activeStages.map((stage) => stage.id));
  const visibleSubitems = subitems.filter((activity) => activeStageIds.has(activity.stage));
  const visibleMilestones = milestones.filter((milestone) => activeStageIds.has(milestone.stage));

  const updateStageField = (id, field, value) =>
    setStages((list) => list.map((s) => (s.id === id ? { ...s, [field]: value } : s)));

  const setStageDates = (id, start, end) =>
    setStages((list) => list.map((s) => (s.id === id ? { ...s, start, end } : s)));

  const updateSubitemField = (id, field, value) =>
    setSubitems((list) => list.map((a) => (a.id === id ? { ...a, [field]: value } : a)));

  const setSubitemDates = (id, start, end) =>
    setSubitems((list) => list.map((a) => (a.id === id ? { ...a, start, end } : a)));

  // A new activity inherits its stage's window, and auto-expands that stage so the
  // row it was just added to is visible.
  const addActivity = (stageId) => {
    const stage = stages.find((s) => s.id === stageId);
    setSubitems((list) => [
      ...list,
      {
        id: nextId(list),
        stage: stageId,
        label: 'New activity',
        start: stage.start,
        end: stage.end,
        budget: 0,
        spent: 0,
      },
    ]);
    setExpanded((state) => ({ ...state, [stageId]: true }));
  };

  const removeActivity = (id) => {
    setSubitems((list) => list.filter((a) => a.id !== id));
    setSelected((current) =>
      current && current.kind === 'sub' && current.item.id === id ? null : current
    );
  };

  const updateMilestoneField = (id, field, value) =>
    setMilestones((list) => list.map((m) => (m.id === id ? { ...m, [field]: value } : m)));

  const addMilestone = () =>
    setMilestones((list) => [
      ...list,
      {
        id: nextId(list),
        stage: activeStages[0]?.id || 'ind',
        label: 'New milestone',
        date: toISODate(new Date()),
        status: 'upcoming',
      },
    ]);

  const removeMilestone = (id) => {
    setMilestones((list) => list.filter((m) => m.id !== id));
    setSelected((current) =>
      current && current.kind === 'milestone' && current.item.id === id ? null : current
    );
  };

  const syncStatus = excel.linkedName
    ? `Linked: ${excel.linkedName}${
        excel.lastSync ? ` · synced ${excel.lastSync.toLocaleTimeString()}` : ''
      }`
    : excel.lastSync
    ? `Imported · ${excel.lastSync.toLocaleTimeString()}`
    : 'Not linked';

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
      {/* Excel toolbar */}
      <Card theme={theme} pad={13}>
        <div style={{ display: 'flex', gap: 10, alignItems: 'center', flexWrap: 'wrap' }}>
          {/* Only rendered where the File System Access API exists (Chrome / Edge). */}
          {excel.supported && (
            <Button
              theme={theme}
              variant={excel.linkedName ? 'subtle' : 'primary'}
              onClick={excel.link}
            >
              🔗 {excel.linkedName ? 'Re-link Excel File' : 'Link Excel File'}
            </Button>
          )}

          <Button theme={theme} onClick={() => fileInputRef.current?.click()}>
            📥 Import .xlsx
          </Button>

          {/* The visible date range. Separate from any stage date: narrowing the
              window hides bars, it never edits them. */}
          <span
            style={{
              display: 'inline-flex',
              alignItems: 'center',
              gap: 6,
              marginLeft: 4,
              paddingLeft: 10,
              borderLeft: `1px solid ${theme.border}`,
            }}
          >
            <span style={{ fontSize: 11.5, color: theme.textMuted, fontWeight: 700 }}>
              Window
            </span>
            <input
              type="date"
              value={chartWindow?.start ?? ''}
              onChange={(event) => onWindowChange({ ...chartWindow, start: event.target.value })}
              title="First date shown on the chart"
              style={inputStyle(theme, { ...COMPACT_FIELD, width: 124 })}
            />
            <span style={{ fontSize: 11.5, color: theme.textMuted }}>to</span>
            <input
              type="date"
              value={chartWindow?.end ?? ''}
              onChange={(event) => onWindowChange({ ...chartWindow, end: event.target.value })}
              title="Last date shown on the chart"
              style={inputStyle(theme, { ...COMPACT_FIELD, width: 124 })}
            />
            <Button
              theme={theme}
              variant="subtle"
              onClick={onFitWindow}
              title="Fit the window to the dates actually in the plan"
            >
              Fit to data
            </Button>
          </span>

          <Button theme={theme} onClick={() => exportWorkbook(stages, subitems, milestones)}>
            📤 Export .xlsx
          </Button>

          <input
            ref={fileInputRef}
            type="file"
            accept=".xlsx,.xls"
            style={{ display: 'none' }}
            onChange={(event) => {
              excel.importFile(event.target.files?.[0]);
              // Cleared so re-picking the same file fires onChange again.
              event.target.value = '';
            }}
          />

          <div style={{ marginLeft: 'auto', display: 'flex', alignItems: 'center', gap: 10 }}>
            <span
              style={{
                display: 'inline-flex',
                alignItems: 'center',
                gap: 7,
                background: theme.surface,
                border: `1px solid ${theme.border}`,
                borderRadius: 20,
                padding: '5px 11px',
                fontSize: 11.5,
                color: theme.textSecondary,
                fontWeight: 600,
              }}
            >
              <Dot color={excel.linkedName ? '#22C55E' : theme.textMuted} size={7} />
              {syncStatus}
            </span>

            {excel.linkedName && (
              <Button
                theme={theme}
                variant="ghost"
                onClick={excel.unlink}
                title="Stop syncing"
              >
                Unlink
              </Button>
            )}
          </div>
        </div>

        {!excel.supported && (
          <div style={{ fontSize: 11.5, color: theme.textMuted, marginTop: 9 }}>
            Live two-way file linking needs the File System Access API (Chrome or Edge). Import /
            export works in every browser.
          </div>
        )}

        {excel.error && (
          <div style={{ fontSize: 11.5, color: '#EF4444', marginTop: 9 }}>{excel.error}</div>
        )}
      </Card>

      <div style={{ display: 'flex', gap: 16, alignItems: 'flex-start', flexWrap: 'wrap' }}>
        {/* Left: editor panel */}
        <div
          style={{
            width: 380,
            flex: '0 0 380px',
            display: 'flex',
            flexDirection: 'column',
            gap: 16,
            minWidth: 320,
          }}
        >
          <Card theme={theme}>
            <SectionTitle
              theme={theme}
              right={
                <Button theme={theme} variant="subtle" onClick={onAddStage}>
                  + Add stage
                </Button>
              }
            >
              Stages &amp; activities
            </SectionTitle>

            {stages.map((stage, index) => {
              // Falls back to the record itself so a stage still renders while
              // being renamed, and never blanks out if the map is a step behind.
              const meta = stageMeta?.[stage.id] ?? stage;
              const activities = subitems.filter((activity) => activity.stage === stage.id);
              const isExpanded = !!expanded[stage.id];

              return (
                <div
                  key={stage.id}
                  style={{
                    opacity: stage.active ? 1 : 0.5,
                    borderTop: index === 0 ? 'none' : `1px solid ${theme.border}`,
                    paddingTop: index === 0 ? 0 : 9,
                    paddingBottom: 9,
                  }}
                >
                  <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
                    <input
                      type="color"
                      value={stage.color ?? '#5B8AF2'}
                      onChange={(event) => onUpdateStage(stage.id, { color: event.target.value })}
                      title="Stage colour"
                      style={{
                        width: 22,
                        height: 22,
                        flex: '0 0 auto',
                        padding: 0,
                        border: `1px solid ${theme.borderMid}`,
                        borderRadius: 5,
                        background: 'none',
                        cursor: 'pointer',
                      }}
                    />
                    {/* One name, and it is the one the chart draws. */}
                    <input
                      value={stage.label ?? ''}
                      onChange={(event) => onUpdateStage(stage.id, { label: event.target.value })}
                      title="Stage name, as shown on the chart"
                      style={inputStyle(theme, {
                        ...COMPACT_FIELD,
                        flex: 1,
                        minWidth: 0,
                        fontWeight: 700,
                      })}
                    />
                    <button
                      onClick={() => onRemoveStage(stage.id)}
                      title="Remove this stage, and its activities and milestones"
                      style={{
                        background: 'none',
                        border: 'none',
                        cursor: 'pointer',
                        color: theme.textMuted,
                        fontSize: 15,
                        lineHeight: 1,
                        flex: '0 0 auto',
                        padding: '0 2px',
                      }}
                    >
                      &times;
                    </button>
                  </div>

                  <div
                    style={{
                      display: 'flex',
                      alignItems: 'center',
                      gap: 6,
                      marginTop: 5,
                      paddingLeft: 28,
                    }}
                  >
                    <input
                      type="date"
                      value={stage.start}
                      onChange={(event) =>
                        updateStageField(stage.id, 'start', event.target.value)
                      }
                      style={inputStyle(theme, { ...COMPACT_FIELD, flex: 1, minWidth: 0 })}
                    />
                    <span style={{ fontSize: 11, color: theme.textMuted }}>to</span>
                    <input
                      type="date"
                      value={stage.end}
                      onChange={(event) => updateStageField(stage.id, 'end', event.target.value)}
                      style={inputStyle(theme, { ...COMPACT_FIELD, flex: 1, minWidth: 0 })}
                    />
                  </div>

                  <div
                    style={{
                      display: 'flex',
                      alignItems: 'center',
                      gap: 8,
                      marginTop: 6,
                      paddingLeft: 15,
                    }}
                  >
                    <button
                      onClick={() =>
                        setExpanded((state) => ({ ...state, [stage.id]: !isExpanded }))
                      }
                      style={{
                        background: 'none',
                        border: 'none',
                        padding: 0,
                        cursor: 'pointer',
                        fontSize: 11,
                        fontWeight: 600,
                        color: theme.textSecondary,
                      }}
                    >
                      {isExpanded ? '▾' : '▸'} {activities.length}{' '}
                      {activities.length === 1 ? 'activity' : 'activities'}
                    </button>

                    <button
                      onClick={() => addActivity(stage.id)}
                      title={`Add an activity to ${meta.label}`}
                      style={{
                        background: `${meta.color}1A`,
                        border: `1px solid ${meta.color}55`,
                        color: meta.color,
                        borderRadius: 6,
                        padding: '2px 8px',
                        fontSize: 10.5,
                        fontWeight: 700,
                        cursor: 'pointer',
                      }}
                    >
                      + Add activity
                    </button>
                  </div>

                  {isExpanded && activities.length > 0 && (
                    <div
                      style={{
                        marginTop: 8,
                        paddingLeft: 15,
                        display: 'flex',
                        flexDirection: 'column',
                        gap: 7,
                      }}
                    >
                      {activities.map((activity) => {
                        // Flagged, never corrected: the stage may be the one that should move.
                        const outsideStage =
                          parseDate(activity.start) < parseDate(stage.start) ||
                          parseDate(activity.end) > parseDate(stage.end);

                        return (
                          <div
                            key={activity.id}
                            style={{ borderLeft: `2px solid ${meta.color}`, paddingLeft: 8 }}
                          >
                            <div style={{ display: 'flex', gap: 4, alignItems: 'center' }}>
                              <input
                                value={activity.label}
                                onChange={(event) =>
                                  updateSubitemField(activity.id, 'label', event.target.value)
                                }
                                style={inputStyle(theme, COMPACT_FIELD)}
                              />
                              <button
                                onClick={() => removeActivity(activity.id)}
                                title="Remove activity"
                                style={{
                                  background: 'none',
                                  border: 'none',
                                  color: theme.textMuted,
                                  cursor: 'pointer',
                                  fontSize: 14,
                                  lineHeight: 1,
                                  padding: '0 2px',
                                }}
                              >
                                ×
                              </button>
                            </div>

                            <div
                              style={{
                                display: 'flex',
                                gap: 4,
                                marginTop: 4,
                                alignItems: 'center',
                              }}
                            >
                              <input
                                type="date"
                                value={activity.start}
                                onChange={(event) =>
                                  updateSubitemField(activity.id, 'start', event.target.value)
                                }
                                style={inputStyle(theme, { ...COMPACT_FIELD, width: 104 })}
                              />
                              <input
                                type="date"
                                value={activity.end}
                                onChange={(event) =>
                                  updateSubitemField(activity.id, 'end', event.target.value)
                                }
                                style={inputStyle(theme, { ...COMPACT_FIELD, width: 104 })}
                              />
                              <select
                                value={activity.stage}
                                onChange={(event) =>
                                  updateSubitemField(activity.id, 'stage', event.target.value)
                                }
                                title="Move to another stage"
                                style={inputStyle(theme, {
                                  ...COMPACT_FIELD,
                                  flex: 1,
                                  minWidth: 62,
                                })}
                              >
                                {stages.map((option) => (
                                  <option key={option.id} value={option.id}>
                                    {option.label}
                                  </option>
                                ))}
                              </select>
                              {outsideStage && (
                                <span
                                  title="This activity falls outside its stage window"
                                  style={{ fontSize: 11, color: '#EF4444' }}
                                >
                                  ⚠
                                </span>
                              )}
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  )}
                </div>
              );
            })}
          </Card>

          <Card theme={theme}>
            <SectionTitle
              theme={theme}
              right={
                <Button
                  theme={theme}
                  variant="subtle"
                  onClick={addMilestone}
                  style={{ padding: '4px 10px' }}
                >
                  + Add
                </Button>
              }
            >
              Milestones ({milestones.length})
            </SectionTitle>

            <div
              style={{ maxHeight: 420, overflowY: 'auto', margin: '0 -4px', padding: '0 4px' }}
            >
              <table style={{ width: '100%', borderCollapse: 'collapse' }}>
                <tbody>
                  {milestones.map((milestone) => (
                    <tr key={milestone.id}>
                      <td
                        style={{ padding: '4px 6px 4px 0', width: 12, verticalAlign: 'middle' }}
                      >
                        <Dot
                          color={stageMeta?.[milestone.stage]?.color || theme.textMuted}
                          size={8}
                        />
                      </td>
                      <td style={{ padding: '4px 0' }}>
                        <input
                          value={milestone.label}
                          onChange={(event) =>
                            updateMilestoneField(milestone.id, 'label', event.target.value)
                          }
                          style={inputStyle(theme, { padding: '5px 6px', fontSize: 11.5 })}
                        />
                        <div style={{ display: 'flex', gap: 4, marginTop: 4 }}>
                          <input
                            type="date"
                            value={milestone.date}
                            onChange={(event) =>
                              updateMilestoneField(milestone.id, 'date', event.target.value)
                            }
                            style={inputStyle(theme, { ...COMPACT_FIELD, width: 118 })}
                          />
                          <select
                            value={milestone.status}
                            onChange={(event) =>
                              updateMilestoneField(milestone.id, 'status', event.target.value)
                            }
                            style={inputStyle(theme, { ...COMPACT_FIELD, flex: 1 })}
                          >
                            {MILESTONE_STATUSES.map((status) => (
                              <option key={status} value={status}>
                                {status}
                              </option>
                            ))}
                          </select>
                          <select
                            value={milestone.stage}
                            onChange={(event) =>
                              updateMilestoneField(milestone.id, 'stage', event.target.value)
                            }
                            style={inputStyle(theme, { ...COMPACT_FIELD, width: 88 })}
                          >
                            {stages.map((option) => (
                              <option key={option.id} value={option.id}>
                                {option.label}
                              </option>
                            ))}
                          </select>
                        </div>
                      </td>
                      <td
                        style={{ padding: '4px 0 4px 6px', verticalAlign: 'top', width: 18 }}
                      >
                        <button
                          onClick={() => removeMilestone(milestone.id)}
                          title="Delete milestone"
                          style={{
                            background: 'none',
                            border: 'none',
                            color: theme.textMuted,
                            cursor: 'pointer',
                            fontSize: 15,
                            lineHeight: 1,
                            padding: 2,
                          }}
                        >
                          ×
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </Card>
        </div>

        {/* Right: the chart */}
        <Card theme={theme} style={{ flex: 1, minWidth: 480, paddingTop: 26 }}>
          <Gantt
            theme={theme}
            stages={activeStages}
            subitems={visibleSubitems}
            milestones={visibleMilestones}
            onStageDates={setStageDates}
            onSubDates={setSubitemDates}
            selected={selected}
            onSelect={setSelected}
            stageMeta={stageMeta}
            window={chartWindow}
          />
        </Card>
      </div>
    </div>
  );
}

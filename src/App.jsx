import React, { useState, useEffect, useCallback } from "react";

import {
  PROGRAM,
  STAGES_META,
  SEED_STAGES,
  SEED_ACTIVITIES,
  SEED_MILESTONES,
  SEED_TASKS,
} from "./data.js";
import { LIGHT_THEME, DARK_THEME } from "./theme.js";
import {
  loadState,
  saveState,
  clearState,
  hydrateSlice,
  hydrateRecord,
} from "./storage.js";
import useExcelLink from "./useExcelLink.js";
import { DEFAULT_WINDOW, fitWindowToData } from "./utils.js";

import Timeline from "./components/Timeline.jsx";
import Overview from "./components/Overview.jsx";
import Budget from "./components/Budget.jsx";
import CROs from "./components/CROs.jsx";
import Team from "./components/Team.jsx";
import Tasks from "./components/Tasks.jsx";

const TABS = ["Timeline", "Overview", "Budget", "CROs", "Team", "Tasks"];

// Destination for the header Feedback button. Set at build time, so that no
// address is baked into the source: this tool is mirrored to a public repo and
// a hardcoded mailbox there is a published one. Set VITE_FEEDBACK_TO in a local
// .env (see .env.example) or as a build argument; left unset, the button is
// simply not rendered and nothing else changes.
const FEEDBACK_TO = import.meta.env.VITE_FEEDBACK_TO ?? "";

// Read once at module load: the saved slice seeds every useState initialiser
// below, and storage.js falls back to the example data when a slice no longer
// matches the expected shape.
const PERSISTED = loadState();

// localStorage writes are debounced so that dragging a Gantt bar does not
// write on every mouse move.
const SAVE_DEBOUNCE_MS = 400;

// Colours handed out to stages the user adds, in order, skipping any already in
// use. Chosen to stay distinguishable from each other and from the seed four.
const STAGE_PALETTE = [
  "#5B8AF2", "#9B6DFF", "#FF6B9D", "#2DD4BF",
  "#F59E0B", "#22C55E", "#EF4444", "#64748B",
];

/**
 * Stage label, short name and colour used to live in the static STAGES_META map.
 * They are now fields on the stage record so they can be edited, and so a stage
 * the user adds carries its own metadata rather than needing an entry in a map
 * it cannot change.
 *
 * Saves written before that change hold stages without those fields, so they are
 * backfilled here: from STAGES_META for the original four, and from the id itself
 * for anything else. That is why adding this did not need a STORAGE_VERSION bump.
 */
function withStageMeta(stages) {
  const used = new Set(stages.map((stage) => stage.color).filter(Boolean));
  return stages.map((stage, index) => {
    const seed = STAGES_META[stage.id] ?? {};
    const color =
      stage.color ??
      seed.color ??
      STAGE_PALETTE.find((candidate) => !used.has(candidate)) ??
      STAGE_PALETTE[index % STAGE_PALETTE.length];
    used.add(color);
    return {
      ...stage,
      label: stage.label ?? seed.label ?? stage.id,
      short: stage.short ?? seed.short ?? stage.label ?? stage.id,
      color,
    };
  });
}

const SEEDED_STAGES = withStageMeta(SEED_STAGES);

export default function App() {
  const [dark, setDark] = useState(PERSISTED?.dark ?? false);
  const [tab, setTab] = useState("Timeline");

  // The program record is editable so the tool can be renamed, or pointed at a
  // different program entirely. It is persisted with everything else; `PROGRAM`
  // in data.js is only the starting point.
  const [program, setProgram] = useState(() =>
    hydrateRecord(PERSISTED, "program", PROGRAM)
  );
  const [editingProgram, setEditingProgram] = useState(false);

  const updateProgramField = useCallback((field, value) => {
    setProgram((current) => ({ ...current, [field]: value }));
  }, []);

  const [stages, setStages] = useState(() =>
    withStageMeta(hydrateSlice(PERSISTED, "stages", SEEDED_STAGES, "start"))
  );

  // The visible date range of the Gantt. A programme that starts in 2026 should
  // not be squeezed into a third of the chart because the seed data began in 2024.
  const [timeline, setTimeline] = useState(() =>
    hydrateRecord(PERSISTED, "timeline", DEFAULT_WINDOW)
  );
  const [subitems, setSubitems] = useState(() =>
    hydrateSlice(PERSISTED, "subitems", SEED_ACTIVITIES, "start")
  );
  const [milestones, setMilestones] = useState(() =>
    hydrateSlice(PERSISTED, "milestones", SEED_MILESTONES, "date")
  );
  const [tasks, setTasks] = useState(() =>
    hydrateSlice(PERSISTED, "tasks", SEED_TASKS, "title")
  );

  const [savedAt, setSavedAt] = useState(
    PERSISTED?.savedAt ? new Date(PERSISTED.savedAt) : null
  );

  const theme = dark ? DARK_THEME : LIGHT_THEME;

  // The page background sits outside the React root, so paint it by hand.
  useEffect(() => {
    document.body.style.background = theme.bg;
    document.body.style.color = theme.textPrimary;
  }, [theme]);

  useEffect(() => {
    const timer = setTimeout(() => {
      const ok = saveState({
        program,
        timeline,
        stages,
        subitems,
        milestones,
        tasks,
        dark,
      });
      if (ok) setSavedAt(new Date());
    }, SAVE_DEBOUNCE_MS);
    return () => clearTimeout(timer);
  }, [program, timeline, stages, subitems, milestones, tasks, dark]);

  const resetToExample = () => {
    if (
      !window.confirm(
        "Discard your changes and reload the original example data?"
      )
    )
      return;
    clearState();
    setStages(SEEDED_STAGES);
    setTimeline(DEFAULT_WINDOW);
    setSubitems(SEED_ACTIVITIES);
    setMilestones(SEED_MILESTONES);
    setTasks(SEED_TASKS);
    setProgram(PROGRAM);
    setEditingProgram(false);
    setSavedAt(null);
  };

  const sendFeedback = () => {
    const body = [
      "What I was looking at:",
      "",
      "What I would change:",
      "",
      "---",
      `Tab: ${tab}`,
      `Activities: ${subitems.length} · Milestones: ${milestones.length} · Tasks: ${tasks.length}`,
    ].join("\n");
    window.location.href = `mailto:${FEEDBACK_TO}?subject=${encodeURIComponent(
      `${program.name} PM tool feedback`
    )}&body=${encodeURIComponent(body)}`;
  };

  // Applied when a linked or imported workbook is read. Stage rows update
  // dates only: which stages are toggled on stays a local UI choice.
  const applyData = useCallback((data) => {
    if (data.stages)
      setStages((prev) =>
        prev.map((stage) => {
          const incoming = data.stages.find((row) => row.id === stage.id);
          return incoming
            ? { ...stage, start: incoming.start, end: incoming.end }
            : stage;
        })
      );
    if (data.subitems) setSubitems(data.subitems);
    if (data.milestones) setMilestones(data.milestones);
  }, []);

  const excel = useExcelLink({ stages, subitems, milestones, applyData });

  // Convenience lookup for components that only have a stage id to hand.
  // Derived, never stored, so it cannot drift from the stage records.
  const stageMeta = Object.fromEntries(
    stages.map((stage) => [
      stage.id,
      { label: stage.label, short: stage.short, color: stage.color },
    ])
  );

  const updateStage = useCallback((stageId, patch) => {
    setStages((prev) =>
      prev.map((stage) =>
        stage.id === stageId
          ? {
              ...stage,
              ...patch,
              // There is one stage name, and it is what the chart draws. The stored
              // "short" field is kept only so an older save still round-trips, and
              // it follows the label rather than drifting away from it: two names
              // that could disagree is what made the chart show stale labels.
              ...(patch.label !== undefined && patch.short === undefined
                ? { short: patch.label }
                : null),
            }
          : stage
      )
    );
  }, []);

  /** Append a stage, starting where the current last one ends. */
  const addStage = useCallback(() => {
    setStages((prev) => {
      const used = new Set(prev.map((stage) => stage.color));
      const last = prev[prev.length - 1];
      // Ids are generated rather than derived from the label: a label is editable
      // and a stage id is referenced by every activity and milestone, so it must
      // never change once rows point at it.
      let n = prev.length + 1;
      let id = `stage_${n}`;
      while (prev.some((stage) => stage.id === id)) id = `stage_${++n}`;
      const start = last?.end ?? timeline.start;
      const startDate = new Date(start);
      const end = new Date(startDate.getFullYear(), startDate.getMonth() + 6, 1)
        .toISOString()
        .slice(0, 10);
      return [
        ...prev,
        {
          id,
          label: `New stage ${n}`,
          short: `Stage ${n}`,
          color:
            STAGE_PALETTE.find((candidate) => !used.has(candidate)) ??
            STAGE_PALETTE[prev.length % STAGE_PALETTE.length],
          active: true,
          start,
          end,
        },
      ];
    });
  }, [timeline.start]);

  /**
   * Remove a stage, and with it the activities and milestones that belong to it.
   *
   * The cascade is deliberate and confirmed, not silent: orphaned rows would keep
   * their costs in the Budget roll-up while having no track to appear on, which is
   * a worse outcome than losing them on purpose. The confirmation names the counts
   * so the choice is informed.
   */
  const removeStage = useCallback(
    (stageId) => {
      const stage = stages.find((item) => item.id === stageId);
      if (!stage) return;
      const ownedActivities = subitems.filter((item) => item.stage === stageId).length;
      const ownedMilestones = milestones.filter((item) => item.stage === stageId).length;
      const detail =
        ownedActivities || ownedMilestones
          ? `\n\nThis also deletes ${ownedActivities} activity/activities and ${ownedMilestones} milestone(s), including their costs.`
          : "";
      if (!globalThis.confirm?.(`Remove the stage "${stage.label}"?${detail}`)) return;
      setStages((prev) => prev.filter((item) => item.id !== stageId));
      setSubitems((prev) => prev.filter((item) => item.stage !== stageId));
      setMilestones((prev) => prev.filter((item) => item.stage !== stageId));
    },
    [stages, subitems, milestones]
  );

  const fitTimelineToData = useCallback(() => {
    setTimeline(fitWindowToData([...stages, ...subitems, ...milestones], DEFAULT_WINDOW));
  }, [stages, subitems, milestones]);

  const toggleStage = (stageId) =>
    setStages((prev) =>
      prev.map((stage) =>
        stage.id === stageId ? { ...stage, active: !stage.active } : stage
      )
    );

  return (
    <div
      style={{
        minHeight: "100vh",
        background: theme.bg,
        color: theme.textPrimary,
        transition: "background .2s",
      }}
    >
      <header
        style={{
          background: theme.navBg,
          borderBottom: `1px solid ${theme.border}`,
          padding: "16px 26px 0",
          position: "sticky",
          top: 0,
          zIndex: 50,
        }}
      >
        <div
          style={{
            display: "flex",
            alignItems: "flex-start",
            gap: 20,
            flexWrap: "wrap",
          }}
        >
          <div style={{ minWidth: 0 }}>
            {editingProgram ? (
              <ProgramEditor
                theme={theme}
                program={program}
                onChange={updateProgramField}
                onDone={() => setEditingProgram(false)}
              />
            ) : (
              <>
                <div
                  style={{
                    display: "flex",
                    alignItems: "baseline",
                    gap: 10,
                    flexWrap: "wrap",
                  }}
                >
                  <span
                    style={{
                      fontSize: 21,
                      fontWeight: 800,
                      letterSpacing: "-.01em",
                    }}
                  >
                    {program.name}
                  </span>
                  <span
                    style={{
                      fontSize: 13,
                      color: theme.textSecondary,
                      fontWeight: 600,
                    }}
                  >
                    {program.modality}
                  </span>
                  <button
                    type="button"
                    onClick={() => setEditingProgram(true)}
                    title="Edit program details"
                    style={{
                      background: "none",
                      border: "none",
                      cursor: "pointer",
                      padding: "0 2px",
                      fontSize: 12,
                      lineHeight: 1,
                      color: theme.textMuted,
                    }}
                  >
                    &#9998;
                  </button>
                </div>

                <div
                  style={{
                    fontSize: 12.5,
                    color: theme.textSecondary,
                    marginTop: 4,
                  }}
                >
                  {program.indication}
                </div>
              </>
            )}

            <div
              style={{ fontSize: 11.5, color: theme.textMuted, marginTop: 4 }}
            >
              PI {program.pi} · PM {program.pm}
              {savedAt && (
                <>
                  {" · "}
                  <span title="Your edits are stored in this browser only, not shared with anyone">
                    saved locally {savedAt.toLocaleTimeString()}
                  </span>
                  {" · "}
                  <button
                    onClick={resetToExample}
                    style={{
                      background: "none",
                      border: "none",
                      padding: 0,
                      font: "inherit",
                      color: theme.textMuted,
                      textDecoration: "underline",
                      cursor: "pointer",
                    }}
                  >
                    reset to example data
                  </button>
                </>
              )}
            </div>
          </div>

          <div
            style={{
              display: "flex",
              gap: 7,
              flexWrap: "wrap",
              alignItems: "center",
              marginLeft: "auto",
            }}
          >
            {stages
              .filter((stage) => stage.active)
              .map((stage) => {
                const meta = stageMeta[stage.id];
                return (
                  <span
                    key={stage.id}
                    style={{
                      fontSize: 11.5,
                      fontWeight: 700,
                      padding: "5px 11px",
                      borderRadius: 20,
                      background: `${meta.color}1F`,
                      color: meta.color,
                      border: `1px solid ${meta.color}55`,
                      whiteSpace: "nowrap",
                      maxWidth: 160,
                      overflow: "hidden",
                      textOverflow: "ellipsis",
                    }}
                    title={meta.label}
                  >
                    {meta.label}
                  </span>
                );
              })}

            {FEEDBACK_TO && (
              <button
                onClick={sendFeedback}
                title={`Open an email to ${FEEDBACK_TO} with your comments`}
                style={{
                  marginLeft: 6,
                  background: theme.surface,
                  border: `1px solid ${theme.border}`,
                  borderRadius: 9,
                  height: 30,
                  padding: "0 11px",
                  cursor: "pointer",
                  fontSize: 12,
                  fontWeight: 600,
                  color: theme.textSecondary,
                }}
              >
                ✉️ Feedback
              </button>
            )}

            <button
              onClick={() => setDark((prev) => !prev)}
              title={dark ? "Switch to light mode" : "Switch to dark mode"}
              style={{
                background: theme.surface,
                border: `1px solid ${theme.border}`,
                borderRadius: 9,
                width: 34,
                height: 30,
                cursor: "pointer",
                fontSize: 14,
                lineHeight: 1,
              }}
            >
              {dark ? "☀️" : "🌙"}
            </button>
          </div>
        </div>

        <nav
          style={{
            display: "flex",
            gap: 4,
            marginTop: 14,
            overflowX: "auto",
          }}
        >
          {TABS.map((name) => {
            const isActive = tab === name;
            return (
              <button
                key={name}
                onClick={() => setTab(name)}
                style={{
                  background: "none",
                  border: "none",
                  borderBottom: `2px solid ${
                    isActive ? "#4F7BF7" : "transparent"
                  }`,
                  color: isActive ? theme.textPrimary : theme.textSecondary,
                  fontSize: 13,
                  fontWeight: isActive ? 700 : 600,
                  padding: "9px 14px",
                  cursor: "pointer",
                  whiteSpace: "nowrap",
                }}
              >
                {name}
              </button>
            );
          })}
        </nav>
      </header>

      <main style={{ padding: 22, maxWidth: 1560, margin: "0 auto" }}>
        {tab === "Overview" && (
          <Overview
            theme={theme}
            stages={stages}
            subitems={subitems}
            milestones={milestones}
            tasks={tasks}
            onToggleStage={toggleStage}
            stageMeta={stageMeta}
          />
        )}
        {tab === "Timeline" && (
          <Timeline
            theme={theme}
            stages={stages}
            subitems={subitems}
            milestones={milestones}
            setStages={setStages}
            setSubitems={setSubitems}
            setMilestones={setMilestones}
            excel={excel}
            stageMeta={stageMeta}
            window={timeline}
            onWindowChange={setTimeline}
            onFitWindow={fitTimelineToData}
            onUpdateStage={updateStage}
            onAddStage={addStage}
            onRemoveStage={removeStage}
          />
        )}
        {tab === "Budget" && (
          <Budget
            theme={theme}
            subitems={subitems}
            setSubitems={setSubitems}
            stages={stages}
            stageMeta={stageMeta}
          />
        )}
        {tab === "CROs" && <CROs theme={theme} />}
        {tab === "Team" && <Team theme={theme} programName={program.name} />}
        {tab === "Tasks" && (
          <Tasks theme={theme} tasks={tasks} setTasks={setTasks} />
        )}
      </main>
    </div>
  );
}

/**
 * Inline editor for the program record, shown in place of the header text.
 *
 * The program is five short strings, so there is no save/cancel dance: each
 * keystroke updates state, which persists on the same debounce as everything
 * else. "Done" only collapses the editor back to the display form.
 *
 * Nothing here is derived from the program name, so renaming is safe: the stage,
 * activity and milestone records key off stage ids, not the program.
 */
function ProgramEditor({ theme, program, onChange, onDone }) {
  const fields = [
    ["name", "Program", 21, 800],
    ["modality", "Modality", 13, 600],
    ["indication", "Indication", 12.5, 400],
    ["pi", "PI", 11.5, 400],
    ["pm", "PM", 11.5, 400],
  ];

  const inputStyle = (size, weight) => ({
    width: "100%",
    background: theme.surface,
    color: theme.textPrimary,
    border: `1px solid ${theme.borderMid}`,
    borderRadius: 6,
    padding: "4px 7px",
    fontSize: size,
    fontWeight: weight,
  });

  return (
    <div style={{ display: "grid", gap: 6, minWidth: 260, maxWidth: 420 }}>
      {fields.map(([field, label, size, weight]) => (
        <label key={field} style={{ display: "grid", gap: 2 }}>
          <span style={{ fontSize: 10, color: theme.textMuted, fontWeight: 700,
                         textTransform: "uppercase", letterSpacing: ".04em" }}>
            {label}
          </span>
          <input
            value={program[field] ?? ""}
            onChange={(e) => onChange(field, e.target.value)}
            style={inputStyle(size, weight)}
          />
        </label>
      ))}
      <div>
        <button
          type="button"
          onClick={onDone}
          style={{
            background: "#4F7BF7",
            color: "#fff",
            border: "none",
            borderRadius: 6,
            padding: "5px 12px",
            fontSize: 12,
            fontWeight: 700,
            cursor: "pointer",
          }}
        >
          Done
        </button>
      </div>
    </div>
  );
}

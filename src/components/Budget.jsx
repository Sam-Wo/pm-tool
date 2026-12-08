import React, { useState } from "react";
import {
  ResponsiveContainer,
  BarChart,
  Bar,
  Cell,
  LineChart,
  Line,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  Legend,
} from "recharts";

import { BUDGET } from "../data.js";
import {
  rollUpCosts,
  formatCurrency,
  formatCompactCurrency,
  formatDate,
} from "../utils.js";
import { Card, KPI, Progress, TH, TD } from "./ui.jsx";

// Section heading and input styling live in ui.jsx in spirit, but ui.jsx has a
// fixed export list (Card, KPI, Badge, Progress, Button, TH, TD), so the two
// extra primitives this tab needs are defined here.
function SectionTitle({ theme, children, right }) {
  return (
    <div
      style={{
        display: "flex",
        alignItems: "center",
        justifyContent: "space-between",
        marginBottom: 14,
      }}
    >
      <div
        style={{
          fontSize: 13,
          fontWeight: 700,
          letterSpacing: ".04em",
          textTransform: "uppercase",
          color: theme.textSecondary,
        }}
      >
        {children}
      </div>
      {right}
    </div>
  );
}

function inputStyle(theme, extra) {
  return {
    background: theme.mode === "light" ? "#FFFFFF" : theme.surface,
    border: `1px solid ${theme.border}`,
    color: theme.textPrimary,
    borderRadius: 7,
    padding: "6px 8px",
    fontSize: 12.5,
    outline: "none",
    width: "100%",
    ...extra,
  };
}

// Recharts tooltip chrome, themed. Values are always money on this tab.
const tooltipProps = (theme) => ({
  contentStyle: {
    background: theme.card,
    border: `1px solid ${theme.borderMid}`,
    borderRadius: 8,
    fontSize: 12,
    color: theme.textPrimary,
    boxShadow: theme.shadow,
  },
  labelStyle: {
    color: theme.textSecondary,
    fontWeight: 700,
    marginBottom: 4,
  },
  itemStyle: { color: theme.textPrimary },
  formatter: (value) => formatCurrency(value),
});

// Bar charts have no room for a full stage name. Trim for the axis only; the
// table and every other surface show the name in full.
function shortenForAxis(name, max = 14) {
  const text = String(name ?? "");
  return text.length > max ? `${text.slice(0, max - 1)}\u2026` : text;
}

const OVER_COLOR = "#EF4444";

export default function Budget({
  theme,
  subitems,
  setSubitems,
  stages,
  stageMeta,
}) {
  // The stages array is the display order; there is no fixed stage list.
  const stageIds = stages.map((stage) => stage.id);
  const knownStageIds = new Set(stageIds);

  // Only collapsed stages are recorded, so a stage added after mount starts
  // expanded like every other stage group does.
  const [expanded, setExpanded] = useState({});

  // Activities are the single source of truth for money: allocated and spent
  // are rolled up from them. BUDGET.total, BUDGET.approved and BUDGET.burn are
  // fixed finance inputs and are never recomputed here.
  const rollUp = rollUpCosts(subitems, stageIds);
  const remaining = BUDGET.total - rollUp.spent;
  // A programme envelope of zero (or none) makes the utilization ratio
  // meaningless rather than infinite.
  const hasTotal = Number(BUDGET.total) > 0;
  const percentUtilized = hasTotal ? (rollUp.spent / BUDGET.total) * 100 : 0;
  const unallocated = BUDGET.total - rollUp.allocated;

  // Activities can point at a stage the user has since deleted or renamed.
  // Those ids still carry money, so they get their own groups at the bottom of
  // the table rather than dropping out of the roll-up.
  const orphanStageIds = Object.keys(rollUp.byStage).filter(
    (stageId) => !knownStageIds.has(stageId)
  );
  const rowStageIds = [...stageIds, ...orphanStageIds];

  const chartData = rowStageIds.map((stageId) => ({
    id: stageId,
    name: shortenForAxis(stageMeta[stageId]?.label ?? stageId),
    color: stageMeta[stageId]?.color ?? theme.textMuted,
    allocated: rollUp.byStage[stageId]?.allocated ?? 0,
    spent: rollUp.byStage[stageId]?.spent ?? 0,
  }));

  const setCost = (activityId, field, value) =>
    setSubitems((prev) =>
      prev.map((activity) =>
        activity.id === activityId
          ? { ...activity, [field]: Math.max(0, Number(value) || 0) }
          : activity
      )
    );

  const tooltip = tooltipProps(theme);
  const axisProps = { stroke: theme.textMuted, fontSize: 11, tickLine: false };

  return (
    <div style={{ display: "flex", flexDirection: "column", gap: 16 }}>
      <div
        style={{
          display: "grid",
          gridTemplateColumns: "repeat(auto-fit, minmax(210px, 1fr))",
          gap: 14,
        }}
      >
        <KPI
          theme={theme}
          label="Total Budget"
          value={formatCompactCurrency(BUDGET.total)}
          sub={
            unallocated === 0
              ? `Fully allocated across ${subitems.length} activities`
              : unallocated > 0
              ? `${formatCompactCurrency(unallocated)} unallocated`
              : `${formatCompactCurrency(-unallocated)} over-allocated`
          }
          accent="#5B8AF2"
        />
        <KPI
          theme={theme}
          label="Spent to Date"
          value={formatCompactCurrency(rollUp.spent)}
          sub={formatCurrency(rollUp.spent)}
          accent="#9B6DFF"
        />
        <KPI
          theme={theme}
          label="Remaining"
          value={formatCompactCurrency(remaining)}
          sub={formatCurrency(remaining)}
          accent="#2DD4BF"
        />
        <KPI
          theme={theme}
          label="% Utilized"
          value={hasTotal ? `${percentUtilized.toFixed(1)}%` : "—"}
          sub={hasTotal ? "Of total approved budget" : "No total budget set"}
          accent="#FF6B9D"
        />
      </div>

      <div
        style={{
          display: "grid",
          gridTemplateColumns: "repeat(auto-fit, minmax(400px, 1fr))",
          gap: 16,
        }}
      >
        <Card theme={theme}>
          <SectionTitle theme={theme}>Allocated vs spend by stage</SectionTitle>
          <div style={{ height: 280 }}>
            <ResponsiveContainer width="100%" height="100%">
              <BarChart
                data={chartData}
                margin={{ top: 6, right: 8, left: 4, bottom: 0 }}
              >
                <CartesianGrid stroke={theme.grid} vertical={false} />
                <XAxis
                  dataKey="name"
                  {...axisProps}
                  axisLine={{ stroke: theme.border }}
                />
                <YAxis
                  {...axisProps}
                  axisLine={false}
                  tickFormatter={(value) => formatCompactCurrency(value, 0)}
                />
                <Tooltip
                  {...tooltip}
                  cursor={{ fill: theme.surface, opacity: 0.5 }}
                />
                <Legend
                  wrapperStyle={{ fontSize: 11.5, color: theme.textSecondary }}
                />
                <Bar
                  dataKey="allocated"
                  name="Allocated"
                  fill={theme.mode === "light" ? "#D7DFEE" : "#243049"}
                  radius={[4, 4, 0, 0]}
                />
                <Bar dataKey="spent" name="Spent" radius={[4, 4, 0, 0]}>
                  {chartData.map((row) => (
                    <Cell key={row.id} fill={row.color} />
                  ))}
                </Bar>
              </BarChart>
            </ResponsiveContainer>
          </div>
          <div
            style={{ fontSize: 11.5, color: theme.textMuted, marginTop: 6 }}
          >
            Both series roll up from the activity cost lines below, so adding or
            editing an activity moves this chart.
          </div>
        </Card>

        <Card theme={theme}>
          <SectionTitle theme={theme}>
            Cumulative burn — plan vs actual
          </SectionTitle>
          <div style={{ height: 280 }}>
            <ResponsiveContainer width="100%" height="100%">
              <LineChart
                data={BUDGET.burn}
                margin={{ top: 6, right: 8, left: 4, bottom: 0 }}
              >
                <CartesianGrid stroke={theme.grid} vertical={false} />
                <XAxis
                  dataKey="m"
                  {...axisProps}
                  axisLine={{ stroke: theme.border }}
                />
                <YAxis
                  {...axisProps}
                  axisLine={false}
                  tickFormatter={(value) => formatCompactCurrency(value, 0)}
                />
                <Tooltip {...tooltip} />
                <Legend
                  wrapperStyle={{ fontSize: 11.5, color: theme.textSecondary }}
                />
                <Line
                  type="monotone"
                  dataKey="plan"
                  name="Plan"
                  stroke={theme.textMuted}
                  strokeWidth={2}
                  strokeDasharray="5 4"
                  dot={false}
                />
                <Line
                  type="monotone"
                  dataKey="actual"
                  name="Actual"
                  stroke="#5B8AF2"
                  strokeWidth={2.5}
                  dot={{ r: 3, fill: "#5B8AF2" }}
                />
              </LineChart>
            </ResponsiveContainer>
          </div>
          <div
            style={{ fontSize: 11.5, color: theme.textMuted, marginTop: 6 }}
          >
            Reported finance actuals through Mar 2025. This series is static and
            does not track the activity edits.
          </div>
        </Card>
      </div>

      <Card theme={theme} pad={0}>
        <div style={{ padding: "18px 18px 0" }}>
          <SectionTitle theme={theme}>Budget by stage and activity</SectionTitle>
        </div>

        <div style={{ overflowX: "auto" }}>
          <table
            style={{
              width: "100%",
              borderCollapse: "collapse",
              minWidth: 900,
            }}
          >
            <thead>
              <tr>
                <TH theme={theme}>Stage / activity</TH>
                <TH theme={theme} align="right">
                  Dates
                </TH>
                <TH theme={theme} align="right">
                  Approved
                </TH>
                <TH theme={theme} align="right">
                  Allocated
                </TH>
                <TH theme={theme} align="right">
                  Spent
                </TH>
                <TH theme={theme} align="right">
                  Remaining
                </TH>
                <TH theme={theme} style={{ width: 190 }}>
                  Utilization
                </TH>
              </tr>
            </thead>
            <tbody>
              {rowStageIds.map((stageId) => {
                const meta = stageMeta[stageId];
                // No metadata means the stage was deleted or renamed out from
                // under these activities: show the raw id, muted.
                const isOrphan = !meta;
                const color = meta?.color || theme.textMuted;
                const label = meta?.label || stageId;
                const stageRollUp = rollUp.byStage[stageId] ?? {
                  allocated: 0,
                  spent: 0,
                  count: 0,
                };
                // A stage the user added has no approved envelope from
                // finance. That is "not set", not "zero approved", so the
                // column and its over-allocation flag stay empty.
                const approved = BUDGET.approved[stageId];
                const hasApproved =
                  typeof approved === "number" && Number.isFinite(approved);
                // Positive: money left in the approved envelope.
                // Negative: activities allocate more than finance approved.
                const envelopeLeft = hasApproved
                  ? approved - stageRollUp.allocated
                  : 0;
                const stagePercent = stageRollUp.allocated
                  ? (stageRollUp.spent / stageRollUp.allocated) * 100
                  : 0;
                // Every activity in the stage, regardless of the Overview
                // stage toggles: hiding a stage hides its Gantt track, never
                // its cost line.
                const activities = subitems.filter(
                  (activity) => activity.stage === stageId
                );
                const isExpanded = expanded[stageId] !== false;

                return (
                  <React.Fragment key={stageId}>
                    <tr
                      style={{
                        background:
                          theme.mode === "light" ? "#FBFCFE" : "#0F1524",
                      }}
                    >
                      <TD theme={theme} style={{ fontWeight: 700 }}>
                        <button
                          onClick={() =>
                            setExpanded((prev) => ({
                              ...prev,
                              [stageId]: !isExpanded,
                            }))
                          }
                          style={{
                            background: "none",
                            border: "none",
                            padding: 0,
                            cursor: "pointer",
                            color: theme.textPrimary,
                            fontWeight: 700,
                            fontSize: 13,
                            display: "inline-flex",
                            alignItems: "center",
                            gap: 8,
                          }}
                        >
                          <span
                            style={{ color: theme.textMuted, fontSize: 10 }}
                          >
                            {isExpanded ? "▾" : "▸"}
                          </span>
                          <span
                            style={{
                              width: 9,
                              height: 9,
                              borderRadius: "50%",
                              background: color,
                            }}
                          />
                          <span
                            style={{
                              color: isOrphan
                                ? theme.textMuted
                                : theme.textPrimary,
                            }}
                          >
                            {label}
                          </span>
                          {isOrphan && (
                            <span
                              style={{
                                fontWeight: 600,
                                fontSize: 10.5,
                                color: theme.textMuted,
                              }}
                            >
                              no such stage
                            </span>
                          )}
                          <span
                            style={{
                              fontWeight: 600,
                              fontSize: 11,
                              color: theme.textMuted,
                            }}
                          >
                            {activities.length}{" "}
                            {activities.length === 1 ? "activity" : "activities"}
                          </span>
                        </button>
                      </TD>
                      <TD
                        theme={theme}
                        align="right"
                        style={{ color: theme.textMuted, fontSize: 11.5 }}
                      />
                      <TD
                        theme={theme}
                        align="right"
                        style={{
                          color: hasApproved
                            ? theme.textSecondary
                            : theme.textMuted,
                        }}
                      >
                        {hasApproved ? formatCurrency(approved) : "—"}
                      </TD>
                      <TD theme={theme} align="right" style={{ fontWeight: 700 }}>
                        {formatCurrency(stageRollUp.allocated)}
                        {hasApproved && envelopeLeft !== 0 && (
                          <div
                            style={{
                              fontSize: 10.5,
                              fontWeight: 600,
                              color:
                                envelopeLeft > 0 ? theme.textMuted : OVER_COLOR,
                            }}
                          >
                            {envelopeLeft > 0
                              ? `${formatCompactCurrency(envelopeLeft)} unallocated`
                              : `${formatCompactCurrency(-envelopeLeft)} over`}
                          </div>
                        )}
                      </TD>
                      <TD theme={theme} align="right" style={{ fontWeight: 700 }}>
                        {formatCurrency(stageRollUp.spent)}
                      </TD>
                      <TD
                        theme={theme}
                        align="right"
                        style={{ color: theme.textSecondary }}
                      >
                        {formatCurrency(
                          stageRollUp.allocated - stageRollUp.spent
                        )}
                      </TD>
                      <TD theme={theme}>
                        <div
                          style={{
                            display: "flex",
                            alignItems: "center",
                            gap: 10,
                          }}
                        >
                          <Progress
                            theme={theme}
                            value={stagePercent}
                            color={color}
                          />
                          <span
                            style={{
                              fontSize: 11.5,
                              fontWeight: 700,
                              color: theme.textSecondary,
                              width: 42,
                              textAlign: "right",
                            }}
                          >
                            {stagePercent.toFixed(0)}%
                          </span>
                        </div>
                      </TD>
                    </tr>

                    {isExpanded && activities.length === 0 && (
                      <tr>
                        <TD
                          theme={theme}
                          style={{
                            paddingLeft: 42,
                            color: theme.textMuted,
                            fontSize: 12,
                          }}
                        >
                          No activities. Add one on the Timeline tab.
                        </TD>
                        <TD theme={theme} />
                        <TD theme={theme} />
                        <TD theme={theme} />
                        <TD theme={theme} />
                        <TD theme={theme} />
                        <TD theme={theme} />
                      </tr>
                    )}

                    {isExpanded &&
                      activities.map((activity) => {
                        const percent = Number(activity.budget)
                          ? (Number(activity.spent) / Number(activity.budget)) *
                            100
                          : 0;
                        const isOverspent =
                          Number(activity.spent) > Number(activity.budget);

                        return (
                          <tr key={activity.id}>
                            <TD
                              theme={theme}
                              style={{ paddingLeft: 42, fontSize: 12.5 }}
                            >
                              <span
                                style={{
                                  display: "inline-flex",
                                  alignItems: "center",
                                  gap: 8,
                                }}
                              >
                                <span
                                  style={{
                                    width: 12,
                                    height: 7,
                                    borderRadius: 2,
                                    background: `${color}CC`,
                                    border: `1px solid ${color}`,
                                  }}
                                />
                                {activity.label}
                              </span>
                            </TD>
                            <TD
                              theme={theme}
                              align="right"
                              style={{
                                color: theme.textMuted,
                                fontSize: 11,
                                whiteSpace: "nowrap",
                              }}
                            >
                              {formatDate(activity.start)} –{" "}
                              {formatDate(activity.end)}
                            </TD>
                            {/* Approved is a stage-level envelope; activities have none. */}
                            <TD
                              theme={theme}
                              align="right"
                              style={{ color: theme.textMuted }}
                            >
                              —
                            </TD>
                            <TD theme={theme} align="right">
                              <input
                                type="number"
                                min="0"
                                step="10000"
                                value={Number(activity.budget) || 0}
                                onChange={(event) =>
                                  setCost(
                                    activity.id,
                                    "budget",
                                    event.target.value
                                  )
                                }
                                style={inputStyle(theme, {
                                  width: 116,
                                  textAlign: "right",
                                  padding: "5px 7px",
                                })}
                              />
                            </TD>
                            <TD theme={theme} align="right">
                              <input
                                type="number"
                                min="0"
                                step="10000"
                                value={Number(activity.spent) || 0}
                                onChange={(event) =>
                                  setCost(
                                    activity.id,
                                    "spent",
                                    event.target.value
                                  )
                                }
                                style={inputStyle(theme, {
                                  width: 116,
                                  textAlign: "right",
                                  padding: "5px 7px",
                                  borderColor: isOverspent
                                    ? OVER_COLOR
                                    : undefined,
                                })}
                              />
                            </TD>
                            <TD
                              theme={theme}
                              align="right"
                              style={{
                                color: isOverspent
                                  ? OVER_COLOR
                                  : theme.textSecondary,
                              }}
                            >
                              {formatCurrency(
                                (Number(activity.budget) || 0) -
                                  (Number(activity.spent) || 0)
                              )}
                            </TD>
                            <TD theme={theme}>
                              <div
                                style={{
                                  display: "flex",
                                  alignItems: "center",
                                  gap: 10,
                                }}
                              >
                                <Progress
                                  theme={theme}
                                  value={percent}
                                  color={isOverspent ? OVER_COLOR : color}
                                />
                                <span
                                  style={{
                                    fontSize: 11.5,
                                    fontWeight: 700,
                                    color: isOverspent
                                      ? OVER_COLOR
                                      : theme.textSecondary,
                                    width: 42,
                                    textAlign: "right",
                                  }}
                                >
                                  {percent.toFixed(0)}%
                                </span>
                              </div>
                            </TD>
                          </tr>
                        );
                      })}
                  </React.Fragment>
                );
              })}

              <tr>
                <TD
                  theme={theme}
                  style={{ fontWeight: 700, borderBottom: "none" }}
                >
                  Program total
                </TD>
                <TD theme={theme} style={{ borderBottom: "none" }} />
                <TD
                  theme={theme}
                  align="right"
                  style={{ fontWeight: 700, borderBottom: "none" }}
                >
                  {formatCurrency(BUDGET.total)}
                </TD>
                <TD
                  theme={theme}
                  align="right"
                  style={{ fontWeight: 700, borderBottom: "none" }}
                >
                  {formatCurrency(rollUp.allocated)}
                </TD>
                <TD
                  theme={theme}
                  align="right"
                  style={{ fontWeight: 700, borderBottom: "none" }}
                >
                  {formatCurrency(rollUp.spent)}
                </TD>
                <TD
                  theme={theme}
                  align="right"
                  style={{ fontWeight: 700, borderBottom: "none" }}
                >
                  {formatCurrency(remaining)}
                </TD>
                <TD theme={theme} style={{ borderBottom: "none" }}>
                  <div
                    style={{
                      display: "flex",
                      alignItems: "center",
                      gap: 10,
                    }}
                  >
                    <Progress
                      theme={theme}
                      value={percentUtilized}
                      color="#4F7BF7"
                    />
                    <span
                      style={{
                        fontSize: 11.5,
                        fontWeight: 700,
                        color: theme.textSecondary,
                        width: 42,
                        textAlign: "right",
                      }}
                    >
                      {hasTotal ? `${percentUtilized.toFixed(0)}%` : "—"}
                    </span>
                  </div>
                </TD>
              </tr>
            </tbody>
          </table>
        </div>

        <div
          style={{
            padding: "12px 18px 18px",
            fontSize: 11.5,
            color: theme.textMuted,
          }}
        >
          Every activity on the Gantt appears here, including activities in
          stages toggled off on the Overview tab, so no cost line can be hidden
          by a display filter. Approved amounts come from finance and are fixed;
          a stage with no approved amount shows a dash rather than a zero
          envelope. Allocated and spent are yours to edit and flow straight back
          to the chart above and the linked Excel file.
        </div>
      </Card>
    </div>
  );
}

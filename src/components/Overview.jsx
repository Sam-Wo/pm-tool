import { BUDGET, CROS } from '../data.js';
import { daysBetween, formatCompactCurrency, formatDate, parseDate } from '../utils.js';
import { Badge, Card, KPI } from './ui.jsx';

/** Milestone dot colours by status. */
const STATUS_COLORS = {
  complete: '#22C55E',
  in_progress: '#F59E0B',
  upcoming: '#94A3B8',
};

/** Task dot colours by priority. */
const PRIORITY_COLORS = {
  high: '#EF4444',
  medium: '#F59E0B',
  low: '#64748B',
};

/** Sort weight for task priority: high first. */
const PRIORITY_ORDER = { high: 0, medium: 1, low: 2 };

/**
 * Activities are the single source of truth for cost, so the "Spent to Date"
 * KPI and the per-stage activity counts are rolled up here rather than read
 * from any stored figure.
 */
function rollUpActivityCosts(activities) {
  const byStage = {};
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

function Dot({ color, size = 9, style }) {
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

function Empty({ theme, children }) {
  return (
    <div style={{ fontSize: 13, color: theme.textMuted, padding: '18px 2px' }}>
      {children}
    </div>
  );
}

export default function Overview({
  theme,
  stages,
  subitems,
  milestones,
  tasks,
  onToggleStage,
  stageMeta,
}) {
  const activeStageIds = new Set(stages.filter((s) => s.active).map((s) => s.id));
  // Stage ids that still exist; anything else on a milestone is a stale
  // reference to a stage that was deleted or renamed.
  const knownStageIds = new Set(stages.map((s) => s.id));
  const costs = rollUpActivityCosts(subitems);
  const spentToDate = costs.spent;
  const activeCroCount = CROS.filter((cro) => cro.status === 'active').length;

  const indMilestone = milestones.find((m) => /IND filing/i.test(m.label));
  const daysToInd = indMilestone ? daysBetween(new Date(), indMilestone.date) : null;

  // Only milestones in stages that are toggled on, soonest first. A milestone
  // whose stage no longer exists has no pill to toggle, so it is kept visible
  // rather than being filtered away silently.
  const upcomingMilestones = milestones
    .filter(
      (m) =>
        (activeStageIds.has(m.stage) || !knownStageIds.has(m.stage)) &&
        m.status !== 'complete'
    )
    .sort((a, b) => parseDate(a.date) - parseDate(b.date))
    .slice(0, 5);

  const openTasks = tasks
    .filter((t) => t.status !== 'done')
    .sort(
      (a, b) =>
        PRIORITY_ORDER[a.priority] - PRIORITY_ORDER[b.priority] ||
        parseDate(a.due) - parseDate(b.due)
    )
    .slice(0, 6);

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
      <div
        style={{
          display: 'grid',
          gridTemplateColumns: 'repeat(auto-fit, minmax(210px, 1fr))',
          gap: 14,
        }}
      >
        <KPI
          theme={theme}
          label="Total Budget"
          value={formatCompactCurrency(BUDGET.total)}
          sub="Program through Phase I/II"
          accent="#5B8AF2"
        />
        <KPI
          theme={theme}
          label="Spent to Date"
          value={formatCompactCurrency(spentToDate)}
          sub={
            Number(BUDGET.total) > 0
              ? `${Math.round((spentToDate / BUDGET.total) * 100)}% of total budget`
              : 'No total budget set'
          }
          accent="#9B6DFF"
        />
        <KPI
          theme={theme}
          label="Active CROs"
          value={activeCroCount}
          sub={`${CROS.length} contracted vendors total`}
          accent="#FF6B9D"
        />
        <KPI
          theme={theme}
          label="Days to IND Filing"
          value={daysToInd == null ? '—' : Math.abs(daysToInd)}
          sub={
            daysToInd == null
              ? 'No IND filing milestone'
              : daysToInd >= 0
                ? `Target ${formatDate(indMilestone.date)}`
                : `Target date passed (${formatDate(indMilestone.date)})`
          }
          accent="#2DD4BF"
        />
      </div>

      <Card theme={theme}>
        <SectionTitle theme={theme}>Program stages</SectionTitle>
        <div style={{ display: 'flex', gap: 9, flexWrap: 'wrap' }}>
          {stages.map((stage) => {
            // stageMeta is derived from these same records, but fall back to
            // the record and then the raw id so a half-filled stage still
            // renders a usable pill.
            const meta = stageMeta[stage.id] || stage;
            const color = meta.color || theme.textMuted;
            const label = meta.label || meta.short || stage.id;
            const rollUp = costs.byStage[stage.id] || { count: 0, allocated: 0 };
            return (
              <button
                key={stage.id}
                onClick={() => onToggleStage(stage.id)}
                title={`${rollUp.count} activities · ${formatCompactCurrency(
                  rollUp.allocated
                )} allocated · click to ${stage.active ? 'hide' : 'show'}`}
                style={{
                  display: 'inline-flex',
                  alignItems: 'center',
                  gap: 8,
                  padding: '8px 14px',
                  borderRadius: 22,
                  cursor: 'pointer',
                  fontSize: 12.5,
                  fontWeight: 600,
                  background: stage.active ? `${color}1F` : theme.surface,
                  color: stage.active ? color : theme.textMuted,
                  border: `1px solid ${
                    stage.active ? `${color}66` : theme.border
                  }`,
                }}
              >
                <Dot color={stage.active ? color : theme.textMuted} size={8} />
                {label}
                <span style={{ fontSize: 11, fontWeight: 600, opacity: 0.75 }}>
                  {rollUp.count}
                </span>
              </button>
            );
          })}
        </div>
        <div style={{ fontSize: 11.5, color: theme.textMuted, marginTop: 11 }}>
          The trailing number is the stage&apos;s activity count. Toggling a stage filters
          the milestone list here and the tracks on the Timeline tab, but never the Budget
          tab.
        </div>
      </Card>

      <div
        style={{
          display: 'grid',
          gridTemplateColumns: 'repeat(auto-fit, minmax(360px, 1fr))',
          gap: 16,
        }}
      >
        <Card theme={theme}>
          <SectionTitle theme={theme}>Upcoming milestones</SectionTitle>
          {upcomingMilestones.length === 0 ? (
            <Empty theme={theme}>No open milestones in the active stages.</Empty>
          ) : (
            upcomingMilestones.map((milestone, index) => {
              const daysAway = daysBetween(new Date(), milestone.date);
              return (
                <div
                  key={milestone.id}
                  style={{
                    display: 'flex',
                    alignItems: 'center',
                    gap: 11,
                    padding: '11px 0',
                    borderTop: index === 0 ? 'none' : `1px solid ${theme.border}`,
                  }}
                >
                  <Dot color={STATUS_COLORS[milestone.status]} />
                  <div style={{ flex: 1, minWidth: 0 }}>
                    <div
                      style={{ fontSize: 13, fontWeight: 600, color: theme.textPrimary }}
                    >
                      {milestone.label}
                    </div>
                    <div
                      style={{
                        fontSize: 11.5,
                        color: theme.textSecondary,
                        marginTop: 2,
                      }}
                    >
                      {stageMeta[milestone.stage]?.label ??
                        stageMeta[milestone.stage]?.short ??
                        milestone.stage}
                      {' · '}
                      {formatDate(milestone.date)}
                    </div>
                  </div>
                  <div
                    style={{
                      fontSize: 11.5,
                      fontWeight: 600,
                      color: daysAway < 0 ? '#EF4444' : theme.textMuted,
                      whiteSpace: 'nowrap',
                    }}
                  >
                    {daysAway >= 0 ? `${daysAway}d` : `${Math.abs(daysAway)}d late`}
                  </div>
                </div>
              );
            })
          )}
        </Card>

        <Card theme={theme}>
          <SectionTitle theme={theme}>Open tasks</SectionTitle>
          {openTasks.length === 0 ? (
            <Empty theme={theme}>Nothing open. All tasks are complete.</Empty>
          ) : (
            openTasks.map((task, index) => (
              <div
                key={task.id}
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  gap: 11,
                  padding: '11px 0',
                  borderTop: index === 0 ? 'none' : `1px solid ${theme.border}`,
                }}
              >
                <Dot color={PRIORITY_COLORS[task.priority]} size={7} />
                <div style={{ flex: 1, minWidth: 0 }}>
                  <div
                    style={{ fontSize: 13, fontWeight: 600, color: theme.textPrimary }}
                  >
                    {task.title}
                  </div>
                  <div
                    style={{ fontSize: 11.5, color: theme.textSecondary, marginTop: 2 }}
                  >
                    {task.assignee}
                    {' · due '}
                    {formatDate(task.due)}
                  </div>
                </div>
                <Badge theme={theme} status={task.status} />
              </div>
            ))
          )}
        </Card>
      </div>
    </div>
  );
}

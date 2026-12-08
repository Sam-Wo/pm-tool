import { useState } from 'react';
import { TASK_STAGE_OPTIONS, TEAM } from '../data.js';
import { formatCompactCurrency, formatDate, parseDate, toISODate } from '../utils.js';
import { Badge, Button, Card } from './ui.jsx';

/** Task dot colours by priority. */
const PRIORITY_COLORS = {
  high: '#EF4444',
  medium: '#F59E0B',
  low: '#64748B',
};

/** Sort weight for task priority: high first. */
const PRIORITY_ORDER = { high: 0, medium: 1, low: 2 };

/**
 * A task's `stage` is free text ("IND", "Phase I", "All") and deliberately does
 * not join to the STAGES_META keys, so it is only ever shown, never resolved.
 */
const BLANK_TASK = {
  title: '',
  assignee: TEAM[1].name,
  priority: 'medium',
  stage: 'IND',
  due: '',
  budget: '',
  notes: '',
};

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

/** Uppercase caption above a form control. */
function Field({ theme, label, children }) {
  return (
    <label style={{ display: 'block' }}>
      <div
        style={{
          fontSize: 10.5,
          fontWeight: 700,
          letterSpacing: '.06em',
          textTransform: 'uppercase',
          color: theme.textMuted,
          marginBottom: 5,
        }}
      >
        {label}
      </div>
      {children}
    </label>
  );
}

/** Shared style for the inputs, selects and textareas in the task forms. */
function inputStyle(theme, extra) {
  return {
    background: theme.mode === 'light' ? '#FFFFFF' : theme.surface,
    border: `1px solid ${theme.border}`,
    color: theme.textPrimary,
    borderRadius: 7,
    padding: '6px 8px',
    fontSize: 12.5,
    outline: 'none',
    width: '100%',
    ...extra,
  };
}

/** Next free task id: one past the highest in the list. */
function nextId(items) {
  return items.reduce((max, item) => Math.max(max, Number(item.id) || 0), 0) + 1;
}

export default function Tasks({ theme, tasks, setTasks }) {
  const [adding, setAdding] = useState(false);
  const [draft, setDraft] = useState({ ...BLANK_TASK, due: toISODate(new Date()) });
  const [expanded, setExpanded] = useState({});

  const updateTask = (id, field, value) =>
    setTasks((current) =>
      current.map((task) => (task.id === id ? { ...task, [field]: value } : task))
    );

  const toggleDone = (task) =>
    updateTask(task.id, 'status', task.status === 'done' ? 'pending' : 'done');

  const addTask = () => {
    if (!draft.title.trim()) return;
    setTasks((current) => [
      ...current,
      {
        id: nextId(current),
        title: draft.title.trim(),
        due: draft.due || toISODate(new Date()),
        priority: draft.priority,
        assignee: draft.assignee,
        status: 'pending',
        stage: draft.stage,
        budget: Number(draft.budget) || 0,
        notes: draft.notes.trim(),
      },
    ]);
    setDraft({ ...BLANK_TASK, due: toISODate(new Date()) });
    setAdding(false);
  };

  // High priority first, then earliest due date.
  const byPriorityThenDue = (a, b) =>
    PRIORITY_ORDER[a.priority] - PRIORITY_ORDER[b.priority] ||
    parseDate(a.due) - parseDate(b.due);

  const openTasks = tasks.filter((t) => t.status !== 'done').sort(byPriorityThenDue);
  const doneTasks = tasks.filter((t) => t.status === 'done').sort(byPriorityThenDue);

  // Per-task budget estimates are their own small figures; they are never part
  // of the activity cost roll-up on the Budget tab.
  const committedOnOpen = openTasks.reduce(
    (sum, task) => sum + (Number(task.budget) || 0),
    0
  );

  const renderTask = (task) => {
    const isExpanded = !!expanded[task.id];
    const overdue =
      task.status !== 'done' && parseDate(task.due) < new Date().setHours(0, 0, 0, 0);

    return (
      <div key={task.id} style={{ borderTop: `1px solid ${theme.border}` }}>
        <div
          style={{
            display: 'flex',
            alignItems: 'center',
            gap: 12,
            padding: '12px 2px',
          }}
        >
          <input
            type="checkbox"
            checked={task.status === 'done'}
            onChange={() => toggleDone(task)}
            style={{
              width: 16,
              height: 16,
              cursor: 'pointer',
              accentColor: '#4F7BF7',
              flex: '0 0 auto',
            }}
          />
          <Dot color={PRIORITY_COLORS[task.priority]} size={7} />
          <div style={{ flex: 1, minWidth: 0 }}>
            <div
              style={{
                fontSize: 13.5,
                fontWeight: 600,
                color: theme.textPrimary,
                textDecoration: task.status === 'done' ? 'line-through' : 'none',
                opacity: task.status === 'done' ? 0.6 : 1,
              }}
            >
              {task.title}
            </div>
            <div
              style={{
                fontSize: 11.5,
                color: theme.textSecondary,
                marginTop: 3,
                display: 'flex',
                gap: 10,
                flexWrap: 'wrap',
              }}
            >
              <span>{task.assignee}</span>
              <span style={{ color: theme.textMuted }}>{'·'}</span>
              <span>{task.stage}</span>
              <span style={{ color: theme.textMuted }}>{'·'}</span>
              <span
                style={{
                  color: overdue ? '#EF4444' : 'inherit',
                  fontWeight: overdue ? 700 : 400,
                }}
              >
                {'due '}
                {formatDate(task.due)}
              </span>
              {Number(task.budget) > 0 && (
                <>
                  <span style={{ color: theme.textMuted }}>{'·'}</span>
                  <span>{formatCompactCurrency(task.budget)}</span>
                </>
              )}
            </div>
          </div>
          <Badge theme={theme} status={task.status} />
          <button
            onClick={() =>
              setExpanded((current) => ({ ...current, [task.id]: !isExpanded }))
            }
            title={isExpanded ? 'Collapse' : 'Expand'}
            style={{
              background: 'none',
              border: 'none',
              color: theme.textMuted,
              cursor: 'pointer',
              fontSize: 11,
              padding: 4,
            }}
          >
            {isExpanded ? '▲' : '▼'}
          </button>
        </div>

        {isExpanded && (
          <div
            style={{
              background: theme.surface,
              border: `1px solid ${theme.border}`,
              borderRadius: 10,
              padding: 14,
              margin: '0 0 12px 40px',
              display: 'grid',
              gridTemplateColumns: 'repeat(auto-fit, minmax(170px, 1fr))',
              gap: 12,
            }}
          >
            <Field theme={theme} label="Assignee">
              <select
                value={task.assignee}
                onChange={(e) => updateTask(task.id, 'assignee', e.target.value)}
                style={inputStyle(theme)}
              >
                {TEAM.map((member) => (
                  <option key={member.id} value={member.name}>
                    {member.name}
                  </option>
                ))}
              </select>
            </Field>
            <Field theme={theme} label="Priority">
              <select
                value={task.priority}
                onChange={(e) => updateTask(task.id, 'priority', e.target.value)}
                style={inputStyle(theme)}
              >
                <option value="high">high</option>
                <option value="medium">medium</option>
                <option value="low">low</option>
              </select>
            </Field>
            <Field theme={theme} label="Budget estimate (USD)">
              <input
                type="number"
                min="0"
                step="1000"
                value={task.budget}
                onChange={(e) =>
                  updateTask(task.id, 'budget', Number(e.target.value) || 0)
                }
                style={inputStyle(theme)}
              />
            </Field>
            <Field theme={theme} label="Due date">
              <input
                type="date"
                value={task.due}
                onChange={(e) => updateTask(task.id, 'due', e.target.value)}
                style={inputStyle(theme)}
              />
            </Field>
            <div style={{ gridColumn: '1 / -1' }}>
              <Field theme={theme} label="Notes">
                <textarea
                  rows={3}
                  value={task.notes}
                  onChange={(e) => updateTask(task.id, 'notes', e.target.value)}
                  style={inputStyle(theme, { resize: 'vertical', lineHeight: 1.5 })}
                />
              </Field>
            </div>
          </div>
        )}
      </div>
    );
  };

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
      <Card theme={theme}>
        <div
          style={{ display: 'flex', alignItems: 'center', gap: 12, flexWrap: 'wrap' }}
        >
          <Button
            theme={theme}
            variant="primary"
            onClick={() => setAdding((current) => !current)}
          >
            {adding ? '× Cancel' : '+ Add task'}
          </Button>
          <span style={{ fontSize: 12.5, color: theme.textSecondary }}>
            {openTasks.length}
            {' open · '}
            {doneTasks.length}
            {' complete · '}
            {formatCompactCurrency(committedOnOpen)}
            {' committed on open tasks'}
          </span>
        </div>

        {adding && (
          <div
            style={{
              marginTop: 14,
              paddingTop: 14,
              borderTop: `1px solid ${theme.border}`,
              display: 'grid',
              gridTemplateColumns: 'repeat(auto-fit, minmax(170px, 1fr))',
              gap: 12,
            }}
          >
            <div style={{ gridColumn: '1 / -1' }}>
              <Field theme={theme} label="Task title">
                <input
                  autoFocus
                  value={draft.title}
                  placeholder="e.g. Draft IND Module 3 CMC section"
                  onChange={(e) => setDraft({ ...draft, title: e.target.value })}
                  onKeyDown={(e) => e.key === 'Enter' && addTask()}
                  style={inputStyle(theme)}
                />
              </Field>
            </div>
            <Field theme={theme} label="Assignee">
              <select
                value={draft.assignee}
                onChange={(e) => setDraft({ ...draft, assignee: e.target.value })}
                style={inputStyle(theme)}
              >
                {TEAM.map((member) => (
                  <option key={member.id} value={member.name}>
                    {member.name}
                  </option>
                ))}
              </select>
            </Field>
            <Field theme={theme} label="Priority">
              <select
                value={draft.priority}
                onChange={(e) => setDraft({ ...draft, priority: e.target.value })}
                style={inputStyle(theme)}
              >
                <option value="high">high</option>
                <option value="medium">medium</option>
                <option value="low">low</option>
              </select>
            </Field>
            <Field theme={theme} label="Stage">
              <select
                value={draft.stage}
                onChange={(e) => setDraft({ ...draft, stage: e.target.value })}
                style={inputStyle(theme)}
              >
                {TASK_STAGE_OPTIONS.map((stage) => (
                  <option key={stage} value={stage}>
                    {stage}
                  </option>
                ))}
              </select>
            </Field>
            <Field theme={theme} label="Due date">
              <input
                type="date"
                value={draft.due}
                onChange={(e) => setDraft({ ...draft, due: e.target.value })}
                style={inputStyle(theme)}
              />
            </Field>
            <Field theme={theme} label="Budget estimate (USD)">
              <input
                type="number"
                min="0"
                step="1000"
                value={draft.budget}
                placeholder="0"
                onChange={(e) => setDraft({ ...draft, budget: e.target.value })}
                style={inputStyle(theme)}
              />
            </Field>
            <div style={{ gridColumn: '1 / -1' }}>
              <Field theme={theme} label="Notes">
                <textarea
                  rows={2}
                  value={draft.notes}
                  onChange={(e) => setDraft({ ...draft, notes: e.target.value })}
                  style={inputStyle(theme, { resize: 'vertical', lineHeight: 1.5 })}
                />
              </Field>
            </div>
            <div style={{ gridColumn: '1 / -1', display: 'flex', gap: 9 }}>
              <Button
                theme={theme}
                variant="primary"
                onClick={addTask}
                disabled={!draft.title.trim()}
                style={{ opacity: draft.title.trim() ? 1 : 0.5 }}
              >
                Add task
              </Button>
              <Button theme={theme} variant="subtle" onClick={() => setAdding(false)}>
                Cancel
              </Button>
            </div>
          </div>
        )}
      </Card>

      <Card theme={theme}>
        <SectionTitle theme={theme}>Open tasks ({openTasks.length})</SectionTitle>
        {openTasks.length === 0 ? (
          <Empty theme={theme}>No open tasks.</Empty>
        ) : (
          openTasks.map(renderTask)
        )}
      </Card>

      {doneTasks.length > 0 && (
        <Card theme={theme}>
          <SectionTitle theme={theme}>Completed ({doneTasks.length})</SectionTitle>
          {doneTasks.map(renderTask)}
        </Card>
      )}
    </div>
  );
}

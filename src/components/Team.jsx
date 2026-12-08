import { TEAM } from '../data.js';
import { Card, Progress } from './ui.jsx';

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

/** Heavily allocated people are flagged red, then amber, then the usual blue. */
function allocationColor(percent) {
  if (percent >= 80) return '#EF4444';
  if (percent >= 50) return '#F59E0B';
  return '#5B8AF2';
}

/** "Dr. Jane Smith" -> "JS". The honorific is dropped before taking initials. */
function initials(name) {
  return name
    .replace(/^Dr\.?\s+/i, '')
    .split(/\s+/)
    .slice(0, 2)
    .map((word) => word[0])
    .join('')
    .toUpperCase();
}

/** Read-only view of the core team. Team data is static per the spec. */
export default function Team({ theme, programName }) {
  const totalFte = TEAM.reduce((sum, member) => sum + member.alloc, 0) / 100;

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
      <Card theme={theme}>
        <SectionTitle theme={theme}>Core program team</SectionTitle>
        <div style={{ fontSize: 13, color: theme.textSecondary }}>
          {TEAM.length}
          {' members · '}
          {totalFte.toFixed(2)}
          {/* The original hardcoded "ADX-101" here. Harmless while the program name
              was a constant; once it became editable it would have gone stale, so it
              now reads the live name. */}
          {' FTE allocated to '}
          {programName}
        </div>
      </Card>

      <div
        style={{
          display: 'grid',
          gridTemplateColumns: 'repeat(auto-fill, minmax(272px, 1fr))',
          gap: 14,
        }}
      >
        {TEAM.map((member) => {
          const color = allocationColor(member.alloc);
          return (
            <Card theme={theme} key={member.id}>
              <div style={{ display: 'flex', gap: 12, alignItems: 'center' }}>
                <div
                  style={{
                    width: 42,
                    height: 42,
                    borderRadius: '50%',
                    background: `${color}22`,
                    color,
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    fontSize: 14,
                    fontWeight: 700,
                    flex: '0 0 auto',
                  }}
                >
                  {initials(member.name)}
                </div>
                <div style={{ minWidth: 0 }}>
                  <div
                    style={{
                      fontSize: 13.5,
                      fontWeight: 700,
                      color: theme.textPrimary,
                    }}
                  >
                    {member.name}
                  </div>
                  <div
                    style={{
                      fontSize: 12,
                      color: theme.textSecondary,
                      marginTop: 2,
                    }}
                  >
                    {member.role}
                  </div>
                </div>
              </div>

              <div
                style={{
                  marginTop: 15,
                  fontSize: 11.5,
                  color: theme.textMuted,
                  display: 'flex',
                  justifyContent: 'space-between',
                }}
              >
                <span>{member.stage}</span>
                <span style={{ fontWeight: 700, color }}>{member.alloc}% FTE</span>
              </div>

              <div style={{ marginTop: 7 }}>
                <Progress theme={theme} value={member.alloc} color={color} height={7} />
              </div>
            </Card>
          );
        })}
      </div>
    </div>
  );
}

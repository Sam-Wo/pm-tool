import { CROS } from '../data.js';
import { formatCompactCurrency, formatCurrency, formatDate } from '../utils.js';
import { Badge, Card, KPI, TD, TH } from './ui.jsx';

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

/** Read-only view of the contracted vendors. CRO data is static per the spec. */
export default function CROs({ theme }) {
  const totalValue = CROS.reduce((sum, cro) => sum + cro.value, 0);
  const countByStatus = (status) => CROS.filter((cro) => cro.status === status).length;

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
      <div
        style={{
          display: 'grid',
          gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))',
          gap: 14,
        }}
      >
        <KPI
          theme={theme}
          label="Total Contract Value"
          value={formatCompactCurrency(totalValue)}
          sub={formatCurrency(totalValue)}
          accent="#5B8AF2"
        />
        <KPI
          theme={theme}
          label="Active"
          value={countByStatus('active')}
          sub="Contracts in execution"
          accent="#22C55E"
        />
        <KPI
          theme={theme}
          label="Pending"
          value={countByStatus('pending')}
          sub="Not yet awarded / signed"
          accent="#F59E0B"
        />
        <KPI
          theme={theme}
          label="Complete"
          value={countByStatus('complete')}
          sub="Work delivered and closed"
          accent="#94A3B8"
        />
      </div>

      <Card theme={theme} pad={0}>
        <div style={{ padding: '18px 18px 0' }}>
          <SectionTitle theme={theme}>Contract research organizations</SectionTitle>
        </div>
        <div style={{ overflowX: 'auto' }}>
          <table style={{ width: '100%', borderCollapse: 'collapse', minWidth: 900 }}>
            <thead>
              <tr>
                <TH theme={theme}>Organization</TH>
                <TH theme={theme}>Category</TH>
                <TH theme={theme} align="right">
                  Value
                </TH>
                <TH theme={theme}>Status</TH>
                <TH theme={theme}>Key deliverable</TH>
                <TH theme={theme}>Due</TH>
                <TH theme={theme}>Internal owner</TH>
              </tr>
            </thead>
            <tbody>
              {CROS.map((cro) => (
                <tr key={cro.id}>
                  <TD theme={theme} style={{ fontWeight: 600 }}>
                    {cro.name}
                  </TD>
                  <TD theme={theme} style={{ color: theme.textSecondary }}>
                    {cro.type}
                  </TD>
                  <TD theme={theme} align="right" style={{ fontWeight: 600 }}>
                    {formatCurrency(cro.value)}
                  </TD>
                  <TD theme={theme}>
                    <Badge theme={theme} status={cro.status} />
                  </TD>
                  <TD theme={theme} style={{ color: theme.textSecondary }}>
                    {cro.deliverable}
                  </TD>
                  <TD theme={theme} style={{ whiteSpace: 'nowrap' }}>
                    {formatDate(cro.due)}
                  </TD>
                  <TD
                    theme={theme}
                    style={{
                      color: cro.owner === 'TBD' ? theme.textMuted : theme.textPrimary,
                      whiteSpace: 'nowrap',
                    }}
                  >
                    {cro.owner}
                  </TD>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </Card>
    </div>
  );
}

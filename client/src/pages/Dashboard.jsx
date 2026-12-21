import { Link } from 'react-router';
import { Severity } from '../components/Badges.jsx';
import EmptyState from '../components/EmptyState.jsx';
import ErrorMessage from '../components/ErrorMessage.jsx';
import Loading from '../components/Loading.jsx';
import PageHeader from '../components/PageHeader.jsx';
import { useFetch } from '../hooks/useFetch.js';

const numberFormat = new Intl.NumberFormat();
// One decimal place, so 79.6% is not shown as 80%, which is the limit for
// needing tuning.
const percentFormat = new Intl.NumberFormat(undefined, {
  style: 'percent',
  maximumFractionDigits: 1,
});

export default function Dashboard() {
  const { data: rows, loading, error, reload } = useFetch('/dashboard');

  return (
    <>
      <PageHeader title="Where the time goes" />
      {loading && <Loading what="dashboard" />}
      <ErrorMessage error={error} onRetry={reload} />
      {rows && <Ranking rows={rows} />}
    </>
  );
}

function Ranking({ rows }) {
  if (rows.length === 0) {
    return (
      <EmptyState title="Nothing to rank yet">
        <p>Add your detection rules and their alerts to see which ones waste time.</p>
        <Link to="/rules/new">Add your first rule</Link>
      </EmptyState>
    );
  }

  const total = rows.reduce((sum, row) => sum + row.falsePositiveMinutes, 0);
  // The server puts the rule with the most minutes first.
  const most = rows[0].falsePositiveMinutes;

  return (
    <>
      <p className="summary">
        {total === 0
          ? 'No time has been recorded on false positives yet.'
          : `${numberFormat.format(total)} minutes spent on false positives so far. The rules that cost the most come first.`}
      </p>
      <div className="table-scroll">
        {/* On narrow screens the headings are hidden and each cell shows its
            data-label instead. See "Dashboard" in styles.css. */}
        <table className="ranking">
          <thead>
            <tr>
              <th scope="col" className="number">
                Rank
              </th>
              <th scope="col">Rule</th>
              <th scope="col">False positive minutes</th>
              <th scope="col" className="number">
                False positive rate
              </th>
              <th scope="col" className="number">
                Before last tuning
              </th>
              <th scope="col" className="number">
                After last tuning
              </th>
            </tr>
          </thead>
          <tbody>
            {rows.map((row, index) => (
              <tr key={row._id}>
                <td className="number" data-label="Rank">
                  {index + 1}
                </td>
                <th scope="row">
                  <div className="rule-name">
                    <Link to={`/rules/${row._id}`}>{row.name}</Link>
                    <TuningFlag value={row.needsTuning} />
                  </div>
                  <div className="row-detail">
                    <Severity value={row.severity} />
                  </div>
                </th>
                <td data-label="False positive minutes">
                  <Minutes value={row.falsePositiveMinutes} most={most} />
                </td>
                <td className="number" data-label="False positive rate">
                  <Rate value={row.falsePositiveRate} />
                </td>
                <BeforeAfter row={row} />
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </>
  );
}

// The bar compares rules at a glance. The number beside it says the same
// thing, so the bar is hidden from screen readers.
function Minutes({ value, most }) {
  const width = most === 0 ? 0 : (value / most) * 100;

  return (
    <div className="minutes">
      <span className="minutes-value">{numberFormat.format(value)}</span>
      <span className="minutes-track" aria-hidden="true">
        {value > 0 && <span className="minutes-bar" style={{ width: `${width}%` }} />}
      </span>
    </div>
  );
}

// null means nothing was triaged, which is not the same as 0%.
function Rate({ value }) {
  if (value == null) return <span className="quiet">No data</span>;
  return percentFormat.format(value);
}

// Fills the "before" and "after" columns. The rates come from
// getBeforeAfterRates() in server/src/services/tuningMetrics.js.
function BeforeAfter({ row }) {
  if (row.lastTuningDate === null) {
    return (
      <td colSpan={2} className="number quiet" data-label="Before and after tuning">
        Never tuned
      </td>
    );
  }

  if (row.beforeAfterRates == null) {
    return (
      <td colSpan={2} className="number quiet" data-label="Before and after tuning">
        Not calculated yet
      </td>
    );
  }

  return (
    <>
      <td className="number" data-label="Before last tuning">
        <Rate value={row.beforeAfterRates.before} />
      </td>
      <td className="number" data-label="After last tuning">
        <Rate value={row.beforeAfterRates.after} />
      </td>
    </>
  );
}

// Shown beside the rule's name, and only when the rule needs tuning. The value
// comes from needsTuning() in server/src/services/tuningMetrics.js.
function TuningFlag({ value }) {
  return value ? <strong className="flag">Needs tuning</strong> : null;
}

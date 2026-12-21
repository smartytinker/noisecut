import { Link } from 'react-router';
import { withQuery } from '../api/client.js';
import { Verdict } from '../components/Badges.jsx';
import DateFilter from '../components/DateFilter.jsx';
import EmptyState from '../components/EmptyState.jsx';
import ErrorMessage from '../components/ErrorMessage.jsx';
import Field from '../components/Field.jsx';
import Loading from '../components/Loading.jsx';
import PageHeader from '../components/PageHeader.jsx';
import SearchBox from '../components/SearchBox.jsx';
import { VERDICTS } from '../constants.js';
import { useFetch } from '../hooks/useFetch.js';
import { useFilters } from '../hooks/useFilters.js';
import { endOfDay, formatDateTime, startOfDay } from '../utils/dates.js';

const FILTER_NAMES = ['search', 'rule', 'verdict', 'from', 'to'];

export default function Alerts() {
  const { filters, setFilter, clearFilters, hasFilters } = useFilters(FILTER_NAMES);
  // Every rule, to fill the Rule filter.
  const { data: rules, error: rulesError, reload: reloadRules } = useFetch('/rules');

  // The page works in days, in your time zone. The server needs exact times.
  const { data: alerts, loading, error, reload } = useFetch(
    withQuery('/alerts', {
      ...filters,
      from: startOfDay(filters.from),
      to: endOfDay(filters.to),
    })
  );

  function retry() {
    reload();
    reloadRules();
  }

  const newAlertLink = withQuery('/alerts/new', { rule: filters.rule });

  return (
    <>
      <PageHeader title="Alerts">
        <Link className="button button-primary" to={newAlertLink}>
          Add alert
        </Link>
      </PageHeader>

      <div className="filters" role="search">
        <SearchBox
          label="Search asset or notes"
          value={filters.search}
          onSearch={(text) => setFilter('search', text)}
        />
        <Field
          as="select"
          label="Rule"
          value={filters.rule}
          onChange={(event) => setFilter('rule', event.target.value)}
        >
          <option value="">All rules</option>
          {rules?.map((rule) => (
            <option key={rule._id} value={rule._id}>
              {rule.name}
            </option>
          ))}
        </Field>
        <Field
          as="select"
          label="Verdict"
          value={filters.verdict}
          onChange={(event) => setFilter('verdict', event.target.value)}
        >
          <option value="">All verdicts</option>
          {VERDICTS.map((verdict) => (
            <option key={verdict}>{verdict}</option>
          ))}
        </Field>
        <DateFilter
          label="From"
          value={filters.from}
          onChange={(day) => setFilter('from', day)}
        />
        <DateFilter
          label="To"
          value={filters.to}
          onChange={(day) => setFilter('to', day)}
        />
        {hasFilters && (
          <button type="button" className="button" onClick={clearFilters}>
            Clear filters
          </button>
        )}
      </div>

      {loading && <Loading what="alerts" />}
      <ErrorMessage error={error ?? rulesError} onRetry={retry} />
      {alerts && (
        <AlertList alerts={alerts} hasFilters={hasFilters} newAlertLink={newAlertLink} />
      )}
    </>
  );
}

function AlertList({ alerts, hasFilters, newAlertLink }) {
  if (alerts.length === 0) {
    return hasFilters ? (
      <EmptyState title="No alerts match these filters">
        <p>Try a shorter search or a wider date range, or clear the filters.</p>
      </EmptyState>
    ) : (
      <EmptyState title="No alerts yet">
        <p>Record an alert with its verdict and the minutes it took.</p>
        <Link to={newAlertLink}>Add your first alert</Link>
      </EmptyState>
    );
  }

  return (
    <>
      <p className="count">
        {alerts.length === 1 ? '1 alert' : `${alerts.length} alerts`}, newest first
      </p>
      <div className="table-scroll">
        <table>
          <thead>
            <tr>
              <th scope="col">Asset</th>
              <th scope="col">Rule</th>
              <th scope="col">Triggered</th>
              <th scope="col">Verdict</th>
              <th scope="col" className="number">
                Minutes
              </th>
            </tr>
          </thead>
          <tbody>
            {alerts.map((alert) => (
              <tr key={alert._id}>
                <th scope="row">
                  <Link to={`/alerts/${alert._id}`}>{alert.asset}</Link>
                </th>
                <td>
                  {alert.rule ? (
                    <Link to={`/rules/${alert.rule._id}`}>{alert.rule.name}</Link>
                  ) : (
                    'Deleted rule'
                  )}
                </td>
                <td className="no-wrap">{formatDateTime(alert.triggeredAt)}</td>
                <td>
                  <Verdict value={alert.verdict} />
                </td>
                <td className="number">{alert.minutesSpent ?? 'Not set'}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </>
  );
}

import { Link } from 'react-router';
import { withQuery } from '../api/client.js';
import { Severity } from '../components/Badges.jsx';
import EmptyState from '../components/EmptyState.jsx';
import ErrorMessage from '../components/ErrorMessage.jsx';
import Field from '../components/Field.jsx';
import Loading from '../components/Loading.jsx';
import PageHeader from '../components/PageHeader.jsx';
import SearchBox from '../components/SearchBox.jsx';
import { SEVERITIES } from '../constants.js';
import { useFetch } from '../hooks/useFetch.js';
import { useFilters } from '../hooks/useFilters.js';
import { formatDate, getLatestTuning } from '../utils/dates.js';

const FILTER_NAMES = ['search', 'severity', 'source'];

export default function Rules() {
  const { filters, setFilter, clearFilters, hasFilters } = useFilters(FILTER_NAMES);
  const { data: rules, loading, error, reload } = useFetch(withQuery('/rules', filters));

  // Every rule, whatever the filters, to list the sources to choose from.
  const {
    data: allRules,
    error: allRulesError,
    reload: reloadAllRules,
  } = useFetch('/rules');
  const sources = new Set(allRules?.map((rule) => rule.source));
  if (filters.source) sources.add(filters.source);

  function retry() {
    reload();
    reloadAllRules();
  }

  return (
    <>
      <PageHeader title="Detection rules">
        <Link className="button button-primary" to="/rules/new">
          Add rule
        </Link>
      </PageHeader>

      <div className="filters" role="search">
        <SearchBox
          label="Search name or description"
          value={filters.search}
          onSearch={(text) => setFilter('search', text)}
        />
        <Field
          as="select"
          label="Severity"
          value={filters.severity}
          onChange={(event) => setFilter('severity', event.target.value)}
        >
          <option value="">All severities</option>
          {SEVERITIES.map((severity) => (
            <option key={severity}>{severity}</option>
          ))}
        </Field>
        <Field
          as="select"
          label="Source"
          value={filters.source}
          onChange={(event) => setFilter('source', event.target.value)}
        >
          <option value="">All sources</option>
          {[...sources].sort().map((source) => (
            <option key={source}>{source}</option>
          ))}
        </Field>
        {hasFilters && (
          <button type="button" className="button" onClick={clearFilters}>
            Clear filters
          </button>
        )}
      </div>

      {loading && <Loading what="rules" />}
      <ErrorMessage error={error ?? allRulesError} onRetry={retry} />
      {rules && <RuleList rules={rules} hasFilters={hasFilters} />}
    </>
  );
}

function RuleList({ rules, hasFilters }) {
  if (rules.length === 0) {
    return hasFilters ? (
      <EmptyState title="No rules match these filters">
        <p>Try a shorter search, or clear the filters.</p>
      </EmptyState>
    ) : (
      <EmptyState title="No rules yet">
        <p>Add a detection rule, then record the alerts it raises.</p>
        <Link to="/rules/new">Add your first rule</Link>
      </EmptyState>
    );
  }

  return (
    <>
      <p className="count">{rules.length === 1 ? '1 rule' : `${rules.length} rules`}</p>
      <div className="table-scroll">
        <table>
          <thead>
            <tr>
              <th scope="col">Name</th>
              <th scope="col">Source</th>
              <th scope="col">Severity</th>
              <th scope="col">Last tuned</th>
            </tr>
          </thead>
          <tbody>
            {rules.map((rule) => {
              const latest = getLatestTuning(rule.tuningLog);
              return (
                <tr key={rule._id}>
                  <th scope="row">
                    <Link to={`/rules/${rule._id}`}>{rule.name}</Link>
                  </th>
                  <td>{rule.source}</td>
                  <td>
                    <Severity value={rule.severity} />
                  </td>
                  <td className="no-wrap">{latest ? formatDate(latest.date) : 'Never'}</td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
    </>
  );
}

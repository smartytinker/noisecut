import { useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router';
import { api } from '../api/client.js';
import { Severity } from '../components/Badges.jsx';
import ErrorMessage from '../components/ErrorMessage.jsx';
import Loading from '../components/Loading.jsx';
import PageHeader from '../components/PageHeader.jsx';
import TuningForm from '../components/TuningForm.jsx';
import { useFetch } from '../hooks/useFetch.js';
import { formatDateTime, sortNewestFirst } from '../utils/dates.js';

export default function RuleDetail() {
  const { id } = useParams();
  const navigate = useNavigate();
  const { data: rule, loading, error, reload, setData } = useFetch(`/rules/${id}`);
  const [deleting, setDeleting] = useState(false);
  const [deleteError, setDeleteError] = useState(null);

  if (loading) return <Loading what="rule" />;
  if (error) return <ErrorMessage error={error} onRetry={reload} />;

  const alertsLink = `/alerts?rule=${rule._id}`;

  async function handleDelete() {
    if (!window.confirm(`Delete the rule "${rule.name}"? This cannot be undone.`)) return;

    setDeleting(true);
    setDeleteError(null);
    try {
      await api.delete(`/rules/${rule._id}`);
      navigate('/rules');
    } catch (problem) {
      setDeleteError(problem);
      setDeleting(false);
    }
  }

  // The server answers with the whole updated rule, so we can show it directly.
  async function handleTuning(tuning) {
    setData(await api.post(`/rules/${rule._id}/tunings`, tuning));
  }

  return (
    <>
      <PageHeader title={rule.name}>
        <Link className="button" to={alertsLink}>
          View alerts
        </Link>
        <Link className="button" to={`/rules/${rule._id}/edit`}>
          Edit rule
        </Link>
        <button
          type="button"
          className="button button-danger"
          onClick={handleDelete}
          disabled={deleting}
        >
          {deleting ? 'Deleting…' : 'Delete rule'}
        </button>
      </PageHeader>

      <ErrorMessage error={deleteError}>
        {/* 409 means the rule still has alerts. */}
        {deleteError?.status === 409 && <Link to={alertsLink}>View this rule’s alerts</Link>}
      </ErrorMessage>

      <dl className="details">
        <div>
          <dt>Source</dt>
          <dd>{rule.source}</dd>
        </div>
        <div>
          <dt>Severity</dt>
          <dd>
            <Severity value={rule.severity} />
          </dd>
        </div>
      </dl>
      <p className="description">{rule.description || 'No description.'}</p>

      <div className="columns">
        <section>
          <h2>Tuning log</h2>
          <TuningLog tuningLog={rule.tuningLog} />
        </section>
        <section>
          <h2>Record a tuning</h2>
          <TuningForm onSave={handleTuning} />
        </section>
      </div>
    </>
  );
}

function TuningLog({ tuningLog }) {
  if (tuningLog.length === 0) {
    return <p>This rule has never been tuned. Record a tuning when you change it.</p>;
  }

  return (
    <ol className="tuning-log">
      {sortNewestFirst(tuningLog).map((tuning) => (
        <li key={tuning._id}>
          <time dateTime={tuning.date}>{formatDateTime(tuning.date)}</time>
          <p>{tuning.note}</p>
        </li>
      ))}
    </ol>
  );
}

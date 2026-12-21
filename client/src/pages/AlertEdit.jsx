import { useState } from 'react';
import { Link, useNavigate, useParams, useSearchParams } from 'react-router';
import { api } from '../api/client.js';
import AlertForm from '../components/AlertForm.jsx';
import EmptyState from '../components/EmptyState.jsx';
import ErrorMessage from '../components/ErrorMessage.jsx';
import Loading from '../components/Loading.jsx';
import PageHeader from '../components/PageHeader.jsx';
import { useFetch } from '../hooks/useFetch.js';

// /alerts/new adds an alert. /alerts/:id shows and changes one.
export default function AlertEdit() {
  const { id } = useParams();
  const [params] = useSearchParams();
  const navigate = useNavigate();
  const rules = useFetch('/rules');
  const alert = useFetch(id ? `/alerts/${id}` : null);
  const [deleting, setDeleting] = useState(false);
  const [deleteError, setDeleteError] = useState(null);

  function retry() {
    rules.reload();
    alert.reload();
  }

  if (rules.loading || alert.loading) return <Loading what="alert" />;

  const loadError = alert.error ?? rules.error;
  if (loadError) return <ErrorMessage error={loadError} onRetry={retry} />;

  async function handleSave(values) {
    if (id) {
      await api.put(`/alerts/${id}`, values);
    } else {
      await api.post('/alerts', values);
    }
    navigate('/alerts');
  }

  async function handleDelete() {
    if (!window.confirm('Delete this alert? This cannot be undone.')) return;

    setDeleting(true);
    setDeleteError(null);
    try {
      await api.delete(`/alerts/${id}`);
      navigate('/alerts');
    } catch (problem) {
      setDeleteError(problem);
      setDeleting(false);
    }
  }

  // An alert always belongs to a rule, so there has to be one first.
  if (!id && rules.data.length === 0) {
    return (
      <>
        <PageHeader title="Add alert" />
        <EmptyState title="Add a rule first">
          <p>Every alert belongs to the detection rule that raised it.</p>
          <Link to="/rules/new">Add your first rule</Link>
        </EmptyState>
      </>
    );
  }

  return (
    <>
      <PageHeader title={id ? 'Edit alert' : 'Add alert'}>
        {id && (
          <button
            type="button"
            className="button button-danger"
            onClick={handleDelete}
            disabled={deleting}
          >
            {deleting ? 'Deleting…' : 'Delete alert'}
          </button>
        )}
      </PageHeader>
      <ErrorMessage error={deleteError} />
      <AlertForm
        key={alert.data?._id ?? 'new'}
        alert={alert.data}
        rules={rules.data}
        startingRuleId={params.get('rule') ?? ''}
        onSave={handleSave}
        cancelTo="/alerts"
      />
    </>
  );
}

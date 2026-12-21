import { useNavigate, useParams } from 'react-router';
import { api } from '../api/client.js';
import ErrorMessage from '../components/ErrorMessage.jsx';
import Loading from '../components/Loading.jsx';
import PageHeader from '../components/PageHeader.jsx';
import RuleForm from '../components/RuleForm.jsx';
import { useFetch } from '../hooks/useFetch.js';

// /rules/new adds a rule. /rules/:id/edit changes one.
export default function RuleEdit() {
  const { id } = useParams();
  const navigate = useNavigate();
  const { data: rule, loading, error, reload } = useFetch(id ? `/rules/${id}` : null);

  if (loading) return <Loading what="rule" />;
  if (error) return <ErrorMessage error={error} onRetry={reload} />;

  async function handleSave(values) {
    const saved = id
      ? await api.put(`/rules/${id}`, values)
      : await api.post('/rules', values);
    navigate(`/rules/${saved._id}`);
  }

  // The key gives each rule a fresh form.
  return (
    <>
      <PageHeader title={id ? 'Edit rule' : 'Add rule'} />
      <RuleForm
        key={rule?._id ?? 'new'}
        rule={rule}
        onSave={handleSave}
        cancelTo={id ? `/rules/${id}` : '/rules'}
      />
    </>
  );
}

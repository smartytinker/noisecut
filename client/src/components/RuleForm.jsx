import { Link } from 'react-router';
import { SEVERITIES } from '../constants.js';
import { useForm } from '../hooks/useForm.js';
import ErrorMessage from './ErrorMessage.jsx';
import Field from './Field.jsx';

// Used to add a rule (no `rule`) and to edit one.
export default function RuleForm({ rule, onSave, cancelTo }) {
  const form = useForm(
    {
      name: rule?.name ?? '',
      source: rule?.source ?? '',
      severity: rule?.severity ?? 'Medium',
      description: rule?.description ?? '',
    },
    onSave
  );
  const { values, fieldErrors, handleChange } = form;

  // noValidate turns off the browser's own checks, so every message comes from
  // the server and looks the same.
  return (
    <form className="form" onSubmit={form.handleSubmit} noValidate>
      <ErrorMessage error={form.error} />

      <Field
        label="Name"
        name="name"
        value={values.name}
        onChange={handleChange}
        error={fieldErrors.name}
      />
      <Field
        label="Source"
        name="source"
        hint="The tool or log that raises the alerts, such as SIEM"
        value={values.source}
        onChange={handleChange}
        error={fieldErrors.source}
      />
      <Field
        as="select"
        label="Severity"
        name="severity"
        value={values.severity}
        onChange={handleChange}
        error={fieldErrors.severity}
      >
        {SEVERITIES.map((severity) => (
          <option key={severity}>{severity}</option>
        ))}
      </Field>
      <Field
        as="textarea"
        label="Description (optional)"
        name="description"
        value={values.description}
        onChange={handleChange}
        error={fieldErrors.description}
      />

      <div className="actions">
        <button className="button button-primary" disabled={form.saving}>
          {form.saving ? 'Saving…' : 'Save rule'}
        </button>
        <Link to={cancelTo}>Cancel</Link>
      </div>
    </form>
  );
}

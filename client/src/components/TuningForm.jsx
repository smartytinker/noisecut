import { useForm } from '../hooks/useForm.js';
import { fromInputValue, toInputValue } from '../utils/dates.js';
import ErrorMessage from './ErrorMessage.jsx';
import Field from './Field.jsx';

const emptyTuning = () => ({ note: '', date: toInputValue(new Date()) });

export default function TuningForm({ onSave }) {
  const form = useForm(emptyTuning(), async (values) => {
    await onSave({ note: values.note, date: fromInputValue(values.date) });
    form.setValues(emptyTuning());
  });

  return (
    <form className="form" onSubmit={form.handleSubmit} noValidate>
      <ErrorMessage error={form.error} />

      <Field
        as="textarea"
        label="What did you change?"
        name="note"
        value={form.values.note}
        onChange={form.handleChange}
        error={form.fieldErrors.note}
      />
      <Field
        type="datetime-local"
        label="When did it take effect?"
        name="date"
        value={form.values.date}
        onChange={form.handleChange}
        error={form.fieldErrors.date}
      />

      <div className="actions">
        <button className="button button-primary" disabled={form.saving}>
          {form.saving ? 'Recording…' : 'Record tuning'}
        </button>
      </div>
    </form>
  );
}

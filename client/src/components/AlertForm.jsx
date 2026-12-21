import { Link } from 'react-router';
import { VERDICTS } from '../constants.js';
import { useForm } from '../hooks/useForm.js';
import { fromInputValue, toInputValue } from '../utils/dates.js';
import ErrorMessage from './ErrorMessage.jsx';
import Field from './Field.jsx';

// Used to add an alert (no `alert`) and to edit one.
// `startingRuleId` chooses the rule to begin with on a new alert.
export default function AlertForm({ alert, rules, startingRuleId = '', onSave, cancelTo }) {
  const startingTime = toInputValue(alert?.triggeredAt ?? new Date());

  const form = useForm(
    {
      rule: alert ? (alert.rule?._id ?? '') : startingRuleId,
      asset: alert?.asset ?? '',
      triggeredAt: startingTime,
      verdict: alert?.verdict ?? 'Pending',
      minutesSpent: alert?.minutesSpent ?? '',
      notes: alert?.notes ?? '',
    },
    (values) =>
      onSave({
        ...values,
        rule: values.rule || null,
        // The input has no seconds. If the time was not changed, send back the
        // original so that editing an alert does not shift it.
        triggeredAt:
          alert && values.triggeredAt === startingTime
            ? alert.triggeredAt
            : fromInputValue(values.triggeredAt),
        // Number('') is 0, which would record "no time spent" by mistake.
        // null means "not filled in", and the server decides if that is fine.
        minutesSpent: values.minutesSpent === '' ? null : Number(values.minutesSpent),
      })
  );
  const { values, fieldErrors, handleChange } = form;

  return (
    <form className="form" onSubmit={form.handleSubmit} noValidate>
      <ErrorMessage error={form.error} />

      <Field
        as="select"
        label="Rule"
        name="rule"
        value={values.rule}
        onChange={handleChange}
        error={fieldErrors.rule}
      >
        <option value="">Choose a rule</option>
        {rules.map((rule) => (
          <option key={rule._id} value={rule._id}>
            {rule.name}
          </option>
        ))}
      </Field>
      <Field
        label="Asset"
        name="asset"
        hint="The computer, account or service the alert is about"
        value={values.asset}
        onChange={handleChange}
        error={fieldErrors.asset}
      />
      <Field
        type="datetime-local"
        label="Triggered"
        name="triggeredAt"
        value={values.triggeredAt}
        onChange={handleChange}
        error={fieldErrors.triggeredAt}
      />
      <Field
        as="select"
        label="Verdict"
        name="verdict"
        value={values.verdict}
        onChange={handleChange}
        error={fieldErrors.verdict}
      >
        {VERDICTS.map((verdict) => (
          <option key={verdict}>{verdict}</option>
        ))}
      </Field>
      <Field
        type="number"
        min="0"
        label={values.verdict === 'Pending' ? 'Minutes spent (optional)' : 'Minutes spent'}
        name="minutesSpent"
        hint="Needed once the verdict is no longer Pending"
        value={values.minutesSpent}
        onChange={handleChange}
        error={fieldErrors.minutesSpent}
      />
      <Field
        as="textarea"
        label="Notes (optional)"
        name="notes"
        value={values.notes}
        onChange={handleChange}
        error={fieldErrors.notes}
      />

      <div className="actions">
        <button className="button button-primary" disabled={form.saving}>
          {form.saving ? 'Saving…' : 'Save alert'}
        </button>
        <Link to={cancelTo}>Cancel</Link>
      </div>
    </form>
  );
}

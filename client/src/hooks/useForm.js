import { useState } from 'react';
import { ApiError } from '../api/client.js';

// Finds inputs the browser cannot read, such as "1e" in a number input or a
// half-typed date. It reports their value as empty, so without this check they
// would be saved as if they had been left blank.
function findUnreadable(form) {
  const fields = {};
  for (const input of form.elements) {
    if (input.validity?.badInput) {
      fields[input.name] = 'This is incomplete or not valid';
    }
  }
  return fields;
}

// Looks after a form's values, its saving state and any error from the server.
// `save` receives the values and should return a promise.
export function useForm(initialValues, save) {
  const [values, setValues] = useState(initialValues);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState(null);

  function handleChange(event) {
    const { name, value } = event.target;
    setValues((current) => ({ ...current, [name]: value }));
  }

  async function handleSubmit(event) {
    event.preventDefault();
    if (saving) return;

    const unreadable = findUnreadable(event.currentTarget);
    if (Object.keys(unreadable).length > 0) {
      setError(new ApiError('Please fix the highlighted fields', 400, unreadable));
      return;
    }

    setSaving(true);
    setError(null);
    try {
      await save(values);
    } catch (problem) {
      setError(problem);
    } finally {
      setSaving(false);
    }
  }

  return {
    values,
    setValues,
    saving,
    error,
    fieldErrors: error?.fields ?? {},
    handleChange,
    handleSubmit,
  };
}

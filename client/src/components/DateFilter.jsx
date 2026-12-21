import { useDelayedValue } from '../hooks/useDelayedValue.js';
import Field from './Field.jsx';

// A date filter. While someone types the year 2026, the browser reports the
// years 0002, 0020 and 0202 on the way, so wait until they have finished.
export default function DateFilter({ label, value, onChange }) {
  const [day, setDay] = useDelayedValue(value, onChange, 800);

  return (
    <Field
      type="date"
      label={label}
      value={day}
      onChange={(event) => setDay(event.target.value)}
    />
  );
}

import { useDelayedValue } from '../hooks/useDelayedValue.js';
import Field from './Field.jsx';

// A search input that waits for a pause in typing before it searches, so we do
// not send a request for every letter.
export default function SearchBox({ label, value, onSearch }) {
  const [text, setText] = useDelayedValue(value, onSearch, 300);

  return (
    <Field
      type="search"
      label={label}
      value={text}
      onChange={(event) => setText(event.target.value)}
    />
  );
}

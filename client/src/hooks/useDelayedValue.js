import { useEffect, useRef, useState } from 'react';

// For inputs that should wait for a pause in typing before they take effect.
// Returns what is in the input now, and a function to change it.
// `onSettled` receives the value once typing has stopped for `wait`
// milliseconds.
export function useDelayedValue(value, onSettled, wait) {
  const [text, setText] = useState(value);
  const lastSettled = useRef(value);

  // Follow changes made elsewhere, such as "Clear filters".
  useEffect(() => {
    if (value !== lastSettled.current) {
      lastSettled.current = value;
      setText(value);
    }
  }, [value]);

  useEffect(() => {
    if (text === lastSettled.current) return;

    const timer = setTimeout(() => {
      lastSettled.current = text;
      onSettled(text);
    }, wait);

    // Typing again cancels the change that was waiting.
    return () => clearTimeout(timer);
  }, [text, onSettled, wait]);

  return [text, setText];
}

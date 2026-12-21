// Shows what went wrong. Pass onRetry to offer a Retry button, and children to
// add a way forward, such as a link.
export default function ErrorMessage({ error, onRetry, children }) {
  if (!error) return null;

  // Problems with filters arrive as fields that have no form to appear in.
  const details = onRetry ? Object.entries(error.fields ?? {}) : [];

  return (
    <div className="error-message" role="alert">
      <p>{error.message}</p>
      {details.map(([name, message]) => (
        <p key={name}>
          {name}: {message}
        </p>
      ))}
      {children}
      {onRetry && (
        <button type="button" className="button" onClick={onRetry}>
          Retry
        </button>
      )}
    </div>
  );
}

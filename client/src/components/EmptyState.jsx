// Shown when there is nothing to list. Use children for the next step.
export default function EmptyState({ title, children }) {
  return (
    <div className="empty-state">
      <h2>{title}</h2>
      {children}
    </div>
  );
}

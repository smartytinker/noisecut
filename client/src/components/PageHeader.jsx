// The page's heading, with its main actions beside it.
// React moves <title> into the page's <head>, which names the browser tab.
export default function PageHeader({ title, children }) {
  return (
    <header className="page-header">
      <title>{`${title} | NoiseCut`}</title>
      <h1>{title}</h1>
      {children && <div className="actions">{children}</div>}
    </header>
  );
}

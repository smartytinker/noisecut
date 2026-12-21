export default function Loading({ what = 'data' }) {
  return (
    <p className="loading" role="status">
      Loading {what}…
    </p>
  );
}

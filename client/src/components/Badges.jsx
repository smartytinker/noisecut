// False positives get a mark filled with static, true positives a solid one,
// and pending alerts an empty one. The words are always shown too, so nobody
// has to rely on the marks.
export function Verdict({ value }) {
  const kind = value.toLowerCase().replace(' ', '-');
  return <span className={`verdict verdict-${kind}`}>{value}</span>;
}

export function Severity({ value }) {
  return <span className={`severity severity-${value.toLowerCase()}`}>{value}</span>;
}

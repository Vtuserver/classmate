export default function Loading() {
  return <div role="status" aria-label="Loading">{[1, 2, 3].map((n) => <div key={n} className="card skeleton"><i /><i /><i /></div>)}</div>;
}

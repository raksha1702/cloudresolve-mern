import { slug } from '../utils/format.js';

// kind: 'priority' | 'status'
export default function Badge({ kind, value }) {
  return <span className={`badge badge-${kind}-${slug(value)}`}>{value}</span>;
}

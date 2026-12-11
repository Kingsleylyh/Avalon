import { sideOf } from '../game';

// "Good: Merlin, Percival, Servant ×2", so everyone knows which roles are in play
export default function RoleList({ roles }) {
  return ['Good', 'Evil'].map(side => {
    const counts = {};
    roles.filter(r => sideOf(r) === side).forEach(r => { counts[r] = (counts[r] || 0) + 1; });
    return (
      <p key={side} className={`text-sm leading-relaxed ${side === 'Good' ? 'text-blue-300' : 'text-red-400'}`}>
        <span className="font-bold">{side}: </span>
        {Object.entries(counts).map(([role, n]) => (n > 1 ? `${role} ×${n}` : role)).join(', ')}
      </p>
    );
  });
}

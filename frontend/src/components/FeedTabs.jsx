export const TABS = [
  { key: 'all', label: 'All Post', sort: 'latest' },
  { key: 'mine', label: 'My Posts', sort: 'latest', mine: true },
  { key: 'liked', label: 'Most Liked', sort: 'likes' },
  { key: 'commented', label: 'Most Commented', sort: 'comments' },
];

/** Horizontally scrollable pill filters, like TaskPlanet's feed chips. */
export default function FeedTabs({ active, onChange }) {
  return (
    <nav className="tabs" aria-label="Feed filters">
      {TABS.map((t) => (
        <button
          key={t.key}
          className={`pill${active === t.key ? ' pill--active' : ''}`}
          onClick={() => onChange(t.key)}
          aria-pressed={active === t.key}
        >
          {t.label}
        </button>
      ))}
    </nav>
  );
}

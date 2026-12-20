import { IoPeople, IoAddCircle, IoPerson, IoArrowUp } from 'react-icons/io5';

/** Mobile bottom navigation, echoing TaskPlanet's app shell. */
export default function BottomNav({ tab, onTab, onCreate }) {
  return (
    <nav className="bottom-nav" aria-label="Primary">
      <button className={tab === 'all' ? 'is-active' : ''} onClick={() => onTab('all')}>
        <IoPeople />
        <span>Social</span>
      </button>
      <button onClick={onCreate}>
        <IoAddCircle />
        <span>Create</span>
      </button>
      <button className={tab === 'mine' ? 'is-active' : ''} onClick={() => onTab('mine')}>
        <IoPerson />
        <span>My Posts</span>
      </button>
      <button onClick={() => window.scrollTo({ top: 0, behavior: 'smooth' })}>
        <IoArrowUp />
        <span>Top</span>
      </button>
    </nav>
  );
}

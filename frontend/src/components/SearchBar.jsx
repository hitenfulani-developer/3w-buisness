import { IoSearch, IoClose } from 'react-icons/io5';

export default function SearchBar({ value, onChange }) {
  return (
    <form className="search" role="search" onSubmit={(e) => e.preventDefault()}>
      <input
        className="search__input"
        value={value}
        onChange={(e) => onChange(e.target.value)}
        placeholder="Search posts, users..."
        aria-label="Search posts and users"
      />
      {value && (
        <button type="button" className="search__clear" onClick={() => onChange('')} aria-label="Clear search">
          <IoClose />
        </button>
      )}
      <button type="submit" className="search__btn" aria-label="Search">
        <IoSearch />
      </button>
    </form>
  );
}

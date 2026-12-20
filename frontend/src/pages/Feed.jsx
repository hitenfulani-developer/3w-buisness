import { useCallback, useRef, useState } from 'react';
import { IoAdd, IoSparkles, IoChevronForward, IoRefresh } from 'react-icons/io5';
import Header from '../components/Header';
import SearchBar from '../components/SearchBar';
import CreatePost from '../components/CreatePost';
import FeedTabs, { TABS } from '../components/FeedTabs';
import PostCard from '../components/PostCard';
import PostSkeleton from '../components/PostSkeleton';
import BottomNav from '../components/BottomNav';
import useFeed from '../hooks/useFeed';
import useDebounce from '../hooks/useDebounce';
import useInfiniteScroll from '../hooks/useInfiniteScroll';
import { useAuth } from '../context/AuthContext';

/** The Social page: composer + filterable, infinitely scrolling public feed. */
export default function Feed() {
  const { user } = useAuth();
  const [tab, setTab] = useState('all');
  const [search, setSearch] = useState('');
  const q = useDebounce(search.trim(), 400);
  const composerRef = useRef(null);
  const feedTopRef = useRef(null);

  const active = TABS.find((t) => t.key === tab);
  const { posts, loading, error, hasMore, loadMore, refresh, updatePost, prependPost, removePost } = useFeed({
    sort: active.sort,
    author: active.mine ? user.id : undefined,
    q,
  });
  const sentinelRef = useInfiniteScroll(loadMore, hasMore && !error);

  // A new post shows up at the top of feeds sorted by "latest".
  const handleCreated = useCallback(
    (post) => {
      if (active.sort === 'latest' && !q) prependPost(post);
      else setTab('all');
    },
    [active.sort, q, prependPost]
  );

  const focusComposer = () => {
    composerRef.current?.scrollIntoView({ behavior: 'smooth', block: 'center' });
    setTimeout(() => composerRef.current?.querySelector('textarea')?.focus({ preventScroll: true }), 350);
  };

  const changeTab = (key) => {
    setTab(key);
    if (window.scrollY > (feedTopRef.current?.offsetTop || 0)) {
      feedTopRef.current?.scrollIntoView({ behavior: 'smooth' });
    }
  };

  const firstName = (user.name || user.username).split(' ')[0];

  return (
    <div className="app-shell">
      <Header />

      <main className="page">
        <SearchBar value={search} onChange={setSearch} />

        <section className="card hero">
          <div className="hero__top">
            <span className="hero__icon">
              <IoSparkles />
            </span>
            <div>
              <h2>Hey {firstName}, welcome back!</h2>
              <p>Share what&apos;s on your mind and connect with others</p>
            </div>
          </div>
          <button className="task" onClick={focusComposer}>
            <span className="task__icon">
              <IoAdd />
            </span>
            <span className="task__body">
              <strong>Publish a Post</strong>
              <span>Share text, a photo, or both</span>
            </span>
            <IoChevronForward className="task__chev" />
          </button>
        </section>

        <CreatePost ref={composerRef} onCreated={handleCreated} />

        <div ref={feedTopRef} className="feed-anchor" />
        <FeedTabs active={tab} onChange={changeTab} />

        {q && (
          <p className="muted small search-note">
            Results for “{q}”
          </p>
        )}

        <div className="feed">
          {posts.map((post) => (
            <PostCard key={post._id} post={post} onUpdate={updatePost} onRemove={removePost} />
          ))}

          {loading && (posts.length === 0 ? [0, 1, 2].map((i) => <PostSkeleton key={i} />) : <div className="center"><span className="spinner" /></div>)}

          {error && (
            <div className="card empty">
              <p>{error}</p>
              <button className="btn btn--primary" onClick={posts.length ? loadMore : refresh}>
                <IoRefresh /> Retry
              </button>
            </div>
          )}

          {!loading && !error && posts.length === 0 && (
            <div className="card empty">
              <p className="empty__title">{q ? 'No posts match your search' : active.mine ? "You haven't posted yet" : 'No posts yet'}</p>
              <p className="muted">Be the first to share something!</p>
              <button className="btn btn--primary" onClick={focusComposer}>
                <IoAdd /> Create Post
              </button>
            </div>
          )}

          {!hasMore && posts.length > 0 && <p className="end-note">You&apos;re all caught up ✨</p>}
          <div ref={sentinelRef} />
        </div>
      </main>

      <button className="fab" onClick={focusComposer} aria-label="Create post">
        <IoAdd />
      </button>
      <BottomNav tab={tab} onTab={changeTab} onCreate={focusComposer} />
    </div>
  );
}

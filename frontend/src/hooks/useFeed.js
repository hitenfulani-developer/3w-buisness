import { useCallback, useEffect, useRef, useState } from 'react';
import { fetchFeed } from '../api/posts';
import { errorMessage } from '../api/client';

const PAGE_SIZE = 10;

/**
 * Cursor-paginated feed state.
 * - Resets whenever the filters (sort / author / search) change.
 * - Ignores responses from stale requests (AbortController).
 * - Exposes helpers so likes/comments/new posts update the list instantly.
 */
export default function useFeed({ sort = 'latest', author, q }) {
  const [posts, setPosts] = useState([]);
  const [cursor, setCursor] = useState(null);
  const [hasMore, setHasMore] = useState(true);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);
  const controllerRef = useRef(null);
  const loadingRef = useRef(false);

  const load = useCallback(
    async (reset = false) => {
      if (loadingRef.current && !reset) return;
      controllerRef.current?.abort();
      const controller = new AbortController();
      controllerRef.current = controller;
      loadingRef.current = true;
      setLoading(true);
      setError(null);

      try {
        const data = await fetchFeed({
          sort,
          author,
          q,
          cursor: reset ? null : cursor,
          limit: PAGE_SIZE,
          signal: controller.signal,
        });
        setPosts((prev) => {
          if (reset) return data.posts;
          // De-duplicate in case a freshly created post is also in the page.
          const seen = new Set(prev.map((p) => p._id));
          return [...prev, ...data.posts.filter((p) => !seen.has(p._id))];
        });
        setCursor(data.nextCursor);
        setHasMore(Boolean(data.nextCursor));
      } catch (err) {
        const msg = errorMessage(err);
        if (msg) setError(msg);
      } finally {
        if (controllerRef.current === controller) {
          loadingRef.current = false;
          setLoading(false);
        }
      }
    },
    [sort, author, q, cursor]
  );

  // Reload from the first page when filters change.
  useEffect(() => {
    setPosts([]);
    setCursor(null);
    setHasMore(true);
    load(true);
    return () => controllerRef.current?.abort();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [sort, author, q]);

  const loadMore = useCallback(() => {
    if (hasMore && !loadingRef.current) load(false);
  }, [hasMore, load]);

  const updatePost = useCallback((id, patch) => {
    setPosts((prev) =>
      prev.map((p) => (p._id === id ? { ...p, ...(typeof patch === 'function' ? patch(p) : patch) } : p))
    );
  }, []);

  const prependPost = useCallback((post) => setPosts((prev) => [post, ...prev]), []);
  const removePost = useCallback((id) => setPosts((prev) => prev.filter((p) => p._id !== id)), []);

  return {
    posts,
    loading,
    error,
    hasMore,
    loadMore,
    refresh: () => load(true),
    updatePost,
    prependPost,
    removePost,
  };
}

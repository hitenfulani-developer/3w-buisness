import { useEffect, useRef } from 'react';

/** Calls onLoadMore when the returned sentinel ref scrolls near the viewport. */
export default function useInfiniteScroll(onLoadMore, enabled) {
  const ref = useRef(null);
  const callbackRef = useRef(onLoadMore);
  callbackRef.current = onLoadMore;

  useEffect(() => {
    const node = ref.current;
    if (!node || !enabled) return undefined;
    const observer = new IntersectionObserver(
      (entries) => entries[0].isIntersecting && callbackRef.current(),
      { rootMargin: '600px 0px' }
    );
    observer.observe(node);
    return () => observer.disconnect();
  }, [enabled]);

  return ref;
}

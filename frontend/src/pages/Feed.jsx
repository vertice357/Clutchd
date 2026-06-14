import { useState, useEffect, useCallback } from 'react';
import PostCard from '../components/PostCard';
import api from '../api';

function Skeleton() {
  return (
    <div className="bg-[#1a1a1a] border border-[#2d2d2d] rounded-lg overflow-hidden animate-pulse">
      <div className="flex items-center gap-2.5 px-3 py-2.5">
        <div className="w-8 h-8 rounded-full bg-[#2d2d2d]" />
        <div className="h-3 bg-[#2d2d2d] rounded w-24" />
      </div>
      <div className="aspect-square bg-[#222]" />
      <div className="p-3 space-y-2">
        <div className="h-3 bg-[#2d2d2d] rounded w-1/4" />
        <div className="h-3 bg-[#2d2d2d] rounded w-3/4" />
      </div>
    </div>
  );
}

export default function Feed() {
  const [posts, setPosts] = useState([]);
  const [page, setPage] = useState(1);
  const [hasMore, setHasMore] = useState(true);
  const [loading, setLoading] = useState(false);
  const [initialLoad, setInitialLoad] = useState(true);

  const fetchPosts = useCallback(async (p) => {
    setLoading(true);
    try {
      const { data } = await api.get(`/posts/feed?page=${p}`);
      setPosts(prev => p === 1 ? data.posts : [...prev, ...data.posts]);
      setHasMore(data.posts.length === 10);
    } catch {}
    finally { setLoading(false); setInitialLoad(false); }
  }, []);

  useEffect(() => { fetchPosts(1); }, [fetchPosts]);

  // Listen for new posts from the header's create modal
  useEffect(() => {
    const handler = (e) => {
      setPosts(prev => [e.detail, ...prev]);
    };
    window.addEventListener('clutchd:post-created', handler);
    return () => window.removeEventListener('clutchd:post-created', handler);
  }, []);

  const loadMore = () => {
    const next = page + 1;
    setPage(next);
    fetchPosts(next);
  };

  const handleDelete = (id) => setPosts(prev => prev.filter(p => p.id !== id));

  if (initialLoad) {
    return (
      <div className="max-w-xl mx-auto px-4 pt-4 space-y-4">
        <Skeleton /><Skeleton /><Skeleton />
      </div>
    );
  }

  if (posts.length === 0) {
    return (
      <div className="max-w-xl mx-auto px-4 pt-4 flex flex-col items-center justify-center min-h-[60vh] text-center">
        <svg className="opacity-20 mb-4" width="64" height="64" fill="none" stroke="#c0a060" strokeWidth="1" viewBox="0 0 24 24">
          <rect x="3" y="3" width="18" height="18" rx="2"/>
          <circle cx="8.5" cy="8.5" r="1.5"/>
          <polyline points="21,15 16,10 5,21"/>
        </svg>
        <p className="text-[#555] text-sm">No posts yet.</p>
        <p className="text-[#444] text-xs mt-1">Be the first to share your loadout.</p>
      </div>
    );
  }

  return (
    <div className="max-w-xl mx-auto px-4 pt-4 pb-8 space-y-4">
      {posts.map(post => (
        <PostCard key={post.id} post={post} onDelete={handleDelete} />
      ))}
      {hasMore && (
        <button
          onClick={loadMore}
          disabled={loading}
          className="w-full py-3 text-sm text-[#555] hover:text-[#c0a060] transition-colors disabled:opacity-40"
        >
          {loading ? 'Loading...' : 'Load more'}
        </button>
      )}
      {!hasMore && posts.length > 0 && (
        <p className="text-center text-xs text-[#333] py-2 tracking-widest">— END OF FEED —</p>
      )}
    </div>
  );
}

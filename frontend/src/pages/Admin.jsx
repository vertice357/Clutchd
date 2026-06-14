import { useState, useEffect } from 'react';
import api from '../api';

function StatCard({ label, value, color = '#c0a060' }) {
  return (
    <div className="bg-[#1a1a1a] border border-[#2d2d2d] rounded-xl p-4">
      <p className="text-2xl font-black" style={{ color }}>{value ?? '—'}</p>
      <p className="text-xs text-[#555] mt-1 tracking-widest uppercase">{label}</p>
    </div>
  );
}

export default function Admin() {
  const [tab, setTab] = useState('stats');
  const [stats, setStats] = useState(null);
  const [users, setUsers] = useState([]);
  const [posts, setPosts] = useState([]);
  const [search, setSearch] = useState('');
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    if (tab === 'stats') api.get('/admin/stats').then(r => setStats(r.data)).catch(() => {});
    else if (tab === 'users') loadUsers();
    else if (tab === 'posts') loadPosts();
  }, [tab]);

  const loadUsers = async () => {
    setLoading(true);
    try {
      const { data } = await api.get(`/admin/users?search=${encodeURIComponent(search)}`);
      setUsers(data.users);
    } catch {}
    finally { setLoading(false); }
  };

  const loadPosts = async () => {
    setLoading(true);
    try {
      const { data } = await api.get('/admin/posts');
      setPosts(data.posts);
    } catch {}
    finally { setLoading(false); }
  };

  const toggleBan = async (id) => {
    try {
      const { data } = await api.put(`/admin/users/${id}/ban`);
      setUsers(prev => prev.map(u => u.id === id ? { ...u, is_banned: data.is_banned ? 1 : 0 } : u));
    } catch {}
  };

  const toggleApprove = async (id) => {
    try {
      const { data } = await api.put(`/admin/posts/${id}/approve`);
      setPosts(prev => prev.map(p => p.id === id ? { ...p, is_approved: data.is_approved ? 1 : 0 } : p));
    } catch {}
  };

  const deletePost = async (id) => {
    if (!confirm('Permanently delete this post?')) return;
    try {
      await api.delete(`/admin/posts/${id}`);
      setPosts(prev => prev.filter(p => p.id !== id));
    } catch {}
  };

  return (
    <div className="max-w-2xl mx-auto px-4 pt-6 pb-12">
      <div className="flex items-center gap-2.5 mb-6">
        <svg width="18" height="18" fill="none" stroke="#c0a060" strokeWidth="2" viewBox="0 0 24 24">
          <path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z"/>
        </svg>
        <h1 className="text-lg font-black text-[#c0a060] tracking-widest">ADMIN PANEL</h1>
      </div>

      {/* Tabs */}
      <div className="flex gap-0 mb-6 border-b border-[#2d2d2d]">
        {['stats', 'users', 'posts'].map(t => (
          <button key={t} onClick={() => setTab(t)}
            className={`px-5 py-2.5 text-xs font-bold uppercase tracking-widest transition-colors ${
              tab === t ? 'text-[#c0a060] border-b-2 border-[#c0a060] -mb-px' : 'text-[#555] hover:text-[#888]'
            }`}>
            {t}
          </button>
        ))}
      </div>

      {/* Stats */}
      {tab === 'stats' && (
        <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
          <StatCard label="Total Users" value={stats?.total_users} />
          <StatCard label="Total Posts" value={stats?.total_posts} />
          <StatCard label="Total Likes" value={stats?.total_likes} />
          <StatCard label="Banned Users" value={stats?.banned_users} color="#ef4444" />
          <StatCard label="Hidden Posts" value={stats?.hidden_posts} color="#f59e0b" />
        </div>
      )}

      {/* Users */}
      {tab === 'users' && (
        <div>
          <div className="flex gap-2 mb-4">
            <input
              type="text" value={search} onChange={e => setSearch(e.target.value)}
              placeholder="Search by username or email..."
              onKeyDown={e => e.key === 'Enter' && loadUsers()}
              className="flex-1 bg-[#1a1a1a] border border-[#2d2d2d] rounded-lg px-3 py-2 text-sm text-[#e0e0e0] placeholder-[#444] focus:outline-none focus:border-[#c0a060]/50 transition-colors"
            />
            <button onClick={loadUsers}
              className="px-4 py-2 bg-[#c0a060] text-black text-xs font-bold rounded-lg hover:bg-[#d4b878] transition-colors">
              Search
            </button>
          </div>

          {loading ? (
            <div className="space-y-2">
              {[1,2,3].map(i => <div key={i} className="h-16 bg-[#1a1a1a] rounded-xl animate-pulse" />)}
            </div>
          ) : (
            <div className="space-y-2">
              {users.map(u => (
                <div key={u.id} className={`bg-[#1a1a1a] border rounded-xl px-4 py-3 flex items-center justify-between gap-3 ${u.is_banned ? 'border-red-900/30' : 'border-[#2d2d2d]'}`}>
                  <div className="flex items-center gap-3 min-w-0">
                    <div className="w-9 h-9 rounded-full overflow-hidden bg-[#2d2d2d] flex items-center justify-center shrink-0">
                      {u.avatar
                        ? <img src={u.avatar} alt="" className="w-full h-full object-cover" />
                        : <span className="text-xs font-bold text-[#c0a060]">{u.username[0].toUpperCase()}</span>
                      }
                    </div>
                    <div className="min-w-0">
                      <div className="flex items-center gap-1.5 flex-wrap">
                        <span className="text-sm font-semibold">{u.username}</span>
                        {u.is_admin && <span className="text-[10px] bg-[#c0a060]/20 text-[#c0a060] px-1.5 py-0.5 rounded-full font-bold">ADMIN</span>}
                        {u.is_banned && <span className="text-[10px] bg-red-900/30 text-red-400 px-1.5 py-0.5 rounded-full font-bold">BANNED</span>}
                      </div>
                      <p className="text-xs text-[#555] truncate">{u.email} · {u.post_count} posts</p>
                    </div>
                  </div>
                  {!u.is_admin && (
                    <button onClick={() => toggleBan(u.id)}
                      className={`text-xs px-3 py-1.5 rounded-lg font-bold shrink-0 transition-colors ${
                        u.is_banned ? 'bg-green-900/30 text-green-400 hover:bg-green-900/50' : 'bg-red-900/30 text-red-400 hover:bg-red-900/50'
                      }`}>
                      {u.is_banned ? 'Unban' : 'Ban'}
                    </button>
                  )}
                </div>
              ))}
              {users.length === 0 && !loading && (
                <p className="text-center text-[#444] text-sm py-8">No users found</p>
              )}
            </div>
          )}
        </div>
      )}

      {/* Posts */}
      {tab === 'posts' && (
        <div className="space-y-3">
          {loading ? (
            [1,2,3].map(i => <div key={i} className="h-24 bg-[#1a1a1a] rounded-xl animate-pulse" />)
          ) : (
            <>
              {posts.map(post => (
                <div key={post.id} className={`bg-[#1a1a1a] border rounded-xl p-4 ${!post.is_approved ? 'border-yellow-900/30' : 'border-[#2d2d2d]'}`}>
                  <div className="flex items-start gap-3">
                    {post.images?.[0] && (
                      <img src={post.images[0].image_url} alt="" className="w-14 h-14 object-cover rounded-lg shrink-0" />
                    )}
                    <div className="flex-1 min-w-0">
                      <div className="flex items-center gap-2 flex-wrap mb-1">
                        <span className="text-sm font-semibold">@{post.username}</span>
                        {!post.is_approved && <span className="text-[10px] bg-yellow-900/30 text-yellow-400 px-1.5 py-0.5 rounded-full font-bold">HIDDEN</span>}
                        <span className="text-xs text-[#555]">{post.like_count} likes · {post.images?.length} img</span>
                      </div>
                      {post.description && (
                        <p className="text-xs text-[#777] line-clamp-2">{post.description}</p>
                      )}
                    </div>
                    <div className="flex gap-1.5 shrink-0">
                      <button onClick={() => toggleApprove(post.id)}
                        className={`text-xs px-2.5 py-1.5 rounded-lg font-bold transition-colors ${
                          post.is_approved ? 'bg-yellow-900/30 text-yellow-400' : 'bg-green-900/30 text-green-400'
                        }`}>
                        {post.is_approved ? 'Hide' : 'Show'}
                      </button>
                      <button onClick={() => deletePost(post.id)}
                        className="text-xs px-2.5 py-1.5 rounded-lg bg-red-900/30 text-red-400 font-bold transition-colors hover:bg-red-900/50">
                        Del
                      </button>
                    </div>
                  </div>
                </div>
              ))}
              {posts.length === 0 && <p className="text-center text-[#444] text-sm py-8">No posts</p>}
            </>
          )}
        </div>
      )}
    </div>
  );
}

import { useState, useEffect, useRef } from 'react';
import { useParams } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import PostCard from '../components/PostCard';
import api from '../api';

export default function Profile() {
  const { username } = useParams();
  const { user, refreshUser } = useAuth();
  const [profile, setProfile] = useState(null);
  const [posts, setPosts] = useState([]);
  const [loading, setLoading] = useState(true);
  const [editing, setEditing] = useState(false);
  const [bio, setBio] = useState('');
  const [avatarFile, setAvatarFile] = useState(null);
  const [avatarPreview, setAvatarPreview] = useState(null);
  const [saving, setSaving] = useState(false);
  const avatarRef = useRef(null);

  const isOwn = user?.username === username;

  useEffect(() => {
    setLoading(true);
    setEditing(false);
    setAvatarFile(null);
    setAvatarPreview(null);

    api.get(`/users/${username}`).then(({ data }) => {
      setProfile(data.user);
      setPosts(data.posts);
      setBio(data.user.bio || '');
    }).catch(() => {}).finally(() => setLoading(false));
  }, [username]);

  const handleFollow = async () => {
    const wasFollowing = !!profile.is_following;
    setProfile(p => ({
      ...p,
      is_following: wasFollowing ? 0 : 1,
      follower_count: wasFollowing ? p.follower_count - 1 : p.follower_count + 1
    }));
    try {
      await api.post(`/users/${username}/follow`);
    } catch {
      setProfile(p => ({
        ...p,
        is_following: wasFollowing ? 1 : 0,
        follower_count: wasFollowing ? p.follower_count + 1 : p.follower_count - 1
      }));
    }
  };

  const handleAvatarChange = (e) => {
    const file = e.target.files[0];
    if (!file) return;
    setAvatarFile(file);
    setAvatarPreview(URL.createObjectURL(file));
  };

  const handleSave = async () => {
    setSaving(true);
    try {
      const fd = new FormData();
      fd.append('bio', bio);
      if (avatarFile) fd.append('avatar', avatarFile);
      const { data } = await api.put('/users/me/profile', fd, { headers: { 'Content-Type': 'multipart/form-data' } });
      setProfile(p => ({ ...p, ...data.user }));
      await refreshUser();
      setEditing(false);
      setAvatarFile(null);
      if (avatarPreview) URL.revokeObjectURL(avatarPreview);
      setAvatarPreview(null);
    } catch (err) {
      alert(err.response?.data?.error || 'Failed to save');
    } finally {
      setSaving(false);
    }
  };

  const cancelEdit = () => {
    setEditing(false);
    setBio(profile?.bio || '');
    if (avatarPreview) URL.revokeObjectURL(avatarPreview);
    setAvatarFile(null);
    setAvatarPreview(null);
  };

  if (loading) return (
    <div className="max-w-xl mx-auto px-4 pt-6 animate-pulse space-y-4">
      <div className="flex gap-4 items-center">
        <div className="w-20 h-20 rounded-full bg-[#2d2d2d]" />
        <div className="flex-1 space-y-2">
          <div className="h-5 bg-[#2d2d2d] rounded w-1/3" />
          <div className="h-4 bg-[#2d2d2d] rounded w-1/2" />
        </div>
      </div>
    </div>
  );

  if (!profile) return (
    <div className="max-w-xl mx-auto px-4 pt-20 text-center text-[#555]">
      <p>User not found</p>
    </div>
  );

  const avatarSrc = avatarPreview || profile.avatar;

  return (
    <div className="max-w-xl mx-auto px-4 pt-4 pb-8">
      {/* Profile Header */}
      <div className="mb-5">
        <div className="flex items-start gap-4 mb-3">
          {/* Avatar */}
          <div className="relative shrink-0">
            <div
              className={`w-20 h-20 rounded-full overflow-hidden bg-[#1a1a1a] border-2 border-[#2d2d2d] flex items-center justify-center ${isOwn && editing ? 'cursor-pointer' : ''}`}
              onClick={() => isOwn && editing && avatarRef.current?.click()}
            >
              {avatarSrc
                ? <img src={avatarSrc} alt="" className="w-full h-full object-cover" />
                : <span className="text-2xl font-black text-[#c0a060]">{profile.username[0].toUpperCase()}</span>
              }
            </div>
            {isOwn && editing && (
              <div
                className="absolute inset-0 rounded-full bg-black/60 flex items-center justify-center cursor-pointer"
                onClick={() => avatarRef.current?.click()}
              >
                <svg width="18" height="18" fill="none" stroke="white" strokeWidth="2" viewBox="0 0 24 24">
                  <path d="M23 19a2 2 0 0 1-2 2H3a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2h4l2-3h6l2 3h4a2 2 0 0 1 2 2z"/>
                  <circle cx="12" cy="13" r="4"/>
                </svg>
              </div>
            )}
            <input ref={avatarRef} type="file" accept="image/*" className="hidden" onChange={handleAvatarChange} />
          </div>

          {/* Info */}
          <div className="flex-1 min-w-0">
            <div className="flex items-start justify-between gap-2 mb-2">
              <h1 className="font-bold text-lg leading-tight">{profile.username}</h1>
              {isOwn ? (
                editing ? (
                  <div className="flex gap-1.5 shrink-0">
                    <button onClick={cancelEdit} className="text-xs px-3 py-1.5 border border-[#2d2d2d] rounded-lg text-[#888] hover:border-[#444] transition-colors">
                      Cancel
                    </button>
                    <button onClick={handleSave} disabled={saving}
                      className="text-xs px-3 py-1.5 bg-[#c0a060] text-black font-bold rounded-lg disabled:opacity-50 hover:bg-[#d4b878] transition-colors">
                      {saving ? '...' : 'Save'}
                    </button>
                  </div>
                ) : (
                  <button onClick={() => setEditing(true)}
                    className="text-xs px-3 py-1.5 border border-[#2d2d2d] rounded-lg text-[#888] hover:text-white hover:border-[#444] transition-colors shrink-0">
                    Edit profile
                  </button>
                )
              ) : (
                <button onClick={handleFollow}
                  className={`text-xs px-4 py-1.5 rounded-lg font-bold transition-colors shrink-0 ${
                    profile.is_following
                      ? 'border border-[#2d2d2d] text-[#888] hover:border-red-800 hover:text-red-400'
                      : 'bg-[#c0a060] text-black hover:bg-[#d4b878]'
                  }`}>
                  {profile.is_following ? 'Following' : 'Follow'}
                </button>
              )}
            </div>

            <div className="flex gap-4 text-sm">
              <div><span className="font-bold">{profile.post_count}</span> <span className="text-[#666] text-xs">posts</span></div>
              <div><span className="font-bold">{profile.follower_count}</span> <span className="text-[#666] text-xs">followers</span></div>
              <div><span className="font-bold">{profile.following_count}</span> <span className="text-[#666] text-xs">following</span></div>
            </div>
          </div>
        </div>

        {editing ? (
          <div>
            <textarea
              value={bio} onChange={e => setBio(e.target.value.slice(0, 150))}
              placeholder="Bio — keep it tactical (max 150)"
              rows={2}
              className="w-full bg-[#111] border border-[#2d2d2d] rounded-lg px-3 py-2 text-sm text-[#e0e0e0] placeholder-[#444] resize-none focus:outline-none focus:border-[#c0a060]/50 transition-colors"
            />
            <p className="text-xs text-right text-[#444]">{bio.length}/150</p>
          </div>
        ) : (
          profile.bio && <p className="text-sm text-[#aaa] leading-relaxed">{profile.bio}</p>
        )}
      </div>

      <div className="border-t border-[#2d2d2d] mb-4" />

      {/* Posts */}
      {posts.length === 0 ? (
        <div className="text-center py-12 text-[#444]">
          <p className="text-sm">{isOwn ? 'Share your first loadout.' : 'No posts yet.'}</p>
        </div>
      ) : (
        <div className="space-y-4">
          {posts.map(post => (
            <PostCard
              key={post.id}
              post={{ ...post, username: profile.username, avatar: profile.avatar }}
              onDelete={(id) => {
                setPosts(p => p.filter(x => x.id !== id));
                setProfile(p => ({ ...p, post_count: p.post_count - 1 }));
              }}
            />
          ))}
        </div>
      )}
    </div>
  );
}

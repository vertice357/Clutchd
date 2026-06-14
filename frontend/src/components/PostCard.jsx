import { useState } from 'react';
import { Link } from 'react-router-dom';
import ImageSwiper from './ImageSwiper';
import api from '../api';
import { useAuth } from '../context/AuthContext';

function Avatar({ src, username, size = 8 }) {
  return (
    <div className={`w-${size} h-${size} rounded-full overflow-hidden bg-[#2d2d2d] border border-[#3d3d3d] flex items-center justify-center shrink-0`}>
      {src
        ? <img src={src} alt="" className="w-full h-full object-cover" />
        : <span className="text-xs font-bold text-[#c0a060]">{username?.[0]?.toUpperCase()}</span>
      }
    </div>
  );
}

function renderDescription(text) {
  if (!text) return null;
  const parts = text.split(/(https?:\/\/[^\s]+)/g);
  return parts.map((part, i) =>
    /^https?:\/\//.test(part)
      ? <a key={i} href={part} target="_blank" rel="noopener noreferrer" className="text-[#c0a060] underline break-all">{part}</a>
      : <span key={i}>{part}</span>
  );
}

function timeAgo(dt) {
  const diff = Math.floor((Date.now() - new Date(dt)) / 1000);
  if (diff < 60) return `${diff}s`;
  if (diff < 3600) return `${Math.floor(diff / 60)}m`;
  if (diff < 86400) return `${Math.floor(diff / 3600)}h`;
  return `${Math.floor(diff / 86400)}d`;
}

export default function PostCard({ post, onDelete }) {
  const { user } = useAuth();
  const [liked, setLiked] = useState(!!post.user_liked);
  const [likeCount, setLikeCount] = useState(post.like_count || 0);
  const [showMenu, setShowMenu] = useState(false);
  const [copied, setCopied] = useState(false);

  const toggleLike = async () => {
    const wasLiked = liked;
    setLiked(!wasLiked);
    setLikeCount(c => wasLiked ? c - 1 : c + 1);
    try {
      await api.post(`/posts/${post.id}/like`);
    } catch {
      setLiked(wasLiked);
      setLikeCount(c => wasLiked ? c + 1 : c - 1);
    }
  };

  const handleShare = async () => {
    const url = `${window.location.origin}/profile/${post.username}`;
    try {
      await navigator.clipboard.writeText(url);
    } catch {
      const el = Object.assign(document.createElement('textarea'), { value: url });
      document.body.appendChild(el);
      el.select();
      document.execCommand('copy');
      document.body.removeChild(el);
    }
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  const handleDelete = async () => {
    if (!confirm('Delete this post?')) return;
    try {
      await api.delete(`/posts/${post.id}`);
      onDelete?.(post.id);
    } catch {
      alert('Failed to delete');
    }
    setShowMenu(false);
  };

  const canDelete = user?.id === post.user_id || user?.is_admin;

  return (
    <article className="bg-[#1a1a1a] border border-[#2d2d2d] rounded-lg overflow-hidden">
      {/* Header */}
      <div className="flex items-center justify-between px-3 py-2.5">
        <Link to={`/profile/${post.username}`} className="flex items-center gap-2.5 min-w-0">
          <Avatar src={post.avatar} username={post.username} />
          <span className="text-sm font-semibold truncate">{post.username}</span>
        </Link>
        <div className="flex items-center gap-2 shrink-0">
          <span className="text-xs text-[#555]">{timeAgo(post.created_at)}</span>
          {canDelete && (
            <div className="relative">
              <button
                onClick={() => setShowMenu(s => !s)}
                className="w-6 h-6 flex items-center justify-center text-[#555] hover:text-[#999] transition-colors"
              >
                <svg width="15" height="15" fill="currentColor" viewBox="0 0 24 24">
                  <circle cx="12" cy="5" r="1.5" /><circle cx="12" cy="12" r="1.5" /><circle cx="12" cy="19" r="1.5" />
                </svg>
              </button>
              {showMenu && (
                <>
                  <div className="fixed inset-0 z-10" onClick={() => setShowMenu(false)} />
                  <div className="absolute right-0 top-7 bg-[#222] border border-[#3d3d3d] rounded-lg w-28 shadow-xl z-20">
                    <button
                      onClick={handleDelete}
                      className="w-full text-left px-3 py-2.5 text-sm text-red-400 hover:bg-[#2d2d2d] transition-colors rounded-lg"
                    >
                      Delete
                    </button>
                  </div>
                </>
              )}
            </div>
          )}
        </div>
      </div>

      {/* Sponsor */}
      {post.sponsor_name && (
        <div className="px-3 pb-1.5">
          <a
            href={post.sponsor_url || '#'}
            target="_blank"
            rel="noopener noreferrer sponsored"
            className="inline-flex items-center gap-1 text-xs bg-[#c0a060]/10 text-[#c0a060] border border-[#c0a060]/20 px-2 py-0.5 rounded-full hover:bg-[#c0a060]/20 transition-colors"
          >
            <svg width="9" height="9" fill="currentColor" viewBox="0 0 24 24">
              <path d="M12 2l3.09 6.26L22 9.27l-5 4.87 1.18 6.88L12 17.77l-6.18 3.25L7 14.14 2 9.27l6.91-1.01L12 2z"/>
            </svg>
            {post.sponsor_name}
          </a>
        </div>
      )}

      {/* Images */}
      <ImageSwiper images={post.images} />

      {/* Actions */}
      <div className="px-3 pt-2.5 pb-1 flex items-center gap-4">
        <button onClick={toggleLike} className="flex items-center gap-1.5 group">
          <svg
            width="22" height="22"
            fill={liked ? '#ef4444' : 'none'}
            stroke={liked ? '#ef4444' : '#888'}
            strokeWidth="2" viewBox="0 0 24 24"
            className="transition-transform group-active:scale-90"
          >
            <path d="M20.84 4.61a5.5 5.5 0 0 0-7.78 0L12 5.67l-1.06-1.06a5.5 5.5 0 0 0-7.78 7.78l1.06 1.06L12 21.23l7.78-7.78 1.06-1.06a5.5 5.5 0 0 0 0-7.78z" />
          </svg>
          <span className="text-sm text-[#888]">{likeCount > 0 ? likeCount : ''}</span>
        </button>

        <button onClick={handleShare} className="flex items-center gap-1.5 group">
          {copied
            ? <span className="text-xs text-[#c0a060]">Copied!</span>
            : <svg width="20" height="20" fill="none" stroke="#888" strokeWidth="2" viewBox="0 0 24 24"
                className="group-hover:stroke-white transition-colors">
                <circle cx="18" cy="5" r="3"/><circle cx="6" cy="12" r="3"/><circle cx="18" cy="19" r="3"/>
                <line x1="8.59" y1="13.51" x2="15.42" y2="17.49"/>
                <line x1="15.41" y1="6.51" x2="8.59" y2="10.49"/>
              </svg>
          }
        </button>
      </div>

      {/* Description */}
      {post.description && (
        <div className="px-3 pb-3">
          <p className="text-sm text-[#ddd] leading-relaxed">
            <Link to={`/profile/${post.username}`} className="font-semibold mr-1 hover:text-[#c0a060] transition-colors">
              {post.username}
            </Link>
            {renderDescription(post.description)}
          </p>
        </div>
      )}
    </article>
  );
}

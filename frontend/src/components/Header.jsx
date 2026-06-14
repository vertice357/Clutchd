import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import CreatePost from './CreatePost';

export default function Header({ onPostCreated }) {
  const { user, logout } = useAuth();
  const navigate = useNavigate();
  const [showCreate, setShowCreate] = useState(false);
  const [showMenu, setShowMenu] = useState(false);

  return (
    <>
      <header className="fixed top-0 left-0 right-0 z-40 bg-[#0f0f0f]/95 backdrop-blur border-b border-[#2d2d2d] h-14">
        <div className="max-w-xl mx-auto h-full flex items-center justify-between px-4">
          <Link to="/" className="text-lg font-black tracking-[0.2em] text-[#c0a060]">
            CLUTCHD
          </Link>

          <div className="flex items-center gap-3">
            <button
              onClick={() => setShowCreate(true)}
              className="w-8 h-8 flex items-center justify-center text-[#888] hover:text-[#c0a060] transition-colors"
              title="Create post"
            >
              <svg width="22" height="22" fill="none" stroke="currentColor" strokeWidth="2" viewBox="0 0 24 24">
                <rect x="3" y="3" width="18" height="18" rx="2"/>
                <line x1="12" y1="8" x2="12" y2="16"/><line x1="8" y1="12" x2="16" y2="12"/>
              </svg>
            </button>

            <div className="relative">
              <button
                onClick={() => setShowMenu(s => !s)}
                className="w-8 h-8 rounded-full overflow-hidden border border-[#3d3d3d] flex items-center justify-center bg-[#1a1a1a] hover:border-[#c0a060]/50 transition-colors"
              >
                {user?.avatar
                  ? <img src={user.avatar} alt="" className="w-full h-full object-cover" />
                  : <span className="text-xs font-bold text-[#c0a060]">{user?.username?.[0]?.toUpperCase()}</span>
                }
              </button>

              {showMenu && (
                <>
                  <div className="fixed inset-0 z-10" onClick={() => setShowMenu(false)} />
                  <div className="absolute right-0 top-10 bg-[#1a1a1a] border border-[#2d2d2d] rounded-xl w-48 shadow-2xl z-20 overflow-hidden">
                    <div className="px-4 py-3 border-b border-[#2d2d2d]">
                      <p className="text-sm font-semibold">{user?.username}</p>
                      <p className="text-xs text-[#555] truncate">{user?.email}</p>
                    </div>
                    <Link to={`/profile/${user?.username}`} onClick={() => setShowMenu(false)}
                      className="block px-4 py-2.5 text-sm hover:bg-[#2d2d2d] transition-colors">
                      Profile
                    </Link>
                    {user?.is_admin && (
                      <Link to="/admin" onClick={() => setShowMenu(false)}
                        className="block px-4 py-2.5 text-sm text-[#c0a060] hover:bg-[#2d2d2d] transition-colors">
                        Admin Panel
                      </Link>
                    )}
                    <button
                      onClick={() => { logout(); navigate('/login'); setShowMenu(false); }}
                      className="w-full text-left px-4 py-2.5 text-sm text-red-400 hover:bg-[#2d2d2d] transition-colors border-t border-[#2d2d2d]"
                    >
                      Sign Out
                    </button>
                  </div>
                </>
              )}
            </div>
          </div>
        </div>
      </header>

      {showCreate && (
        <CreatePost
          onClose={() => setShowCreate(false)}
          onCreated={(post) => {
            onPostCreated?.(post);
            window.dispatchEvent(new CustomEvent('clutchd:post-created', { detail: post }));
          }}
        />
      )}
    </>
  );
}

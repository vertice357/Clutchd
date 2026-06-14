import { useState, useRef } from 'react';
import api from '../api';

const MAX_CHARS = 280;

export default function CreatePost({ onClose, onCreated }) {
  const [images, setImages] = useState([]);
  const [previews, setPreviews] = useState([]);
  const [description, setDescription] = useState('');
  const [sponsorName, setSponsorName] = useState('');
  const [sponsorUrl, setSponsorUrl] = useState('');
  const [showSponsor, setShowSponsor] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const fileRef = useRef(null);

  const addFiles = (fileList) => {
    const files = Array.from(fileList);
    if (images.length + files.length > 5) { setError('Max 5 images per post'); return; }
    setImages(p => [...p, ...files]);
    setPreviews(p => [...p, ...files.map(f => URL.createObjectURL(f))]);
    setError('');
  };

  const removeImage = (i) => {
    URL.revokeObjectURL(previews[i]);
    setImages(p => p.filter((_, idx) => idx !== i));
    setPreviews(p => p.filter((_, idx) => idx !== i));
  };

  const handleDrop = (e) => {
    e.preventDefault();
    addFiles(e.dataTransfer.files);
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (images.length === 0) { setError('Select at least 1 image'); return; }
    setLoading(true);
    setError('');

    const fd = new FormData();
    images.forEach(img => fd.append('images', img));
    if (description) fd.append('description', description);
    if (showSponsor && sponsorName) {
      fd.append('sponsor_name', sponsorName);
      if (sponsorUrl) fd.append('sponsor_url', sponsorUrl);
    }

    try {
      const { data } = await api.post('/posts', fd, { headers: { 'Content-Type': 'multipart/form-data' } });
      onCreated?.(data.post);
      onClose();
    } catch (err) {
      setError(err.response?.data?.error || 'Failed to post');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 bg-black/75 flex items-end sm:items-center justify-center" onClick={(e) => e.target === e.currentTarget && onClose()}>
      <div className="bg-[#1a1a1a] w-full sm:max-w-md sm:rounded-xl border border-[#2d2d2d] max-h-[92vh] overflow-y-auto">
        <div className="sticky top-0 bg-[#1a1a1a] flex items-center justify-between px-4 py-3 border-b border-[#2d2d2d]">
          <h2 className="font-bold text-[#c0a060] tracking-widest text-sm">NEW POST</h2>
          <button onClick={onClose} className="text-[#666] hover:text-white transition-colors p-1">
            <svg width="18" height="18" fill="none" stroke="currentColor" strokeWidth="2" viewBox="0 0 24 24">
              <line x1="18" y1="6" x2="6" y2="18"/><line x1="6" y1="6" x2="18" y2="18"/>
            </svg>
          </button>
        </div>

        <form onSubmit={handleSubmit} className="p-4 space-y-4">
          {/* Drop zone */}
          <div
            className="border-2 border-dashed border-[#2d2d2d] rounded-xl p-4 text-center cursor-pointer hover:border-[#c0a060]/50 transition-colors"
            onClick={() => previews.length < 5 && fileRef.current?.click()}
            onDragOver={(e) => e.preventDefault()}
            onDrop={handleDrop}
          >
            {previews.length === 0 ? (
              <div className="text-[#555] py-4">
                <svg className="mx-auto mb-2 opacity-50" width="36" height="36" fill="none" stroke="currentColor" strokeWidth="1.5" viewBox="0 0 24 24">
                  <rect x="3" y="3" width="18" height="18" rx="2"/>
                  <circle cx="8.5" cy="8.5" r="1.5"/>
                  <polyline points="21,15 16,10 5,21"/>
                </svg>
                <p className="text-sm">Drop images or tap to select</p>
                <p className="text-xs mt-1 text-[#444]">1–5 images · 10MB each · JPG, PNG, WebP</p>
              </div>
            ) : (
              <div className="flex gap-2 flex-wrap">
                {previews.map((p, i) => (
                  <div key={i} className="relative w-16 h-16">
                    <img src={p} alt="" className="w-full h-full object-cover rounded-lg" />
                    <button
                      type="button"
                      onClick={(e) => { e.stopPropagation(); removeImage(i); }}
                      className="absolute -top-1.5 -right-1.5 w-5 h-5 bg-red-500 rounded-full flex items-center justify-center shadow"
                    >
                      <svg width="8" height="8" fill="none" stroke="white" strokeWidth="2.5" viewBox="0 0 24 24">
                        <line x1="18" y1="6" x2="6" y2="18"/><line x1="6" y1="6" x2="18" y2="18"/>
                      </svg>
                    </button>
                    {i === 0 && <div className="absolute bottom-0 left-0 right-0 text-center text-[10px] bg-black/60 rounded-b-lg py-0.5 text-[#c0a060]">Cover</div>}
                  </div>
                ))}
                {previews.length < 5 && (
                  <div className="w-16 h-16 border border-dashed border-[#333] rounded-lg flex items-center justify-center text-[#444] hover:border-[#c0a060]/50 transition-colors">
                    <svg width="20" height="20" fill="none" stroke="currentColor" strokeWidth="2" viewBox="0 0 24 24">
                      <line x1="12" y1="5" x2="12" y2="19"/><line x1="5" y1="12" x2="19" y2="12"/>
                    </svg>
                  </div>
                )}
              </div>
            )}
          </div>
          <input ref={fileRef} type="file" accept="image/jpeg,image/png,image/webp,image/gif" multiple className="hidden" onChange={(e) => addFiles(e.target.files)} />

          {/* Description */}
          <div>
            <textarea
              value={description}
              onChange={(e) => setDescription(e.target.value.slice(0, MAX_CHARS))}
              placeholder="What's the loadout? Add a description..."
              rows={3}
              className="w-full bg-[#111] border border-[#2d2d2d] rounded-lg px-3 py-2 text-sm text-[#e0e0e0] placeholder-[#444] resize-none focus:outline-none focus:border-[#c0a060]/50 transition-colors"
            />
            <p className={`text-xs text-right mt-0.5 ${description.length >= MAX_CHARS ? 'text-red-400' : 'text-[#444]'}`}>
              {description.length}/{MAX_CHARS}
            </p>
          </div>

          {/* Sponsor */}
          <div>
            <button
              type="button"
              onClick={() => setShowSponsor(s => !s)}
              className="text-xs text-[#c0a060]/70 hover:text-[#c0a060] transition-colors flex items-center gap-1.5"
            >
              <svg width="11" height="11" fill="currentColor" viewBox="0 0 24 24">
                <path d="M12 2l3.09 6.26L22 9.27l-5 4.87 1.18 6.88L12 17.77l-6.18 3.25L7 14.14 2 9.27l6.91-1.01L12 2z"/>
              </svg>
              {showSponsor ? 'Remove sponsor' : 'Add sponsor tag'}
            </button>
            {showSponsor && (
              <div className="mt-2 space-y-2">
                <input
                  type="text"
                  value={sponsorName}
                  onChange={(e) => setSponsorName(e.target.value)}
                  placeholder="Sponsor name (e.g. TacticalGear Co.)"
                  className="w-full bg-[#111] border border-[#2d2d2d] rounded-lg px-3 py-2 text-sm text-[#e0e0e0] placeholder-[#444] focus:outline-none focus:border-[#c0a060]/50 transition-colors"
                />
                <input
                  type="url"
                  value={sponsorUrl}
                  onChange={(e) => setSponsorUrl(e.target.value)}
                  placeholder="URL (https://...)"
                  className="w-full bg-[#111] border border-[#2d2d2d] rounded-lg px-3 py-2 text-sm text-[#e0e0e0] placeholder-[#444] focus:outline-none focus:border-[#c0a060]/50 transition-colors"
                />
              </div>
            )}
          </div>

          {error && <p className="text-red-400 text-sm">{error}</p>}

          <button
            type="submit"
            disabled={loading || images.length === 0}
            className="w-full py-3 bg-[#c0a060] hover:bg-[#d4b878] text-black font-bold rounded-lg text-sm tracking-widest disabled:opacity-40 disabled:cursor-not-allowed transition-colors"
          >
            {loading ? 'POSTING...' : 'SHARE'}
          </button>
        </form>
      </div>
    </div>
  );
}

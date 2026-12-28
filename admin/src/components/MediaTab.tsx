import React, { useState } from 'react';
import { Trash2, Upload, Film, Image as ImageIcon, X } from 'lucide-react';
import { adminApi } from '../api/client';
import type { AdminMediaItem, CreatorProfile } from '../types';

interface Props {
  media: AdminMediaItem[];
  creators: CreatorProfile[];
  onRefresh: () => Promise<void>;
  onToast: (msg: string, type?: 'ok' | 'err') => void;
}

const fmt = (n: number) => Number(n || 0).toLocaleString();

export const MediaTab: React.FC<Props> = ({
  media,
  creators,
  onRefresh,
  onToast,
}) => {
  const [filter, setFilter] = useState<'all' | 'reel' | 'photo'>('all');
  const [modalOpen, setModalOpen] = useState(false);
  const [uploadMode, setUploadMode] = useState<'file' | 'url'>('file');

  const [userId, setUserId] = useState('');
  const [type, setType] = useState<'reel' | 'photo'>('reel');
  const [title, setTitle] = useState('');
  const [caption, setCaption] = useState('');
  const [duration, setDuration] = useState('0:30');
  const [mediaUrl, setMediaUrl] = useState('');
  const [thumbnailUrl, setThumbnailUrl] = useState('');
  const [file, setFile] = useState<File | null>(null);
  const [uploading, setUploading] = useState(false);

  const openModal = () => {
    setUserId(creators[0]?.id || '');
    setType('reel');
    setTitle('');
    setCaption('');
    setDuration('0:30');
    setMediaUrl('');
    setThumbnailUrl('');
    setFile(null);
    setModalOpen(true);
  };

  const handleUpload = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!userId) {
      onToast('Select a creator first', 'err');
      return;
    }

    setUploading(true);
    try {
      if (uploadMode === 'file') {
        if (!file) {
          onToast('Please choose a video or image file', 'err');
          setUploading(false);
          return;
        }
        const fd = new FormData();
        fd.append('file', file);
        fd.append('userId', userId);
        fd.append('type', type);
        fd.append('title', title.trim() || file.name);
        fd.append('caption', caption.trim());
        if (type === 'reel') fd.append('duration', duration.trim() || '0:30');
        if (thumbnailUrl.trim()) fd.append('thumbnailUrl', thumbnailUrl.trim());
        await adminApi.uploadMediaFile(fd);
      } else {
        if (!mediaUrl.trim()) {
          onToast('Please enter a valid video or image URL', 'err');
          setUploading(false);
          return;
        }
        await adminApi.createMediaByUrl({
          userId,
          type,
          mediaUrl: mediaUrl.trim(),
          thumbnailUrl: thumbnailUrl.trim() || undefined,
          title: title.trim() || 'Untitled Media',
          caption: caption.trim(),
          duration: type === 'reel' ? duration.trim() || '0:30' : undefined,
        });
      }

      onToast(type === 'reel' ? 'Video uploaded successfully!' : 'Photo uploaded successfully!');
      setModalOpen(false);
      await onRefresh();
    } catch (err: any) {
      onToast(err.message || 'Upload failed', 'err');
    } finally {
      setUploading(false);
    }
  };

  const handleDelete = async (m: AdminMediaItem) => {
    if (!confirm(`Remove "${m.title}"?`)) return;
    try {
      await adminApi.deleteMedia(m.id);
      onToast('Media removed');
      await onRefresh();
    } catch (err: any) {
      onToast(err.message, 'err');
    }
  };

  const filtered = media.filter((m) =>
    filter === 'all' ? true : m.type === filter,
  );

  return (
    <div className="card">
      <div className="card-head">
        <div className="inline-row">
          <h3>Uploaded Reels &amp; Photos</h3>
          <span className="badge">{filtered.length} items</span>
        </div>
        <div className="action-group">
          <button
            className={`btn btn-xs ${filter === 'all' ? 'btn-primary' : 'btn-ghost'}`}
            onClick={() => setFilter('all')}
          >
            All
          </button>
          <button
            className={`btn btn-xs ${filter === 'reel' ? 'btn-primary' : 'btn-ghost'}`}
            onClick={() => setFilter('reel')}
          >
            <Film size={13} /> Videos
          </button>
          <button
            className={`btn btn-xs ${filter === 'photo' ? 'btn-primary' : 'btn-ghost'}`}
            onClick={() => setFilter('photo')}
          >
            <ImageIcon size={13} /> Photos
          </button>
          <button className="btn btn-primary btn-sm" onClick={openModal}>
            <Upload size={14} /> Upload Video / Photo
          </button>
        </div>
      </div>

      <div className="media-grid">
        {filtered.map((m) => (
          <div className="media-card" key={m.id}>
            {m.type === 'reel' ? (
              <video
                className="media-thumb"
                src={m.mediaUrl}
                poster={m.thumbnailUrl}
                controls
                playsInline
                preload="metadata"
              />
            ) : (
              <img className="media-thumb" src={m.thumbnailUrl} alt={m.title} />
            )}
            <div className="media-body">
              <div className="space-between">
                <span className="badge badge-gold">
                  {m.type === 'reel' ? `REEL ${m.duration || ''}` : 'PHOTO'}
                </span>
                <span className="muted">
                  {fmt(m.exactLikes)} likes &bull; {fmt(m.exactViews)} views
                </span>
              </div>
              <strong>{m.title}</strong>
              {m.caption && <div className="muted">{m.caption}</div>}
              <div className="space-between" style={{ marginTop: 4 }}>
                <span className="muted">by @{m.creatorUsername}</span>
                <button
                  className="btn btn-danger-outline btn-xs"
                  onClick={() => handleDelete(m)}
                >
                  <Trash2 size={12} /> Remove
                </button>
              </div>
            </div>
          </div>
        ))}
      </div>

      {modalOpen && (
        <div className="modal">
          <div className="modal-backdrop" onClick={() => setModalOpen(false)} />
          <div className="modal-dialog">
            <div className="modal-head">
              <h3>Upload Video (Reel) or Photo</h3>
              <button className="icon-btn" onClick={() => setModalOpen(false)}>
                <X size={20} />
              </button>
            </div>

            <div className="action-group" style={{ marginBottom: 16 }}>
              <button
                type="button"
                className={`btn btn-sm ${uploadMode === 'file' ? 'btn-primary' : 'btn-ghost'}`}
                onClick={() => setUploadMode('file')}
              >
                Upload Local File (MP4 / Image)
              </button>
              <button
                type="button"
                className={`btn btn-sm ${uploadMode === 'url' ? 'btn-primary' : 'btn-ghost'}`}
                onClick={() => setUploadMode('url')}
              >
                Add via Direct URL
              </button>
            </div>

            <form onSubmit={handleUpload} className="form-grid">
              <div className="field">
                <label>Creator *</label>
                <select
                  required
                  value={userId}
                  onChange={(e) => setUserId(e.target.value)}
                >
                  {creators.map((c) => (
                    <option key={c.id} value={c.id}>
                      {c.fullName} (@{c.username})
                    </option>
                  ))}
                </select>
              </div>
              <div className="field">
                <label>Media Type *</label>
                <select
                  value={type}
                  onChange={(e) => setType(e.target.value as 'reel' | 'photo')}
                >
                  <option value="reel">Video Reel (MP4 / MOV / WEBM)</option>
                  <option value="photo">Photo (JPG / PNG / WEBP)</option>
                </select>
              </div>

              {uploadMode === 'file' ? (
                <div className="field span-2">
                  <label>
                    {type === 'reel' ? 'Select Video File *' : 'Select Image File *'}
                  </label>
                  <input
                    type="file"
                    accept={type === 'reel' ? 'video/*' : 'image/*'}
                    onChange={(e) => setFile(e.target.files?.[0] || null)}
                    required
                  />
                </div>
              ) : (
                <div className="field span-2">
                  <label>
                    {type === 'reel' ? 'Direct Video MP4 URL *' : 'Direct Image URL *'}
                  </label>
                  <input
                    type="url"
                    required
                    value={mediaUrl}
                    onChange={(e) => setMediaUrl(e.target.value)}
                    placeholder="https://.../video.mp4"
                  />
                </div>
              )}

              <div className="field">
                <label>Title *</label>
                <input
                  required
                  value={title}
                  onChange={(e) => setTitle(e.target.value)}
                  placeholder="e.g. Behind the Scenes Campaign"
                />
              </div>

              {type === 'reel' && (
                <div className="field">
                  <label>Duration</label>
                  <input
                    value={duration}
                    onChange={(e) => setDuration(e.target.value)}
                    placeholder="0:30"
                  />
                </div>
              )}

              <div className="field span-2">
                <label>Thumbnail URL (optional)</label>
                <input
                  type="url"
                  value={thumbnailUrl}
                  onChange={(e) => setThumbnailUrl(e.target.value)}
                  placeholder="https://images.unsplash.com/..."
                />
              </div>

              <div className="field span-2">
                <label>Caption</label>
                <textarea
                  rows={2}
                  value={caption}
                  onChange={(e) => setCaption(e.target.value)}
                  placeholder="Short description of this reel or photo..."
                />
              </div>

              <div className="modal-actions span-2">
                <button
                  type="button"
                  className="btn btn-ghost"
                  onClick={() => setModalOpen(false)}
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="btn btn-primary"
                  disabled={uploading}
                >
                  <Upload size={14} />
                  {uploading ? 'Uploading...' : 'Upload Media'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};

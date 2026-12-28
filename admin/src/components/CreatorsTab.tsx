import React, { useState } from 'react';
import { Plus, Pencil, Trash2, X, RefreshCw, Upload } from 'lucide-react';
import { adminApi } from '../api/client';
import type { CreatorProfile } from '../types';

const CATEGORIES = [
  'Influencer',
  'Founder',
  'Agencies',
  'Tech & AI',
  'Design',
  'Finance',
  'Fitness',
  'Entertainment',
  'Business',
];

interface Props {
  creators: CreatorProfile[];
  onRefresh: () => Promise<void>;
  onToast: (msg: string, type?: 'ok' | 'err') => void;
  modalOpen: boolean;
  setModalOpen: (v: boolean) => void;
}

const fmt = (n: number) => Number(n || 0).toLocaleString();

export const CreatorsTab: React.FC<Props> = ({
  creators,
  onRefresh,
  onToast,
  modalOpen,
  setModalOpen,
}) => {
  const [search, setSearch] = useState('');
  const [categoryFilter, setCategoryFilter] = useState('All');
  const [verifiedFilter, setVerifiedFilter] = useState('');
  const [editing, setEditing] = useState<CreatorProfile | null>(null);
  const [syncingId, setSyncingId] = useState<string | null>(null);
  const [uploadingAvatar, setUploadingAvatar] = useState(false);

  // Form state
  const [fullName, setFullName] = useState('');
  const [username, setUsername] = useState('');
  const [email, setEmail] = useState('');
  const [phone, setPhone] = useState('');
  const [password, setPassword] = useState('password123');
  const [category, setCategory] = useState('Influencer');
  const [headline, setHeadline] = useState('');
  const [location, setLocation] = useState('');
  const [avatarUrl, setAvatarUrl] = useState('');
  const [followersCount, setFollowersCount] = useState(0);
  const [tags, setTags] = useState('');
  const [bio, setBio] = useState('');
  const [isVerified, setIsVerified] = useState(false);
  const [isActive, setIsActive] = useState(true);

  const openModal = (c: CreatorProfile | null) => {
    setEditing(c);
    setFullName(c?.fullName || '');
    setUsername(c?.username || '');
    setEmail(c?.email || '');
    setPhone(c?.phone || '');
    setPassword('password123');
    setCategory(c?.category || 'Influencer');
    setHeadline(c?.headline || '');
    setLocation(c?.location || '');
    setAvatarUrl(c?.avatarUrl || '');
    setFollowersCount(c?.followersCount ?? 0);
    setTags((c?.tags || []).join(', '));
    setBio(c?.bio || '');
    setIsVerified(Boolean(c?.isVerified));
    setIsActive(c ? Boolean(c.isActive ?? true) : true);
    setModalOpen(true);
  };

  const filtered = creators.filter((c) => {
    if (categoryFilter !== 'All' && c.category !== categoryFilter) return false;
    if (verifiedFilter === 'true' && !c.isVerified) return false;
    if (verifiedFilter === 'false' && c.isVerified) return false;
    if (search.trim()) {
      const q = search.trim().toLowerCase();
      const hay = `${c.fullName} ${c.username} ${c.email} ${c.location} ${c.headline}`.toLowerCase();
      if (!hay.includes(q)) return false;
    }
    return true;
  });

  const handleAvatarFileChange = async (
    e: React.ChangeEvent<HTMLInputElement>,
  ) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setUploadingAvatar(true);
    try {
      const res = await adminApi.uploadCreatorAvatar(file, editing?.id);
      setAvatarUrl(res.avatarUrl);
      onToast('Profile photo uploaded!');
      if (editing) {
        await onRefresh();
      }
    } catch (err: any) {
      onToast(err.message || 'Avatar upload failed', 'err');
    } finally {
      setUploadingAvatar(false);
      e.target.value = '';
    }
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    const payload: Record<string, unknown> = {
      fullName: fullName.trim(),
      username: username.trim(),
      email: email.trim(),
      phone: phone.trim(),
      category,
      headline: headline.trim(),
      location: location.trim(),
      avatarUrl: avatarUrl.trim() || null,
      followersCount: Number(followersCount || 0),
      tags,
      bio: bio.trim(),
      isVerified,
      isActive,
    };
    if (!editing) payload.password = password || 'password123';

    try {
      if (editing) {
        await adminApi.updateCreator(editing.id, payload);
        onToast(`Updated @${editing.username}`);
      } else {
        await adminApi.createCreator(payload);
        onToast(`Created @${username}`);
      }
      setModalOpen(false);
      await onRefresh();
    } catch (err: any) {
      onToast(err.message, 'err');
    }
  };

  const toggleVerify = async (c: CreatorProfile) => {
    try {
      await adminApi.updateCreator(c.id, { isVerified: !c.isVerified });
      onToast(!c.isVerified ? `Verified @${c.username}` : `Unverified @${c.username}`);
      await onRefresh();
    } catch (err: any) {
      onToast(err.message, 'err');
    }
  };

  const toggleActive = async (c: CreatorProfile) => {
    try {
      await adminApi.updateCreator(c.id, { isActive: !c.isActive });
      onToast(!c.isActive ? `Activated @${c.username}` : `Suspended @${c.username}`);
      await onRefresh();
    } catch (err: any) {
      onToast(err.message, 'err');
    }
  };

  const handleSync = async (c: CreatorProfile) => {
    setSyncingId(c.id);
    try {
      const res = await adminApi.syncCreatorSocial(c.id);
      const updated = res.results.filter((r) => r.status === 'updated').length;
      onToast(
        updated > 0
          ? `Synced live counts for @${c.username} (${updated} channel${updated > 1 ? 's' : ''})`
          : `Recalculated real DB counts for @${c.username}`,
      );
      await onRefresh();
    } catch (err: any) {
      onToast(err.message, 'err');
    } finally {
      setSyncingId(null);
    }
  };

  const handleDelete = async (c: CreatorProfile) => {
    if (!confirm(`Delete creator @${c.username}? This cannot be undone.`)) return;
    try {
      await adminApi.deleteCreator(c.id);
      onToast(`Deleted @${c.username}`);
      await onRefresh();
    } catch (err: any) {
      onToast(err.message, 'err');
    }
  };

  return (
    <div className="card">
      <div className="toolbar">
        <input
          type="search"
          className="search-input"
          placeholder="Search by name, @username, email, location..."
          value={search}
          onChange={(e) => setSearch(e.target.value)}
        />
        <select
          className="select-input"
          value={categoryFilter}
          onChange={(e) => setCategoryFilter(e.target.value)}
        >
          <option value="All">All Categories</option>
          {CATEGORIES.map((cat) => (
            <option key={cat} value={cat}>
              {cat}
            </option>
          ))}
        </select>
        <select
          className="select-input"
          value={verifiedFilter}
          onChange={(e) => setVerifiedFilter(e.target.value)}
        >
          <option value="">All Verification</option>
          <option value="true">Verified Only</option>
          <option value="false">Unverified Only</option>
        </select>
        <button className="btn btn-primary btn-sm" onClick={() => openModal(null)}>
          <Plus size={15} /> New Creator
        </button>
      </div>

      <div className="table-wrap">
        <table className="data-table">
          <thead>
            <tr>
              <th>Creator</th>
              <th>Category</th>
              <th>Followers</th>
              <th>Likes / Views</th>
              <th>Verified</th>
              <th>Status</th>
              <th className="right">Actions</th>
            </tr>
          </thead>
          <tbody>
            {filtered.map((c) => (
              <tr key={c.id}>
                <td>
                  <div className="creator-meta">
                    {c.avatarUrl ? (
                      <img className="avatar" src={c.avatarUrl} alt={c.fullName} />
                    ) : (
                      <div className="avatar">{c.avatarInitials}</div>
                    )}
                    <div>
                      <div>
                        <strong>{c.fullName}</strong>
                      </div>
                      <div className="muted">
                        @{c.username} &bull; {c.email}
                      </div>
                    </div>
                  </div>
                </td>
                <td>
                  <span className="badge">{c.category}</span>
                </td>
                <td>
                  <strong>{fmt(c.followersCount)}</strong>
                </td>
                <td>
                  {fmt(c.likesCount)} / {fmt(c.profileViewsCount)}
                </td>
                <td>
                  <button
                    className={`pill-btn ${c.isVerified ? 'badge-gold' : 'badge'}`}
                    onClick={() => toggleVerify(c)}
                  >
                    {c.isVerified ? 'Verified' : 'Unverified'}
                  </button>
                </td>
                <td>
                  <button
                    className={`pill-btn ${c.isActive !== false ? 'badge-green' : 'badge-red'}`}
                    onClick={() => toggleActive(c)}
                  >
                    {c.isActive !== false ? 'Active' : 'Suspended'}
                  </button>
                </td>
                <td className="right">
                  <div className="action-group">
                    <button
                      className="btn btn-ghost btn-xs"
                      disabled={syncingId === c.id}
                      onClick={() => handleSync(c)}
                      title="Sync real-time social followers & likes"
                    >
                      <RefreshCw size={12} /> {syncingId === c.id ? 'Syncing...' : 'Sync'}
                    </button>
                    <button
                      className="btn btn-ghost btn-xs"
                      onClick={() => openModal(c)}
                    >
                      <Pencil size={12} /> Edit
                    </button>
                    <button
                      className="btn btn-danger-outline btn-xs"
                      onClick={() => handleDelete(c)}
                    >
                      <Trash2 size={12} /> Delete
                    </button>
                  </div>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {modalOpen && (
        <div className="modal">
          <div className="modal-backdrop" onClick={() => setModalOpen(false)} />
          <div className="modal-dialog">
            <div className="modal-head">
              <h3>{editing ? `Edit @${editing.username}` : 'Add New Creator'}</h3>
              <button className="icon-btn" onClick={() => setModalOpen(false)}>
                <X size={20} />
              </button>
            </div>
            <form onSubmit={handleSave} className="form-grid">
              <div className="field">
                <label>Full Name *</label>
                <input
                  required
                  value={fullName}
                  onChange={(e) => setFullName(e.target.value)}
                  placeholder="e.g. Priya Sharma"
                />
              </div>
              <div className="field">
                <label>Username *</label>
                <input
                  required
                  disabled={Boolean(editing)}
                  value={username}
                  onChange={(e) => setUsername(e.target.value)}
                  placeholder="e.g. priya"
                />
              </div>
              <div className="field">
                <label>Email *</label>
                <input
                  type="email"
                  required
                  disabled={Boolean(editing)}
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="priya@creatorclub.app"
                />
              </div>
              <div className="field">
                <label>Phone</label>
                <input
                  value={phone}
                  onChange={(e) => setPhone(e.target.value)}
                  placeholder="+91 98480 00000"
                />
              </div>
              {!editing && (
                <div className="field">
                  <label>Password</label>
                  <input
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                  />
                </div>
              )}
              <div className="field">
                <label>Category</label>
                <select value={category} onChange={(e) => setCategory(e.target.value)}>
                  {CATEGORIES.map((cat) => (
                    <option key={cat}>{cat}</option>
                  ))}
                </select>
              </div>
              <div className="field span-2">
                <label>Headline</label>
                <input
                  value={headline}
                  onChange={(e) => setHeadline(e.target.value)}
                  placeholder="Luxury Creator & Brand Founder"
                />
              </div>
              <div className="field">
                <label>Location</label>
                <input
                  value={location}
                  onChange={(e) => setLocation(e.target.value)}
                  placeholder="Hyderabad, India"
                />
              </div>
              <div className="field span-2">
                <label>Profile Photo</label>
                <div
                  style={{
                    display: 'flex',
                    alignItems: 'center',
                    gap: 12,
                    padding: '10px 12px',
                    borderRadius: 13,
                    background: 'var(--surface-2)',
                    border: '1px solid var(--border)',
                  }}
                >
                  {avatarUrl ? (
                    <img
                      className="avatar"
                      src={avatarUrl}
                      alt={fullName || 'Avatar'}
                      style={{ width: 48, height: 48 }}
                    />
                  ) : (
                    <div
                      className="avatar"
                      style={{ width: 48, height: 48, fontSize: 15 }}
                    >
                      {(fullName || 'CC').slice(0, 2).toUpperCase()}
                    </div>
                  )}
                  <div style={{ flex: 1, display: 'flex', flexDirection: 'column', gap: 6 }}>
                    <div className="action-group">
                      <label
                        className="btn btn-primary btn-xs"
                        style={{ cursor: uploadingAvatar ? 'wait' : 'pointer', margin: 0 }}
                      >
                        <Upload size={12} />{' '}
                        {uploadingAvatar ? 'Uploading...' : 'Upload Image'}
                        <input
                          type="file"
                          accept="image/*"
                          disabled={uploadingAvatar}
                          onChange={handleAvatarFileChange}
                          style={{ display: 'none' }}
                        />
                      </label>
                      {avatarUrl && (
                        <button
                          type="button"
                          className="btn btn-ghost btn-xs"
                          onClick={() => setAvatarUrl('')}
                        >
                          Remove
                        </button>
                      )}
                    </div>
                    <input
                      value={avatarUrl}
                      onChange={(e) => setAvatarUrl(e.target.value)}
                      placeholder="Or paste image URL (https://...)"
                      style={{ padding: '7px 10px', fontSize: 12 }}
                    />
                  </div>
                </div>
              </div>
              <div className="field">
                <label>Followers Count</label>
                <input
                  type="number"
                  value={followersCount}
                  onChange={(e) => setFollowersCount(Number(e.target.value))}
                />
              </div>
              <div className="field">
                <label>Tags (comma-separated)</label>
                <input
                  value={tags}
                  onChange={(e) => setTags(e.target.value)}
                  placeholder="Luxury, Editorial, Collabs"
                />
              </div>
              <div className="field span-2">
                <label>Bio</label>
                <textarea
                  rows={2}
                  value={bio}
                  onChange={(e) => setBio(e.target.value)}
                />
              </div>
              <div className="field checkbox-row span-2">
                <label>
                  <input
                    type="checkbox"
                    checked={isVerified}
                    onChange={(e) => setIsVerified(e.target.checked)}
                  />
                  Verified Badge
                </label>
                <label>
                  <input
                    type="checkbox"
                    checked={isActive}
                    onChange={(e) => setIsActive(e.target.checked)}
                  />
                  Active Account
                </label>
              </div>
              <div className="modal-actions span-2">
                <button
                  type="button"
                  className="btn btn-ghost"
                  onClick={() => setModalOpen(false)}
                >
                  Cancel
                </button>
                <button type="submit" className="btn btn-primary">
                  Save Creator
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};

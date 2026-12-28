import React, { useState } from 'react';
import { Plus, Trash2, X } from 'lucide-react';
import { adminApi } from '../api/client';
import type { TrendingTopic } from '../types';

interface Props {
  topics: TrendingTopic[];
  onRefresh: () => Promise<void>;
  onToast: (msg: string, type?: 'ok' | 'err') => void;
}

const fmt = (n: number) => Number(n || 0).toLocaleString();

export const TopicsTab: React.FC<Props> = ({ topics, onRefresh, onToast }) => {
  const [modalOpen, setModalOpen] = useState(false);
  const [title, setTitle] = useState('');
  const [tag, setTag] = useState('');
  const [domain, setDomain] = useState('');
  const [connectCategory, setConnectCategory] = useState('Influencer');
  const [postsCount, setPostsCount] = useState(500);
  const [creatorsCount, setCreatorsCount] = useState(120);

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      await adminApi.createTopic({
        title: title.trim(),
        tag: tag.trim(),
        domain: domain.trim(),
        connectCategory,
        postsCount,
        creatorsCount,
        likesCount: Math.floor(Math.random() * 5000 + 1000),
      });
      setModalOpen(false);
      setTitle('');
      setTag('');
      setDomain('');
      onToast('Trending topic created');
      await onRefresh();
    } catch (err: any) {
      onToast(err.message, 'err');
    }
  };

  const toggleActive = async (t: TrendingTopic) => {
    await adminApi.updateTopic(t.id, { isActive: !t.isActive });
    await onRefresh();
  };

  const handleDelete = async (t: TrendingTopic) => {
    if (!confirm(`Delete topic "${t.title}"?`)) return;
    await adminApi.deleteTopic(t.id);
    onToast('Topic deleted');
    await onRefresh();
  };

  return (
    <div className="card">
      <div className="card-head">
        <h3>Trending Topics</h3>
        <button className="btn btn-primary btn-sm" onClick={() => setModalOpen(true)}>
          <Plus size={15} /> New Topic
        </button>
      </div>

      <div className="table-wrap">
        <table className="data-table">
          <thead>
            <tr>
              <th>Title</th>
              <th>Tag</th>
              <th>Domain</th>
              <th>Connect Category</th>
              <th>Posts / Creators / Likes</th>
              <th>Status</th>
              <th className="right">Actions</th>
            </tr>
          </thead>
          <tbody>
            {topics.map((t) => (
              <tr key={t.id}>
                <td>
                  <strong>{t.title}</strong>
                </td>
                <td>
                  <code>{t.tag}</code>
                </td>
                <td>{t.domain}</td>
                <td>
                  <span className="badge">{t.connectCategory}</span>
                </td>
                <td>
                  {fmt(t.postsCount)} / {fmt(t.creatorsCount)} / {fmt(t.likesCount)}
                </td>
                <td>
                  <button
                    className={`pill-btn ${t.isActive ? 'badge-green' : 'badge-red'}`}
                    onClick={() => toggleActive(t)}
                  >
                    {t.isActive ? 'Active' : 'Hidden'}
                  </button>
                </td>
                <td className="right">
                  <button
                    className="btn btn-danger-outline btn-xs"
                    onClick={() => handleDelete(t)}
                  >
                    <Trash2 size={12} /> Delete
                  </button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {modalOpen && (
        <div className="modal">
          <div className="modal-backdrop" onClick={() => setModalOpen(false)} />
          <div className="modal-dialog sm">
            <div className="modal-head">
              <h3>Create Trending Topic</h3>
              <button className="icon-btn" onClick={() => setModalOpen(false)}>
                <X size={20} />
              </button>
            </div>
            <form onSubmit={handleCreate} className="form-stack">
              <div className="field">
                <label>Title *</label>
                <input
                  required
                  value={title}
                  onChange={(e) => setTitle(e.target.value)}
                  placeholder="Creator Brand Launches"
                />
              </div>
              <div className="field">
                <label>Hashtag *</label>
                <input
                  required
                  value={tag}
                  onChange={(e) => setTag(e.target.value)}
                  placeholder="#CreatorBrandLaunches"
                />
              </div>
              <div className="field">
                <label>Domain *</label>
                <input
                  required
                  value={domain}
                  onChange={(e) => setDomain(e.target.value)}
                  placeholder="Tech, Fashion, Startups..."
                />
              </div>
              <div className="field">
                <label>Connect Category</label>
                <select
                  value={connectCategory}
                  onChange={(e) => setConnectCategory(e.target.value)}
                >
                  <option>Influencer</option>
                  <option>Founder</option>
                  <option>Lifestyle</option>
                  <option>Tech &amp; AI</option>
                  <option>Design</option>
                  <option>Finance</option>
                  <option>Fitness</option>
                  <option>Business</option>
                </select>
              </div>
              <div className="form-grid">
                <div className="field">
                  <label>Posts</label>
                  <input
                    type="number"
                    value={postsCount}
                    onChange={(e) => setPostsCount(Number(e.target.value))}
                  />
                </div>
                <div className="field">
                  <label>Creators</label>
                  <input
                    type="number"
                    value={creatorsCount}
                    onChange={(e) => setCreatorsCount(Number(e.target.value))}
                  />
                </div>
              </div>
              <div className="modal-actions">
                <button
                  type="button"
                  className="btn btn-ghost"
                  onClick={() => setModalOpen(false)}
                >
                  Cancel
                </button>
                <button type="submit" className="btn btn-primary">
                  Create Topic
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};

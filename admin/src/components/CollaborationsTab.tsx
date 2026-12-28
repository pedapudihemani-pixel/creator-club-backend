import React, { useState } from 'react';
import { Plus, Pencil, Trash2, X, Download } from 'lucide-react';
import { adminApi } from '../api/client';
import type { AdminOpportunity, CreatorProfile } from '../types';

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
  opportunities: AdminOpportunity[];
  creators: CreatorProfile[];
  onRefresh: () => Promise<void>;
  onToast: (msg: string, type?: 'ok' | 'err') => void;
}

export const CollaborationsTab: React.FC<Props> = ({
  opportunities,
  creators,
  onRefresh,
  onToast,
}) => {
  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState<AdminOpportunity | null>(null);

  const [brandName, setBrandName] = useState('');
  const [title, setTitle] = useState('');
  const [creatorId, setCreatorId] = useState('');
  const [category, setCategory] = useState('Influencer');
  const [location, setLocation] = useState('');
  const [startDate, setStartDate] = useState('');
  const [budget, setBudget] = useState('');
  const [deadline, setDeadline] = useState('');
  const [description, setDescription] = useState('');
  const [isActive, setIsActive] = useState(true);

  const openModal = (opp: AdminOpportunity | null) => {
    setEditing(opp);
    setBrandName(opp?.brandName || '');
    setTitle(opp?.title || '');
    setCreatorId(opp?.creatorId || '');
    setCategory(opp?.category || 'Influencer');
    setLocation(opp?.location || '');
    setStartDate(opp?.startDate || new Date().toISOString().slice(0, 10));
    setBudget(opp?.budget || '₹25,000');
    setDeadline(opp?.deadline || '30 Dec 2026');
    setDescription(opp?.description || '');
    setIsActive(opp ? Boolean(opp.isActive) : true);
    setModalOpen(true);
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    const selectedCreator = creators.find((c) => c.id === creatorId);
    const payload = {
      brandName: brandName.trim(),
      title: title.trim(),
      creatorId: creatorId || null,
      creatorName: selectedCreator
        ? `${selectedCreator.fullName} (@${selectedCreator.username})`
        : '',
      category,
      location: location.trim(),
      startDate: startDate.trim(),
      budget: budget.trim(),
      deadline: deadline.trim(),
      description: description.trim(),
      isActive,
    };

    try {
      if (editing) {
        await adminApi.updateOpportunity(editing.id, payload);
        onToast(`Updated "${payload.title}"`);
      } else {
        await adminApi.createOpportunity(payload);
        onToast(`Published "${payload.title}"`);
      }
      setModalOpen(false);
      await onRefresh();
    } catch (err: any) {
      onToast(err.message, 'err');
    }
  };

  const toggleActive = async (opp: AdminOpportunity) => {
    try {
      await adminApi.updateOpportunity(opp.id, { isActive: !opp.isActive });
      onToast(
        !opp.isActive ? `Activated "${opp.title}"` : `Paused "${opp.title}"`,
      );
      await onRefresh();
    } catch (err: any) {
      onToast(err.message, 'err');
    }
  };

  const handleDelete = async (opp: AdminOpportunity) => {
    if (!confirm(`Delete collaboration "${opp.title}"?`)) return;
    try {
      await adminApi.deleteOpportunity(opp.id);
      onToast(`Deleted "${opp.title}"`);
      await onRefresh();
    } catch (err: any) {
      onToast(err.message, 'err');
    }
  };

  const handleDownloadExcel = () => {
    if (opportunities.length === 0) {
      onToast('No collaborations to export.', 'err');
      return;
    }

    const escapeCell = (val: unknown) => {
      const s = String(val ?? '').replace(/"/g, '""');
      return `"${s}"`;
    };

    const headers = [
      'ID',
      'Brand / Partner',
      'Campaign Title',
      'Creator',
      'Category',
      'Location',
      'Start Date',
      'Deadline',
      'Budget / Payout',
      'Status',
      'Description',
    ];

    const rows = opportunities.map((o) =>
      [
        o.id,
        o.brandName,
        o.title,
        o.creatorName || 'All Creators',
        o.category,
        o.location || '-',
        o.startDate || '-',
        o.deadline || '-',
        o.budget,
        o.isActive ? 'Open' : 'Closed',
        o.description || '',
      ]
        .map(escapeCell)
        .join(','),
    );

    const csvContent =
      '\uFEFF' + [headers.map(escapeCell).join(','), ...rows].join('\r\n');
    const blob = new Blob([csvContent], {
      type: 'application/vnd.ms-excel;charset=utf-8;',
    });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `creator_club_collaborations_${new Date().toISOString().slice(0, 10)}.csv`;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
    onToast(`Exported ${opportunities.length} collaboration(s) to Excel!`);
  };

  return (
    <div className="card">
      <div className="toolbar">
        <div className="muted">
          {opportunities.length} Collaboration
          {opportunities.length === 1 ? '' : 's'}
        </div>
        <div className="action-group">
          <button
            className="btn btn-ghost btn-sm"
            onClick={handleDownloadExcel}
          >
            <Download size={14} /> Download Excel
          </button>
          <button
            className="btn btn-primary btn-sm"
            onClick={() => openModal(null)}
          >
            <Plus size={15} /> New Collaboration
          </button>
        </div>
      </div>

      <div className="table-wrap">
        <table className="data-table">
          <thead>
            <tr>
              <th>Brand &amp; Campaign</th>
              <th>Creator</th>
              <th>Location</th>
              <th>Start Date</th>
              <th>Budget</th>
              <th>Status</th>
              <th className="right">Actions</th>
            </tr>
          </thead>
          <tbody>
            {opportunities.map((o) => (
              <tr key={o.id}>
                <td>
                  <strong>{o.brandName}</strong>
                  <div className="muted">{o.title}</div>
                  <span className="badge" style={{ marginTop: 4 }}>
                    {o.category}
                  </span>
                </td>
                <td>
                  <strong>{o.creatorName || 'All Creators'}</strong>
                </td>
                <td className="muted">{o.location || '—'}</td>
                <td className="muted">
                  <div>{o.startDate || '—'}</div>
                  {o.deadline && (
                    <div style={{ fontSize: 11 }}>Due: {o.deadline}</div>
                  )}
                </td>
                <td>
                  <strong>{o.budget}</strong>
                </td>
                <td>
                  <button
                    className={`pill-btn ${o.isActive ? 'badge-green' : 'badge-red'}`}
                    onClick={() => toggleActive(o)}
                  >
                    {o.isActive ? 'Open' : 'Closed'}
                  </button>
                </td>
                <td className="right">
                  <div className="action-group">
                    <button
                      className="btn btn-ghost btn-xs"
                      onClick={() => openModal(o)}
                    >
                      <Pencil size={12} /> Edit
                    </button>
                    <button
                      className="btn btn-danger-outline btn-xs"
                      onClick={() => handleDelete(o)}
                    >
                      <Trash2 size={12} /> Delete
                    </button>
                  </div>
                </td>
              </tr>
            ))}
            {opportunities.length === 0 && (
              <tr>
                <td
                  colSpan={7}
                  className="muted"
                  style={{ textAlign: 'center', padding: 24 }}
                >
                  No collaborations published yet. Click &ldquo;New
                  Collaboration&rdquo; to create one.
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>

      {modalOpen && (
        <div className="modal">
          <div
            className="modal-backdrop"
            onClick={() => setModalOpen(false)}
          />
          <div className="modal-dialog">
            <div className="modal-head">
              <h3>
                {editing
                  ? 'Edit Collaboration'
                  : 'New Collaboration Opportunity'}
              </h3>
              <button className="icon-btn" onClick={() => setModalOpen(false)}>
                <X size={20} />
              </button>
            </div>
            <form onSubmit={handleSave} className="form-grid">
              <div className="field">
                <label>Brand / Partner Name *</label>
                <input
                  required
                  value={brandName}
                  onChange={(e) => setBrandName(e.target.value)}
                  placeholder="e.g. Nykaa Luxe Studio"
                />
              </div>
              <div className="field">
                <label>Campaign Title *</label>
                <input
                  required
                  value={title}
                  onChange={(e) => setTitle(e.target.value)}
                  placeholder="e.g. Festive Reel Campaign"
                />
              </div>
              <div className="field">
                <label>Select Creator</label>
                <select
                  value={creatorId}
                  onChange={(e) => setCreatorId(e.target.value)}
                >
                  <option value="">All Creators (Open)</option>
                  {creators.map((c) => (
                    <option key={c.id} value={c.id}>
                      {c.fullName} (@{c.username})
                    </option>
                  ))}
                </select>
              </div>
              <div className="field">
                <label>Category</label>
                <select
                  value={category}
                  onChange={(e) => setCategory(e.target.value)}
                >
                  {CATEGORIES.map((c) => (
                    <option key={c} value={c}>
                      {c}
                    </option>
                  ))}
                </select>
              </div>
              <div className="field">
                <label>Location *</label>
                <input
                  required
                  value={location}
                  onChange={(e) => setLocation(e.target.value)}
                  placeholder="e.g. Hyderabad, India"
                />
              </div>
              <div className="field">
                <label>Start Date *</label>
                <input
                  type="date"
                  required
                  value={startDate}
                  onChange={(e) => setStartDate(e.target.value)}
                />
              </div>
              <div className="field">
                <label>Budget / Payout *</label>
                <input
                  required
                  value={budget}
                  onChange={(e) => setBudget(e.target.value)}
                  placeholder="e.g. ₹25,000"
                />
              </div>
              <div className="field">
                <label>Deadline *</label>
                <input
                  required
                  value={deadline}
                  onChange={(e) => setDeadline(e.target.value)}
                  placeholder="e.g. 30 Dec 2026"
                />
              </div>
              <div className="field span-2">
                <label>Status</label>
                <select
                  value={isActive ? 'true' : 'false'}
                  onChange={(e) => setIsActive(e.target.value === 'true')}
                >
                  <option value="true">Open (Visible in App)</option>
                  <option value="false">Closed (Hidden)</option>
                </select>
              </div>
              <div className="field span-2">
                <label>Campaign Brief / Deliverables</label>
                <textarea
                  rows={3}
                  value={description}
                  onChange={(e) => setDescription(e.target.value)}
                  placeholder="Describe deliverables, reels, usage rights, etc."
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
                <button type="submit" className="btn btn-primary">
                  {editing ? 'Save Changes' : 'Publish Collaboration'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};

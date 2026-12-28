import React, { useState } from 'react';
import { Send } from 'lucide-react';
import { adminApi } from '../api/client';
import type { CreatorProfile, NotificationItem } from '../types';

interface Props {
  creators: CreatorProfile[];
  notifications: NotificationItem[];
  onRefresh: () => Promise<void>;
  onToast: (msg: string, type?: 'ok' | 'err') => void;
}

export const BroadcastsTab: React.FC<Props> = ({
  creators,
  notifications,
  onRefresh,
  onToast,
}) => {
  const [targetUserId, setTargetUserId] = useState('all');
  const [type, setType] = useState<'system' | 'inquiry'>('system');
  const [title, setTitle] = useState('');
  const [message, setMessage] = useState('');
  const [sending, setSending] = useState(false);

  const handleSend = async (e: React.FormEvent) => {
    e.preventDefault();
    setSending(true);
    try {
      const res = await adminApi.broadcastNotification({
        targetUserId,
        type,
        title: title.trim(),
        message: message.trim(),
      });
      onToast(res.message || 'Notification sent');
      setTitle('');
      setMessage('');
      await onRefresh();
    } catch (err: any) {
      onToast(err.message, 'err');
    } finally {
      setSending(false);
    }
  };

  return (
    <div className="two-col">
      <div className="card">
        <div className="card-head">
          <h3>Broadcast Notification</h3>
          <span className="badge">Push to App</span>
        </div>
        <form onSubmit={handleSend} className="form-stack">
          <div className="field">
            <label>Recipient</label>
            <select
              className="select-input full"
              value={targetUserId}
              onChange={(e) => setTargetUserId(e.target.value)}
            >
              <option value="all">All Active Creators ({creators.length})</option>
              {creators.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.fullName} (@{c.username})
                </option>
              ))}
            </select>
          </div>
          <div className="field">
            <label>Type</label>
            <select
              className="select-input full"
              value={type}
              onChange={(e) => setType(e.target.value as 'system' | 'inquiry')}
            >
              <option value="system">System Announcement</option>
              <option value="inquiry">Brand Inquiry</option>
            </select>
          </div>
          <div className="field">
            <label>Title</label>
            <input
              required
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="e.g. Featured Creator Applications Open"
            />
          </div>
          <div className="field">
            <label>Message</label>
            <textarea
              required
              rows={3}
              value={message}
              onChange={(e) => setMessage(e.target.value)}
              placeholder="Write your notification message..."
            />
          </div>
          <button type="submit" className="btn btn-primary" disabled={sending}>
            <Send size={15} /> {sending ? 'Sending...' : 'Send Notification'}
          </button>
        </form>
      </div>

      <div className="card">
        <div className="card-head">
          <h3>Notification Log</h3>
          <span className="badge">Latest 50</span>
        </div>
        <div className="activity-list">
          {notifications.map((n) => (
            <div className="activity-item" key={n.id}>
              <div>
                <div>
                  <strong>{n.title}</strong>
                </div>
                <div className="muted">{n.message}</div>
              </div>
              <span className={`badge ${n.isRead ? '' : 'badge-gold'}`}>
                {n.type}
              </span>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
};

import React, { useCallback, useEffect, useState } from 'react';
import { RefreshCw, Plus, LogOut, X } from 'lucide-react';
import { adminApi, getToken, setToken } from './api/client';
import type {
  AdminMediaItem,
  AdminOpportunity,
  AdminStats,
  CreatorProfile,
  NotificationItem,
  TabKey,
  TrendingTopic,
} from './types';
import { LoginView } from './components/LoginView';
import { Sidebar } from './components/Sidebar';
import { OverviewTab } from './components/OverviewTab';
import { CreatorsTab } from './components/CreatorsTab';
import { TopicsTab } from './components/TopicsTab';
import { CollaborationsTab } from './components/CollaborationsTab';
import { MediaTab } from './components/MediaTab';
import { BroadcastsTab } from './components/BroadcastsTab';

const TAB_META: Record<TabKey, [string, string]> = {
  overview: ['Overview', 'Real-time platform health, creator growth & engagement metrics'],
  creators: ['Creators Management', 'Create, verify, edit, suspend, or inspect Creator Club profiles'],
  topics: ['Trending Topics', 'Manage hashtags and discovery topics shown in the mobile app'],
  collaborations: ['Collaborations & Opportunities', 'Publish brand campaigns and review creator applications'],
  media: ['Media Gallery', 'Moderate showcase reels & photos uploaded by creators'],
  notifications: ['Broadcasts & Notifications', 'Send official announcements or brand inquiries to creators'],
};

interface Toast {
  id: number;
  message: string;
  type: 'ok' | 'err';
}

export const App: React.FC = () => {
  const [authed, setAuthed] = useState(Boolean(getToken()));
  const [activeTab, setActiveTab] = useState<TabKey>('overview');
  const [stats, setStats] = useState<AdminStats | null>(null);
  const [creators, setCreators] = useState<CreatorProfile[]>([]);
  const [topics, setTopics] = useState<TrendingTopic[]>([]);
  const [opportunities, setOpportunities] = useState<AdminOpportunity[]>([]);
  const [media, setMedia] = useState<AdminMediaItem[]>([]);
  const [notifications, setNotifications] = useState<NotificationItem[]>([]);
  const [creatorModalOpen, setCreatorModalOpen] = useState(false);
  const [logoutConfirmOpen, setLogoutConfirmOpen] = useState(false);
  const [toasts, setToasts] = useState<Toast[]>([]);

  const pushToast = useCallback((message: string, type: 'ok' | 'err' = 'ok') => {
    const id = Date.now() + Math.random();
    setToasts((prev) => [...prev, { id, message, type }]);
    setTimeout(() => {
      setToasts((prev) => prev.filter((t) => t.id !== id));
    }, 3200);
  }, []);

  const handleConfirmLogout = useCallback(() => {
    setLogoutConfirmOpen(false);
    setToken('');
    setAuthed(false);
  }, []);

  const loadAll = useCallback(async () => {
    try {
      const [s, c, t, o, m, n] = await Promise.all([
        adminApi.getStats(),
        adminApi.listCreators({}),
        adminApi.listTopics(),
        adminApi.listOpportunities(),
        adminApi.listMedia(),
        adminApi.listNotifications(),
      ]);
      setStats(s);
      setCreators(c.items || []);
      setTopics(t.items || []);
      setOpportunities(o.items || []);
      setMedia(m.items || []);
      setNotifications(n.items || []);
    } catch (err: any) {
      pushToast(err.message || 'Failed to load data', 'err');
      if (!getToken()) setAuthed(false);
    }
  }, [pushToast]);

  useEffect(() => {
    if (authed) {
      loadAll();
    }
  }, [authed, loadAll]);

  if (!authed) {
    return (
      <LoginView
        onSuccess={() => {
          setAuthed(true);
          pushToast('Welcome back, Admin!');
        }}
      />
    );
  }

  return (
    <div className="app-shell">
      <div className="toast-container">
        {toasts.map((t) => (
          <div key={t.id} className={`toast ${t.type}`}>
            {t.message}
          </div>
        ))}
      </div>

      <Sidebar
        activeTab={activeTab}
        onSelect={setActiveTab}
        onLogout={() => setLogoutConfirmOpen(true)}
      />

      <main className="main-content">
        <header className="topbar">
          <div>
            <h2>{TAB_META[activeTab][0]}</h2>
            <p className="muted">{TAB_META[activeTab][1]}</p>
          </div>
          <div className="topbar-actions">
            <button
              className="btn btn-ghost btn-sm"
              onClick={() => {
                loadAll();
                pushToast('Dashboard refreshed');
              }}
            >
              <RefreshCw size={14} /> Refresh
            </button>
            <button
              className="btn btn-primary btn-sm"
              onClick={() => {
                setActiveTab('creators');
                setCreatorModalOpen(true);
              }}
            >
              <Plus size={15} /> Add Creator
            </button>
          </div>
        </header>

        {activeTab === 'overview' && <OverviewTab stats={stats} />}
        {activeTab === 'creators' && (
          <CreatorsTab
            creators={creators}
            onRefresh={loadAll}
            onToast={pushToast}
            modalOpen={creatorModalOpen}
            setModalOpen={setCreatorModalOpen}
          />
        )}
        {activeTab === 'topics' && (
          <TopicsTab topics={topics} onRefresh={loadAll} onToast={pushToast} />
        )}
        {activeTab === 'collaborations' && (
          <CollaborationsTab
            opportunities={opportunities}
            creators={creators}
            onRefresh={loadAll}
            onToast={pushToast}
          />
        )}
        {activeTab === 'media' && (
          <MediaTab
            media={media}
            creators={creators}
            onRefresh={loadAll}
            onToast={pushToast}
          />
        )}
        {activeTab === 'notifications' && (
          <BroadcastsTab
            creators={creators}
            notifications={notifications}
            onRefresh={loadAll}
            onToast={pushToast}
          />
        )}
      </main>

      {logoutConfirmOpen && (
        <div className="modal">
          <div
            className="modal-backdrop"
            onClick={() => setLogoutConfirmOpen(false)}
          />
          <div className="modal-dialog sm confirm-dialog">
            <div className="modal-head">
              <div className="confirm-title-row">
                <div className="confirm-icon-badge">
                  <LogOut size={18} />
                </div>
                <h3>Sign Out</h3>
              </div>
              <button
                className="icon-btn"
                onClick={() => setLogoutConfirmOpen(false)}
                aria-label="Close"
              >
                <X size={20} />
              </button>
            </div>
            <p className="confirm-body">
              Are you sure you want to sign out of the Creator Club Admin Console?
              You will need to sign in again to manage creators and platform data.
            </p>
            <div className="modal-actions">
              <button
                type="button"
                className="btn btn-ghost"
                onClick={() => setLogoutConfirmOpen(false)}
              >
                Cancel
              </button>
              <button
                type="button"
                className="btn btn-danger"
                onClick={handleConfirmLogout}
              >
                <LogOut size={15} /> Yes, Sign Out
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

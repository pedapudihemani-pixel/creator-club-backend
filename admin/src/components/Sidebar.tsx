import React from 'react';
import {
  LayoutDashboard,
  Users,
  Hash,
  Handshake,
  Film,
  Bell,
  LogOut,
} from 'lucide-react';
import type { TabKey } from '../types';

interface Props {
  activeTab: TabKey;
  onSelect: (tab: TabKey) => void;
  onLogout: () => void;
}

const NAV_ITEMS: { key: TabKey; label: string; icon: React.ReactNode }[] = [
  { key: 'overview', label: 'Overview', icon: <LayoutDashboard size={17} /> },
  { key: 'creators', label: 'Creators', icon: <Users size={17} /> },
  { key: 'topics', label: 'Trending Topics', icon: <Hash size={17} /> },
  { key: 'collaborations', label: 'Collaborations', icon: <Handshake size={17} /> },
  { key: 'media', label: 'Media Gallery', icon: <Film size={17} /> },
  { key: 'notifications', label: 'Broadcasts', icon: <Bell size={17} /> },
];

export const Sidebar: React.FC<Props> = ({ activeTab, onSelect, onLogout }) => {
  return (
    <aside className="sidebar">
      <div className="sidebar-brand">
        <div className="brand-logo sm">CC</div>
        <div>
          <div className="brand-name">Creator Club</div>
          <div className="brand-domain">Admin Console</div>
        </div>
      </div>

      <nav className="nav-list">
        {NAV_ITEMS.map((item) => (
          <button
            key={item.key}
            className={`nav-item ${activeTab === item.key ? 'active' : ''}`}
            onClick={() => onSelect(item.key)}
          >
            <span className="nav-icon">{item.icon}</span>
            {item.label}
          </button>
        ))}
      </nav>

      <div className="sidebar-footer">
        <button
          onClick={onLogout}
          className="btn btn-danger-outline btn-full btn-sm"
        >
          <LogOut size={14} /> Sign Out
        </button>
      </div>
    </aside>
  );
};

import React, { useEffect, useState } from 'react';
import {
  BadgeCheck,
  Users,
  TrendingUp,
  Eye,
  Heart,
  Sparkles,
  Activity,
  Award,
} from 'lucide-react';
import type { AdminStats } from '../types';

interface Props {
  stats: AdminStats | null;
}

const fmt = (n: number) => Number(n || 0).toLocaleString();

/** Smooth ease-out count-up animation hook for live KPI numbers */
function useCountUp(target: number, durationMs = 750): number {
  const [value, setValue] = useState(0);

  useEffect(() => {
    const safeTarget = Number(target || 0);
    if (safeTarget <= 0) {
      setValue(0);
      return;
    }
    let rafId = 0;
    const start = performance.now();

    const tick = (now: number) => {
      const elapsed = now - start;
      const progress = Math.min(1, elapsed / durationMs);
      // Cubic ease-out
      const eased = 1 - Math.pow(1 - progress, 3);
      setValue(Math.round(safeTarget * eased));
      if (progress < 1) {
        rafId = requestAnimationFrame(tick);
      }
    };

    rafId = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(rafId);
  }, [target, durationMs]);

  return value;
}

const AnimatedNumber: React.FC<{ value: number }> = ({ value }) => {
  const animated = useCountUp(value);
  return <>{fmt(animated)}</>;
};

export const OverviewTab: React.FC<Props> = ({ stats }) => {
  const [barsReady, setBarsReady] = useState(false);

  useEffect(() => {
    if (!stats) return;
    setBarsReady(false);
    const id = requestAnimationFrame(() => {
      setBarsReady(true);
    });
    return () => cancelAnimationFrame(id);
  }, [stats]);

  if (!stats) {
    return (
      <div className="tab-stack">
        <div className="dash-hero-skeleton shimmer-box" />
        <div className="kpi-grid">
          {Array.from({ length: 6 }).map((_, i) => (
            <div className="kpi-skeleton shimmer-box" key={i} />
          ))}
        </div>
      </div>
    );
  }

  const k = stats.kpis;
  const verifiedPct = k.totalCreators
    ? Math.round((k.verifiedCreators / k.totalCreators) * 100)
    : 0;
  const activePct = k.totalCreators
    ? Math.round((k.activeCreators / k.totalCreators) * 100)
    : 0;

  const kpis = [
    {
      label: 'Total Creators',
      numValue: k.totalCreators,
      sub: `${k.activeCreators} active accounts`,
      icon: <Users size={18} />,
      accent: 'kpi-accent-purple',
    },
    {
      label: 'Verified Creators',
      numValue: k.verifiedCreators,
      sub: `${verifiedPct}% verified roster`,
      icon: <BadgeCheck size={18} />,
      accent: 'kpi-accent-rose',
    },
    {
      label: 'Total Followers',
      numValue: k.totalFollowers,
      sub: 'Live synced & in-app reach',
      icon: <TrendingUp size={18} />,
      accent: 'kpi-accent-orchid',
    },
    {
      label: 'Profile Views',
      numValue: k.totalProfileViews,
      sub: `${fmt(k.totalShares)} profile shares`,
      icon: <Eye size={18} />,
      accent: 'kpi-accent-gold',
    },
    {
      label: 'Total Likes',
      numValue: k.totalLikes,
      sub: 'Exact engagement count',
      icon: <Heart size={18} />,
      accent: 'kpi-accent-crimson',
    },
    {
      label: 'Topics & Media',
      numValue: k.totalMedia,
      customValue: `${k.totalTopics} / ${k.totalMedia}`,
      sub: 'Trending topics / media items',
      icon: <Sparkles size={18} />,
      accent: 'kpi-accent-emerald',
    },
  ];

  const maxCat = Math.max(1, ...stats.categoryBreakdown.map((b) => b.count));

  // SVG Donut Ring geometry
  const ringSize = 112;
  const strokeWidth = 10;
  const radius = (ringSize - strokeWidth) / 2;
  const circumference = 2 * Math.PI * radius;
  const verifiedOffset =
    circumference - (circumference * (barsReady ? verifiedPct : 0)) / 100;

  return (
    <div className="tab-stack dash-animated">
      {/* Live Animated Command Hero Banner */}
      <div className="dash-hero-banner anim-rise" style={{ animationDelay: '0ms' }}>
        <div className="dash-hero-orb dash-hero-orb-a" />
        <div className="dash-hero-orb dash-hero-orb-b" />
        <div className="dash-hero-content">
          <div className="dash-live-pill">
            <span className="live-dot" />
            Live Platform Telemetry
          </div>
          <h3>Creator Club Command Center</h3>
          <p>
            Real-time overview of creator growth, live social sync reach,
            trending topics, and brand collaborations.
          </p>
        </div>
        <div className="dash-hero-ring-wrap">
          <svg
            width={ringSize}
            height={ringSize}
            viewBox={`0 0 ${ringSize} ${ringSize}`}
            className="dash-ring-svg"
          >
            <defs>
              <linearGradient id="ccRingGrad" x1="0%" y1="0%" x2="100%" y2="100%">
                <stop offset="0%" stopColor="#FFD6EE" />
                <stop offset="50%" stopColor="#C961A4" />
                <stop offset="100%" stopColor="#833C93" />
              </linearGradient>
            </defs>
            <circle
              cx={ringSize / 2}
              cy={ringSize / 2}
              r={radius}
              fill="none"
              stroke="rgba(255, 255, 255, 0.14)"
              strokeWidth={strokeWidth}
            />
            <circle
              cx={ringSize / 2}
              cy={ringSize / 2}
              r={radius}
              fill="none"
              stroke="url(#ccRingGrad)"
              strokeWidth={strokeWidth}
              strokeLinecap="round"
              strokeDasharray={circumference}
              strokeDashoffset={verifiedOffset}
              transform={`rotate(-90 ${ringSize / 2} ${ringSize / 2})`}
              style={{ transition: 'stroke-dashoffset 1s cubic-bezier(0.22, 1, 0.36, 1)' }}
            />
          </svg>
          <div className="dash-ring-center">
            <strong>{verifiedPct}%</strong>
            <span>Verified</span>
          </div>
          <div className="dash-ring-meta">
            <div>
              <strong>{activePct}%</strong> Active
            </div>
            <div className="muted">{fmt(k.totalCreators)} Creators</div>
          </div>
        </div>
      </div>

      {/* Staggered Animated KPI Grid */}
      <div className="kpi-grid">
        {kpis.map((item, idx) => (
          <div
            className={`kpi-card kpi-card-anim anim-rise ${item.accent}`}
            style={{ animationDelay: `${60 + idx * 55}ms` }}
            key={item.label}
          >
            <div className="kpi-top-row">
              <div className="kpi-label">{item.label}</div>
              <div className="kpi-icon-badge">{item.icon}</div>
            </div>
            <div className="kpi-value">
              {item.customValue ? (
                item.customValue
              ) : (
                <AnimatedNumber value={item.numValue} />
              )}
            </div>
            <div className="kpi-sub">{item.sub}</div>
          </div>
        ))}
      </div>

      {/* Two-Column Animated Leaderboard & Category Bars */}
      <div className="two-col">
        <div className="card anim-rise" style={{ animationDelay: '360ms' }}>
          <div className="card-head">
            <div className="inline-row">
              <Award size={17} style={{ color: '#FFD6EE' }} />
              <h3>Top Creators</h3>
            </div>
            <span className="badge">By Followers</span>
          </div>
          <div className="list-stack">
            {stats.topCreators.map((c, idx) => (
              <div
                className="creator-row creator-row-anim anim-slide"
                style={{ animationDelay: `${420 + idx * 60}ms` }}
                key={c.id}
              >
                <div className="creator-meta">
                  <span className={`rank-pill rank-${idx + 1}`}>#{idx + 1}</span>
                  {c.avatarUrl ? (
                    <img className="avatar" src={c.avatarUrl} alt={c.fullName} />
                  ) : (
                    <div className="avatar">{c.avatarInitials}</div>
                  )}
                  <div>
                    <div className="inline-row">
                      <strong>{c.fullName}</strong>
                      {c.isVerified && (
                        <span className="badge badge-gold">
                          <BadgeCheck size={12} /> Verified
                        </span>
                      )}
                    </div>
                    <div className="muted">
                      @{c.username} &bull; {c.category}
                    </div>
                  </div>
                </div>
                <div className="right">
                  <div>
                    <strong>
                      <AnimatedNumber value={c.followersCount} />
                    </strong>
                  </div>
                  <div className="muted">{c.engagementRate}% eng.</div>
                </div>
              </div>
            ))}
          </div>
        </div>

        <div className="card anim-rise" style={{ animationDelay: '420ms' }}>
          <div className="card-head">
            <div className="inline-row">
              <TrendingUp size={17} style={{ color: '#C961A4' }} />
              <h3>Category Distribution</h3>
            </div>
            <span className="badge">Active Roster</span>
          </div>
          <div className="bar-stack">
            {stats.categoryBreakdown.map((b, idx) => {
              const pct = Math.round((b.count / maxCat) * 100);
              return (
                <div key={b.category} className="bar-row-anim">
                  <div className="bar-item-top">
                    <span>{b.category}</span>
                    <strong>{b.count}</strong>
                  </div>
                  <div className="bar-track">
                    <div
                      className="bar-fill bar-fill-anim"
                      style={{
                        width: barsReady ? `${pct}%` : '0%',
                        transitionDelay: `${160 + idx * 70}ms`,
                      }}
                    />
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      </div>

      {/* Animated Platform Activity Feed */}
      <div className="card anim-rise" style={{ animationDelay: '480ms' }}>
        <div className="card-head">
          <div className="inline-row">
            <Activity size={17} style={{ color: '#34D399' }} />
            <h3>Recent Platform Activity</h3>
          </div>
          <span className="badge">Latest Notifications</span>
        </div>
        <div className="activity-list">
          {stats.recentNotifications.map((n, idx) => (
            <div
              className="activity-item activity-item-anim anim-slide"
              style={{ animationDelay: `${520 + idx * 45}ms` }}
              key={n.id}
            >
              <div>
                <div>
                  <strong>{n.title}</strong>
                </div>
                <div className="muted">{n.message}</div>
              </div>
              <span className="badge badge-blue">{n.type}</span>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
};

import React, { useState } from 'react';
import {
  Mail,
  Lock,
  Eye,
  EyeOff,
  ArrowRight,
  ShieldCheck,
  AlertCircle,
  Loader2,
  CheckCircle2,
  TrendingUp,
} from 'lucide-react';
import { adminApi, setToken } from '../api/client';

interface Props {
  onSuccess: () => void;
}

export const LoginView: React.FC<Props> = ({ onSuccess }) => {
  const [identifier, setIdentifier] = useState('admin@creatorclub.app');
  const [password, setPassword] = useState('Admin@123');
  const [showPassword, setShowPassword] = useState(false);
  const [rememberMe, setRememberMe] = useState(true);
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setLoading(true);
    try {
      const data = await adminApi.login(identifier.trim(), password);
      setToken(data.accessToken);
      onSuccess();
    } catch (err: any) {
      setError(err.message || 'Invalid credentials. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="login-page">
      <div className="login-bg-grid" />

      <div className="login-shell">
        {/* Left Branded Visual Panel */}
        <section className="login-hero">
          <div className="hero-orb hero-orb-1" />
          <div className="hero-orb hero-orb-2" />

          <div className="hero-top">
            <div className="hero-brand">
              <div className="hero-logo">CC</div>
              <div>
                <div className="hero-brand-name">Creator Club</div>
                <div className="hero-brand-tag">Admin Command Center</div>
              </div>
            </div>
          </div>

          <div className="hero-center">
            <div className="hero-copy">
              <h1>
                Curate creators.
                <br />
                <span>Grow the club.</span>
              </h1>
              <p>
                Manage verified creator identities, trending discovery topics,
                media moderation, and direct platform broadcasts in one place.
              </p>
            </div>

            {/* Clean Glassmorphic Preview Card */}
            <div className="hero-preview-card">
              <div className="preview-head">
                <span className="preview-title">Platform Snapshot</span>
                <span className="preview-live">
                  <span className="status-dot" /> Live
                </span>
              </div>
              <div className="preview-metrics">
                <div className="preview-metric">
                  <span className="pm-label">Verification</span>
                  <strong className="pm-val">
                    <CheckCircle2 size={14} /> Active
                  </strong>
                </div>
                <div className="preview-metric">
                  <span className="pm-label">Engagement</span>
                  <strong className="pm-val">
                    <TrendingUp size={14} /> Real-Time
                  </strong>
                </div>
              </div>
            </div>
          </div>

          <div className="hero-footer">
            <span>Creator Club Console &bull; v1.0</span>
          </div>
        </section>

        {/* Right Clean Sign-In Panel */}
        <section className="login-form-panel">
          <div className="login-form-inner">
            <div className="mobile-brand-chip">
              <div className="brand-logo sm">CC</div>
              <span>Creator Club</span>
            </div>

            <div className="login-form-header">
              <span className="access-eyebrow">
                <ShieldCheck size={13} /> Administrator Access
              </span>
              <h2>Sign in to Console</h2>
              <p className="muted">
                Enter your administrator credentials to manage Creator Club.
              </p>
            </div>

            <form onSubmit={handleSubmit} className="login-form">
              <div className="field">
                <label htmlFor="admin-identifier">Email or Username</label>
                <div className="input-with-icon">
                  <Mail size={16} className="input-icon-left" />
                  <input
                    id="admin-identifier"
                    type="text"
                    value={identifier}
                    onChange={(e) => setIdentifier(e.target.value)}
                    placeholder="Enter admin email or username"
                    autoComplete="username"
                    required
                  />
                </div>
              </div>

              <div className="field">
                <label htmlFor="admin-password">Password</label>
                <div className="input-with-icon">
                  <Lock size={16} className="input-icon-left" />
                  <input
                    id="admin-password"
                    type={showPassword ? 'text' : 'password'}
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    placeholder="Enter your password"
                    autoComplete="current-password"
                    required
                  />
                  <button
                    type="button"
                    className="input-icon-right"
                    onClick={() => setShowPassword((v) => !v)}
                    aria-label={showPassword ? 'Hide password' : 'Show password'}
                  >
                    {showPassword ? <EyeOff size={16} /> : <Eye size={16} />}
                  </button>
                </div>
              </div>

              <div className="login-options">
                <label className="remember-check">
                  <input
                    type="checkbox"
                    checked={rememberMe}
                    onChange={(e) => setRememberMe(e.target.checked)}
                  />
                  <span>Keep me signed in</span>
                </label>
              </div>

              {error && (
                <div className="error-banner" role="alert">
                  <AlertCircle size={16} />
                  <span>{error}</span>
                </div>
              )}

              <button
                type="submit"
                className="btn btn-primary btn-full login-submit"
                disabled={loading}
              >
                {loading ? (
                  <>
                    <Loader2 size={16} className="spin" />
                    <span>Signing in...</span>
                  </>
                ) : (
                  <>
                    <span>Sign In</span>
                    <ArrowRight size={16} />
                  </>
                )}
              </button>
            </form>

            <div className="login-security-note">
              <Lock size={12} />
              <span>Protected by role-based JWT authentication</span>
            </div>
          </div>
        </section>
      </div>
    </div>
  );
};

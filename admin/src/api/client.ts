import type {
  AdminMediaItem,
  AdminOpportunity,
  AdminStats,
  CreatorProfile,
  NotificationItem,
  TrendingTopic,
} from '../types';

export const API_BASE =
  import.meta.env.VITE_API_URL || 'http://localhost:3000/v1';

const TOKEN_KEY = 'cc_admin_token';

export function getToken(): string {
  return localStorage.getItem(TOKEN_KEY) || '';
}

export function setToken(token: string) {
  if (token) localStorage.setItem(TOKEN_KEY, token);
  else localStorage.removeItem(TOKEN_KEY);
}

async function request<T>(path: string, options: RequestInit = {}): Promise<T> {
  const token = getToken();
  const res = await fetch(`${API_BASE}${path}`, {
    ...options,
    headers: {
      'Content-Type': 'application/json',
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
      ...(options.headers || {}),
    },
  });

  const json = await res.json().catch(() => ({}));
  if (!res.ok || json.success === false) {
    if (res.status === 401) {
      setToken('');
    }
    throw new Error(json.message || `Request failed (${res.status})`);
  }
  return json.data as T;
}

export const adminApi = {
  login: (identifier: string, password: string) =>
    request<{ accessToken: string; refreshToken: string; profile: CreatorProfile }>(
      '/admin/login',
      { method: 'POST', body: JSON.stringify({ identifier, password }) },
    ),

  getStats: () => request<AdminStats>('/admin/stats'),

  listCreators: (params: { q?: string; category?: string; verified?: string }) => {
    const qs = new URLSearchParams();
    if (params.q) qs.set('q', params.q);
    if (params.category && params.category !== 'All') qs.set('category', params.category);
    if (params.verified) qs.set('verified', params.verified);
    return request<{ total: number; items: CreatorProfile[] }>(
      `/admin/creators?${qs.toString()}`,
    );
  },

  createCreator: (payload: Record<string, unknown>) =>
    request<CreatorProfile>('/admin/creators', {
      method: 'POST',
      body: JSON.stringify(payload),
    }),

  updateCreator: (id: string, payload: Record<string, unknown>) =>
    request<CreatorProfile>(`/admin/creators/${id}`, {
      method: 'PATCH',
      body: JSON.stringify(payload),
    }),

  deleteCreator: (id: string) =>
    request<void>(`/admin/creators/${id}`, { method: 'DELETE' }),

  syncCreatorSocial: (id: string) =>
    request<{
      results: Array<{
        platform: string;
        handle: string;
        status: string;
        followersCount?: number;
        reason?: string;
      }>;
      profile: CreatorProfile;
    }>(`/social/sync/${id}`, { method: 'POST' }),

  uploadCreatorAvatar: async (
    file: File,
    creatorId?: string,
  ): Promise<{ avatarUrl: string }> => {
    const token = getToken();
    const formData = new FormData();
    formData.append('file', file);
    if (creatorId) formData.append('creatorId', creatorId);
    const res = await fetch(`${API_BASE}/admin/creators/upload-avatar`, {
      method: 'POST',
      headers: {
        ...(token ? { Authorization: `Bearer ${token}` } : {}),
      },
      body: formData,
    });
    const json = await res.json().catch(() => ({}));
    if (!res.ok || json.success === false) {
      throw new Error(json.message || `Avatar upload failed (${res.status})`);
    }
    return json.data as { avatarUrl: string };
  },

  listTopics: () =>
    request<{ total: number; items: TrendingTopic[] }>('/admin/topics'),

  createTopic: (payload: Record<string, unknown>) =>
    request<TrendingTopic>('/admin/topics', {
      method: 'POST',
      body: JSON.stringify(payload),
    }),

  updateTopic: (id: string, payload: Record<string, unknown>) =>
    request<TrendingTopic>(`/admin/topics/${id}`, {
      method: 'PATCH',
      body: JSON.stringify(payload),
    }),

  deleteTopic: (id: string) =>
    request<void>(`/admin/topics/${id}`, { method: 'DELETE' }),

  listMedia: () =>
    request<{ total: number; items: AdminMediaItem[] }>('/admin/media'),

  createMediaByUrl: (payload: Record<string, unknown>) =>
    request<AdminMediaItem>('/admin/media', {
      method: 'POST',
      body: JSON.stringify(payload),
    }),

  uploadMediaFile: async (formData: FormData): Promise<AdminMediaItem> => {
    const token = getToken();
    const res = await fetch(`${API_BASE}/admin/media/upload`, {
      method: 'POST',
      headers: {
        ...(token ? { Authorization: `Bearer ${token}` } : {}),
      },
      body: formData,
    });
    const json = await res.json().catch(() => ({}));
    if (!res.ok || json.success === false) {
      throw new Error(json.message || `Upload failed (${res.status})`);
    }
    return json.data as AdminMediaItem;
  },

  deleteMedia: (id: string) =>
    request<void>(`/admin/media/${id}`, { method: 'DELETE' }),

  listNotifications: () =>
    request<{ total: number; items: NotificationItem[] }>('/admin/notifications'),

  broadcastNotification: (payload: {
    targetUserId: string;
    type: 'system' | 'inquiry';
    title: string;
    message: string;
  }) =>
    request<{ sentCount: number; message: string }>(
      '/admin/notifications/broadcast',
      { method: 'POST', body: JSON.stringify(payload) },
    ),

  listOpportunities: () =>
    request<{ total: number; items: AdminOpportunity[] }>('/admin/opportunities'),

  createOpportunity: (payload: Record<string, unknown>) =>
    request<AdminOpportunity>('/admin/opportunities', {
      method: 'POST',
      body: JSON.stringify(payload),
    }),

  updateOpportunity: (id: string, payload: Record<string, unknown>) =>
    request<AdminOpportunity>(`/admin/opportunities/${id}`, {
      method: 'PATCH',
      body: JSON.stringify(payload),
    }),

  deleteOpportunity: (id: string) =>
    request<void>(`/admin/opportunities/${id}`, { method: 'DELETE' }),

  updateApplicantStatus: (
    opportunityId: string,
    userId: string,
    status: 'approved' | 'rejected',
  ) =>
    request<{ opportunityId: string; userId: string; status: string }>(
      `/admin/opportunities/${opportunityId}/applicants/${userId}`,
      { method: 'POST', body: JSON.stringify({ status }) },
    ),
};

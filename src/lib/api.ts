import type {
  AssistantMessage,
  GeneratedContentItem,
  LeadRecord,
  ScheduledPost,
  SubscriptionPlanId,
  UserProfile,
  WorkspaceData,
} from '../types/marketing';

// Session token is held strictly in JS memory (never written to localStorage/sessionStorage)
let memoryToken: string | null = null;

export function setAuthToken(token: string | null): void {
  memoryToken = token;
}

export function getAuthToken(): string | null {
  return memoryToken;
}

async function request<T>(path: string, options: RequestInit = {}): Promise<T> {
  const headers: Record<string, string> = {
    'Content-Type': 'application/json',
    ...((options.headers as Record<string, string>) ?? {}),
  };

  if (memoryToken) {
    headers.Authorization = `Bearer ${memoryToken}`;
  }

  const res = await fetch(path, {
    ...options,
    headers,
  });

  let payload: unknown = null;
  const contentType = res.headers.get('content-type') ?? '';
  if (contentType.includes('application/json')) {
    payload = await res.json();
  }

  if (!res.ok) {
    const errMsg =
      payload && typeof payload === 'object' && 'error' in payload && typeof (payload as { error: unknown }).error === 'string'
        ? (payload as { error: string }).error
        : `Erreur serveur (${res.status})`;
    throw new Error(errMsg);
  }

  return payload as T;
}

export interface AuthResponse {
  token: string;
  profile: UserProfile;
  workspace: WorkspaceData;
}

export const api = {
  register: (data: {
    email: string;
    password: string;
    fullName: string;
    companyName: string;
    sector: string;
    country: string;
    currency: string;
    language: string;
  }) => request<AuthResponse>('/api/auth/register', { method: 'POST', body: JSON.stringify(data) }),

  login: (email: string, password: string) =>
    request<AuthResponse>('/api/auth/login', {
      method: 'POST',
      body: JSON.stringify({ email, password }),
    }),

  updateProfile: (
    patch: Partial<
      Pick<
        UserProfile,
        'fullName' | 'companyName' | 'sector' | 'country' | 'currency' | 'language' | 'website' | 'brandVoice'
      >
    >
  ) => request<{ profile: UserProfile }>('/api/profile', { method: 'PATCH', body: JSON.stringify(patch) }),

  checkoutSubscription: (data: {
    planId: SubscriptionPlanId;
    billingCycle: 'monthly' | 'annual';
    cardLast4?: string;
    cardBrand?: string;
  }) =>
    request<{ profile: UserProfile }>('/api/subscription/checkout', {
      method: 'POST',
      body: JSON.stringify(data),
    }),

  cancelSubscription: () =>
    request<{ profile: UserProfile }>('/api/subscription/cancel', { method: 'POST' }),

  generateSocialPost: (data: {
    platform: 'Facebook' | 'Instagram' | 'TikTok';
    topic: string;
    audience: string;
    objective: string;
    tone: string;
    language: string;
  }) =>
    request<{ item: GeneratedContentItem; profile: UserProfile }>('/api/ai/social-post', {
      method: 'POST',
      body: JSON.stringify(data),
    }),

  generateAdCopy: (data: {
    platform: 'Meta Ads' | 'Google Ads' | 'TikTok Ads';
    productName: string;
    offer: string;
    audience: string;
    budget: string;
    tone: string;
    language: string;
  }) =>
    request<{ item: GeneratedContentItem; profile: UserProfile }>('/api/ai/ad-copy', {
      method: 'POST',
      body: JSON.stringify(data),
    }),

  generateProductDescription: (data: {
    productName: string;
    category: string;
    price: string;
    features: string;
    audience: string;
    tone: string;
    language: string;
  }) =>
    request<{ item: GeneratedContentItem; profile: UserProfile }>('/api/ai/product-description', {
      method: 'POST',
      body: JSON.stringify(data),
    }),

  generateStrategy: (data: {
    goal: string;
    monthlyBudget: string;
    targetMarket: string;
    competitors: string;
    language: string;
  }) =>
    request<{ item: GeneratedContentItem; profile: UserProfile }>('/api/ai/strategy', {
      method: 'POST',
      body: JSON.stringify(data),
    }),

  deleteContent: (id: string) => request<{ ok: boolean }>(`/api/contents/${id}`, { method: 'DELETE' }),

  sendAssistantMessage: (message: string) =>
    request<{ messages: AssistantMessage[]; profile: UserProfile }>('/api/ai/assistant', {
      method: 'POST',
      body: JSON.stringify({ message }),
    }),

  resetAssistant: () =>
    request<{ assistantMessages: AssistantMessage[] }>('/api/ai/assistant', { method: 'DELETE' }),

  createLead: (data: Omit<LeadRecord, 'id' | 'createdAt' | 'updatedAt'>) =>
    request<{ lead: LeadRecord }>('/api/leads', { method: 'POST', body: JSON.stringify(data) }),

  updateLead: (id: string, patch: Partial<LeadRecord>) =>
    request<{ lead: LeadRecord }>(`/api/leads/${id}`, { method: 'PATCH', body: JSON.stringify(patch) }),

  deleteLead: (id: string) => request<{ ok: boolean }>(`/api/leads/${id}`, { method: 'DELETE' }),

  createScheduledPost: (data: Omit<ScheduledPost, 'id' | 'createdAt'>) =>
    request<{ post: ScheduledPost }>('/api/schedule', { method: 'POST', body: JSON.stringify(data) }),

  updateScheduledPost: (id: string, patch: Partial<ScheduledPost>) =>
    request<{ post: ScheduledPost }>(`/api/schedule/${id}`, {
      method: 'PATCH',
      body: JSON.stringify(patch),
    }),

  deleteScheduledPost: (id: string) =>
    request<{ ok: boolean }>(`/api/schedule/${id}`, { method: 'DELETE' }),
};

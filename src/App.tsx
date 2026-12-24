import {
  Bot,
  CalendarClock,
  CreditCard,
  LayoutDashboard,
  LogOut,
  Settings,
  Sparkles,
  Users,
} from 'lucide-react';
import { useCallback, useState } from 'react';
import { AssistantView } from './components/AssistantView';
import { AuthScreen } from './components/AuthScreen';
import { BillingView } from './components/BillingView';
import { CrmView } from './components/CrmView';
import { DashboardView, type NavTab } from './components/DashboardView';
import { OfflineBanner, PWAInstallButton } from './components/PWAWidgets';
import { SchedulerView } from './components/SchedulerView';
import { SettingsView } from './components/SettingsView';
import { type StudioTab, StudioView } from './components/StudioView';
import { setAuthToken } from './lib/api';
import {
  type AssistantMessage,
  type GeneratedContentItem,
  getPlanById,
  type LeadRecord,
  type ScheduledPost,
  type UserProfile,
  type WorkspaceData,
} from './types/marketing';

interface ToastState {
  message: string;
  tone: 'success' | 'error';
}

export default function App() {
  const [profile, setProfile] = useState<UserProfile | null>(null);
  const [workspace, setWorkspace] = useState<WorkspaceData | null>(null);
  const [activeTab, setActiveTab] = useState<NavTab>('dashboard');
  const [studioPreset, setStudioPreset] = useState<StudioTab>('social_post');
  const [studioKey, setStudioKey] = useState(0);
  const [toast, setToast] = useState<ToastState | null>(null);

  const showToast = useCallback((message: string, tone: 'success' | 'error' = 'success') => {
    setToast({ message, tone });
    window.setTimeout(() => {
      setToast((prev) => (prev?.message === message ? null : prev));
    }, 3200);
  }, []);

  function handleAuthenticated(nextProfile: UserProfile, nextWorkspace: WorkspaceData) {
    setProfile(nextProfile);
    setWorkspace(nextWorkspace);
    setActiveTab('dashboard');
    showToast(`Bienvenue ${nextProfile.fullName}.`, 'success');
  }

  function handleLogout() {
    setAuthToken(null);
    setProfile(null);
    setWorkspace(null);
    setActiveTab('dashboard');
  }

  function handleNavigate(tab: NavTab, preset?: 'social_post' | 'ad_copy' | 'product_description' | 'strategy') {
    if (tab === 'studio' && preset) {
      setStudioPreset(preset);
      setStudioKey((k) => k + 1);
    }
    setActiveTab(tab);
    window.scrollTo({ top: 0, behavior: 'instant' as ScrollBehavior });
  }

  // Workspace state updaters
  function handleContentCreated(item: GeneratedContentItem, updatedProfile: UserProfile) {
    setProfile(updatedProfile);
    setWorkspace((ws) => (ws ? { ...ws, contents: [item, ...ws.contents] } : ws));
  }

  function handleContentDeleted(id: string) {
    setWorkspace((ws) => (ws ? { ...ws, contents: ws.contents.filter((c) => c.id !== id) } : ws));
  }

  function handleLeadCreated(lead: LeadRecord) {
    setWorkspace((ws) => (ws ? { ...ws, leads: [lead, ...ws.leads] } : ws));
  }

  function handleLeadUpdated(lead: LeadRecord) {
    setWorkspace((ws) =>
      ws ? { ...ws, leads: ws.leads.map((l) => (l.id === lead.id ? lead : l)) } : ws
    );
  }

  function handleLeadDeleted(id: string) {
    setWorkspace((ws) => (ws ? { ...ws, leads: ws.leads.filter((l) => l.id !== id) } : ws));
  }

  function handlePostCreated(post: ScheduledPost) {
    setWorkspace((ws) =>
      ws
        ? {
            ...ws,
            scheduledPosts: [...ws.scheduledPosts, post].sort(
              (a, b) => new Date(a.scheduledFor).getTime() - new Date(b.scheduledFor).getTime()
            ),
          }
        : ws
    );
  }

  function handlePostUpdated(post: ScheduledPost) {
    setWorkspace((ws) =>
      ws
        ? {
            ...ws,
            scheduledPosts: ws.scheduledPosts
              .map((p) => (p.id === post.id ? post : p))
              .sort((a, b) => new Date(a.scheduledFor).getTime() - new Date(b.scheduledFor).getTime()),
          }
        : ws
    );
  }

  function handlePostDeleted(id: string) {
    setWorkspace((ws) =>
      ws ? { ...ws, scheduledPosts: ws.scheduledPosts.filter((p) => p.id !== id) } : ws
    );
  }

  function handleAssistantAppended(newMessages: AssistantMessage[], updatedProfile: UserProfile) {
    setProfile(updatedProfile);
    setWorkspace((ws) =>
      ws ? { ...ws, assistantMessages: [...ws.assistantMessages, ...newMessages] } : ws
    );
  }

  function handleAssistantReset(messages: AssistantMessage[]) {
    setWorkspace((ws) => (ws ? { ...ws, assistantMessages: messages } : ws));
  }

  if (!profile || !workspace) {
    return (
      <>
        <AuthScreen onAuthenticated={handleAuthenticated} />
        <OfflineBanner />
      </>
    );
  }

  const plan = getPlanById(profile.subscription.planId);

  const navItems: Array<{ id: NavTab; label: string; shortLabel: string; icon: typeof LayoutDashboard }> = [
    { id: 'dashboard', label: 'Tableau de bord', shortLabel: 'Accueil', icon: LayoutDashboard },
    { id: 'studio', label: 'Studio IA', shortLabel: 'Studio', icon: Sparkles },
    { id: 'crm', label: 'Prospects & CRM', shortLabel: 'CRM', icon: Users },
    { id: 'scheduler', label: 'Planificateur', shortLabel: 'Agenda', icon: CalendarClock },
    { id: 'assistant', label: 'Assistant IA', shortLabel: 'Assistant', icon: Bot },
    { id: 'billing', label: 'Abonnements', shortLabel: 'Offres', icon: CreditCard },
    { id: 'settings', label: 'Paramètres', shortLabel: 'Réglages', icon: Settings },
  ];

  const mobileTabs = navItems.slice(0, 5);

  return (
    <div className="min-h-screen bg-[#F6F8FC] text-[#0B132B] flex flex-col lg:flex-row">
      {/* Desktop sidebar */}
      <aside className="hidden lg:flex lg:w-64 lg:flex-col lg:fixed lg:inset-y-0 bg-[#0B132B] text-white border-r border-[#142042]">
        <div className="flex h-16 items-center gap-2.5 px-5 border-b border-white/10">
          <img
            src="/icon.svg"
            alt="AI Marketing Pro"
            referrerPolicy="no-referrer"
            className="h-8 w-8 rounded-lg object-cover shrink-0"
          />
          <span className="font-display text-base font-bold tracking-tight whitespace-nowrap truncate">
            AI Marketing Pro
          </span>
        </div>

        <nav className="flex-1 overflow-y-auto px-3 py-4 space-y-1" aria-label="Navigation principale">
          {navItems.map((item) => {
            const Icon = item.icon;
            const active = activeTab === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => handleNavigate(item.id)}
                className={`w-full min-h-[44px] flex items-center gap-3 rounded-xl px-3.5 py-2.5 text-sm font-medium transition-colors whitespace-nowrap ${
                  active
                    ? 'bg-[#6D28D9] text-white'
                    : 'text-slate-300 hover:bg-white/10 hover:text-white'
                }`}
              >
                <Icon className="h-4.5 w-4.5 shrink-0" aria-hidden="true" />
                <span>{item.label}</span>
              </button>
            );
          })}
        </nav>

        <div className="p-4 border-t border-white/10 space-y-3">
          <div className="rounded-xl bg-white/5 p-3">
            <p className="text-xs font-semibold text-white truncate">{profile.companyName}</p>
            <p className="mt-0.5 text-[11px] text-violet-200 tabular-nums">
              Plan {plan.name} · {profile.subscription.aiCreditsUsed}/{plan.aiMonthlyQuota} IA
            </p>
          </div>
          <button
            type="button"
            onClick={handleLogout}
            className="w-full min-h-[40px] flex items-center justify-center gap-2 rounded-xl border border-white/15 px-3 text-xs font-medium text-slate-200 hover:bg-white/10 transition-colors"
          >
            <LogOut className="h-3.5 w-3.5" aria-hidden="true" />
            Déconnexion
          </button>
        </div>
      </aside>

      {/* Main area */}
      <div className="flex-1 flex flex-col lg:pl-64 min-w-0">
        {/* Compact mobile top bar */}
        <header className="sticky top-0 z-30 flex lg:hidden h-13 items-center justify-between gap-3 bg-[#0B132B] px-4 text-white pt-safe">
          <div className="flex items-center gap-2 min-w-0">
            <img
              src="/icon.svg"
              alt="AI Marketing Pro"
              referrerPolicy="no-referrer"
              className="h-7 w-7 rounded-md shrink-0"
            />
            <span className="font-display text-sm font-bold truncate">AI Marketing Pro</span>
          </div>
          <div className="flex items-center gap-1 shrink-0">
            <button
              type="button"
              onClick={() => handleNavigate('billing')}
              aria-label="Abonnements"
              className={`flex h-9 w-9 items-center justify-center rounded-lg ${
                activeTab === 'billing' ? 'bg-[#6D28D9] text-white' : 'text-slate-200 hover:bg-white/10'
              }`}
            >
              <CreditCard className="h-4.5 w-4.5" />
            </button>
            <button
              type="button"
              onClick={() => handleNavigate('settings')}
              aria-label="Paramètres"
              className={`flex h-9 w-9 items-center justify-center rounded-lg ${
                activeTab === 'settings' ? 'bg-[#6D28D9] text-white' : 'text-slate-200 hover:bg-white/10'
              }`}
            >
              <Settings className="h-4.5 w-4.5" />
            </button>
          </div>
        </header>

        {/* Desktop top bar */}
        <header className="hidden lg:flex sticky top-0 z-20 h-16 items-center justify-between gap-6 border-b border-slate-200 bg-white/95 backdrop-blur-sm px-8">
          <p className="text-sm font-medium text-slate-600 truncate">
            {navItems.find((i) => i.id === activeTab)?.label} ·{' '}
            <span className="text-[#0B132B] font-semibold">{profile.companyName}</span>
          </p>
          <div className="flex items-center gap-3 shrink-0">
            <PWAInstallButton variant="subtle" />
            <button
              type="button"
              onClick={() => handleNavigate('billing')}
              className="min-h-[38px] rounded-xl bg-[#0B132B] px-3.5 text-xs font-medium text-white hover:bg-[#142042] transition-colors whitespace-nowrap"
            >
              {plan.name} · {profile.subscription.aiCreditsUsed}/{plan.aiMonthlyQuota} IA
            </button>
          </div>
        </header>

        <main className="flex-1 mx-auto w-full max-w-6xl px-4 sm:px-6 lg:px-8 py-6 pb-24 lg:pb-10">
          {activeTab === 'dashboard' && (
            <DashboardView profile={profile} workspace={workspace} onNavigate={handleNavigate} />
          )}
          {activeTab === 'studio' && (
            <StudioView
              key={studioKey}
              profile={profile}
              contents={workspace.contents}
              initialTab={studioPreset}
              onContentCreated={handleContentCreated}
              onContentDeleted={handleContentDeleted}
              onScheduledCreated={handlePostCreated}
              onToast={showToast}
            />
          )}
          {activeTab === 'crm' && (
            <CrmView
              leads={workspace.leads}
              currency={profile.currency}
              onLeadCreated={handleLeadCreated}
              onLeadUpdated={handleLeadUpdated}
              onLeadDeleted={handleLeadDeleted}
              onToast={showToast}
            />
          )}
          {activeTab === 'scheduler' && (
            <SchedulerView
              posts={workspace.scheduledPosts}
              onPostCreated={handlePostCreated}
              onPostUpdated={handlePostUpdated}
              onPostDeleted={handlePostDeleted}
              onToast={showToast}
            />
          )}
          {activeTab === 'assistant' && (
            <AssistantView
              profile={profile}
              messages={workspace.assistantMessages}
              onMessagesAppended={handleAssistantAppended}
              onMessagesReset={handleAssistantReset}
              onToast={showToast}
            />
          )}
          {activeTab === 'billing' && (
            <BillingView
              profile={profile}
              onProfileUpdated={setProfile}
              onToast={showToast}
            />
          )}
          {activeTab === 'settings' && (
            <SettingsView
              profile={profile}
              onProfileUpdated={setProfile}
              onLogout={handleLogout}
              onToast={showToast}
            />
          )}
        </main>
      </div>

      {/* Mobile bottom tab bar (compact 60px + safe area) */}
      <nav
        className="fixed bottom-0 left-0 right-0 z-30 grid grid-cols-5 border-t border-slate-200 bg-white/95 backdrop-blur-md lg:hidden pb-safe"
        aria-label="Navigation mobile"
      >
        {mobileTabs.map((item) => {
          const Icon = item.icon;
          const active = activeTab === item.id;
          return (
            <button
              key={item.id}
              type="button"
              onClick={() => handleNavigate(item.id)}
              className={`flex min-h-[54px] flex-col items-center justify-center gap-0.5 text-[10px] font-medium transition-colors ${
                active ? 'text-[#6D28D9]' : 'text-slate-500'
              }`}
            >
              <Icon className="h-5 w-5" aria-hidden="true" />
              <span className="truncate max-w-full px-1">{item.shortLabel}</span>
            </button>
          );
        })}
      </nav>

      {/* Toast */}
      {toast && (
        <div
          role="status"
          className={`fixed top-16 right-4 z-50 max-w-xs rounded-xl px-4 py-3 text-xs font-medium text-white shadow-lg ${
            toast.tone === 'error' ? 'bg-red-700' : 'bg-[#0B132B] border border-violet-400/40'
          }`}
        >
          {toast.message}
        </div>
      )}

      <OfflineBanner />
    </div>
  );
}

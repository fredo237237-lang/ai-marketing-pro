import {
  ArrowUpRight,
  Bot,
  CalendarClock,
  FileText,
  Sparkles,
  Users,
} from 'lucide-react';
import {
  Bar,
  BarChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import {
  getPlanById,
  type LeadStatus,
  type UserProfile,
  type WorkspaceData,
} from '../types/marketing';

export type NavTab =
  | 'dashboard'
  | 'studio'
  | 'crm'
  | 'scheduler'
  | 'assistant'
  | 'billing'
  | 'settings';

interface DashboardViewProps {
  profile: UserProfile;
  workspace: WorkspaceData;
  onNavigate: (tab: NavTab, studioPreset?: 'social_post' | 'ad_copy' | 'product_description' | 'strategy') => void;
}

const LEAD_STATUS_LABELS: Record<LeadStatus, string> = {
  prospect: 'Prospects',
  contacte: 'Contactés',
  qualifie: 'Qualifiés',
  client: 'Clients',
  perdu: 'Perdus',
};

function formatCurrency(value: number, currency: string): string {
  try {
    return new Intl.NumberFormat('fr-FR', {
      style: 'currency',
      currency,
      maximumFractionDigits: 0,
    }).format(value);
  } catch {
    return `${value.toLocaleString('fr-FR')} ${currency}`;
  }
}

export function DashboardView({ profile, workspace, onNavigate }: DashboardViewProps) {
  const plan = getPlanById(profile.subscription.planId);
  const creditsUsed = profile.subscription.aiCreditsUsed;
  const creditsTotal = plan.aiMonthlyQuota;
  const creditsPercent = Math.min(100, Math.round((creditsUsed / Math.max(1, creditsTotal)) * 100));

  const totalLeads = workspace.leads.length;
  const clientsCount = workspace.leads.filter((l) => l.status === 'client').length;
  const conversionRate = totalLeads > 0 ? Math.round((clientsCount / totalLeads) * 100) : 0;
  const pipelineValue = workspace.leads
    .filter((l) => l.status !== 'perdu')
    .reduce((sum, l) => sum + (Number(l.estimatedValue) || 0), 0);

  const plannedPosts = workspace.scheduledPosts.filter((p) => p.status === 'planifie').length;
  const publishedPosts = workspace.scheduledPosts.filter((p) => p.status === 'publie').length;

  const contentBreakdown = [
    {
      label: 'Posts sociaux',
      count: workspace.contents.filter((c) => c.kind === 'social_post').length,
    },
    {
      label: 'Publicités',
      count: workspace.contents.filter((c) => c.kind === 'ad_copy').length,
    },
    {
      label: 'Fiches produits',
      count: workspace.contents.filter((c) => c.kind === 'product_description').length,
    },
    {
      label: 'Stratégies',
      count: workspace.contents.filter((c) => c.kind === 'strategy').length,
    },
  ];

  const leadBreakdown = (Object.keys(LEAD_STATUS_LABELS) as LeadStatus[]).map((key) => ({
    label: LEAD_STATUS_LABELS[key],
    count: workspace.leads.filter((l) => l.status === key).length,
  }));

  const platformBreakdown = (['Facebook', 'Instagram', 'TikTok'] as const).map((platform) => ({
    platform,
    count:
      workspace.contents.filter((c) => c.platform === platform).length +
      workspace.scheduledPosts.filter((p) => p.platform === platform).length,
  }));

  const trialDaysLeft = Math.max(
    0,
    Math.ceil((new Date(profile.subscription.trialEndsAt).getTime() - Date.now()) / (1000 * 60 * 60 * 24))
  );

  const hasAnyData =
    workspace.contents.length > 0 || workspace.leads.length > 0 || workspace.scheduledPosts.length > 0;

  return (
    <div className="space-y-6">
      {/* Header row */}
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <p className="text-xs text-slate-500">
            {profile.companyName} · {profile.sector} · Offre {plan.name}
            {profile.subscription.status === 'trial'
              ? ` · Essai (${trialDaysLeft} j restants)`
              : ''}
          </p>
          <h1 className="mt-1 font-display text-2xl sm:text-3xl font-bold tracking-tight text-[#0B132B]">
            Tableau de bord
          </h1>
        </div>
        <button
          type="button"
          onClick={() => onNavigate('studio', 'social_post')}
          className="inline-flex min-h-[44px] items-center justify-center gap-2 rounded-xl bg-[#6D28D9] px-4 py-2.5 text-sm font-medium text-white hover:bg-[#5B21B6] transition-colors whitespace-nowrap shrink-0"
        >
          <Sparkles className="h-4 w-4" aria-hidden="true" />
          Nouveau contenu IA
        </button>
      </div>

      {/* KPI row computed strictly from real data */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="rounded-2xl border border-slate-200 bg-white p-4 sm:p-5">
          <p className="text-xs font-medium text-slate-500">Contenus générés</p>
          <p className="mt-2 font-display text-2xl sm:text-3xl font-bold text-[#0B132B] tabular-nums">
            {workspace.contents.length}
          </p>
          <p className="mt-1 text-xs text-slate-500 tabular-nums">
            {creditsUsed}/{creditsTotal} crédits IA utilisés
          </p>
        </div>

        <div className="rounded-2xl border border-slate-200 bg-white p-4 sm:p-5">
          <p className="text-xs font-medium text-slate-500">Prospects & clients</p>
          <p className="mt-2 font-display text-2xl sm:text-3xl font-bold text-[#0B132B] tabular-nums">
            {totalLeads}
          </p>
          <p className="mt-1 text-xs text-slate-500 tabular-nums">
            {clientsCount} clients · Taux {conversionRate} %
          </p>
        </div>

        <div className="rounded-2xl border border-slate-200 bg-white p-4 sm:p-5">
          <p className="text-xs font-medium text-slate-500">Valeur pipeline</p>
          <p className="mt-2 font-display text-2xl sm:text-3xl font-bold text-[#0B132B] tabular-nums truncate">
            {formatCurrency(pipelineValue, profile.currency)}
          </p>
          <p className="mt-1 text-xs text-slate-500">Hors opportunités perdues</p>
        </div>

        <div className="rounded-2xl border border-slate-200 bg-white p-4 sm:p-5">
          <p className="text-xs font-medium text-slate-500">Publications</p>
          <p className="mt-2 font-display text-2xl sm:text-3xl font-bold text-[#0B132B] tabular-nums">
            {plannedPosts + publishedPosts}
          </p>
          <p className="mt-1 text-xs text-slate-500 tabular-nums">
            {plannedPosts} planifiées · {publishedPosts} publiées
          </p>
        </div>
      </div>

      {/* Quota bar */}
      <div className="rounded-2xl border border-slate-200 bg-white p-5">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
          <div>
            <h2 className="font-display text-sm font-semibold text-[#0B132B]">
              Consommation mensuelle IA ({plan.name})
            </h2>
            <p className="text-xs text-slate-500 mt-0.5 tabular-nums">
              {creditsUsed} générations utilisées sur {creditsTotal} ce mois-ci ({creditsPercent} %)
            </p>
          </div>
          <button
            type="button"
            onClick={() => onNavigate('billing')}
            className="inline-flex items-center gap-1 text-xs font-semibold text-[#6D28D9] hover:text-[#5B21B6] whitespace-nowrap shrink-0"
          >
            Gérer l’abonnement
            <ArrowUpRight className="h-3.5 w-3.5" aria-hidden="true" />
          </button>
        </div>
        <div className="mt-3 h-2 w-full overflow-hidden rounded-full bg-slate-100">
          <div
            className="h-full rounded-full bg-[#6D28D9] transition-transform duration-200 origin-left"
            style={{ width: `${creditsPercent}%` }}
          />
        </div>
      </div>

      {/* Charts grid */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <div className="rounded-2xl border border-slate-200 bg-white p-5">
          <h2 className="font-display text-base font-bold text-[#0B132B]">
            Contenus produits par type
          </h2>
          <p className="text-xs text-slate-500 mt-0.5">
            Répartition réelle de vos générations enregistrées
          </p>
          <div className="mt-5 h-56 w-full">
            {workspace.contents.length === 0 ? (
              <div className="flex h-full flex-col items-center justify-center rounded-xl bg-slate-50 px-4 text-center">
                <FileText className="h-7 w-7 text-slate-400" aria-hidden="true" />
                <p className="mt-2 text-sm font-medium text-slate-700">
                  Aucun contenu généré pour l’instant
                </p>
                <p className="mt-1 text-xs text-slate-500">
                  Lancez votre première publication, publicité ou fiche produit dans le Studio IA.
                </p>
                <button
                  type="button"
                  onClick={() => onNavigate('studio', 'social_post')}
                  className="mt-3 text-xs font-semibold text-[#6D28D9] hover:underline"
                >
                  Ouvrir le Studio IA
                </button>
              </div>
            ) : (
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={contentBreakdown} margin={{ top: 8, right: 8, left: -20, bottom: 0 }}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#E2E8F0" vertical={false} />
                  <XAxis dataKey="label" tick={{ fontSize: 11, fill: '#475569' }} axisLine={false} tickLine={false} />
                  <YAxis allowDecimals={false} tick={{ fontSize: 11, fill: '#475569' }} axisLine={false} tickLine={false} />
                  <Tooltip
                    contentStyle={{
                      backgroundColor: '#0B132B',
                      border: 'none',
                      borderRadius: '10px',
                      color: '#FFFFFF',
                      fontSize: '12px',
                    }}
                  />
                  <Bar dataKey="count" name="Contenus" fill="#6D28D9" radius={[8, 8, 0, 0]} />
                </BarChart>
              </ResponsiveContainer>
            )}
          </div>
        </div>

        <div className="rounded-2xl border border-slate-200 bg-white p-5">
          <h2 className="font-display text-base font-bold text-[#0B132B]">
            Entonnoir prospects & clients
          </h2>
          <p className="text-xs text-slate-500 mt-0.5">
            Progression réelle de votre base commerciale
          </p>
          <div className="mt-5 h-56 w-full">
            {workspace.leads.length === 0 ? (
              <div className="flex h-full flex-col items-center justify-center rounded-xl bg-slate-50 px-4 text-center">
                <Users className="h-7 w-7 text-slate-400" aria-hidden="true" />
                <p className="mt-2 text-sm font-medium text-slate-700">
                  Votre pipeline est encore vide
                </p>
                <p className="mt-1 text-xs text-slate-500">
                  Ajoutez vos prospects et clients pour suivre leur conversion et leur valeur.
                </p>
                <button
                  type="button"
                  onClick={() => onNavigate('crm')}
                  className="mt-3 text-xs font-semibold text-[#6D28D9] hover:underline"
                >
                  Ajouter un prospect
                </button>
              </div>
            ) : (
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={leadBreakdown} margin={{ top: 8, right: 8, left: -20, bottom: 0 }}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#E2E8F0" vertical={false} />
                  <XAxis dataKey="label" tick={{ fontSize: 11, fill: '#475569' }} axisLine={false} tickLine={false} />
                  <YAxis allowDecimals={false} tick={{ fontSize: 11, fill: '#475569' }} axisLine={false} tickLine={false} />
                  <Tooltip
                    contentStyle={{
                      backgroundColor: '#0B132B',
                      border: 'none',
                      borderRadius: '10px',
                      color: '#FFFFFF',
                      fontSize: '12px',
                    }}
                  />
                  <Bar dataKey="count" name="Contacts" fill="#0B132B" radius={[8, 8, 0, 0]} />
                </BarChart>
              </ResponsiveContainer>
            )}
          </div>
        </div>
      </div>

      {/* Quick access + platform summary */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        <div className="lg:col-span-7 rounded-2xl border border-slate-200 bg-white p-5">
          <h2 className="font-display text-base font-bold text-[#0B132B]">
            Actions rapides
          </h2>
          <div className="mt-4 divide-y divide-slate-100">
            {[
              {
                icon: Sparkles,
                title: 'Créer un post Facebook, Instagram ou TikTok',
                desc: 'Texte, hashtags, CTA et créneau conseillé générés par l’IA.',
                action: () => onNavigate('studio', 'social_post'),
              },
              {
                icon: FileText,
                title: 'Rédiger une publicité ou une fiche produit',
                desc: 'Annonces Meta/Google/TikTok Ads et descriptions SEO.',
                action: () => onNavigate('studio', 'ad_copy'),
              },
              {
                icon: CalendarClock,
                title: 'Planifier une publication',
                desc: 'Organisez votre calendrier éditorial de la semaine.',
                action: () => onNavigate('scheduler'),
              },
              {
                icon: Bot,
                title: 'Consulter l’assistant IA marketing',
                desc: 'Obtenez des recommandations personnalisées pour votre marché.',
                action: () => onNavigate('assistant'),
              },
            ].map((item) => {
              const Icon = item.icon;
              return (
                <button
                  key={item.title}
                  type="button"
                  onClick={item.action}
                  className="w-full py-3.5 flex items-center gap-4 text-left hover:bg-slate-50/80 transition-colors rounded-xl px-2 -mx-2"
                >
                  <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-[#0B132B] text-white">
                    <Icon className="h-5 w-5" aria-hidden="true" />
                  </span>
                  <div className="min-w-0 flex-1">
                    <p className="text-sm font-semibold text-[#0B132B]">{item.title}</p>
                    <p className="text-xs text-slate-500 truncate">{item.desc}</p>
                  </div>
                  <ArrowUpRight className="h-4 w-4 shrink-0 text-slate-400" aria-hidden="true" />
                </button>
              );
            })}
          </div>
        </div>

        <div className="lg:col-span-5 rounded-2xl border border-slate-200 bg-white p-5">
          <h2 className="font-display text-base font-bold text-[#0B132B]">
            Activité par réseau social
          </h2>
          <p className="text-xs text-slate-500 mt-0.5">
            Cumul contenus générés et publications planifiées
          </p>
          <div className="mt-5 space-y-4">
            {platformBreakdown.map((row) => {
              const maxCount = Math.max(1, ...platformBreakdown.map((p) => p.count));
              const pct = hasAnyData ? Math.round((row.count / maxCount) * 100) : 0;
              return (
                <div key={row.platform}>
                  <div className="flex items-center justify-between text-sm">
                    <span className="font-medium text-[#0B132B]">{row.platform}</span>
                    <span className="text-xs text-slate-500 tabular-nums">{row.count} élément(s)</span>
                  </div>
                  <div className="mt-1.5 h-2 rounded-full bg-slate-100 overflow-hidden">
                    <div
                      className="h-full rounded-full bg-[#7C3AED]"
                      style={{ width: `${pct}%` }}
                    />
                  </div>
                </div>
              );
            })}
          </div>

          <div className="mt-6 pt-4 border-t border-slate-100">
            <h3 className="text-xs font-semibold text-slate-500">Prochaines publications</h3>
            {workspace.scheduledPosts.filter((p) => p.status === 'planifie').length === 0 ? (
              <p className="mt-2 text-xs text-slate-500">Aucune publication planifiée pour le moment.</p>
            ) : (
              <ul className="mt-2 space-y-2">
                {workspace.scheduledPosts
                  .filter((p) => p.status === 'planifie')
                  .slice(0, 3)
                  .map((p) => (
                    <li key={p.id} className="flex items-center justify-between gap-2 text-xs">
                      <span className="truncate font-medium text-[#0B132B]">{p.title}</span>
                      <span className="shrink-0 text-slate-500 tabular-nums">
                        {p.platform} ·{' '}
                        {new Date(p.scheduledFor).toLocaleDateString('fr-FR', {
                          day: '2-digit',
                          month: 'short',
                        })}
                      </span>
                    </li>
                  ))}
              </ul>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}

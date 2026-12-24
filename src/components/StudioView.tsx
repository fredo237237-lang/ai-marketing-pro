import {
  CalendarPlus,
  Check,
  Copy,
  History,
  Loader2,
  Megaphone,
  Package,
  Share2,
  Target,
  Trash2,
} from 'lucide-react';
import { type FormEvent, useState } from 'react';
import { api } from '../lib/api';
import type {
  ContentKind,
  GeneratedContentItem,
  ScheduledPost,
  SocialPlatform,
  UserProfile,
} from '../types/marketing';

export type StudioTab = ContentKind | 'history';

interface StudioViewProps {
  profile: UserProfile;
  contents: GeneratedContentItem[];
  initialTab?: StudioTab;
  onContentCreated: (item: GeneratedContentItem, updatedProfile: UserProfile) => void;
  onContentDeleted: (id: string) => void;
  onScheduledCreated: (post: ScheduledPost) => void;
  onToast: (message: string, tone?: 'success' | 'error') => void;
}

const TONES = ['Professionnel', 'Persuasif', 'Amical et humain', 'Dynamique et viral', 'Premium / Luxe', 'Pédagogique'];
const LANGUAGES = ['Français', 'English', 'Español', 'Deutsch', 'Português'];

export function StudioView({
  profile,
  contents,
  initialTab = 'social_post',
  onContentCreated,
  onContentDeleted,
  onScheduledCreated,
  onToast,
}: StudioViewProps) {
  const [tab, setTab] = useState<StudioTab>(initialTab);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [activeResult, setActiveResult] = useState<GeneratedContentItem | null>(null);
  const [copiedId, setCopiedId] = useState<string | null>(null);
  const [historyFilter, setHistoryFilter] = useState<'all' | ContentKind>('all');

  // Social post state
  const [socialPlatform, setSocialPlatform] = useState<SocialPlatform>('Instagram');
  const [socialTopic, setSocialTopic] = useState('');
  const [socialAudience, setSocialAudience] = useState('');
  const [socialObjective, setSocialObjective] = useState('Augmenter les ventes et demandes de devis');
  const [socialTone, setSocialTone] = useState('Persuasif');
  const [socialLang, setSocialLang] = useState(profile.language || 'Français');

  // Ad copy state
  const [adPlatform, setAdPlatform] = useState<'Meta Ads' | 'Google Ads' | 'TikTok Ads'>('Meta Ads');
  const [adProduct, setAdProduct] = useState('');
  const [adOffer, setAdOffer] = useState('');
  const [adAudience, setAdAudience] = useState('');
  const [adBudget, setAdBudget] = useState('300 €/mois');
  const [adTone, setAdTone] = useState('Persuasif');
  const [adLang, setAdLang] = useState(profile.language || 'Français');

  // Product description state
  const [prodName, setProdName] = useState('');
  const [prodCategory, setProdCategory] = useState('');
  const [prodPrice, setProdPrice] = useState('');
  const [prodFeatures, setProdFeatures] = useState('');
  const [prodAudience, setProdAudience] = useState('');
  const [prodTone, setProdTone] = useState('Professionnel');
  const [prodLang, setProdLang] = useState(profile.language || 'Français');

  // Strategy state
  const [stratGoal, setStratGoal] = useState('');
  const [stratBudget, setStratBudget] = useState('500 €/mois');
  const [stratMarket, setStratMarket] = useState(profile.country || 'France');
  const [stratCompetitors, setStratCompetitors] = useState('');
  const [stratLang, setStratLang] = useState(profile.language || 'Français');

  // Quick schedule modal
  const [scheduleDraft, setScheduleDraft] = useState<GeneratedContentItem | null>(null);
  const [scheduleDate, setScheduleDate] = useState(() => {
    const d = new Date(Date.now() + 24 * 60 * 60 * 1000);
    return d.toISOString().slice(0, 16);
  });
  const [schedulePlatform, setSchedulePlatform] = useState<SocialPlatform>('Instagram');
  const [savingSchedule, setSavingSchedule] = useState(false);

  async function handleCopy(text: string, id: string) {
    try {
      await navigator.clipboard.writeText(text);
      setCopiedId(id);
      onToast('Texte copié dans le presse-papiers.', 'success');
      setTimeout(() => setCopiedId(null), 1800);
    } catch {
      onToast('Copie impossible sur ce navigateur.', 'error');
    }
  }

  async function handleSubmitSocial(e: FormEvent) {
    e.preventDefault();
    setError(null);
    setLoading(true);
    try {
      const res = await api.generateSocialPost({
        platform: socialPlatform,
        topic: socialTopic,
        audience: socialAudience,
        objective: socialObjective,
        tone: socialTone,
        language: socialLang,
      });
      setActiveResult(res.item);
      onContentCreated(res.item, res.profile);
      onToast(`Publication ${socialPlatform} générée.`, 'success');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Erreur lors de la génération.');
    } finally {
      setLoading(false);
    }
  }

  async function handleSubmitAd(e: FormEvent) {
    e.preventDefault();
    setError(null);
    setLoading(true);
    try {
      const res = await api.generateAdCopy({
        platform: adPlatform,
        productName: adProduct,
        offer: adOffer,
        audience: adAudience,
        budget: adBudget,
        tone: adTone,
        language: adLang,
      });
      setActiveResult(res.item);
      onContentCreated(res.item, res.profile);
      onToast(`Publicité ${adPlatform} générée.`, 'success');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Erreur lors de la génération.');
    } finally {
      setLoading(false);
    }
  }

  async function handleSubmitProduct(e: FormEvent) {
    e.preventDefault();
    setError(null);
    setLoading(true);
    try {
      const res = await api.generateProductDescription({
        productName: prodName,
        category: prodCategory,
        price: prodPrice,
        features: prodFeatures,
        audience: prodAudience,
        tone: prodTone,
        language: prodLang,
      });
      setActiveResult(res.item);
      onContentCreated(res.item, res.profile);
      onToast('Fiche produit générée.', 'success');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Erreur lors de la génération.');
    } finally {
      setLoading(false);
    }
  }

  async function handleSubmitStrategy(e: FormEvent) {
    e.preventDefault();
    setError(null);
    setLoading(true);
    try {
      const res = await api.generateStrategy({
        goal: stratGoal,
        monthlyBudget: stratBudget,
        targetMarket: stratMarket,
        competitors: stratCompetitors,
        language: stratLang,
      });
      setActiveResult(res.item);
      onContentCreated(res.item, res.profile);
      onToast('Stratégie marketing 30 jours générée.', 'success');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Erreur lors de la génération.');
    } finally {
      setLoading(false);
    }
  }

  async function handleDeleteItem(id: string) {
    try {
      await api.deleteContent(id);
      onContentDeleted(id);
      if (activeResult?.id === id) setActiveResult(null);
      onToast('Contenu supprimé.', 'success');
    } catch (err) {
      onToast(err instanceof Error ? err.message : 'Suppression impossible.', 'error');
    }
  }

  async function handleConfirmSchedule() {
    if (!scheduleDraft) return;
    setSavingSchedule(true);
    try {
      const res = await api.createScheduledPost({
        title: scheduleDraft.title.slice(0, 140),
        platform: schedulePlatform,
        content: [scheduleDraft.body, scheduleDraft.callToAction].filter(Boolean).join('\n\n'),
        hashtags: scheduleDraft.hashtags ?? [],
        scheduledFor: new Date(scheduleDate).toISOString(),
        status: 'planifie',
        sourceContentId: scheduleDraft.id,
      });
      onScheduledCreated(res.post);
      setScheduleDraft(null);
      onToast('Publication ajoutée au planificateur.', 'success');
    } catch (err) {
      onToast(err instanceof Error ? err.message : 'Erreur de planification.', 'error');
    } finally {
      setSavingSchedule(false);
    }
  }

  const tabs: Array<{ id: StudioTab; label: string; icon: typeof Share2 }> = [
    { id: 'social_post', label: 'Posts sociaux', icon: Share2 },
    { id: 'ad_copy', label: 'Publicités', icon: Megaphone },
    { id: 'product_description', label: 'Fiches produits', icon: Package },
    { id: 'strategy', label: 'Stratégies', icon: Target },
    { id: 'history', label: `Historique (${contents.length})`, icon: History },
  ];

  const filteredHistory = contents.filter((c) => historyFilter === 'all' || c.kind === historyFilter);

  function renderResultCard(item: GeneratedContentItem) {
    const data = (item.structuredData ?? {}) as Record<string, unknown>;
    const copyFull = [
      item.title,
      item.body,
      item.callToAction ? `\n${item.callToAction}` : '',
      item.hashtags && item.hashtags.length > 0 ? `\n${item.hashtags.join(' ')}` : '',
    ]
      .filter(Boolean)
      .join('\n\n');

    return (
      <div className="rounded-2xl border border-slate-200 bg-white p-5 sm:p-6">
        <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-3 pb-4 border-b border-slate-100">
          <div className="min-w-0">
            <p className="text-xs text-slate-500">
              {item.platform ?? item.kind} · {item.tone} · {item.language}
            </p>
            <h3 className="mt-1 font-display text-lg font-bold text-[#0B132B]">{item.title}</h3>
          </div>
          <div className="flex items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={() => handleCopy(copyFull, item.id)}
              className="inline-flex min-h-[40px] items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs font-medium text-[#0B132B] hover:bg-slate-50 whitespace-nowrap"
            >
              {copiedId === item.id ? (
                <Check className="h-3.5 w-3.5 text-[#6D28D9]" aria-hidden="true" />
              ) : (
                <Copy className="h-3.5 w-3.5" aria-hidden="true" />
              )}
              {copiedId === item.id ? 'Copié' : 'Copier'}
            </button>
            {item.kind !== 'strategy' && (
              <button
                type="button"
                onClick={() => {
                  setScheduleDraft(item);
                  if (
                    item.platform === 'Facebook' ||
                    item.platform === 'Instagram' ||
                    item.platform === 'TikTok'
                  ) {
                    setSchedulePlatform(item.platform);
                  }
                }}
                className="inline-flex min-h-[40px] items-center gap-1.5 rounded-xl bg-[#0B132B] px-3 py-2 text-xs font-medium text-white hover:bg-[#142042] whitespace-nowrap"
              >
                <CalendarPlus className="h-3.5 w-3.5" aria-hidden="true" />
                Planifier
              </button>
            )}
          </div>
        </div>

        <div className="mt-4 space-y-4 text-sm text-slate-700 leading-relaxed whitespace-pre-wrap">
          {typeof data.shortPitch === 'string' && (
            <p className="font-medium text-[#0B132B]">{data.shortPitch}</p>
          )}
          <p>{item.body}</p>

          {item.callToAction && (
            <div className="rounded-xl bg-slate-50 p-3.5">
              <p className="text-xs font-semibold text-slate-500">Appel à l’action</p>
              <p className="mt-1 font-medium text-[#0B132B]">{item.callToAction}</p>
            </div>
          )}

          {item.kind === 'social_post' && (
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              {typeof data.visualIdea === 'string' && (
                <div className="rounded-xl bg-slate-50 p-3.5">
                  <p className="text-xs font-semibold text-slate-500">Idée de visuel / vidéo</p>
                  <p className="mt-1 text-xs text-slate-700">{data.visualIdea}</p>
                </div>
              )}
              {typeof data.bestTimeToPost === 'string' && (
                <div className="rounded-xl bg-slate-50 p-3.5">
                  <p className="text-xs font-semibold text-slate-500">Meilleur créneau</p>
                  <p className="mt-1 text-xs text-slate-700">{data.bestTimeToPost}</p>
                </div>
              )}
            </div>
          )}

          {item.kind === 'ad_copy' && (
            <div className="space-y-3">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                {typeof data.headline === 'string' && (
                  <div className="rounded-xl bg-slate-50 p-3.5">
                    <p className="text-xs font-semibold text-slate-500">Titre d’annonce</p>
                    <p className="mt-1 text-xs font-medium text-[#0B132B]">{data.headline}</p>
                  </div>
                )}
                {typeof data.angle === 'string' && (
                  <div className="rounded-xl bg-slate-50 p-3.5">
                    <p className="text-xs font-semibold text-slate-500">Angle marketing</p>
                    <p className="mt-1 text-xs text-slate-700">{data.angle}</p>
                  </div>
                )}
              </div>
              {typeof data.creativeBrief === 'string' && (
                <div className="rounded-xl bg-slate-50 p-3.5">
                  <p className="text-xs font-semibold text-slate-500">Brief créatif</p>
                  <p className="mt-1 text-xs text-slate-700">{data.creativeBrief}</p>
                </div>
              )}
              {typeof data.budgetTip === 'string' && (
                <div className="rounded-xl bg-slate-50 p-3.5">
                  <p className="text-xs font-semibold text-slate-500">Conseil budget</p>
                  <p className="mt-1 text-xs text-slate-700">{data.budgetTip}</p>
                </div>
              )}
              {Array.isArray(data.audienceSuggestions) && (
                <div>
                  <p className="text-xs font-semibold text-slate-500">Audiences recommandées</p>
                  <p className="mt-1 text-xs text-slate-700">
                    {(data.audienceSuggestions as string[]).join(' · ')}
                  </p>
                </div>
              )}
            </div>
          )}

          {item.kind === 'product_description' && (
            <div className="space-y-3">
              {Array.isArray(data.keyBenefits) && (
                <div>
                  <p className="text-xs font-semibold text-slate-500 mb-1.5">Bénéfices clés</p>
                  <ul className="space-y-1 text-xs text-slate-700 list-disc pl-5">
                    {(data.keyBenefits as string[]).map((b) => (
                      <li key={b}>{b}</li>
                    ))}
                  </ul>
                </div>
              )}
              {Array.isArray(data.faq) && data.faq.length > 0 && (
                <div>
                  <p className="text-xs font-semibold text-slate-500 mb-1.5">FAQ client</p>
                  <div className="space-y-2">
                    {(data.faq as Array<{ question: string; answer: string }>).map((entry) => (
                      <div key={entry.question} className="rounded-xl bg-slate-50 p-3">
                        <p className="text-xs font-semibold text-[#0B132B]">{entry.question}</p>
                        <p className="mt-1 text-xs text-slate-600">{entry.answer}</p>
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </div>
          )}

          {item.kind === 'strategy' && (
            <div className="space-y-4">
              {typeof data.positioning === 'string' && (
                <div className="rounded-xl bg-slate-50 p-3.5">
                  <p className="text-xs font-semibold text-slate-500">Positionnement</p>
                  <p className="mt-1 text-xs text-slate-700">{data.positioning}</p>
                </div>
              )}
              {Array.isArray(data.acquisitionChannels) && (
                <div>
                  <p className="text-xs font-semibold text-slate-500 mb-2">Canaux prioritaires</p>
                  <div className="divide-y divide-slate-100 rounded-xl border border-slate-200">
                    {(data.acquisitionChannels as Array<{ channel: string; priority: string; tactic: string }>).map((ch) => (
                      <div key={ch.channel} className="p-3 text-xs">
                        <p className="font-semibold text-[#0B132B]">
                          {ch.channel} · Priorité {ch.priority}
                        </p>
                        <p className="mt-0.5 text-slate-600">{ch.tactic}</p>
                      </div>
                    ))}
                  </div>
                </div>
              )}
              {Array.isArray(data.actionPlan30Days) && (
                <div>
                  <p className="text-xs font-semibold text-slate-500 mb-2">Plan d’action 30 jours</p>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    {(data.actionPlan30Days as Array<{ week: string; actions: string[] }>).map((w) => (
                      <div key={w.week} className="rounded-xl bg-slate-50 p-3.5 text-xs">
                        <p className="font-semibold text-[#0B132B]">{w.week}</p>
                        <ul className="mt-1.5 space-y-1 list-disc pl-4 text-slate-700">
                          {w.actions.map((a) => (
                            <li key={a}>{a}</li>
                          ))}
                        </ul>
                      </div>
                    ))}
                  </div>
                </div>
              )}
              {Array.isArray(data.kpis) && (
                <div>
                  <p className="text-xs font-semibold text-slate-500">Indicateurs à suivre</p>
                  <p className="mt-1 text-xs text-slate-700">{(data.kpis as string[]).join(' · ')}</p>
                </div>
              )}
            </div>
          )}

          {item.hashtags && item.hashtags.length > 0 && (
            <div className="pt-3 border-t border-slate-100 text-xs text-[#6D28D9] font-medium">
              {item.hashtags.join('  ')}
            </div>
          )}
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div>
        <h1 className="font-display text-2xl sm:text-3xl font-bold tracking-tight text-[#0B132B]">
          Studio de création IA
        </h1>
        <p className="mt-1 text-sm text-slate-600">
          Générez des contenus prêts à publier et directement adaptés à {profile.companyName}.
        </p>
      </div>

      {/* Horizontal scrollable tab strip on mobile */}
      <div className="flex items-center gap-1 overflow-x-auto rounded-xl bg-slate-100 p-1">
        {tabs.map((t) => {
          const Icon = t.icon;
          const active = tab === t.id;
          return (
            <button
              key={t.id}
              type="button"
              onClick={() => {
                setTab(t.id);
                setError(null);
              }}
              className={`inline-flex min-h-[40px] items-center gap-1.5 rounded-lg px-3.5 py-2 text-xs sm:text-sm font-medium transition-colors whitespace-nowrap shrink-0 ${
                active ? 'bg-[#0B132B] text-white' : 'text-slate-600 hover:text-[#0B132B]'
              }`}
            >
              <Icon className="h-4 w-4" aria-hidden="true" />
              {t.label}
            </button>
          );
        })}
      </div>

      {error && (
        <div role="alert" className="rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-800">
          {error}
        </div>
      )}

      {tab === 'history' ? (
        <div className="space-y-4">
          <div className="flex items-center gap-2 overflow-x-auto">
            {(
              [
                ['all', 'Tous'],
                ['social_post', 'Posts'],
                ['ad_copy', 'Publicités'],
                ['product_description', 'Produits'],
                ['strategy', 'Stratégies'],
              ] as const
            ).map(([val, label]) => (
              <button
                key={val}
                type="button"
                onClick={() => setHistoryFilter(val)}
                className={`min-h-[36px] rounded-lg px-3 py-1.5 text-xs font-medium whitespace-nowrap shrink-0 border transition-colors ${
                  historyFilter === val
                    ? 'border-[#0B132B] bg-[#0B132B] text-white'
                    : 'border-slate-200 bg-white text-slate-600 hover:text-[#0B132B]'
                }`}
              >
                {label}
              </button>
            ))}
          </div>

          {filteredHistory.length === 0 ? (
            <div className="rounded-2xl border border-slate-200 bg-white p-10 text-center">
              <History className="mx-auto h-8 w-8 text-slate-400" aria-hidden="true" />
              <p className="mt-3 text-sm font-semibold text-[#0B132B]">
                Aucun contenu enregistré dans cette catégorie
              </p>
              <p className="mt-1 text-xs text-slate-500">
                Utilisez l’un des générateurs ci-dessus pour alimenter votre bibliothèque.
              </p>
            </div>
          ) : (
            <div className="space-y-4">
              {filteredHistory.map((item) => (
                <div key={item.id} className="space-y-2">
                  {renderResultCard(item)}
                  <div className="flex items-center justify-between px-1 text-xs text-slate-500">
                    <span>
                      Créé le{' '}
                      {new Date(item.createdAt).toLocaleDateString('fr-FR', {
                        day: '2-digit',
                        month: 'short',
                        year: 'numeric',
                      })}
                    </span>
                    <button
                      type="button"
                      onClick={() => handleDeleteItem(item.id)}
                      className="inline-flex items-center gap-1 text-red-600 hover:underline"
                    >
                      <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                      Supprimer
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      ) : (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          {/* Form */}
          <div className="lg:col-span-5 rounded-2xl border border-slate-200 bg-white p-5">
            {tab === 'social_post' && (
              <form onSubmit={handleSubmitSocial} className="space-y-4">
                <div>
                  <label className="block text-xs font-medium text-slate-700 mb-1.5">Réseau social</label>
                  <div className="grid grid-cols-3 gap-1.5">
                    {(['Facebook', 'Instagram', 'TikTok'] as const).map((p) => (
                      <button
                        key={p}
                        type="button"
                        onClick={() => setSocialPlatform(p)}
                        className={`min-h-[40px] rounded-lg border text-xs font-medium transition-colors ${
                          socialPlatform === p
                            ? 'border-[#6D28D9] bg-[#6D28D9] text-white'
                            : 'border-slate-200 bg-white text-slate-700 hover:bg-slate-50'
                        }`}
                      >
                        {p}
                      </button>
                    ))}
                  </div>
                </div>
                <div>
                  <label htmlFor="socialTopic" className="block text-xs font-medium text-slate-700 mb-1.5">
                    Sujet, produit ou promotion
                  </label>
                  <textarea
                    id="socialTopic"
                    required
                    rows={3}
                    value={socialTopic}
                    onChange={(e) => setSocialTopic(e.target.value)}
                    placeholder="Ex. Lancement de notre nouvelle collection d’automne avec -20 % cette semaine"
                    className="w-full rounded-xl border border-slate-200 p-3 text-sm focus:border-[#6D28D9] focus:outline-none"
                  />
                </div>
                <div>
                  <label htmlFor="socialAudience" className="block text-xs font-medium text-slate-700 mb-1.5">
                    Audience cible
                  </label>
                  <input
                    id="socialAudience"
                    type="text"
                    required
                    value={socialAudience}
                    onChange={(e) => setSocialAudience(e.target.value)}
                    placeholder="Ex. Femmes actives 25-45 ans urbaines"
                    className="w-full min-h-[44px] rounded-xl border border-slate-200 px-3 text-sm focus:border-[#6D28D9] focus:outline-none"
                  />
                </div>
                <div>
                  <label htmlFor="socialObjective" className="block text-xs font-medium text-slate-700 mb-1.5">
                    Objectif
                  </label>
                  <input
                    id="socialObjective"
                    type="text"
                    required
                    value={socialObjective}
                    onChange={(e) => setSocialObjective(e.target.value)}
                    className="w-full min-h-[44px] rounded-xl border border-slate-200 px-3 text-sm focus:border-[#6D28D9] focus:outline-none"
                  />
                </div>
                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label htmlFor="socialTone" className="block text-xs font-medium text-slate-700 mb-1.5">Ton</label>
                    <select
                      id="socialTone"
                      value={socialTone}
                      onChange={(e) => setSocialTone(e.target.value)}
                      className="w-full min-h-[44px] rounded-xl border border-slate-200 px-2.5 text-sm bg-white"
                    >
                      {TONES.map((t) => <option key={t} value={t}>{t}</option>)}
                    </select>
                  </div>
                  <div>
                    <label htmlFor="socialLang" className="block text-xs font-medium text-slate-700 mb-1.5">Langue</label>
                    <select
                      id="socialLang"
                      value={socialLang}
                      onChange={(e) => setSocialLang(e.target.value)}
                      className="w-full min-h-[44px] rounded-xl border border-slate-200 px-2.5 text-sm bg-white"
                    >
                      {LANGUAGES.map((l) => <option key={l} value={l}>{l}</option>)}
                    </select>
                  </div>
                </div>
                <button
                  type="submit"
                  disabled={loading}
                  className="w-full min-h-[48px] rounded-xl bg-[#6D28D9] px-4 py-3 text-sm font-semibold text-white hover:bg-[#5B21B6] disabled:opacity-60 flex items-center justify-center gap-2"
                >
                  {loading && <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />}
                  {loading ? 'Génération en cours...' : `Générer le post ${socialPlatform}`}
                </button>
              </form>
            )}

            {tab === 'ad_copy' && (
              <form onSubmit={handleSubmitAd} className="space-y-4">
                <div>
                  <label className="block text-xs font-medium text-slate-700 mb-1.5">Régie publicitaire</label>
                  <div className="grid grid-cols-3 gap-1.5">
                    {(['Meta Ads', 'Google Ads', 'TikTok Ads'] as const).map((p) => (
                      <button
                        key={p}
                        type="button"
                        onClick={() => setAdPlatform(p)}
                        className={`min-h-[40px] rounded-lg border text-xs font-medium transition-colors ${
                          adPlatform === p
                            ? 'border-[#6D28D9] bg-[#6D28D9] text-white'
                            : 'border-slate-200 bg-white text-slate-700 hover:bg-slate-50'
                        }`}
                      >
                        {p}
                      </button>
                    ))}
                  </div>
                </div>
                <div>
                  <label htmlFor="adProduct" className="block text-xs font-medium text-slate-700 mb-1.5">Produit ou service</label>
                  <input
                    id="adProduct"
                    type="text"
                    required
                    value={adProduct}
                    onChange={(e) => setAdProduct(e.target.value)}
                    placeholder="Ex. Coaching business en ligne 8 semaines"
                    className="w-full min-h-[44px] rounded-xl border border-slate-200 px-3 text-sm"
                  />
                </div>
                <div>
                  <label htmlFor="adOffer" className="block text-xs font-medium text-slate-700 mb-1.5">Offre / bénéfice principal</label>
                  <textarea
                    id="adOffer"
                    required
                    rows={2}
                    value={adOffer}
                    onChange={(e) => setAdOffer(e.target.value)}
                    placeholder="Ex. Audit gratuit + livraison offerte jusqu’à dimanche"
                    className="w-full rounded-xl border border-slate-200 p-3 text-sm"
                  />
                </div>
                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label htmlFor="adAudience" className="block text-xs font-medium text-slate-700 mb-1.5">Audience</label>
                    <input
                      id="adAudience"
                      type="text"
                      required
                      value={adAudience}
                      onChange={(e) => setAdAudience(e.target.value)}
                      placeholder="Ex. Dirigeants PME"
                      className="w-full min-h-[44px] rounded-xl border border-slate-200 px-3 text-sm"
                    />
                  </div>
                  <div>
                    <label htmlFor="adBudget" className="block text-xs font-medium text-slate-700 mb-1.5">Budget estimé</label>
                    <input
                      id="adBudget"
                      type="text"
                      required
                      value={adBudget}
                      onChange={(e) => setAdBudget(e.target.value)}
                      className="w-full min-h-[44px] rounded-xl border border-slate-200 px-3 text-sm"
                    />
                  </div>
                </div>
                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label htmlFor="adTone" className="block text-xs font-medium text-slate-700 mb-1.5">Ton</label>
                    <select id="adTone" value={adTone} onChange={(e) => setAdTone(e.target.value)} className="w-full min-h-[44px] rounded-xl border border-slate-200 px-2.5 text-sm bg-white">
                      {TONES.map((t) => <option key={t} value={t}>{t}</option>)}
                    </select>
                  </div>
                  <div>
                    <label htmlFor="adLang" className="block text-xs font-medium text-slate-700 mb-1.5">Langue</label>
                    <select id="adLang" value={adLang} onChange={(e) => setAdLang(e.target.value)} className="w-full min-h-[44px] rounded-xl border border-slate-200 px-2.5 text-sm bg-white">
                      {LANGUAGES.map((l) => <option key={l} value={l}>{l}</option>)}
                    </select>
                  </div>
                </div>
                <button
                  type="submit"
                  disabled={loading}
                  className="w-full min-h-[48px] rounded-xl bg-[#6D28D9] px-4 py-3 text-sm font-semibold text-white hover:bg-[#5B21B6] disabled:opacity-60 flex items-center justify-center gap-2"
                >
                  {loading && <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />}
                  {loading ? 'Génération en cours...' : `Générer l’annonce ${adPlatform}`}
                </button>
              </form>
            )}

            {tab === 'product_description' && (
              <form onSubmit={handleSubmitProduct} className="space-y-4">
                <div>
                  <label htmlFor="prodName" className="block text-xs font-medium text-slate-700 mb-1.5">Nom du produit</label>
                  <input
                    id="prodName"
                    type="text"
                    required
                    value={prodName}
                    onChange={(e) => setProdName(e.target.value)}
                    placeholder="Ex. Sérum visage hydratant à l’acide hyaluronique"
                    className="w-full min-h-[44px] rounded-xl border border-slate-200 px-3 text-sm"
                  />
                </div>
                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label htmlFor="prodCategory" className="block text-xs font-medium text-slate-700 mb-1.5">Catégorie</label>
                    <input
                      id="prodCategory"
                      type="text"
                      required
                      value={prodCategory}
                      onChange={(e) => setProdCategory(e.target.value)}
                      placeholder="Ex. Cosmétique"
                      className="w-full min-h-[44px] rounded-xl border border-slate-200 px-3 text-sm"
                    />
                  </div>
                  <div>
                    <label htmlFor="prodPrice" className="block text-xs font-medium text-slate-700 mb-1.5">Prix</label>
                    <input
                      id="prodPrice"
                      type="text"
                      required
                      value={prodPrice}
                      onChange={(e) => setProdPrice(e.target.value)}
                      placeholder="Ex. 39 €"
                      className="w-full min-h-[44px] rounded-xl border border-slate-200 px-3 text-sm"
                    />
                  </div>
                </div>
                <div>
                  <label htmlFor="prodFeatures" className="block text-xs font-medium text-slate-700 mb-1.5">Caractéristiques clés</label>
                  <textarea
                    id="prodFeatures"
                    required
                    rows={3}
                    value={prodFeatures}
                    onChange={(e) => setProdFeatures(e.target.value)}
                    placeholder="Matières, dimensions, garantie, résultats attendus..."
                    className="w-full rounded-xl border border-slate-200 p-3 text-sm"
                  />
                </div>
                <div>
                  <label htmlFor="prodAudience" className="block text-xs font-medium text-slate-700 mb-1.5">Client cible</label>
                  <input
                    id="prodAudience"
                    type="text"
                    required
                    value={prodAudience}
                    onChange={(e) => setProdAudience(e.target.value)}
                    placeholder="Ex. Peaux sensibles recherchant un soin quotidien"
                    className="w-full min-h-[44px] rounded-xl border border-slate-200 px-3 text-sm"
                  />
                </div>
                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label htmlFor="prodTone" className="block text-xs font-medium text-slate-700 mb-1.5">Ton</label>
                    <select id="prodTone" value={prodTone} onChange={(e) => setProdTone(e.target.value)} className="w-full min-h-[44px] rounded-xl border border-slate-200 px-2.5 text-sm bg-white">
                      {TONES.map((t) => <option key={t} value={t}>{t}</option>)}
                    </select>
                  </div>
                  <div>
                    <label htmlFor="prodLang" className="block text-xs font-medium text-slate-700 mb-1.5">Langue</label>
                    <select id="prodLang" value={prodLang} onChange={(e) => setProdLang(e.target.value)} className="w-full min-h-[44px] rounded-xl border border-slate-200 px-2.5 text-sm bg-white">
                      {LANGUAGES.map((l) => <option key={l} value={l}>{l}</option>)}
                    </select>
                  </div>
                </div>
                <button
                  type="submit"
                  disabled={loading}
                  className="w-full min-h-[48px] rounded-xl bg-[#6D28D9] px-4 py-3 text-sm font-semibold text-white hover:bg-[#5B21B6] disabled:opacity-60 flex items-center justify-center gap-2"
                >
                  {loading && <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />}
                  {loading ? 'Rédaction en cours...' : 'Générer la fiche produit'}
                </button>
              </form>
            )}

            {tab === 'strategy' && (
              <form onSubmit={handleSubmitStrategy} className="space-y-4">
                <div>
                  <label htmlFor="stratGoal" className="block text-xs font-medium text-slate-700 mb-1.5">Objectif business prioritaire</label>
                  <textarea
                    id="stratGoal"
                    required
                    rows={3}
                    value={stratGoal}
                    onChange={(e) => setStratGoal(e.target.value)}
                    placeholder="Ex. Obtenir 40 nouveaux clients qualifiés par mois sur Instagram et Google Ads"
                    className="w-full rounded-xl border border-slate-200 p-3 text-sm"
                  />
                </div>
                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label htmlFor="stratBudget" className="block text-xs font-medium text-slate-700 mb-1.5">Budget mensuel</label>
                    <input
                      id="stratBudget"
                      type="text"
                      required
                      value={stratBudget}
                      onChange={(e) => setStratBudget(e.target.value)}
                      className="w-full min-h-[44px] rounded-xl border border-slate-200 px-3 text-sm"
                    />
                  </div>
                  <div>
                    <label htmlFor="stratMarket" className="block text-xs font-medium text-slate-700 mb-1.5">Marché cible</label>
                    <input
                      id="stratMarket"
                      type="text"
                      required
                      value={stratMarket}
                      onChange={(e) => setStratMarket(e.target.value)}
                      className="w-full min-h-[44px] rounded-xl border border-slate-200 px-3 text-sm"
                    />
                  </div>
                </div>
                <div>
                  <label htmlFor="stratComp" className="block text-xs font-medium text-slate-700 mb-1.5">Concurrents (optionnel)</label>
                  <input
                    id="stratComp"
                    type="text"
                    value={stratCompetitors}
                    onChange={(e) => setStratCompetitors(e.target.value)}
                    placeholder="Ex. Enseignes locales ou leaders e-commerce"
                    className="w-full min-h-[44px] rounded-xl border border-slate-200 px-3 text-sm"
                  />
                </div>
                <div>
                  <label htmlFor="stratLang" className="block text-xs font-medium text-slate-700 mb-1.5">Langue</label>
                  <select id="stratLang" value={stratLang} onChange={(e) => setStratLang(e.target.value)} className="w-full min-h-[44px] rounded-xl border border-slate-200 px-2.5 text-sm bg-white">
                    {LANGUAGES.map((l) => <option key={l} value={l}>{l}</option>)}
                  </select>
                </div>
                <button
                  type="submit"
                  disabled={loading}
                  className="w-full min-h-[48px] rounded-xl bg-[#6D28D9] px-4 py-3 text-sm font-semibold text-white hover:bg-[#5B21B6] disabled:opacity-60 flex items-center justify-center gap-2"
                >
                  {loading && <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />}
                  {loading ? 'Élaboration en cours...' : 'Créer la stratégie 30 jours'}
                </button>
              </form>
            )}
          </div>

          {/* Result column */}
          <div className="lg:col-span-7">
            {activeResult ? (
              renderResultCard(activeResult)
            ) : (
              <div className="flex min-h-[340px] flex-col items-center justify-center rounded-2xl border border-dashed border-slate-300 bg-white/70 p-8 text-center">
                <p className="font-display text-base font-semibold text-[#0B132B]">
                  Votre résultat IA s’affichera ici
                </p>
                <p className="mt-1.5 max-w-sm text-xs text-slate-500 leading-relaxed">
                  Complétez le formulaire à gauche et lancez la génération pour recevoir un contenu
                  structuré, enregistré automatiquement dans votre historique.
                </p>
              </div>
            )}
          </div>
        </div>
      )}

      {/* Schedule modal */}
      {scheduleDraft && (
        <div
          className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-[#0B132B]/70 p-0 sm:p-4"
          role="dialog"
          aria-modal="true"
          aria-label="Planifier la publication"
        >
          <div className="w-full max-w-md rounded-t-3xl sm:rounded-2xl bg-white p-6 border border-slate-200">
            <h3 className="font-display text-lg font-bold text-[#0B132B]">
              Planifier cette publication
            </h3>
            <p className="mt-1 text-xs text-slate-500 truncate">{scheduleDraft.title}</p>
            <div className="mt-4 space-y-4">
              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1.5">Plateforme</label>
                <select
                  value={schedulePlatform}
                  onChange={(e) => setSchedulePlatform(e.target.value as SocialPlatform)}
                  className="w-full min-h-[44px] rounded-xl border border-slate-200 px-3 text-sm bg-white"
                >
                  <option value="Facebook">Facebook</option>
                  <option value="Instagram">Instagram</option>
                  <option value="TikTok">TikTok</option>
                </select>
              </div>
              <div>
                <label htmlFor="quickScheduleDate" className="block text-xs font-medium text-slate-700 mb-1.5">
                  Date et heure
                </label>
                <input
                  id="quickScheduleDate"
                  type="datetime-local"
                  value={scheduleDate}
                  onChange={(e) => setScheduleDate(e.target.value)}
                  className="w-full min-h-[44px] rounded-xl border border-slate-200 px-3 text-sm"
                />
              </div>
            </div>
            <div className="mt-6 flex items-center gap-3">
              <button
                type="button"
                onClick={() => setScheduleDraft(null)}
                className="flex-1 min-h-[44px] rounded-xl border border-slate-200 text-sm font-medium text-slate-700 hover:bg-slate-50"
              >
                Annuler
              </button>
              <button
                type="button"
                disabled={savingSchedule}
                onClick={handleConfirmSchedule}
                className="flex-1 min-h-[44px] rounded-xl bg-[#6D28D9] text-sm font-medium text-white hover:bg-[#5B21B6] disabled:opacity-60"
              >
                {savingSchedule ? 'Enregistrement...' : 'Confirmer'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

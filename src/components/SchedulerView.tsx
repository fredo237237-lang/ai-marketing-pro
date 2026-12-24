import { CalendarClock, Check, CheckCircle2, Copy, Pencil, Plus, Trash2, X } from 'lucide-react';
import { type FormEvent, useState } from 'react';
import { api } from '../lib/api';
import type { ScheduledPost, ScheduledStatus, SocialPlatform } from '../types/marketing';

interface SchedulerViewProps {
  posts: ScheduledPost[];
  onPostCreated: (post: ScheduledPost) => void;
  onPostUpdated: (post: ScheduledPost) => void;
  onPostDeleted: (id: string) => void;
  onToast: (message: string, tone?: 'success' | 'error') => void;
}

const STATUS_LABELS: Record<ScheduledStatus, { label: string; cls: string }> = {
  planifie: { label: 'Planifié', cls: 'text-[#6D28D9]' },
  publie: { label: 'Publié', cls: 'text-emerald-700' },
  brouillon: { label: 'Brouillon', cls: 'text-slate-600' },
  annule: { label: 'Annulé', cls: 'text-red-600' },
};

export function SchedulerView({
  posts,
  onPostCreated,
  onPostUpdated,
  onPostDeleted,
  onToast,
}: SchedulerViewProps) {
  const [filter, setFilter] = useState<'all' | ScheduledStatus>('all');
  const [sheetOpen, setSheetOpen] = useState(false);
  const [editing, setEditing] = useState<ScheduledPost | null>(null);
  const [saving, setSaving] = useState(false);
  const [copiedId, setCopiedId] = useState<string | null>(null);

  const [title, setTitle] = useState('');
  const [platform, setPlatform] = useState<SocialPlatform>('Instagram');
  const [content, setContent] = useState('');
  const [hashtagsText, setHashtagsText] = useState('');
  const [scheduledFor, setScheduledFor] = useState(() => {
    const d = new Date(Date.now() + 24 * 60 * 60 * 1000);
    return d.toISOString().slice(0, 16);
  });
  const [status, setStatus] = useState<ScheduledStatus>('planifie');

  function openNew() {
    setEditing(null);
    setTitle('');
    setPlatform('Instagram');
    setContent('');
    setHashtagsText('');
    setScheduledFor(new Date(Date.now() + 24 * 60 * 60 * 1000).toISOString().slice(0, 16));
    setStatus('planifie');
    setSheetOpen(true);
  }

  function openEdit(post: ScheduledPost) {
    setEditing(post);
    setTitle(post.title);
    setPlatform(post.platform);
    setContent(post.content);
    setHashtagsText(post.hashtags.join(' '));
    setScheduledFor(new Date(post.scheduledFor).toISOString().slice(0, 16));
    setStatus(post.status);
    setSheetOpen(true);
  }

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
    setSaving(true);
    const hashtags = hashtagsText
      .split(/\s+/)
      .map((t) => t.trim())
      .filter(Boolean);
    const payload = {
      title: title.trim(),
      platform,
      content: content.trim(),
      hashtags,
      scheduledFor: new Date(scheduledFor).toISOString(),
      status,
    };
    try {
      if (editing) {
        const res = await api.updateScheduledPost(editing.id, payload);
        onPostUpdated(res.post);
        onToast('Publication mise à jour.', 'success');
      } else {
        const res = await api.createScheduledPost(payload);
        onPostCreated(res.post);
        onToast('Publication planifiée.', 'success');
      }
      setSheetOpen(false);
    } catch (err) {
      onToast(err instanceof Error ? err.message : 'Erreur d’enregistrement.', 'error');
    } finally {
      setSaving(false);
    }
  }

  async function handleMarkPublished(post: ScheduledPost) {
    try {
      const res = await api.updateScheduledPost(post.id, { status: 'publie' });
      onPostUpdated(res.post);
      onToast('Marqué comme publié.', 'success');
    } catch (err) {
      onToast(err instanceof Error ? err.message : 'Erreur de mise à jour.', 'error');
    }
  }

  async function handleDelete(id: string) {
    try {
      await api.deleteScheduledPost(id);
      onPostDeleted(id);
      onToast('Publication supprimée.', 'success');
    } catch (err) {
      onToast(err instanceof Error ? err.message : 'Suppression impossible.', 'error');
    }
  }

  async function handleCopy(post: ScheduledPost) {
    try {
      const text = [post.content, post.hashtags.join(' ')].filter(Boolean).join('\n\n');
      await navigator.clipboard.writeText(text);
      setCopiedId(post.id);
      onToast('Texte copié, prêt à publier.', 'success');
      setTimeout(() => setCopiedId(null), 1600);
    } catch {
      onToast('Copie impossible.', 'error');
    }
  }

  const filtered = posts.filter((p) => filter === 'all' || p.status === filter);

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <h1 className="font-display text-2xl sm:text-3xl font-bold tracking-tight text-[#0B132B]">
            Planificateur de publications
          </h1>
          <p className="mt-1 text-sm text-slate-600 tabular-nums">
            {posts.filter((p) => p.status === 'planifie').length} à venir ·{' '}
            {posts.filter((p) => p.status === 'publie').length} publiée(s)
          </p>
        </div>
        <button
          type="button"
          onClick={openNew}
          className="inline-flex min-h-[44px] items-center justify-center gap-1.5 rounded-xl bg-[#6D28D9] px-4 py-2.5 text-sm font-medium text-white hover:bg-[#5B21B6] whitespace-nowrap shrink-0"
        >
          <Plus className="h-4 w-4" aria-hidden="true" />
          Planifier un post
        </button>
      </div>

      <div className="flex items-center gap-1 overflow-x-auto rounded-xl bg-slate-100 p-1 w-fit max-w-full">
        {(
          [
            ['all', 'Toutes'],
            ['planifie', 'Planifiées'],
            ['publie', 'Publiées'],
            ['brouillon', 'Brouillons'],
          ] as const
        ).map(([val, label]) => (
          <button
            key={val}
            type="button"
            onClick={() => setFilter(val)}
            className={`min-h-[36px] rounded-lg px-3.5 py-1.5 text-xs font-medium whitespace-nowrap shrink-0 transition-colors ${
              filter === val ? 'bg-[#0B132B] text-white' : 'text-slate-600 hover:text-[#0B132B]'
            }`}
          >
            {label}
          </button>
        ))}
      </div>

      {filtered.length === 0 ? (
        <div className="rounded-2xl border border-slate-200 bg-white p-10 text-center">
          <CalendarClock className="mx-auto h-8 w-8 text-slate-400" aria-hidden="true" />
          <p className="mt-3 text-sm font-semibold text-[#0B132B]">
            Aucune publication dans cette vue
          </p>
          <p className="mt-1 text-xs text-slate-500">
            Créez un post depuis le Studio IA puis cliquez sur « Planifier », ou ajoutez-en un manuellement.
          </p>
        </div>
      ) : (
        <div className="space-y-3">
          {filtered.map((post) => (
            <div key={post.id} className="rounded-2xl border border-slate-200 bg-white p-5">
              <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-3">
                <div className="min-w-0">
                  <p className="text-xs text-slate-500 tabular-nums">
                    {post.platform} ·{' '}
                    <span className={`font-semibold ${STATUS_LABELS[post.status].cls}`}>
                      {STATUS_LABELS[post.status].label}
                    </span>{' '}
                    ·{' '}
                    {new Date(post.scheduledFor).toLocaleString('fr-FR', {
                      day: '2-digit',
                      month: 'short',
                      year: 'numeric',
                      hour: '2-digit',
                      minute: '2-digit',
                    })}
                  </p>
                  <h3 className="mt-1 font-display text-base font-bold text-[#0B132B]">{post.title}</h3>
                  <p className="mt-2 text-sm text-slate-600 whitespace-pre-wrap line-clamp-4">
                    {post.content}
                  </p>
                  {post.hashtags.length > 0 && (
                    <p className="mt-2 text-xs font-medium text-[#6D28D9]">
                      {post.hashtags.join(' ')}
                    </p>
                  )}
                </div>

                <div className="flex items-center gap-1.5 shrink-0 flex-wrap">
                  <button
                    type="button"
                    onClick={() => handleCopy(post)}
                    className="inline-flex min-h-[38px] items-center gap-1 rounded-lg border border-slate-200 px-2.5 text-xs font-medium text-[#0B132B] hover:bg-slate-50"
                  >
                    {copiedId === post.id ? (
                      <Check className="h-3.5 w-3.5 text-[#6D28D9]" aria-hidden="true" />
                    ) : (
                      <Copy className="h-3.5 w-3.5" aria-hidden="true" />
                    )}
                    Copier
                  </button>
                  {post.status === 'planifie' && (
                    <button
                      type="button"
                      onClick={() => handleMarkPublished(post)}
                      className="inline-flex min-h-[38px] items-center gap-1 rounded-lg bg-[#0B132B] px-2.5 text-xs font-medium text-white hover:bg-[#142042]"
                    >
                      <CheckCircle2 className="h-3.5 w-3.5" aria-hidden="true" />
                      Publié
                    </button>
                  )}
                  <button
                    type="button"
                    onClick={() => openEdit(post)}
                    aria-label={`Modifier ${post.title}`}
                    className="flex h-9 w-9 items-center justify-center rounded-lg text-slate-600 hover:bg-slate-100"
                  >
                    <Pencil className="h-4 w-4" />
                  </button>
                  <button
                    type="button"
                    onClick={() => handleDelete(post.id)}
                    aria-label={`Supprimer ${post.title}`}
                    className="flex h-9 w-9 items-center justify-center rounded-lg text-red-600 hover:bg-red-50"
                  >
                    <Trash2 className="h-4 w-4" />
                  </button>
                </div>
              </div>
            </div>
          ))}
        </div>
      )}

      {sheetOpen && (
        <div
          className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-[#0B132B]/70 p-0 sm:p-4"
          role="dialog"
          aria-modal="true"
          aria-label="Publication planifiée"
        >
          <div className="w-full max-w-lg max-h-[90vh] overflow-y-auto rounded-t-3xl sm:rounded-2xl bg-white p-6 border border-slate-200">
            <div className="flex items-center justify-between">
              <h3 className="font-display text-lg font-bold text-[#0B132B]">
                {editing ? 'Modifier la publication' : 'Nouvelle publication'}
              </h3>
              <button
                type="button"
                onClick={() => setSheetOpen(false)}
                aria-label="Fermer"
                className="flex h-9 w-9 items-center justify-center rounded-lg text-slate-500 hover:bg-slate-100"
              >
                <X className="h-5 w-5" />
              </button>
            </div>
            <form onSubmit={handleSubmit} className="mt-4 space-y-4">
              <div>
                <label htmlFor="schTitle" className="block text-xs font-medium text-slate-700 mb-1">Titre</label>
                <input id="schTitle" required value={title} onChange={(e) => setTitle(e.target.value)} className="w-full min-h-[44px] rounded-xl border border-slate-200 px-3 text-sm" />
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label htmlFor="schPlatform" className="block text-xs font-medium text-slate-700 mb-1">Plateforme</label>
                  <select id="schPlatform" value={platform} onChange={(e) => setPlatform(e.target.value as SocialPlatform)} className="w-full min-h-[44px] rounded-xl border border-slate-200 px-2.5 text-sm bg-white">
                    <option value="Facebook">Facebook</option>
                    <option value="Instagram">Instagram</option>
                    <option value="TikTok">TikTok</option>
                  </select>
                </div>
                <div>
                  <label htmlFor="schStatus" className="block text-xs font-medium text-slate-700 mb-1">Statut</label>
                  <select id="schStatus" value={status} onChange={(e) => setStatus(e.target.value as ScheduledStatus)} className="w-full min-h-[44px] rounded-xl border border-slate-200 px-2.5 text-sm bg-white">
                    <option value="planifie">Planifié</option>
                    <option value="brouillon">Brouillon</option>
                    <option value="publie">Publié</option>
                    <option value="annule">Annulé</option>
                  </select>
                </div>
              </div>
              <div>
                <label htmlFor="schDate" className="block text-xs font-medium text-slate-700 mb-1">Date et heure</label>
                <input id="schDate" type="datetime-local" required value={scheduledFor} onChange={(e) => setScheduledFor(e.target.value)} className="w-full min-h-[44px] rounded-xl border border-slate-200 px-3 text-sm" />
              </div>
              <div>
                <label htmlFor="schContent" className="block text-xs font-medium text-slate-700 mb-1">Contenu</label>
                <textarea id="schContent" required rows={4} value={content} onChange={(e) => setContent(e.target.value)} className="w-full rounded-xl border border-slate-200 p-3 text-sm" />
              </div>
              <div>
                <label htmlFor="schTags" className="block text-xs font-medium text-slate-700 mb-1">Hashtags (séparés par des espaces)</label>
                <input id="schTags" value={hashtagsText} onChange={(e) => setHashtagsText(e.target.value)} placeholder="#marketing #promo" className="w-full min-h-[44px] rounded-xl border border-slate-200 px-3 text-sm" />
              </div>
              <div className="flex items-center gap-3 pt-2">
                <button type="button" onClick={() => setSheetOpen(false)} className="flex-1 min-h-[44px] rounded-xl border border-slate-200 text-sm font-medium text-slate-700">
                  Annuler
                </button>
                <button type="submit" disabled={saving} className="flex-1 min-h-[44px] rounded-xl bg-[#6D28D9] text-sm font-semibold text-white hover:bg-[#5B21B6] disabled:opacity-60">
                  {saving ? 'Enregistrement...' : 'Enregistrer'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}

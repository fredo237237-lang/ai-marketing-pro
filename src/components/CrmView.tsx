import { Download, Pencil, Plus, Search, Trash2, Users, X } from 'lucide-react';
import { type FormEvent, useState } from 'react';
import { api } from '../lib/api';
import type { LeadRecord, LeadStatus } from '../types/marketing';

interface CrmViewProps {
  leads: LeadRecord[];
  currency: string;
  onLeadCreated: (lead: LeadRecord) => void;
  onLeadUpdated: (lead: LeadRecord) => void;
  onLeadDeleted: (id: string) => void;
  onToast: (message: string, tone?: 'success' | 'error') => void;
}

const STATUS_META: Record<LeadStatus, { label: string; colorClass: string }> = {
  prospect: { label: 'Prospect', colorClass: 'text-slate-600' },
  contacte: { label: 'Contacté', colorClass: 'text-blue-700' },
  qualifie: { label: 'Qualifié', colorClass: 'text-[#6D28D9]' },
  client: { label: 'Client', colorClass: 'text-emerald-700' },
  perdu: { label: 'Perdu', colorClass: 'text-red-600' },
};

const SOURCES = ['Instagram', 'Facebook', 'TikTok', 'Site web', 'Publicité', 'Recommandation', 'Autre'];

export function CrmView({
  leads,
  currency,
  onLeadCreated,
  onLeadUpdated,
  onLeadDeleted,
  onToast,
}: CrmViewProps) {
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState<'all' | LeadStatus>('all');
  const [sheetOpen, setSheetOpen] = useState(false);
  const [editing, setEditing] = useState<LeadRecord | null>(null);
  const [saving, setSaving] = useState(false);

  const [fullName, setFullName] = useState('');
  const [company, setCompany] = useState('');
  const [email, setEmail] = useState('');
  const [phone, setPhone] = useState('');
  const [source, setSource] = useState('Instagram');
  const [status, setStatus] = useState<LeadStatus>('prospect');
  const [estimatedValue, setEstimatedValue] = useState('0');
  const [notes, setNotes] = useState('');

  function openNew() {
    setEditing(null);
    setFullName('');
    setCompany('');
    setEmail('');
    setPhone('');
    setSource('Instagram');
    setStatus('prospect');
    setEstimatedValue('0');
    setNotes('');
    setSheetOpen(true);
  }

  function openEdit(lead: LeadRecord) {
    setEditing(lead);
    setFullName(lead.fullName);
    setCompany(lead.company);
    setEmail(lead.email);
    setPhone(lead.phone);
    setSource(lead.source);
    setStatus(lead.status);
    setEstimatedValue(String(lead.estimatedValue));
    setNotes(lead.notes);
    setSheetOpen(true);
  }

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
    setSaving(true);
    const payload = {
      fullName: fullName.trim(),
      company: company.trim(),
      email: email.trim(),
      phone: phone.trim(),
      source,
      status,
      estimatedValue: Math.max(0, Number(estimatedValue) || 0),
      notes: notes.trim(),
    };
    try {
      if (editing) {
        const res = await api.updateLead(editing.id, payload);
        onLeadUpdated(res.lead);
        onToast('Fiche contact mise à jour.', 'success');
      } else {
        const res = await api.createLead(payload);
        onLeadCreated(res.lead);
        onToast('Nouveau prospect ajouté.', 'success');
      }
      setSheetOpen(false);
    } catch (err) {
      onToast(err instanceof Error ? err.message : 'Erreur d’enregistrement.', 'error');
    } finally {
      setSaving(false);
    }
  }

  async function handleDelete(id: string) {
    try {
      await api.deleteLead(id);
      onLeadDeleted(id);
      onToast('Contact supprimé.', 'success');
    } catch (err) {
      onToast(err instanceof Error ? err.message : 'Suppression impossible.', 'error');
    }
  }

  function handleExportCsv() {
    if (leads.length === 0) {
      onToast('Aucun contact à exporter.', 'error');
      return;
    }
    const headers = ['Nom', 'Entreprise', 'Email', 'Téléphone', 'Source', 'Statut', `Valeur (${currency})`, 'Notes'];
    const rows = leads.map((l) =>
      [l.fullName, l.company, l.email, l.phone, l.source, STATUS_META[l.status].label, String(l.estimatedValue), l.notes]
        .map((cell) => `"${String(cell ?? '').replaceAll('"', '""')}"`)
        .join(',')
    );
    const csv = [headers.join(','), ...rows].join('\n');
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `ai-marketing-pro-prospects-${new Date().toISOString().slice(0, 10)}.csv`;
    a.click();
    URL.revokeObjectURL(url);
    onToast('Export CSV téléchargé.', 'success');
  }

  const filtered = leads.filter((l) => {
    const matchesStatus = statusFilter === 'all' || l.status === statusFilter;
    const q = search.trim().toLowerCase();
    const matchesQuery =
      !q ||
      l.fullName.toLowerCase().includes(q) ||
      l.company.toLowerCase().includes(q) ||
      l.email.toLowerCase().includes(q) ||
      l.source.toLowerCase().includes(q);
    return matchesStatus && matchesQuery;
  });

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <h1 className="font-display text-2xl sm:text-3xl font-bold tracking-tight text-[#0B132B]">
            Prospects & clients
          </h1>
          <p className="mt-1 text-sm text-slate-600 tabular-nums">
            {leads.length} fiche(s) enregistrée(s) · {leads.filter((l) => l.status === 'client').length} client(s) converti(s)
          </p>
        </div>
        <div className="flex items-center gap-2 shrink-0">
          <button
            type="button"
            onClick={handleExportCsv}
            className="inline-flex min-h-[44px] items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3.5 py-2.5 text-sm font-medium text-[#0B132B] hover:bg-slate-50 whitespace-nowrap"
          >
            <Download className="h-4 w-4" aria-hidden="true" />
            Exporter CSV
          </button>
          <button
            type="button"
            onClick={openNew}
            className="inline-flex min-h-[44px] items-center gap-1.5 rounded-xl bg-[#6D28D9] px-4 py-2.5 text-sm font-medium text-white hover:bg-[#5B21B6] whitespace-nowrap"
          >
            <Plus className="h-4 w-4" aria-hidden="true" />
            Nouveau contact
          </button>
        </div>
      </div>

      {/* Filters */}
      <div className="flex flex-col md:flex-row gap-3">
        <div className="relative flex-1">
          <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" aria-hidden="true" />
          <input
            type="search"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Rechercher par nom, entreprise, e-mail ou source..."
            className="w-full min-h-[44px] rounded-xl border border-slate-200 bg-white pl-10 pr-4 text-sm focus:border-[#6D28D9] focus:outline-none"
          />
        </div>
        <div className="flex items-center gap-1 overflow-x-auto rounded-xl bg-slate-100 p-1">
          {(
            [
              ['all', 'Tous'],
              ['prospect', 'Prospects'],
              ['contacte', 'Contactés'],
              ['qualifie', 'Qualifiés'],
              ['client', 'Clients'],
            ] as const
          ).map(([val, label]) => (
            <button
              key={val}
              type="button"
              onClick={() => setStatusFilter(val)}
              className={`min-h-[36px] rounded-lg px-3 py-1.5 text-xs font-medium whitespace-nowrap shrink-0 transition-colors ${
                statusFilter === val ? 'bg-[#0B132B] text-white' : 'text-slate-600 hover:text-[#0B132B]'
              }`}
            >
              {label}
            </button>
          ))}
        </div>
      </div>

      {/* Table / mobile rows */}
      {filtered.length === 0 ? (
        <div className="rounded-2xl border border-slate-200 bg-white p-10 text-center">
          <Users className="mx-auto h-8 w-8 text-slate-400" aria-hidden="true" />
          <p className="mt-3 text-sm font-semibold text-[#0B132B]">
            {leads.length === 0 ? 'Aucun prospect enregistré' : 'Aucun résultat pour ce filtre'}
          </p>
          <p className="mt-1 text-xs text-slate-500">
            {leads.length === 0
              ? 'Ajoutez votre premier prospect ou client pour suivre votre chiffre d’affaires.'
              : 'Essayez une autre recherche ou réinitialisez les filtres.'}
          </p>
          {leads.length === 0 && (
            <button
              type="button"
              onClick={openNew}
              className="mt-4 inline-flex min-h-[44px] items-center gap-2 rounded-xl bg-[#6D28D9] px-4 py-2 text-sm font-medium text-white hover:bg-[#5B21B6]"
            >
              <Plus className="h-4 w-4" aria-hidden="true" />
              Ajouter un contact
            </button>
          )}
        </div>
      ) : (
        <div className="overflow-hidden rounded-2xl border border-slate-200 bg-white">
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead className="border-b border-slate-200 bg-slate-50 text-xs font-semibold text-slate-600">
                <tr>
                  <th className="px-4 py-3">Contact</th>
                  <th className="px-4 py-3 hidden sm:table-cell">Source</th>
                  <th className="px-4 py-3">Statut</th>
                  <th className="px-4 py-3 text-right">Valeur</th>
                  <th className="px-4 py-3 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {filtered.map((lead) => (
                  <tr key={lead.id} className="hover:bg-slate-50/70">
                    <td className="px-4 py-3">
                      <p className="font-semibold text-[#0B132B]">{lead.fullName}</p>
                      <p className="text-xs text-slate-500 truncate max-w-[220px]">
                        {[lead.company, lead.email || lead.phone].filter(Boolean).join(' · ') || '—'}
                      </p>
                    </td>
                    <td className="px-4 py-3 text-xs text-slate-600 hidden sm:table-cell">{lead.source}</td>
                    <td className="px-4 py-3 text-xs font-semibold">
                      <span className={STATUS_META[lead.status].colorClass}>
                        {STATUS_META[lead.status].label}
                      </span>
                    </td>
                    <td className="px-4 py-3 text-right font-mono text-xs text-[#0B132B] tabular-nums whitespace-nowrap">
                      {lead.estimatedValue.toLocaleString('fr-FR')} {currency}
                    </td>
                    <td className="px-4 py-3 text-right">
                      <div className="inline-flex items-center gap-1">
                        <button
                          type="button"
                          onClick={() => openEdit(lead)}
                          aria-label={`Modifier ${lead.fullName}`}
                          className="flex h-9 w-9 items-center justify-center rounded-lg text-slate-600 hover:bg-slate-100"
                        >
                          <Pencil className="h-4 w-4" />
                        </button>
                        <button
                          type="button"
                          onClick={() => handleDelete(lead.id)}
                          aria-label={`Supprimer ${lead.fullName}`}
                          className="flex h-9 w-9 items-center justify-center rounded-lg text-red-600 hover:bg-red-50"
                        >
                          <Trash2 className="h-4 w-4" />
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* Modal / Bottom Sheet */}
      {sheetOpen && (
        <div
          className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-[#0B132B]/70 p-0 sm:p-4"
          role="dialog"
          aria-modal="true"
          aria-label={editing ? 'Modifier le contact' : 'Nouveau contact'}
        >
          <div className="w-full max-w-lg max-h-[90vh] overflow-y-auto rounded-t-3xl sm:rounded-2xl bg-white p-6 border border-slate-200">
            <div className="flex items-center justify-between">
              <h3 className="font-display text-lg font-bold text-[#0B132B]">
                {editing ? 'Modifier le contact' : 'Nouveau prospect / client'}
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
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label htmlFor="ldName" className="block text-xs font-medium text-slate-700 mb-1">Nom complet</label>
                  <input id="ldName" required value={fullName} onChange={(e) => setFullName(e.target.value)} className="w-full min-h-[44px] rounded-xl border border-slate-200 px-3 text-sm" />
                </div>
                <div>
                  <label htmlFor="ldCompany" className="block text-xs font-medium text-slate-700 mb-1">Entreprise</label>
                  <input id="ldCompany" value={company} onChange={(e) => setCompany(e.target.value)} className="w-full min-h-[44px] rounded-xl border border-slate-200 px-3 text-sm" />
                </div>
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label htmlFor="ldEmail" className="block text-xs font-medium text-slate-700 mb-1">E-mail</label>
                  <input id="ldEmail" type="email" value={email} onChange={(e) => setEmail(e.target.value)} className="w-full min-h-[44px] rounded-xl border border-slate-200 px-3 text-sm" />
                </div>
                <div>
                  <label htmlFor="ldPhone" className="block text-xs font-medium text-slate-700 mb-1">Téléphone</label>
                  <input id="ldPhone" type="tel" value={phone} onChange={(e) => setPhone(e.target.value)} className="w-full min-h-[44px] rounded-xl border border-slate-200 px-3 text-sm" />
                </div>
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                <div>
                  <label htmlFor="ldSource" className="block text-xs font-medium text-slate-700 mb-1">Source</label>
                  <select id="ldSource" value={source} onChange={(e) => setSource(e.target.value)} className="w-full min-h-[44px] rounded-xl border border-slate-200 px-2.5 text-sm bg-white">
                    {SOURCES.map((s) => <option key={s} value={s}>{s}</option>)}
                  </select>
                </div>
                <div>
                  <label htmlFor="ldStatus" className="block text-xs font-medium text-slate-700 mb-1">Statut</label>
                  <select id="ldStatus" value={status} onChange={(e) => setStatus(e.target.value as LeadStatus)} className="w-full min-h-[44px] rounded-xl border border-slate-200 px-2.5 text-sm bg-white">
                    {(Object.keys(STATUS_META) as LeadStatus[]).map((s) => (
                      <option key={s} value={s}>{STATUS_META[s].label}</option>
                    ))}
                  </select>
                </div>
                <div>
                  <label htmlFor="ldValue" className="block text-xs font-medium text-slate-700 mb-1">Valeur ({currency})</label>
                  <input id="ldValue" type="number" min="0" step="any" value={estimatedValue} onChange={(e) => setEstimatedValue(e.target.value)} className="w-full min-h-[44px] rounded-xl border border-slate-200 px-3 text-sm tabular-nums" />
                </div>
              </div>
              <div>
                <label htmlFor="ldNotes" className="block text-xs font-medium text-slate-700 mb-1">Notes</label>
                <textarea id="ldNotes" rows={3} value={notes} onChange={(e) => setNotes(e.target.value)} className="w-full rounded-xl border border-slate-200 p-3 text-sm" />
              </div>
              <div className="flex items-center gap-3 pt-2">
                <button type="button" onClick={() => setSheetOpen(false)} className="flex-1 min-h-[44px] rounded-xl border border-slate-200 text-sm font-medium text-slate-700 hover:bg-slate-50">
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

import { Check, Copy, LogOut, Smartphone } from 'lucide-react';
import { type FormEvent, useState } from 'react';
import { api } from '../lib/api';
import type { UserProfile } from '../types/marketing';
import { PWAInstallButton } from './PWAWidgets';

interface SettingsViewProps {
  profile: UserProfile;
  onProfileUpdated: (profile: UserProfile) => void;
  onLogout: () => void;
  onToast: (message: string, tone?: 'success' | 'error') => void;
}

const APK_COMMANDS = `npm install @capacitor/core @capacitor/cli @capacitor/android
npm run build
npx cap add android
npx cap sync android
cd android && ./gradlew assembleDebug`;

export function SettingsView({
  profile,
  onProfileUpdated,
  onLogout,
  onToast,
}: SettingsViewProps) {
  const [fullName, setFullName] = useState(profile.fullName);
  const [companyName, setCompanyName] = useState(profile.companyName);
  const [sector, setSector] = useState(profile.sector);
  const [country, setCountry] = useState(profile.country);
  const [currency, setCurrency] = useState(profile.currency);
  const [language, setLanguage] = useState(profile.language);
  const [website, setWebsite] = useState(profile.website ?? '');
  const [brandVoice, setBrandVoice] = useState(profile.brandVoice ?? '');
  const [saving, setSaving] = useState(false);
  const [copiedCmd, setCopiedCmd] = useState(false);

  async function handleSave(e: FormEvent) {
    e.preventDefault();
    setSaving(true);
    try {
      const res = await api.updateProfile({
        fullName: fullName.trim(),
        companyName: companyName.trim(),
        sector: sector.trim(),
        country: country.trim(),
        currency,
        language,
        website: website.trim(),
        brandVoice: brandVoice.trim(),
      });
      onProfileUpdated(res.profile);
      onToast('Profil de marque enregistré.', 'success');
    } catch (err) {
      onToast(err instanceof Error ? err.message : 'Erreur de sauvegarde.', 'error');
    } finally {
      setSaving(false);
    }
  }

  async function copyCommands() {
    try {
      await navigator.clipboard.writeText(APK_COMMANDS);
      setCopiedCmd(true);
      onToast('Commandes Capacitor copiées.', 'success');
      setTimeout(() => setCopiedCmd(false), 1800);
    } catch {
      onToast('Copie impossible.', 'error');
    }
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <h1 className="font-display text-2xl sm:text-3xl font-bold tracking-tight text-[#0B132B]">
            Paramètres et Android
          </h1>
          <p className="mt-1 text-sm text-slate-600">{profile.email}</p>
        </div>
        <button
          type="button"
          onClick={onLogout}
          className="inline-flex min-h-[42px] items-center justify-center gap-2 rounded-xl border border-slate-200 bg-white px-4 text-sm font-medium text-red-600 hover:bg-red-50 shrink-0"
        >
          <LogOut className="h-4 w-4" aria-hidden="true" />
          Déconnexion
        </button>
      </div>

      {/* Brand Profile */}
      <form onSubmit={handleSave} className="rounded-2xl border border-slate-200 bg-white p-5 sm:p-6 space-y-4">
        <h2 className="font-display text-base font-bold text-[#0B132B]">
          Profil de votre entreprise (contexte IA)
        </h2>
        <p className="text-xs text-slate-500">
          Ces informations sont injectées automatiquement dans chaque génération de post, publicité,
          fiche produit, stratégie et réponse de l’assistant.
        </p>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 pt-2">
          <div>
            <label htmlFor="stName" className="block text-xs font-medium text-slate-700 mb-1">Nom complet</label>
            <input id="stName" required value={fullName} onChange={(e) => setFullName(e.target.value)} className="w-full min-h-[44px] rounded-xl border border-slate-200 px-3 text-sm" />
          </div>
          <div>
            <label htmlFor="stCompany" className="block text-xs font-medium text-slate-700 mb-1">Entreprise</label>
            <input id="stCompany" required value={companyName} onChange={(e) => setCompanyName(e.target.value)} className="w-full min-h-[44px] rounded-xl border border-slate-200 px-3 text-sm" />
          </div>
          <div>
            <label htmlFor="stSector" className="block text-xs font-medium text-slate-700 mb-1">Secteur</label>
            <input id="stSector" required value={sector} onChange={(e) => setSector(e.target.value)} className="w-full min-h-[44px] rounded-xl border border-slate-200 px-3 text-sm" />
          </div>
          <div>
            <label htmlFor="stCountry" className="block text-xs font-medium text-slate-700 mb-1">Pays / marché</label>
            <input id="stCountry" required value={country} onChange={(e) => setCountry(e.target.value)} className="w-full min-h-[44px] rounded-xl border border-slate-200 px-3 text-sm" />
          </div>
          <div>
            <label htmlFor="stCurrency" className="block text-xs font-medium text-slate-700 mb-1">Devise</label>
            <select id="stCurrency" value={currency} onChange={(e) => setCurrency(e.target.value)} className="w-full min-h-[44px] rounded-xl border border-slate-200 px-3 text-sm bg-white">
              <option value="EUR">EUR (€)</option>
              <option value="USD">USD ($)</option>
              <option value="CAD">CAD ($)</option>
              <option value="CHF">CHF</option>
              <option value="XOF">XOF (FCFA)</option>
              <option value="XAF">XAF (FCFA)</option>
              <option value="MAD">MAD (DH)</option>
            </select>
          </div>
          <div>
            <label htmlFor="stLang" className="block text-xs font-medium text-slate-700 mb-1">Langue IA par défaut</label>
            <select id="stLang" value={language} onChange={(e) => setLanguage(e.target.value)} className="w-full min-h-[44px] rounded-xl border border-slate-200 px-3 text-sm bg-white">
              <option value="Français">Français</option>
              <option value="English">English</option>
              <option value="Español">Español</option>
              <option value="Deutsch">Deutsch</option>
              <option value="Português">Português</option>
            </select>
          </div>
          <div className="sm:col-span-2">
            <label htmlFor="stWeb" className="block text-xs font-medium text-slate-700 mb-1">Site web ou lien boutique (optionnel)</label>
            <input id="stWeb" value={website} onChange={(e) => setWebsite(e.target.value)} placeholder="https://votre-boutique.com" className="w-full min-h-[44px] rounded-xl border border-slate-200 px-3 text-sm" />
          </div>
          <div className="sm:col-span-2">
            <label htmlFor="stVoice" className="block text-xs font-medium text-slate-700 mb-1">Ton et identité de marque</label>
            <textarea id="stVoice" rows={2} value={brandVoice} onChange={(e) => setBrandVoice(e.target.value)} placeholder="Ex. Rassurant, moderne, orienté résultats et accessible" className="w-full rounded-xl border border-slate-200 p-3 text-sm" />
          </div>
        </div>

        <button
          type="submit"
          disabled={saving}
          className="min-h-[44px] rounded-xl bg-[#6D28D9] px-5 py-2.5 text-sm font-semibold text-white hover:bg-[#5B21B6] disabled:opacity-60"
        >
          {saving ? 'Enregistrement...' : 'Enregistrer les modifications'}
        </button>
      </form>

      {/* Android PWA & Capacitor APK export */}
      <div className="rounded-2xl border border-slate-200 bg-white p-5 sm:p-6 space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="flex items-start gap-3">
            <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-[#0B132B] text-white">
              <Smartphone className="h-5 w-5" aria-hidden="true" />
            </span>
            <div>
              <h2 className="font-display text-base font-bold text-[#0B132B]">
                Application mobile Android (PWA & APK Capacitor)
              </h2>
              <p className="mt-0.5 text-xs text-slate-500">
                Installez immédiatement la version PWA sur Android, ou compilez le projet natif APK
                avec les fichiers <code className="font-mono text-[#0B132B]">capacitor.config.json</code>{' '}
                et <code className="font-mono text-[#0B132B]">ANDROID_BUILD.md</code> fournis.
              </p>
            </div>
          </div>
          <PWAInstallButton variant="primary" />
        </div>

        <div className="rounded-xl bg-[#0B132B] p-4 text-slate-100">
          <div className="flex items-center justify-between gap-2 mb-2">
            <span className="text-xs text-violet-300">Compilation APK locale (Android Studio / Gradle)</span>
            <button
              type="button"
              onClick={copyCommands}
              className="inline-flex items-center gap-1 text-xs font-medium text-white hover:text-violet-200"
            >
              {copiedCmd ? <Check className="h-3.5 w-3.5" /> : <Copy className="h-3.5 w-3.5" />}
              {copiedCmd ? 'Copié' : 'Copier'}
            </button>
          </div>
          <pre className="overflow-x-auto font-mono text-xs leading-relaxed text-slate-200">
            {APK_COMMANDS}
          </pre>
        </div>
      </div>
    </div>
  );
}

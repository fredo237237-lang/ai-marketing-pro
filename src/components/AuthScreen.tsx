import { ArrowRight, Check, Lock, ShieldCheck } from 'lucide-react';
import { type FormEvent, useState } from 'react';
import { api, setAuthToken } from '../lib/api';
import { PLANS, type UserProfile, type WorkspaceData } from '../types/marketing';
import { PWAInstallButton } from './PWAWidgets';

interface AuthScreenProps {
  onAuthenticated: (profile: UserProfile, workspace: WorkspaceData) => void;
}

const SECTORS = [
  'Commerce / Retail',
  'E-commerce',
  'Restauration / Alimentation',
  'Beauté & Bien-être',
  'Immobilier',
  'Services B2B / Agence',
  'Formation & Coaching',
  'Santé / Sport',
  'Autre secteur',
];

const COUNTRIES = [
  'France',
  'Belgique',
  'Suisse',
  'Canada',
  'Maroc',
  'Sénégal',
  'Côte d’Ivoire',
  'Cameroun',
  'Luxembourg',
  'International',
];

export function AuthScreen({ onAuthenticated }: AuthScreenProps) {
  const [mode, setMode] = useState<'register' | 'login'>('register');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [fullName, setFullName] = useState('');
  const [companyName, setCompanyName] = useState('');
  const [sector, setSector] = useState(SECTORS[0]);
  const [country, setCountry] = useState(COUNTRIES[0]);
  const [currency, setCurrency] = useState('EUR');
  const [language, setLanguage] = useState('Français');
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
    setError(null);
    setSubmitting(true);
    try {
      const response =
        mode === 'login'
          ? await api.login(email, password)
          : await api.register({
              email,
              password,
              fullName,
              companyName,
              sector,
              country,
              currency,
              language,
            });
      setAuthToken(response.token);
      onAuthenticated(response.profile, response.workspace);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Une erreur est survenue.');
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div className="min-h-screen bg-[#F6F8FC] text-[#0B132B]">
      {/* Compact 3-zone top bar */}
      <header className="sticky top-0 z-30 border-b border-slate-200/80 bg-white/95 backdrop-blur-sm">
        <div className="mx-auto flex max-w-7xl items-center justify-between gap-8 px-4 sm:px-6 lg:px-8 h-16">
          <a
            href="#top"
            className="flex items-center gap-2.5 font-display text-lg font-bold tracking-tight text-[#0B132B] whitespace-nowrap shrink-0"
          >
            <img
              src="/icon.svg"
              alt="Logo AI Marketing Pro"
              referrerPolicy="no-referrer"
              className="h-8 w-8 rounded-lg object-cover"
            />
            <span>AI Marketing Pro</span>
          </a>

          <nav className="hidden md:flex items-center gap-6 text-sm font-medium text-slate-600">
            <a href="#fonctionnalites" className="hover:text-[#0B132B] transition-colors whitespace-nowrap shrink-0">
              Fonctionnalités
            </a>
            <a href="#tarifs" className="hover:text-[#0B132B] transition-colors whitespace-nowrap shrink-0">
              Abonnements
            </a>
            <a href="#android" className="hover:text-[#0B132B] transition-colors whitespace-nowrap shrink-0">
              Android
            </a>
          </nav>

          <div className="flex items-center gap-3 shrink-0">
            <button
              type="button"
              onClick={() => {
                setMode(mode === 'login' ? 'register' : 'login');
                setError(null);
              }}
              className="min-h-[40px] rounded-xl bg-[#0B132B] px-4 py-2 text-sm font-medium text-white hover:bg-[#142042] transition-colors whitespace-nowrap shrink-0"
            >
              {mode === 'login' ? 'Essai gratuit' : 'Se connecter'}
            </button>
          </div>
        </div>
      </header>

      <main id="top" className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 py-8 lg:py-12">
        {/* Hero + Auth split */}
        <section className="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-10 items-stretch">
          {/* Left editorial showcase */}
          <div className="lg:col-span-7 flex flex-col justify-between gap-6">
            <div>
              <p className="text-xs font-medium text-[#6D28D9] tracking-wide">
                Marketing automatisé · Mobile-first · Multi-pays
              </p>
              <h1 className="mt-3 font-display text-3xl sm:text-4xl lg:text-5xl font-bold tracking-tight text-[#0B132B] leading-[1.12]">
                Automatisez votre marketing et accélérez vos ventes avec l’IA
              </h1>
              <p className="mt-4 max-w-2xl text-base text-slate-600 leading-relaxed">
                Générez vos publications Facebook, Instagram et TikTok, rédigez vos publicités et
                fiches produits, bâtissez une stratégie sur 30 jours, gérez vos prospects et
                planifiez vos campagnes depuis votre smartphone Android ou votre ordinateur.
              </p>

              <div className="mt-6 flex flex-wrap items-center gap-3">
                <PWAInstallButton variant="primary" />
                <a
                  href="#tarifs"
                  className="inline-flex min-h-[44px] items-center justify-center gap-2 rounded-xl border border-slate-200 bg-white px-4 py-2.5 text-sm font-medium text-[#0B132B] hover:bg-slate-50 transition-colors whitespace-nowrap shrink-0"
                >
                  Voir les 4 offres
                  <ArrowRight className="h-4 w-4" aria-hidden="true" />
                </a>
              </div>
            </div>

            {/* Hero image with safe fallback */}
            <div className="relative overflow-hidden rounded-2xl bg-[#0B132B] border border-slate-200 aspect-[16/9]">
              <img
                src="/src/assets/images/hero_marketing_studio_1798134708413.jpg"
                alt="Espace de travail marketing mobile moderne"
                referrerPolicy="no-referrer"
                className="h-full w-full object-cover"
              />
              <div className="absolute inset-0 bg-gradient-to-t from-[#0B132B]/85 via-[#0B132B]/25 to-transparent" />
              <div className="absolute bottom-0 left-0 right-0 p-5 sm:p-6 text-white">
                <p className="text-xs text-violet-200">
                  Propulsé par Gemini AI côté serveur · Essai gratuit 14 jours
                </p>
                <p className="mt-1 font-display text-lg font-semibold">
                  Une suite complète conçue pour les entrepreneurs exigeants
                </p>
              </div>
            </div>
          </div>

          {/* Right Auth form card */}
          <div className="lg:col-span-5 flex flex-col">
            <div className="flex-1 rounded-2xl border border-slate-200 bg-white p-6 sm:p-7">
              <div className="grid grid-cols-2 gap-1 rounded-xl bg-slate-100 p-1">
                <button
                  type="button"
                  onClick={() => {
                    setMode('register');
                    setError(null);
                  }}
                  className={`min-h-[40px] rounded-lg px-3 py-2 text-sm font-medium transition-colors whitespace-nowrap ${
                    mode === 'register'
                      ? 'bg-[#0B132B] text-white'
                      : 'text-slate-600 hover:text-[#0B132B]'
                  }`}
                >
                  Créer un compte
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setMode('login');
                    setError(null);
                  }}
                  className={`min-h-[40px] rounded-lg px-3 py-2 text-sm font-medium transition-colors whitespace-nowrap ${
                    mode === 'login'
                      ? 'bg-[#0B132B] text-white'
                      : 'text-slate-600 hover:text-[#0B132B]'
                  }`}
                >
                  Connexion
                </button>
              </div>

              <div className="mt-5">
                <h2 className="font-display text-xl font-bold text-[#0B132B]">
                  {mode === 'register'
                    ? 'Démarrer votre essai gratuit (14 jours)'
                    : 'Accéder à votre espace'}
                </h2>
                <p className="mt-1 text-sm text-slate-600">
                  {mode === 'register'
                    ? 'Aucune carte bancaire requise pour tester toutes les fonctionnalités.'
                    : 'Connectez-vous pour retrouver vos contenus, prospects et campagnes.'}
                </p>
              </div>

              {error && (
                <div
                  role="alert"
                  className="mt-4 rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-800"
                >
                  {error}
                </div>
              )}

              <form onSubmit={handleSubmit} className="mt-5 space-y-4">
                {mode === 'register' && (
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <div>
                      <label htmlFor="fullName" className="block text-xs font-medium text-slate-700 mb-1.5">
                        Nom complet
                      </label>
                      <input
                        id="fullName"
                        type="text"
                        required
                        value={fullName}
                        onChange={(e) => setFullName(e.target.value)}
                        placeholder="Ex. Camille Laurent"
                        className="w-full min-h-[44px] rounded-xl border border-slate-200 bg-white px-3.5 text-sm text-[#0B132B] focus:border-[#6D28D9] focus:outline-none"
                      />
                    </div>
                    <div>
                      <label htmlFor="companyName" className="block text-xs font-medium text-slate-700 mb-1.5">
                        Entreprise / boutique
                      </label>
                      <input
                        id="companyName"
                        type="text"
                        required
                        value={companyName}
                        onChange={(e) => setCompanyName(e.target.value)}
                        placeholder="Ex. Maison Nova"
                        className="w-full min-h-[44px] rounded-xl border border-slate-200 bg-white px-3.5 text-sm text-[#0B132B] focus:border-[#6D28D9] focus:outline-none"
                      />
                    </div>
                  </div>
                )}

                <div>
                  <label htmlFor="email" className="block text-xs font-medium text-slate-700 mb-1.5">
                    Adresse e-mail professionnelle
                  </label>
                  <input
                    id="email"
                    type="email"
                    required
                    autoComplete="email"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="nom@entreprise.com"
                    className="w-full min-h-[44px] rounded-xl border border-slate-200 bg-white px-3.5 text-sm text-[#0B132B] focus:border-[#6D28D9] focus:outline-none"
                  />
                </div>

                <div>
                  <label htmlFor="password" className="block text-xs font-medium text-slate-700 mb-1.5">
                    Mot de passe
                  </label>
                  <input
                    id="password"
                    type="password"
                    required
                    minLength={mode === 'register' ? 8 : 1}
                    autoComplete={mode === 'login' ? 'current-password' : 'new-password'}
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    placeholder={mode === 'register' ? 'Minimum 8 caractères' : 'Votre mot de passe'}
                    className="w-full min-h-[44px] rounded-xl border border-slate-200 bg-white px-3.5 text-sm text-[#0B132B] focus:border-[#6D28D9] focus:outline-none"
                  />
                </div>

                {mode === 'register' && (
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <div>
                      <label htmlFor="sector" className="block text-xs font-medium text-slate-700 mb-1.5">
                        Secteur d’activité
                      </label>
                      <select
                        id="sector"
                        value={sector}
                        onChange={(e) => setSector(e.target.value)}
                        className="w-full min-h-[44px] rounded-xl border border-slate-200 bg-white px-3 text-sm text-[#0B132B] focus:border-[#6D28D9] focus:outline-none"
                      >
                        {SECTORS.map((s) => (
                          <option key={s} value={s}>
                            {s}
                          </option>
                        ))}
                      </select>
                    </div>
                    <div>
                      <label htmlFor="country" className="block text-xs font-medium text-slate-700 mb-1.5">
                        Pays / marché
                      </label>
                      <select
                        id="country"
                        value={country}
                        onChange={(e) => setCountry(e.target.value)}
                        className="w-full min-h-[44px] rounded-xl border border-slate-200 bg-white px-3 text-sm text-[#0B132B] focus:border-[#6D28D9] focus:outline-none"
                      >
                        {COUNTRIES.map((c) => (
                          <option key={c} value={c}>
                            {c}
                          </option>
                        ))}
                      </select>
                    </div>
                    <div>
                      <label htmlFor="currency" className="block text-xs font-medium text-slate-700 mb-1.5">
                        Devise
                      </label>
                      <select
                        id="currency"
                        value={currency}
                        onChange={(e) => setCurrency(e.target.value)}
                        className="w-full min-h-[44px] rounded-xl border border-slate-200 bg-white px-3 text-sm text-[#0B132B] focus:border-[#6D28D9] focus:outline-none"
                      >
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
                      <label htmlFor="language" className="block text-xs font-medium text-slate-700 mb-1.5">
                        Langue IA
                      </label>
                      <select
                        id="language"
                        value={language}
                        onChange={(e) => setLanguage(e.target.value)}
                        className="w-full min-h-[44px] rounded-xl border border-slate-200 bg-white px-3 text-sm text-[#0B132B] focus:border-[#6D28D9] focus:outline-none"
                      >
                        <option value="Français">Français</option>
                        <option value="English">English</option>
                        <option value="Español">Español</option>
                        <option value="Deutsch">Deutsch</option>
                        <option value="Português">Português</option>
                      </select>
                    </div>
                  </div>
                )}

                <button
                  type="submit"
                  disabled={submitting}
                  className="mt-2 w-full min-h-[48px] rounded-xl bg-[#6D28D9] px-4 py-3 text-sm font-semibold text-white hover:bg-[#5B21B6] disabled:opacity-60 transition-colors flex items-center justify-center gap-2"
                >
                  {submitting
                    ? 'Chargement...'
                    : mode === 'register'
                      ? 'Créer mon compte et démarrer'
                      : 'Se connecter'}
                  {!submitting && <ArrowRight className="h-4 w-4" aria-hidden="true" />}
                </button>
              </form>

              <div className="mt-5 pt-4 border-t border-slate-100 flex items-start gap-2.5 text-xs text-slate-500">
                <ShieldCheck className="h-4 w-4 shrink-0 text-[#6D28D9] mt-0.5" aria-hidden="true" />
                <p>
                  Mots de passe hachés côté serveur (scrypt), jetons signés conservés uniquement en
                  mémoire de session et isolation stricte de vos données marketing.
                </p>
              </div>
            </div>
          </div>
        </section>

        {/* Capabilities strip */}
        <section id="fonctionnalites" className="mt-16 pt-12 border-t border-slate-200">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-center">
            <div className="lg:col-span-5 overflow-hidden rounded-2xl border border-slate-200 bg-slate-100 aspect-[4/3]">
              <img
                src="/src/assets/images/feature_social_studio_1798134708742.jpg"
                alt="Studio de création marketing et gestion sur tablette et smartphone"
                referrerPolicy="no-referrer"
                className="h-full w-full object-cover"
              />
            </div>
            <div className="lg:col-span-7">
              <h2 className="font-display text-2xl sm:text-3xl font-bold text-[#0B132B]">
                Huit modules connectés pour piloter votre croissance
              </h2>
              <div className="mt-6 grid grid-cols-1 sm:grid-cols-2 gap-x-8 gap-y-5 text-sm">
                {[
                  ['01. Posts sociaux IA', 'Publications optimisées pour Facebook, Instagram et TikTok avec hashtags et créneau conseillé.'],
                  ['02. Publicités pros', 'Campagnes Meta Ads, Google Ads et TikTok Ads prêtes à copier dans votre régie.'],
                  ['03. Fiches produits SEO', 'Descriptions complètes, bénéfices clés, FAQ et mots-clés e-commerce.'],
                  ['04. Stratégies 30 jours', 'Positionnement, canaux prioritaires, piliers éditoriaux et plan hebdomadaire.'],
                  ['05. CRM prospects & clients', 'Suivi du pipeline commercial, statuts, valeurs estimées et export CSV.'],
                  ['06. Planificateur social', 'Agenda éditorial complet avec suivi brouillon, planifié et publié.'],
                  ['07. Statistiques réelles', 'Tableau de bord calculé directement sur vos contenus, leads et conversions.'],
                  ['08. Assistant IA intégré', 'Conseiller conversationnel connecté au contexte de votre entreprise.'],
                ].map(([title, desc]) => (
                  <div key={title} className="pb-4 border-b border-slate-200/80">
                    <h3 className="font-display font-semibold text-[#0B132B]">{title}</h3>
                    <p className="mt-1 text-slate-600 leading-relaxed">{desc}</p>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </section>

        {/* Pricing overview */}
        <section id="tarifs" className="mt-16 pt-12 border-t border-slate-200">
          <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
            <div>
              <h2 className="font-display text-2xl sm:text-3xl font-bold text-[#0B132B]">
                Quatre formules transparentes
              </h2>
              <p className="mt-1.5 text-sm text-slate-600">
                Tous les comptes démarrent par un essai gratuit de 14 jours sans engagement.
              </p>
            </div>
            <span className="text-xs font-medium text-slate-500">
              Mensuel · -20 % en annuel
            </span>
          </div>

          <div className="mt-8 grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-5">
            {PLANS.map((plan) => (
              <div
                key={plan.id}
                className={`flex flex-col rounded-2xl border p-5 bg-white ${
                  plan.recommended
                    ? 'border-[#6D28D9] ring-1 ring-[#6D28D9]/20'
                    : 'border-slate-200'
                }`}
              >
                <div className="flex items-baseline justify-between gap-2">
                  <h3 className="font-display text-lg font-bold text-[#0B132B]">{plan.name}</h3>
                  {plan.recommended && (
                    <span className="text-xs font-semibold text-[#6D28D9]">Populaire</span>
                  )}
                </div>
                <p className="mt-1 text-xs text-slate-500">{plan.target}</p>

                <div className="mt-4 flex items-baseline gap-1">
                  <span className="font-display text-3xl font-bold text-[#0B132B] tabular-nums">
                    {plan.priceMonthly} €
                  </span>
                  <span className="text-xs text-slate-500">/mois</span>
                </div>

                <ul className="mt-5 flex-1 space-y-2.5 text-sm text-slate-600">
                  {plan.highlights.map((item) => (
                    <li key={item} className="flex items-start gap-2">
                      <Check className="h-4 w-4 shrink-0 text-[#6D28D9] mt-0.5" aria-hidden="true" />
                      <span>{item}</span>
                    </li>
                  ))}
                </ul>

                <button
                  type="button"
                  onClick={() => {
                    setMode('register');
                    window.scrollTo({ top: 0, behavior: 'smooth' });
                  }}
                  className={`mt-6 w-full min-h-[44px] rounded-xl px-4 py-2.5 text-sm font-medium transition-colors ${
                    plan.recommended
                      ? 'bg-[#6D28D9] text-white hover:bg-[#5B21B6]'
                      : 'bg-[#0B132B] text-white hover:bg-[#142042]'
                  }`}
                >
                  Essayer 14 jours
                </button>
              </div>
            ))}
          </div>
        </section>

        {/* Android section */}
        <section
          id="android"
          className="mt-16 rounded-2xl bg-[#0B132B] p-6 sm:p-8 text-white flex flex-col md:flex-row md:items-center justify-between gap-6"
        >
          <div className="max-w-2xl">
            <p className="text-xs text-violet-300">Application mobile Android · PWA & APK</p>
            <h2 className="mt-1.5 font-display text-2xl font-bold">
              Installez AI Marketing Pro sur votre smartphone Android
            </h2>
            <p className="mt-2 text-sm text-slate-300 leading-relaxed">
              Interface légère optimisée pour les écrans tactiles et les appareils Android modestes.
              Installable directement depuis Chrome en mode PWA plein écran, et prête à être compilée
              en APK natif grâce à la configuration Capacitor incluse dans le code source.
            </p>
          </div>
          <div className="flex items-center gap-3 shrink-0">
            <PWAInstallButton variant="primary" />
          </div>
        </section>
      </main>

      <footer className="mt-14 border-t border-slate-200 bg-white">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 py-6 flex flex-col sm:flex-row items-center justify-between gap-3 text-xs text-slate-500">
          <span>AI Marketing Pro · Suite marketing IA pour entrepreneurs et PME</span>
          <span className="inline-flex items-center gap-1.5">
            <Lock className="h-3.5 w-3.5" aria-hidden="true" />
            Données isolées par compte · API IA côté serveur
          </span>
        </div>
      </footer>
    </div>
  );
}

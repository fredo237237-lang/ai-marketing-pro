import { Check, CreditCard, Lock, ShieldCheck, X } from 'lucide-react';
import { type FormEvent, useState } from 'react';
import { api } from '../lib/api';
import {
  getPlanById,
  PLANS,
  type PlanDefinition,
  type SubscriptionPlanId,
  type UserProfile,
} from '../types/marketing';

interface BillingViewProps {
  profile: UserProfile;
  onProfileUpdated: (profile: UserProfile) => void;
  onToast: (message: string, tone?: 'success' | 'error') => void;
}

const STATUS_TEXT: Record<UserProfile['subscription']['status'], string> = {
  trial: 'Essai gratuit actif',
  active: 'Abonnement actif',
  cancelled: 'Abonnement annulé',
  past_due: 'Renouvellement requis',
};

export function BillingView({ profile, onProfileUpdated, onToast }: BillingViewProps) {
  const [billingCycle, setBillingCycle] = useState<'monthly' | 'annual'>(
    profile.subscription.billingCycle
  );
  const [checkoutPlan, setCheckoutPlan] = useState<PlanDefinition | null>(null);
  const [cardHolder, setCardHolder] = useState(profile.fullName);
  const [cardLast4, setCardLast4] = useState('4242');
  const [cardBrand, setCardBrand] = useState('Visa');
  const [processing, setProcessing] = useState(false);
  const [cancelling, setCancelling] = useState(false);

  const currentPlan = getPlanById(profile.subscription.planId);
  const trialDaysLeft = Math.max(
    0,
    Math.ceil((new Date(profile.subscription.trialEndsAt).getTime() - Date.now()) / (1000 * 60 * 60 * 24))
  );

  function computeDisplayPrice(plan: PlanDefinition) {
    if (billingCycle === 'annual') {
      return Math.round(plan.priceMonthly * 0.8);
    }
    return plan.priceMonthly;
  }

  async function handleConfirmCheckout(e: FormEvent) {
    e.preventDefault();
    if (!checkoutPlan) return;
    setProcessing(true);
    try {
      const sanitizedLast4 = cardLast4.replace(/\D/g, '').slice(-4).padStart(4, '0');
      const res = await api.checkoutSubscription({
        planId: checkoutPlan.id as SubscriptionPlanId,
        billingCycle,
        cardLast4: sanitizedLast4,
        cardBrand,
      });
      onProfileUpdated(res.profile);
      setCheckoutPlan(null);
      onToast(`Abonnement ${checkoutPlan.name} activé avec succès.`, 'success');
    } catch (err) {
      onToast(err instanceof Error ? err.message : 'Erreur lors du paiement.', 'error');
    } finally {
      setProcessing(false);
    }
  }

  async function handleCancel() {
    setCancelling(true);
    try {
      const res = await api.cancelSubscription();
      onProfileUpdated(res.profile);
      onToast('Votre abonnement a été annulé.', 'success');
    } catch (err) {
      onToast(err instanceof Error ? err.message : 'Erreur d’annulation.', 'error');
    } finally {
      setCancelling(false);
    }
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <h1 className="font-display text-2xl sm:text-3xl font-bold tracking-tight text-[#0B132B]">
            Abonnement et paiement
          </h1>
          <p className="mt-1 text-sm text-slate-600">
            Offre actuelle : <strong className="text-[#0B132B]">{currentPlan.name}</strong> ·{' '}
            {STATUS_TEXT[profile.subscription.status]}
            {profile.subscription.status === 'trial' ? ` (${trialDaysLeft} jour(s) restant(s))` : ''}
          </p>
        </div>

        {/* Billing cycle switcher */}
        <div className="inline-flex items-center gap-1 rounded-xl bg-slate-100 p-1 shrink-0">
          <button
            type="button"
            onClick={() => setBillingCycle('monthly')}
            className={`min-h-[38px] rounded-lg px-3.5 text-xs font-medium transition-colors whitespace-nowrap ${
              billingCycle === 'monthly' ? 'bg-[#0B132B] text-white' : 'text-slate-600'
            }`}
          >
            Mensuel
          </button>
          <button
            type="button"
            onClick={() => setBillingCycle('annual')}
            className={`min-h-[38px] rounded-lg px-3.5 text-xs font-medium transition-colors whitespace-nowrap ${
              billingCycle === 'annual' ? 'bg-[#0B132B] text-white' : 'text-slate-600'
            }`}
          >
            Annuel (-20 %)
          </button>
        </div>
      </div>

      {/* Current subscription summary */}
      <div className="rounded-2xl bg-[#0B132B] p-5 sm:p-6 text-white flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <p className="text-xs text-violet-200">
            {STATUS_TEXT[profile.subscription.status]} · Facturation{' '}
            {profile.subscription.billingCycle === 'annual' ? 'annuelle' : 'mensuelle'}
          </p>
          <h2 className="mt-1 font-display text-xl font-bold">
            Plan {currentPlan.name} — {currentPlan.priceMonthly} €/mois
          </h2>
          <p className="mt-1 text-xs text-slate-300 tabular-nums">
            Quotas : {profile.subscription.aiCreditsUsed}/{currentPlan.aiMonthlyQuota} générations IA ·{' '}
            {currentPlan.maxLeads.toLocaleString('fr-FR')} prospects ·{' '}
            {currentPlan.maxScheduledPosts.toLocaleString('fr-FR')} publications
          </p>
        </div>
        <div className="flex items-center gap-3 shrink-0">
          {profile.subscription.status === 'active' && (
            <button
              type="button"
              disabled={cancelling}
              onClick={handleCancel}
              className="min-h-[42px] rounded-xl border border-white/25 px-4 py-2 text-xs font-medium text-white hover:bg-white/10 transition-colors"
            >
              {cancelling ? 'Annulation...' : 'Annuler le renouvellement'}
            </button>
          )}
        </div>
      </div>

      {/* 4 Plans */}
      <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-4 gap-5">
        {PLANS.map((plan) => {
          const isCurrent =
            profile.subscription.planId === plan.id && profile.subscription.status === 'active';
          const price = computeDisplayPrice(plan);
          return (
            <div
              key={plan.id}
              className={`flex flex-col rounded-2xl border bg-white p-5 ${
                plan.recommended ? 'border-[#6D28D9] ring-1 ring-[#6D28D9]/20' : 'border-slate-200'
              }`}
            >
              <div className="flex items-baseline justify-between gap-2">
                <h3 className="font-display text-lg font-bold text-[#0B132B]">{plan.name}</h3>
                {plan.recommended && (
                  <span className="text-xs font-semibold text-[#6D28D9]">Recommandé</span>
                )}
              </div>
              <p className="mt-1 text-xs text-slate-500">{plan.target}</p>

              <div className="mt-4 flex items-baseline gap-1">
                <span className="font-display text-3xl font-bold text-[#0B132B] tabular-nums">
                  {price} €
                </span>
                <span className="text-xs text-slate-500">/mois</span>
              </div>
              {billingCycle === 'annual' && (
                <p className="mt-0.5 text-[11px] text-slate-500 tabular-nums">
                  Facturé {price * 12} €/an (-20 %)
                </p>
              )}

              <ul className="mt-5 flex-1 space-y-2.5 text-xs text-slate-600">
                {plan.highlights.map((h) => (
                  <li key={h} className="flex items-start gap-2">
                    <Check className="h-4 w-4 shrink-0 text-[#6D28D9] mt-0.5" aria-hidden="true" />
                    <span>{h}</span>
                  </li>
                ))}
              </ul>

              <button
                type="button"
                disabled={isCurrent}
                onClick={() => setCheckoutPlan(plan)}
                className={`mt-6 w-full min-h-[44px] rounded-xl px-4 py-2.5 text-sm font-medium transition-colors ${
                  isCurrent
                    ? 'bg-slate-100 text-slate-500 cursor-default'
                    : plan.recommended
                      ? 'bg-[#6D28D9] text-white hover:bg-[#5B21B6]'
                      : 'bg-[#0B132B] text-white hover:bg-[#142042]'
                }`}
              >
                {isCurrent ? 'Plan actif' : `Choisir ${plan.name}`}
              </button>
            </div>
          );
        })}
      </div>

      {/* Invoices */}
      <div className="rounded-2xl border border-slate-200 bg-white overflow-hidden">
        <div className="px-5 py-4 border-b border-slate-100 flex items-center justify-between">
          <h2 className="font-display text-base font-bold text-[#0B132B]">
            Historique de facturation
          </h2>
          <span className="text-xs text-slate-500 tabular-nums">
            {profile.invoices.length} document(s)
          </span>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead className="border-b border-slate-100 bg-slate-50 text-xs font-semibold text-slate-600">
              <tr>
                <th className="px-5 py-3">Référence</th>
                <th className="px-5 py-3">Date</th>
                <th className="px-5 py-3">Plan</th>
                <th className="px-5 py-3">Statut</th>
                <th className="px-5 py-3 text-right">Montant</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 text-xs">
              {profile.invoices.map((inv) => (
                <tr key={inv.id}>
                  <td className="px-5 py-3 font-mono text-[#0B132B]">{inv.reference}</td>
                  <td className="px-5 py-3 text-slate-600 tabular-nums">
                    {new Date(inv.date).toLocaleDateString('fr-FR')}
                  </td>
                  <td className="px-5 py-3 capitalize text-[#0B132B]">{inv.planId}</td>
                  <td className="px-5 py-3 font-medium text-slate-700">
                    {inv.status === 'trial' ? 'Essai gratuit' : inv.status === 'paid' ? 'Payé' : 'Remboursé'}
                  </td>
                  <td className="px-5 py-3 text-right font-mono text-[#0B132B] tabular-nums">
                    {inv.amount} €
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {/* Checkout / Payment Modal */}
      {checkoutPlan && (
        <div
          className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-[#0B132B]/75 p-0 sm:p-4"
          role="dialog"
          aria-modal="true"
          aria-label="Finaliser l’abonnement"
        >
          <div className="w-full max-w-md rounded-t-3xl sm:rounded-2xl bg-white p-6 border border-slate-200">
            <div className="flex items-start justify-between gap-3">
              <div>
                <h3 className="font-display text-lg font-bold text-[#0B132B]">
                  Passer à l’offre {checkoutPlan.name}
                </h3>
                <p className="mt-0.5 text-xs text-slate-500 tabular-nums">
                  {billingCycle === 'annual'
                    ? `${Math.round(checkoutPlan.priceMonthly * 12 * 0.8)} € facturé aujourd’hui (annuel -20 %)`
                    : `${checkoutPlan.priceMonthly} € / mois sans engagement`}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setCheckoutPlan(null)}
                aria-label="Fermer"
                className="flex h-9 w-9 items-center justify-center rounded-lg text-slate-500 hover:bg-slate-100"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <form onSubmit={handleConfirmCheckout} className="mt-5 space-y-4">
              <div>
                <label htmlFor="cardHolder" className="block text-xs font-medium text-slate-700 mb-1">
                  Titulaire de la carte
                </label>
                <input
                  id="cardHolder"
                  required
                  value={cardHolder}
                  onChange={(e) => setCardHolder(e.target.value)}
                  className="w-full min-h-[44px] rounded-xl border border-slate-200 px-3 text-sm"
                />
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label htmlFor="cardBrand" className="block text-xs font-medium text-slate-700 mb-1">
                    Moyen de paiement
                  </label>
                  <select
                    id="cardBrand"
                    value={cardBrand}
                    onChange={(e) => setCardBrand(e.target.value)}
                    className="w-full min-h-[44px] rounded-xl border border-slate-200 px-2.5 text-sm bg-white"
                  >
                    <option value="Visa">Visa</option>
                    <option value="Mastercard">Mastercard</option>
                    <option value="Google Play Billing">Google Play Billing</option>
                    <option value="Mobile Money">Mobile Money</option>
                  </select>
                </div>
                <div>
                  <label htmlFor="cardLast4" className="block text-xs font-medium text-slate-700 mb-1">
                    4 derniers chiffres
                  </label>
                  <input
                    id="cardLast4"
                    required
                    maxLength={4}
                    pattern="\d{4}"
                    value={cardLast4}
                    onChange={(e) => setCardLast4(e.target.value.replace(/\D/g, '').slice(0, 4))}
                    placeholder="4242"
                    className="w-full min-h-[44px] rounded-xl border border-slate-200 px-3 font-mono text-sm tabular-nums"
                  />
                </div>
              </div>

              <div className="rounded-xl bg-slate-50 border border-slate-200 p-3.5 text-xs text-slate-600 flex items-start gap-2.5">
                <ShieldCheck className="h-4 w-4 shrink-0 text-[#6D28D9] mt-0.5" aria-hidden="true" />
                <p>
                  Mode validation sécurisé (test) : aucun numéro de carte complet n’est collecté ni
                  débité tant que votre compte Stripe ou Google Play Billing de production n’est pas
                  connecté.
                </p>
              </div>

              <button
                type="submit"
                disabled={processing}
                className="w-full min-h-[48px] rounded-xl bg-[#6D28D9] px-4 py-3 text-sm font-semibold text-white hover:bg-[#5B21B6] disabled:opacity-60 flex items-center justify-center gap-2"
              >
                <CreditCard className="h-4 w-4" aria-hidden="true" />
                {processing ? 'Activation...' : `Confirmer (${checkoutPlan.name})`}
              </button>

              <p className="flex items-center justify-center gap-1.5 text-[11px] text-slate-500">
                <Lock className="h-3 w-3" aria-hidden="true" />
                Changement de formule et facturation vérifiés côté serveur
              </p>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}

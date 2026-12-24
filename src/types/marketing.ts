export type SubscriptionPlanId = 'starter' | 'professional' | 'business' | 'enterprise';
export type SubscriptionStatus = 'trial' | 'active' | 'cancelled' | 'past_due';

export interface PlanDefinition {
  id: SubscriptionPlanId;
  name: string;
  target: string;
  priceMonthly: number;
  currency: string;
  aiMonthlyQuota: number;
  maxTeamSeats: number;
  maxScheduledPosts: number;
  maxLeads: number;
  highlights: string[];
  recommended?: boolean;
}

export interface UserSubscription {
  planId: SubscriptionPlanId;
  status: SubscriptionStatus;
  trialEndsAt: string;
  currentPeriodStart: string;
  currentPeriodEnd: string;
  aiCreditsUsed: number;
  billingCycle: 'monthly' | 'annual';
  paymentMethodLast4: string | null;
  paymentBrand: string | null;
  autoRenew: boolean;
}

export interface InvoiceRecord {
  id: string;
  date: string;
  amount: number;
  currency: string;
  planId: SubscriptionPlanId;
  status: 'paid' | 'trial' | 'refunded';
  reference: string;
}

export interface UserProfile {
  id: string;
  email: string;
  fullName: string;
  companyName: string;
  sector: string;
  country: string;
  currency: string;
  language: string;
  website?: string;
  brandVoice?: string;
  createdAt: string;
  subscription: UserSubscription;
  invoices: InvoiceRecord[];
}

export type ContentKind = 'social_post' | 'ad_copy' | 'product_description' | 'strategy';
export type SocialPlatform = 'Facebook' | 'Instagram' | 'TikTok';

export interface GeneratedContentItem {
  id: string;
  kind: ContentKind;
  title: string;
  platform?: SocialPlatform | 'Meta Ads' | 'Google Ads' | 'TikTok Ads' | 'Multi-canal';
  language: string;
  tone: string;
  promptSummary: string;
  body: string;
  hashtags?: string[];
  callToAction?: string;
  structuredData?: Record<string, unknown>;
  createdAt: string;
}

export type LeadStatus = 'prospect' | 'contacte' | 'qualifie' | 'client' | 'perdu';

export interface LeadRecord {
  id: string;
  fullName: string;
  company: string;
  email: string;
  phone: string;
  source: string;
  status: LeadStatus;
  estimatedValue: number;
  notes: string;
  lastContactAt?: string;
  createdAt: string;
  updatedAt: string;
}

export type ScheduledStatus = 'planifie' | 'publie' | 'brouillon' | 'annule';

export interface ScheduledPost {
  id: string;
  title: string;
  platform: SocialPlatform;
  content: string;
  hashtags: string[];
  scheduledFor: string; // ISO datetime
  status: ScheduledStatus;
  sourceContentId?: string;
  createdAt: string;
}

export interface AssistantMessage {
  id: string;
  role: 'user' | 'assistant';
  text: string;
  createdAt: string;
}

export interface WorkspaceData {
  contents: GeneratedContentItem[];
  leads: LeadRecord[];
  scheduledPosts: ScheduledPost[];
  assistantMessages: AssistantMessage[];
}

export const PLANS: PlanDefinition[] = [
  {
    id: 'starter',
    name: 'Starter',
    target: 'Pour indépendants et commerces locaux',
    priceMonthly: 19,
    currency: 'EUR',
    aiMonthlyQuota: 60,
    maxTeamSeats: 1,
    maxScheduledPosts: 30,
    maxLeads: 250,
    highlights: [
      '60 générations IA par mois',
      'Posts Facebook, Instagram et TikTok',
      'Descriptions produits optimisées',
      'Jusqu’à 250 prospects et clients',
      'Planificateur 30 publications/mois',
    ],
  },
  {
    id: 'professional',
    name: 'Professional',
    target: 'Pour entrepreneurs en croissance',
    priceMonthly: 49,
    currency: 'EUR',
    aiMonthlyQuota: 250,
    maxTeamSeats: 3,
    maxScheduledPosts: 150,
    maxLeads: 1500,
    recommended: true,
    highlights: [
      '250 générations IA par mois',
      'Publicités Meta, Google et TikTok Ads',
      'Stratégies marketing personnalisées',
      'Jusqu’à 1 500 prospects et clients',
      'Planificateur 150 publications/mois',
      'Assistant IA dédié illimité (quota mensuel)',
    ],
  },
  {
    id: 'business',
    name: 'Business',
    target: 'Pour PME et boutiques multi-canaux',
    priceMonthly: 99,
    currency: 'EUR',
    aiMonthlyQuota: 800,
    maxTeamSeats: 10,
    maxScheduledPosts: 600,
    maxLeads: 10000,
    highlights: [
      '800 générations IA par mois',
      'Tous les générateurs & stratégies avancées',
      'Export CSV des prospects et contenus',
      'Jusqu’à 10 000 prospects et clients',
      'Planificateur 600 publications/mois',
      'Support prioritaire sous 4h',
    ],
  },
  {
    id: 'enterprise',
    name: 'Enterprise',
    target: 'Pour agences et groupes internationaux',
    priceMonthly: 299,
    currency: 'EUR',
    aiMonthlyQuota: 5000,
    maxTeamSeats: 50,
    maxScheduledPosts: 5000,
    maxLeads: 100000,
    highlights: [
      '5 000 générations IA par mois',
      'Multi-marques et localisation internationale',
      'CRM étendu jusqu’à 100 000 fiches',
      'Planification illimitée (5 000/mois)',
      'Accompagnement stratégique dédié',
      'Export de données & conformité RGPD',
    ],
  },
];

export function getPlanById(id: SubscriptionPlanId): PlanDefinition {
  return PLANS.find((p) => p.id === id) ?? PLANS[0];
}

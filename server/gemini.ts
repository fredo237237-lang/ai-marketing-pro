import { GoogleGenAI } from '@google/genai';
import type { AssistantMessage, UserProfile } from '../src/types/marketing.ts';

function getClient(): GoogleGenAI {
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey || apiKey.trim() === '') {
    throw new Error('GEMINI_API_KEY_MISSING');
  }
  return new GoogleGenAI({
    apiKey,
    httpOptions: { headers: { 'User-Agent': 'aistudio-build' } },
  });
}

function buildBrandContext(profile: UserProfile): string {
  return [
    `Entreprise : ${profile.companyName}`,
    `Secteur : ${profile.sector}`,
    `Pays/marché : ${profile.country}`,
    `Ton de marque : ${profile.brandVoice || 'Professionnel, clair et orienté conversion'}`,
    profile.website ? `Site web : ${profile.website}` : '',
  ]
    .filter(Boolean)
    .join(' | ');
}

function safeParseJson<T>(text: string | undefined, fallbackError: string): T {
  const raw = (text ?? '').trim();
  if (!raw) throw new Error(fallbackError);
  try {
    return JSON.parse(raw) as T;
  } catch {
    // Attempt stripping accidental markdown code fences
    const cleaned = raw.replace(/^```(?:json)?\s*/i, '').replace(/\s*```$/, '').trim();
    return JSON.parse(cleaned) as T;
  }
}

export interface SocialPostOutput {
  headline: string;
  body: string;
  hashtags: string[];
  callToAction: string;
  visualIdea: string;
  bestTimeToPost: string;
}

export async function generateSocialPost(
  profile: UserProfile,
  params: {
    platform: 'Facebook' | 'Instagram' | 'TikTok';
    topic: string;
    audience: string;
    objective: string;
    tone: string;
    language: string;
  }
): Promise<SocialPostOutput> {
  const ai = getClient();
  const interaction = await ai.interactions.create({
    model: 'gemini-helium',
    system_instruction:
      'Tu es un directeur créatif social media senior spécialisé dans la croissance des entreprises et commerçants. ' +
      'Adapte strictement le format aux codes de la plateforme demandée (Facebook : structuré et conversationnel ; Instagram : accroche visuelle, sauts de ligne nets, hashtags ciblés ; TikTok : hook 3 secondes, script/caption rythmé et CTA court). ' +
      'Réponds uniquement en JSON valide conforme au schéma fourni.',
    input: [
      `Contexte marque : ${buildBrandContext(profile)}`,
      `Plateforme : ${params.platform}`,
      `Sujet / offre : ${params.topic}`,
      `Audience cible : ${params.audience}`,
      `Objectif : ${params.objective}`,
      `Ton souhaité : ${params.tone}`,
      `Langue de rédaction : ${params.language}`,
      `Génère une publication prête à publier avec une accroche forte, un corps engageant, 5 à 8 hashtags pertinents sans doublons, un appel à l’action concret, une idée de visuel/tournage et le meilleur créneau horaire conseillé.`,
    ].join('\n'),
    store: false,
    response_format: {
      type: 'text',
      mime_type: 'application/json',
      schema: {
        type: 'object',
        properties: {
          headline: { type: 'string' },
          body: { type: 'string' },
          hashtags: { type: 'array', items: { type: 'string' } },
          callToAction: { type: 'string' },
          visualIdea: { type: 'string' },
          bestTimeToPost: { type: 'string' },
        },
        required: ['headline', 'body', 'hashtags', 'callToAction', 'visualIdea', 'bestTimeToPost'],
      },
    },
  });

  return safeParseJson<SocialPostOutput>(interaction.output_text, 'EMPTY_AI_RESPONSE');
}

export interface AdCopyOutput {
  campaignTitle: string;
  primaryText: string;
  headline: string;
  description: string;
  callToAction: string;
  angle: string;
  audienceSuggestions: string[];
  creativeBrief: string;
  budgetTip: string;
}

export async function generateAdCopy(
  profile: UserProfile,
  params: {
    platform: 'Meta Ads' | 'Google Ads' | 'TikTok Ads';
    productName: string;
    offer: string;
    audience: string;
    budget: string;
    tone: string;
    language: string;
  }
): Promise<AdCopyOutput> {
  const ai = getClient();
  const interaction = await ai.interactions.create({
    model: 'gemini-helium',
    system_instruction:
      'Tu es un media buyer senior et copywriter à la réponse directe. ' +
      'Écris des annonces conformes aux règles publicitaires (pas de promesses irréalistes), orientées CTR et conversion. ' +
      'Réponds uniquement en JSON valide conforme au schéma.',
    input: [
      `Contexte marque : ${buildBrandContext(profile)}`,
      `Régie publicitaire : ${params.platform}`,
      `Produit / service : ${params.productName}`,
      `Offre / avantage clé : ${params.offer}`,
      `Audience cible : ${params.audience}`,
      `Budget indicatif : ${params.budget}`,
      `Ton : ${params.tone}`,
      `Langue : ${params.language}`,
      `Génère un concept de campagne complet prêt à importer dans le gestionnaire de publicités.`,
    ].join('\n'),
    store: false,
    response_format: {
      type: 'text',
      mime_type: 'application/json',
      schema: {
        type: 'object',
        properties: {
          campaignTitle: { type: 'string' },
          primaryText: { type: 'string' },
          headline: { type: 'string' },
          description: { type: 'string' },
          callToAction: { type: 'string' },
          angle: { type: 'string' },
          audienceSuggestions: { type: 'array', items: { type: 'string' } },
          creativeBrief: { type: 'string' },
          budgetTip: { type: 'string' },
        },
        required: [
          'campaignTitle',
          'primaryText',
          'headline',
          'description',
          'callToAction',
          'angle',
          'audienceSuggestions',
          'creativeBrief',
          'budgetTip',
        ],
      },
    },
  });

  return safeParseJson<AdCopyOutput>(interaction.output_text, 'EMPTY_AI_RESPONSE');
}

export interface ProductDescriptionOutput {
  seoTitle: string;
  shortPitch: string;
  fullDescription: string;
  keyBenefits: string[];
  faq: Array<{ question: string; answer: string }>;
  keywords: string[];
}

export async function generateProductDescription(
  profile: UserProfile,
  params: {
    productName: string;
    category: string;
    price: string;
    features: string;
    audience: string;
    tone: string;
    language: string;
  }
): Promise<ProductDescriptionOutput> {
  const ai = getClient();
  const interaction = await ai.interactions.create({
    model: 'gemini-helium',
    system_instruction:
      'Tu es un expert e-commerce et SEO international. Transforme des caractéristiques brutes en fiche produit persuasive, structurée et prête pour Shopify, WooCommerce ou marketplace. ' +
      'Réponds uniquement en JSON valide conforme au schéma.',
    input: [
      `Contexte marque : ${buildBrandContext(profile)}`,
      `Nom du produit : ${params.productName}`,
      `Catégorie : ${params.category}`,
      `Prix : ${params.price}`,
      `Caractéristiques principales : ${params.features}`,
      `Client cible : ${params.audience}`,
      `Ton : ${params.tone}`,
      `Langue : ${params.language}`,
    ].join('\n'),
    store: false,
    response_format: {
      type: 'text',
      mime_type: 'application/json',
      schema: {
        type: 'object',
        properties: {
          seoTitle: { type: 'string' },
          shortPitch: { type: 'string' },
          fullDescription: { type: 'string' },
          keyBenefits: { type: 'array', items: { type: 'string' } },
          faq: {
            type: 'array',
            items: {
              type: 'object',
              properties: {
                question: { type: 'string' },
                answer: { type: 'string' },
              },
              required: ['question', 'answer'],
            },
          },
          keywords: { type: 'array', items: { type: 'string' } },
        },
        required: ['seoTitle', 'shortPitch', 'fullDescription', 'keyBenefits', 'faq', 'keywords'],
      },
    },
  });

  return safeParseJson<ProductDescriptionOutput>(interaction.output_text, 'EMPTY_AI_RESPONSE');
}

export interface StrategyOutput {
  executiveSummary: string;
  positioning: string;
  targetPersonas: string[];
  acquisitionChannels: Array<{ channel: string; priority: string; tactic: string }>;
  contentPillars: string[];
  actionPlan30Days: Array<{ week: string; actions: string[] }>;
  kpis: string[];
}

export async function generateMarketingStrategy(
  profile: UserProfile,
  params: {
    goal: string;
    monthlyBudget: string;
    targetMarket: string;
    competitors: string;
    language: string;
  }
): Promise<StrategyOutput> {
  const ai = getClient();
  const interaction = await ai.interactions.create({
    model: 'gemini-helium',
    system_instruction:
      'Tu es un directeur marketing (CMO) international. Construis une stratégie concrète, chiffrable et directement actionnable pour 30 jours selon le budget indiqué. ' +
      'Réponds uniquement en JSON valide conforme au schéma.',
    input: [
      `Contexte marque : ${buildBrandContext(profile)}`,
      `Objectif prioritaire : ${params.goal}`,
      `Budget mensuel : ${params.monthlyBudget}`,
      `Marché cible : ${params.targetMarket}`,
      `Concurrents connus : ${params.competitors || 'Non précisés'}`,
      `Langue : ${params.language}`,
    ].join('\n'),
    store: false,
    response_format: {
      type: 'text',
      mime_type: 'application/json',
      schema: {
        type: 'object',
        properties: {
          executiveSummary: { type: 'string' },
          positioning: { type: 'string' },
          targetPersonas: { type: 'array', items: { type: 'string' } },
          acquisitionChannels: {
            type: 'array',
            items: {
              type: 'object',
              properties: {
                channel: { type: 'string' },
                priority: { type: 'string' },
                tactic: { type: 'string' },
              },
              required: ['channel', 'priority', 'tactic'],
            },
          },
          contentPillars: { type: 'array', items: { type: 'string' } },
          actionPlan30Days: {
            type: 'array',
            items: {
              type: 'object',
              properties: {
                week: { type: 'string' },
                actions: { type: 'array', items: { type: 'string' } },
              },
              required: ['week', 'actions'],
            },
          },
          kpis: { type: 'array', items: { type: 'string' } },
        },
        required: [
          'executiveSummary',
          'positioning',
          'targetPersonas',
          'acquisitionChannels',
          'contentPillars',
          'actionPlan30Days',
          'kpis',
        ],
      },
    },
  });

  return safeParseJson<StrategyOutput>(interaction.output_text, 'EMPTY_AI_RESPONSE');
}

export async function runAssistantChat(
  profile: UserProfile,
  history: AssistantMessage[],
  userMessage: string,
  statsSummary: string
): Promise<string> {
  const ai = getClient();
  const recentHistory = history.slice(-10);

  const formattedTranscript = recentHistory
    .map((m) => `${m.role === 'user' ? 'Utilisateur' : 'Assistant'}: ${m.text}`)
    .join('\n\n');

  const interaction = await ai.interactions.create({
    model: 'gemini-helium',
    system_instruction:
      'Tu es l’assistant IA intégré d’AI Marketing Pro. Tu aides les entrepreneurs, commerçants et PME à automatiser leur marketing, rédiger des textes persuasifs, optimiser leur conversion et piloter leurs campagnes. ' +
      'Donne des réponses claires, structurées, actionnables et directement adaptées à l’entreprise de l’utilisateur. ' +
      `Profil entreprise : ${buildBrandContext(profile)}. ` +
      `Données réelles du tableau de bord : ${statsSummary}.`,
    input: `${formattedTranscript ? `Historique récent:\n${formattedTranscript}\n\n` : ''}Nouvelle question:\n${userMessage}`,
    store: false,
  });

  const text = interaction.output_text?.trim();
  if (!text) {
    throw new Error('EMPTY_AI_RESPONSE');
  }
  return text;
}

import crypto from 'crypto';
import dotenv from 'dotenv';
import express, { type NextFunction, type Request, type Response } from 'express';
import path from 'path';
import { createServer as createViteServer } from 'vite';
import { z } from 'zod';
import type { GeneratedContentItem, LeadRecord, ScheduledPost } from './src/types/marketing.ts';
import { PLANS } from './src/types/marketing.ts';
import {
  generateAdCopy,
  generateMarketingStrategy,
  generateProductDescription,
  generateSocialPost,
  runAssistantChat,
} from './server/gemini.ts';
import {
  addGeneratedContent,
  addLead,
  addScheduledPost,
  appendAssistantMessages,
  cancelSubscription,
  changeSubscriptionPlan,
  clearAssistantMessages,
  consumeAiCredit,
  createUserRecord,
  deleteGeneratedContent,
  deleteLead,
  deleteScheduledPost,
  getUserByEmail,
  getUserById,
  signSessionToken,
  updateLead,
  updateScheduledPost,
  updateUserProfile,
  verifyPassword,
  verifySessionToken,
} from './server/store.ts';

dotenv.config();

interface AuthedRequest extends Request {
  userId?: string;
}

const app = express();
app.disable('x-powered-by');
app.use(express.json({ limit: '1mb' }));

// Security headers (allow iframe preview without X-Frame-Options conflict)
app.use((_req, res, next) => {
  res.setHeader('X-Content-Type-Options', 'nosniff');
  res.setHeader('Referrer-Policy', 'strict-origin-when-cross-origin');
  next();
});

function requireAuth(req: AuthedRequest, res: Response, next: NextFunction): void {
  const header = req.headers.authorization;
  if (!header || !header.startsWith('Bearer ')) {
    res.status(401).json({ error: 'Authentification requise.' });
    return;
  }
  const token = header.slice('Bearer '.length).trim();
  const payload = verifySessionToken(token);
  if (!payload) {
    res.status(401).json({ error: 'Session expirée ou invalide. Veuillez vous reconnecter.' });
    return;
  }
  const user = getUserById(payload.sub);
  if (!user) {
    res.status(401).json({ error: 'Compte introuvable.' });
    return;
  }
  req.userId = payload.sub;
  next();
}

function handleAiError(res: Response, error: unknown): void {
  const msg = error instanceof Error ? error.message : String(error);
  console.error('[AI Marketing Pro Gemini Error]', msg);
  if (msg === 'GEMINI_API_KEY_MISSING') {
    res.status(503).json({
      error:
        'La clé API Gemini n’est pas encore configurée dans les secrets du serveur (Settings > Secrets).',
    });
    return;
  }
  if (msg.includes('API_KEY_INVALID') || msg.includes('PERMISSION_DENIED') || msg.includes('403')) {
    res.status(502).json({
      error: 'Clé API Gemini invalide ou non autorisée. Vérifiez Settings > Secrets.',
    });
    return;
  }
  if (msg.includes('RESOURCE_EXHAUSTED') || msg.includes('429')) {
    res.status(429).json({
      error: 'Quota Gemini temporairement atteint. Réessayez dans quelques instants.',
    });
    return;
  }
  res.status(502).json({
    error: 'Le service IA a rencontré une erreur momentanée. Veuillez réessayer.',
  });
}

// ---------- Auth Routes ----------

const registerSchema = z.object({
  email: z.string().email('Adresse e-mail invalide').max(160),
  password: z.string().min(8, 'Le mot de passe doit contenir au moins 8 caractères').max(128),
  fullName: z.string().min(2).max(100),
  companyName: z.string().min(2).max(120),
  sector: z.string().min(2).max(100),
  country: z.string().min(2).max(80).default('France'),
  currency: z.string().min(3).max(6).default('EUR'),
  language: z.string().min(2).max(40).default('Français'),
});

app.post('/api/auth/register', (req, res) => {
  const parsed = registerSchema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.issues[0]?.message ?? 'Données invalides.' });
    return;
  }
  try {
    const user = createUserRecord(parsed.data);
    const token = signSessionToken(user.profile.id, user.profile.email);
    res.status(201).json({ token, profile: user.profile, workspace: user.workspace });
  } catch (err) {
    if (err instanceof Error && err.message === 'EMAIL_EXISTS') {
      res.status(409).json({ error: 'Un compte existe déjà avec cette adresse e-mail.' });
      return;
    }
    res.status(500).json({ error: 'Impossible de créer le compte.' });
  }
});

const loginSchema = z.object({
  email: z.string().email('Adresse e-mail invalide').max(160),
  password: z.string().min(1).max(128),
});

app.post('/api/auth/login', (req, res) => {
  const parsed = loginSchema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: 'Identifiants invalides.' });
    return;
  }
  const user = getUserByEmail(parsed.data.email);
  if (!user || !verifyPassword(parsed.data.password, user.passwordSalt, user.passwordHash)) {
    res.status(401).json({ error: 'Adresse e-mail ou mot de passe incorrect.' });
    return;
  }
  const token = signSessionToken(user.profile.id, user.profile.email);
  res.json({ token, profile: user.profile, workspace: user.workspace });
});

app.get('/api/auth/me', requireAuth, (req: AuthedRequest, res) => {
  const user = getUserById(req.userId!);
  if (!user) {
    res.status(404).json({ error: 'Compte introuvable.' });
    return;
  }
  res.json({ profile: user.profile, workspace: user.workspace });
});

const profilePatchSchema = z.object({
  fullName: z.string().min(2).max(100).optional(),
  companyName: z.string().min(2).max(120).optional(),
  sector: z.string().min(2).max(100).optional(),
  country: z.string().min(2).max(80).optional(),
  currency: z.string().min(3).max(6).optional(),
  language: z.string().min(2).max(40).optional(),
  website: z.string().max(200).optional(),
  brandVoice: z.string().max(300).optional(),
});

app.patch('/api/profile', requireAuth, (req: AuthedRequest, res) => {
  const parsed = profilePatchSchema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.issues[0]?.message ?? 'Données invalides.' });
    return;
  }
  const updated = updateUserProfile(req.userId!, parsed.data);
  if (!updated) {
    res.status(404).json({ error: 'Compte introuvable.' });
    return;
  }
  res.json({ profile: updated });
});

// ---------- Plans & Subscription Routes ----------

app.get('/api/plans', (_req, res) => {
  res.json({ plans: PLANS });
});

const checkoutSchema = z.object({
  planId: z.enum(['starter', 'professional', 'business', 'enterprise']),
  billingCycle: z.enum(['monthly', 'annual']),
  cardLast4: z
    .string()
    .regex(/^\d{4}$/, 'Les 4 derniers chiffres sont requis')
    .optional(),
  cardBrand: z.string().max(40).optional(),
});

app.post('/api/subscription/checkout', requireAuth, (req: AuthedRequest, res) => {
  const parsed = checkoutSchema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.issues[0]?.message ?? 'Requête invalide.' });
    return;
  }
  const updated = changeSubscriptionPlan(
    req.userId!,
    parsed.data.planId,
    parsed.data.billingCycle,
    parsed.data.cardLast4,
    parsed.data.cardBrand
  );
  if (!updated) {
    res.status(404).json({ error: 'Compte introuvable.' });
    return;
  }
  res.json({ profile: updated });
});

app.post('/api/subscription/cancel', requireAuth, (req: AuthedRequest, res) => {
  const updated = cancelSubscription(req.userId!);
  if (!updated) {
    res.status(404).json({ error: 'Compte introuvable.' });
    return;
  }
  res.json({ profile: updated });
});

// ---------- AI Generation Routes ----------

const socialSchema = z.object({
  platform: z.enum(['Facebook', 'Instagram', 'TikTok']),
  topic: z.string().min(3).max(500),
  audience: z.string().min(2).max(200),
  objective: z.string().min(2).max(150),
  tone: z.string().min(2).max(100),
  language: z.string().min(2).max(40).default('Français'),
});

app.post('/api/ai/social-post', requireAuth, async (req: AuthedRequest, res) => {
  const parsed = socialSchema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.issues[0]?.message ?? 'Paramètres invalides.' });
    return;
  }
  const user = getUserById(req.userId!)!;
  const quota = consumeAiCredit(req.userId!);
  if (!quota.allowed) {
    res.status(402).json({
      error: `Quota IA mensuel atteint ou essai expiré (${quota.limit} générations). Gérez votre abonnement pour continuer.`,
    });
    return;
  }
  try {
    const result = await generateSocialPost(user.profile, parsed.data);
    const item: GeneratedContentItem = {
      id: `cnt_${crypto.randomUUID()}`,
      kind: 'social_post',
      title: result.headline,
      platform: parsed.data.platform,
      language: parsed.data.language,
      tone: parsed.data.tone,
      promptSummary: parsed.data.topic.slice(0, 120),
      body: result.body,
      hashtags: result.hashtags,
      callToAction: result.callToAction,
      structuredData: {
        visualIdea: result.visualIdea,
        bestTimeToPost: result.bestTimeToPost,
      },
      createdAt: new Date().toISOString(),
    };
    addGeneratedContent(req.userId!, item);
    res.json({ item, profile: getUserById(req.userId!)!.profile });
  } catch (error) {
    handleAiError(res, error);
  }
});

const adSchema = z.object({
  platform: z.enum(['Meta Ads', 'Google Ads', 'TikTok Ads']),
  productName: z.string().min(2).max(160),
  offer: z.string().min(2).max(300),
  audience: z.string().min(2).max(200),
  budget: z.string().min(1).max(80),
  tone: z.string().min(2).max(100),
  language: z.string().min(2).max(40).default('Français'),
});

app.post('/api/ai/ad-copy', requireAuth, async (req: AuthedRequest, res) => {
  const parsed = adSchema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.issues[0]?.message ?? 'Paramètres invalides.' });
    return;
  }
  const user = getUserById(req.userId!)!;
  const quota = consumeAiCredit(req.userId!);
  if (!quota.allowed) {
    res.status(402).json({
      error: `Quota IA mensuel atteint ou essai expiré (${quota.limit} générations).`,
    });
    return;
  }
  try {
    const result = await generateAdCopy(user.profile, parsed.data);
    const item: GeneratedContentItem = {
      id: `cnt_${crypto.randomUUID()}`,
      kind: 'ad_copy',
      title: result.campaignTitle,
      platform: parsed.data.platform,
      language: parsed.data.language,
      tone: parsed.data.tone,
      promptSummary: `${parsed.data.productName} — ${parsed.data.offer}`.slice(0, 120),
      body: result.primaryText,
      callToAction: result.callToAction,
      structuredData: {
        headline: result.headline,
        description: result.description,
        angle: result.angle,
        audienceSuggestions: result.audienceSuggestions,
        creativeBrief: result.creativeBrief,
        budgetTip: result.budgetTip,
      },
      createdAt: new Date().toISOString(),
    };
    addGeneratedContent(req.userId!, item);
    res.json({ item, profile: getUserById(req.userId!)!.profile });
  } catch (error) {
    handleAiError(res, error);
  }
});

const productSchema = z.object({
  productName: z.string().min(2).max(160),
  category: z.string().min(2).max(120),
  price: z.string().min(1).max(60),
  features: z.string().min(3).max(600),
  audience: z.string().min(2).max(200),
  tone: z.string().min(2).max(100),
  language: z.string().min(2).max(40).default('Français'),
});

app.post('/api/ai/product-description', requireAuth, async (req: AuthedRequest, res) => {
  const parsed = productSchema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.issues[0]?.message ?? 'Paramètres invalides.' });
    return;
  }
  const user = getUserById(req.userId!)!;
  const quota = consumeAiCredit(req.userId!);
  if (!quota.allowed) {
    res.status(402).json({
      error: `Quota IA mensuel atteint ou essai expiré (${quota.limit} générations).`,
    });
    return;
  }
  try {
    const result = await generateProductDescription(user.profile, parsed.data);
    const item: GeneratedContentItem = {
      id: `cnt_${crypto.randomUUID()}`,
      kind: 'product_description',
      title: result.seoTitle,
      platform: 'Multi-canal',
      language: parsed.data.language,
      tone: parsed.data.tone,
      promptSummary: parsed.data.productName.slice(0, 120),
      body: result.fullDescription,
      hashtags: result.keywords,
      structuredData: {
        shortPitch: result.shortPitch,
        keyBenefits: result.keyBenefits,
        faq: result.faq,
        keywords: result.keywords,
      },
      createdAt: new Date().toISOString(),
    };
    addGeneratedContent(req.userId!, item);
    res.json({ item, profile: getUserById(req.userId!)!.profile });
  } catch (error) {
    handleAiError(res, error);
  }
});

const strategySchema = z.object({
  goal: z.string().min(3).max(300),
  monthlyBudget: z.string().min(1).max(80),
  targetMarket: z.string().min(2).max(200),
  competitors: z.string().max(300).default(''),
  language: z.string().min(2).max(40).default('Français'),
});

app.post('/api/ai/strategy', requireAuth, async (req: AuthedRequest, res) => {
  const parsed = strategySchema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.issues[0]?.message ?? 'Paramètres invalides.' });
    return;
  }
  const user = getUserById(req.userId!)!;
  const quota = consumeAiCredit(req.userId!);
  if (!quota.allowed) {
    res.status(402).json({
      error: `Quota IA mensuel atteint ou essai expiré (${quota.limit} générations).`,
    });
    return;
  }
  try {
    const result = await generateMarketingStrategy(user.profile, parsed.data);
    const item: GeneratedContentItem = {
      id: `cnt_${crypto.randomUUID()}`,
      kind: 'strategy',
      title: `Stratégie : ${parsed.data.goal.slice(0, 70)}`,
      platform: 'Multi-canal',
      language: parsed.data.language,
      tone: 'Stratégique',
      promptSummary: `${parsed.data.targetMarket} · Budget ${parsed.data.monthlyBudget}`,
      body: result.executiveSummary,
      structuredData: {
        positioning: result.positioning,
        targetPersonas: result.targetPersonas,
        acquisitionChannels: result.acquisitionChannels,
        contentPillars: result.contentPillars,
        actionPlan30Days: result.actionPlan30Days,
        kpis: result.kpis,
      },
      createdAt: new Date().toISOString(),
    };
    addGeneratedContent(req.userId!, item);
    res.json({ item, profile: getUserById(req.userId!)!.profile });
  } catch (error) {
    handleAiError(res, error);
  }
});

const assistantSchema = z.object({
  message: z.string().min(2).max(2000),
});

app.post('/api/ai/assistant', requireAuth, async (req: AuthedRequest, res) => {
  const parsed = assistantSchema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: 'Veuillez saisir un message.' });
    return;
  }
  const user = getUserById(req.userId!)!;
  const quota = consumeAiCredit(req.userId!);
  if (!quota.allowed) {
    res.status(402).json({
      error: `Quota IA mensuel atteint ou essai expiré (${quota.limit} générations).`,
    });
    return;
  }
  try {
    const ws = user.workspace;
    const statsSummary = `${ws.contents.length} contenus générés, ${ws.scheduledPosts.length} publications planifiées, ${ws.leads.length} prospects/clients (${ws.leads.filter((l) => l.status === 'client').length} clients convertis).`;
    const replyText = await runAssistantChat(
      user.profile,
      ws.assistantMessages,
      parsed.data.message,
      statsSummary
    );
    const now = new Date().toISOString();
    const userMsg = {
      id: `msg_${crypto.randomUUID()}`,
      role: 'user' as const,
      text: parsed.data.message,
      createdAt: now,
    };
    const aiMsg = {
      id: `msg_${crypto.randomUUID()}`,
      role: 'assistant' as const,
      text: replyText,
      createdAt: new Date().toISOString(),
    };
    appendAssistantMessages(req.userId!, [userMsg, aiMsg]);
    res.json({
      messages: [userMsg, aiMsg],
      profile: getUserById(req.userId!)!.profile,
    });
  } catch (error) {
    handleAiError(res, error);
  }
});

app.delete('/api/ai/assistant', requireAuth, (req: AuthedRequest, res) => {
  clearAssistantMessages(req.userId!);
  const user = getUserById(req.userId!)!;
  res.json({ assistantMessages: user.workspace.assistantMessages });
});

app.delete('/api/contents/:id', requireAuth, (req: AuthedRequest, res) => {
  const ok = deleteGeneratedContent(req.userId!, String(req.params.id));
  if (!ok) {
    res.status(404).json({ error: 'Contenu introuvable.' });
    return;
  }
  res.json({ ok: true });
});

// ---------- Leads / Customers CRM Routes ----------

const leadCreateSchema = z.object({
  fullName: z.string().min(2).max(120),
  company: z.string().max(120).default(''),
  email: z.string().email('E-mail invalide').max(160).or(z.literal('')).default(''),
  phone: z.string().max(40).default(''),
  source: z.string().max(80).default('Instagram'),
  status: z.enum(['prospect', 'contacte', 'qualifie', 'client', 'perdu']).default('prospect'),
  estimatedValue: z.number().min(0).max(10000000).default(0),
  notes: z.string().max(1500).default(''),
});

app.post('/api/leads', requireAuth, (req: AuthedRequest, res) => {
  const parsed = leadCreateSchema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.issues[0]?.message ?? 'Données prospect invalides.' });
    return;
  }
  const now = new Date().toISOString();
  const lead: LeadRecord = {
    id: `ld_${crypto.randomUUID()}`,
    ...parsed.data,
    createdAt: now,
    updatedAt: now,
  };
  const result = addLead(req.userId!, lead);
  if (!result.ok) {
    res.status(402).json({ error: result.error });
    return;
  }
  res.status(201).json({ lead });
});

app.patch('/api/leads/:id', requireAuth, (req: AuthedRequest, res) => {
  const parsed = leadCreateSchema.partial().safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.issues[0]?.message ?? 'Données invalides.' });
    return;
  }
  const updated = updateLead(req.userId!, String(req.params.id), parsed.data);
  if (!updated) {
    res.status(404).json({ error: 'Prospect introuvable.' });
    return;
  }
  res.json({ lead: updated });
});

app.delete('/api/leads/:id', requireAuth, (req: AuthedRequest, res) => {
  const ok = deleteLead(req.userId!, String(req.params.id));
  if (!ok) {
    res.status(404).json({ error: 'Prospect introuvable.' });
    return;
  }
  res.json({ ok: true });
});

// ---------- Scheduler Routes ----------

const scheduleCreateSchema = z.object({
  title: z.string().min(2).max(160),
  platform: z.enum(['Facebook', 'Instagram', 'TikTok']),
  content: z.string().min(2).max(4000),
  hashtags: z.array(z.string().max(60)).max(25).default([]),
  scheduledFor: z.string().min(8).max(60),
  status: z.enum(['planifie', 'publie', 'brouillon', 'annule']).default('planifie'),
  sourceContentId: z.string().max(100).optional(),
});

app.post('/api/schedule', requireAuth, (req: AuthedRequest, res) => {
  const parsed = scheduleCreateSchema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.issues[0]?.message ?? 'Publication invalide.' });
    return;
  }
  const post: ScheduledPost = {
    id: `sch_${crypto.randomUUID()}`,
    ...parsed.data,
    createdAt: new Date().toISOString(),
  };
  const result = addScheduledPost(req.userId!, post);
  if (!result.ok) {
    res.status(402).json({ error: result.error });
    return;
  }
  res.status(201).json({ post });
});

app.patch('/api/schedule/:id', requireAuth, (req: AuthedRequest, res) => {
  const parsed = scheduleCreateSchema.partial().safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.issues[0]?.message ?? 'Données invalides.' });
    return;
  }
  const updated = updateScheduledPost(req.userId!, String(req.params.id), parsed.data);
  if (!updated) {
    res.status(404).json({ error: 'Publication introuvable.' });
    return;
  }
  res.json({ post: updated });
});

app.delete('/api/schedule/:id', requireAuth, (req: AuthedRequest, res) => {
  const ok = deleteScheduledPost(req.userId!, String(req.params.id));
  if (!ok) {
    res.status(404).json({ error: 'Publication introuvable.' });
    return;
  }
  res.json({ ok: true });
});

// ---------- Dev / Production Static Serving ----------

async function startServer() {
  const port = Number(process.env.PORT) || 3000;
  const isProd = process.env.NODE_ENV === 'production';

  if (!isProd) {
    const http = await import('http');
    const httpServer = http.createServer(app);
    const hmrDisabled = process.env.DISABLE_HMR === 'true';
    const vite = await createViteServer({
      server: {
        middlewareMode: true,
        hmr: hmrDisabled ? false : { server: httpServer },
        ws: hmrDisabled ? false : undefined,
      },
      appType: 'spa',
    });
    app.use(vite.middlewares);
    httpServer.listen(port, '0.0.0.0', () => {
      console.log(`AI Marketing Pro server listening on http://0.0.0.0:${port}`);
    });
  } else {
    const distDir = path.resolve(process.cwd(), 'dist');
    app.use(express.static(distDir));
    app.get('*', (_req, res) => {
      res.sendFile(path.resolve(distDir, 'index.html'));
    });
    app.listen(port, '0.0.0.0', () => {
      console.log(`AI Marketing Pro server listening on http://0.0.0.0:${port}`);
    });
  }
}

startServer().catch((err) => {
  console.error('Failed to start AI Marketing Pro server:', err);
  process.exit(1);
});

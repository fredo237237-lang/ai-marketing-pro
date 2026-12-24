import crypto from 'crypto';
import fs from 'fs';
import path from 'path';
import type {
  AssistantMessage,
  GeneratedContentItem,
  InvoiceRecord,
  LeadRecord,
  PlanDefinition,
  ScheduledPost,
  SubscriptionPlanId,
  UserProfile,
  UserSubscription,
  WorkspaceData,
} from '../src/types/marketing.ts';
import { getPlanById } from '../src/types/marketing.ts';

export interface StoredUserRecord {
  profile: UserProfile;
  passwordSalt: string;
  passwordHash: string;
  workspace: WorkspaceData;
}

interface DatabaseSchema {
  version: number;
  users: Record<string, StoredUserRecord>;
  emailToUserId: Record<string, string>;
}

const DATA_DIR = path.resolve(process.cwd(), 'data');
const DB_FILE = path.resolve(DATA_DIR, 'store.json');

// Session secret from env with ephemeral secure fallback in memory (never written to disk)
const SESSION_SECRET =
  process.env.SESSION_SECRET && process.env.SESSION_SECRET.length >= 16
    ? process.env.SESSION_SECRET
    : crypto.randomBytes(32).toString('hex');

const TOKEN_TTL_MS = 1000 * 60 * 60 * 24 * 7; // 7 days

function ensureDataDir(): void {
  if (!fs.existsSync(DATA_DIR)) {
    fs.mkdirSync(DATA_DIR, { recursive: true });
  }
}

let cachedDb: DatabaseSchema | null = null;

function createEmptyDb(): DatabaseSchema {
  return {
    version: 1,
    users: {},
    emailToUserId: {},
  };
}

export function loadDb(): DatabaseSchema {
  if (cachedDb) return cachedDb;
  ensureDataDir();
  if (!fs.existsSync(DB_FILE)) {
    cachedDb = createEmptyDb();
    saveDb(cachedDb);
    return cachedDb;
  }
  try {
    const raw = fs.readFileSync(DB_FILE, 'utf-8');
    const parsed = JSON.parse(raw) as DatabaseSchema;
    if (!parsed || typeof parsed !== 'object' || !parsed.users || !parsed.emailToUserId) {
      cachedDb = createEmptyDb();
    } else {
      cachedDb = parsed;
    }
  } catch {
    cachedDb = createEmptyDb();
  }
  return cachedDb;
}

export function saveDb(db: DatabaseSchema): void {
  ensureDataDir();
  const tmpFile = path.resolve(DATA_DIR, `store.${process.pid}.${Date.now()}.tmp`);
  fs.writeFileSync(tmpFile, JSON.stringify(db, null, 2), { encoding: 'utf-8', mode: 0o600 });
  fs.renameSync(tmpFile, DB_FILE);
  cachedDb = db;
}

export function hashPassword(password: string, existingSalt?: string): { salt: string; hash: string } {
  const salt = existingSalt ?? crypto.randomBytes(16).toString('hex');
  const hash = crypto.scryptSync(password, salt, 64).toString('hex');
  return { salt, hash };
}

export function verifyPassword(password: string, salt: string, storedHash: string): boolean {
  try {
    const derived = crypto.scryptSync(password, salt, 64);
    const storedBuf = Buffer.from(storedHash, 'hex');
    if (derived.length !== storedBuf.length) return false;
    return crypto.timingSafeEqual(derived, storedBuf);
  } catch {
    return false;
  }
}

interface TokenPayload {
  sub: string;
  email: string;
  exp: number;
}

function base64UrlEncode(input: string | Buffer): string {
  return Buffer.from(input)
    .toString('base64')
    .replaceAll('+', '-')
    .replaceAll('/', '_')
    .replaceAll('=', '');
}

function base64UrlDecode(input: string): string {
  const padded = input.replaceAll('-', '+').replaceAll('_', '/');
  const padLen = (4 - (padded.length % 4)) % 4;
  return Buffer.from(padded + '='.repeat(padLen), 'base64').toString('utf-8');
}

export function signSessionToken(userId: string, email: string): string {
  const payload: TokenPayload = {
    sub: userId,
    email,
    exp: Date.now() + TOKEN_TTL_MS,
  };
  const encodedPayload = base64UrlEncode(JSON.stringify(payload));
  const signature = crypto
    .createHmac('sha256', SESSION_SECRET)
    .update(encodedPayload)
    .digest();
  return `${encodedPayload}.${base64UrlEncode(signature)}`;
}

export function verifySessionToken(token: string): TokenPayload | null {
  try {
    const parts = token.split('.');
    if (parts.length !== 2) return null;
    const [encodedPayload, encodedSig] = parts;
    const expectedSig = base64UrlEncode(
      crypto.createHmac('sha256', SESSION_SECRET).update(encodedPayload).digest()
    );
    const a = Buffer.from(encodedSig, 'utf-8');
    const b = Buffer.from(expectedSig, 'utf-8');
    if (a.length !== b.length || !crypto.timingSafeEqual(a, b)) {
      return null;
    }
    const payload = JSON.parse(base64UrlDecode(encodedPayload)) as TokenPayload;
    if (!payload.sub || !payload.exp || Date.now() > payload.exp) {
      return null;
    }
    return payload;
  } catch {
    return null;
  }
}

export function createInitialSubscription(): UserSubscription {
  const now = new Date();
  const trialEnd = new Date(now.getTime() + 14 * 24 * 60 * 60 * 1000);
  return {
    planId: 'professional',
    status: 'trial',
    trialEndsAt: trialEnd.toISOString(),
    currentPeriodStart: now.toISOString(),
    currentPeriodEnd: trialEnd.toISOString(),
    aiCreditsUsed: 0,
    billingCycle: 'monthly',
    paymentMethodLast4: null,
    paymentBrand: null,
    autoRenew: true,
  };
}

export function createUserRecord(input: {
  email: string;
  password: string;
  fullName: string;
  companyName: string;
  sector: string;
  country: string;
  currency: string;
  language: string;
}): StoredUserRecord {
  const db = loadDb();
  const normalizedEmail = input.email.trim().toLowerCase();
  if (db.emailToUserId[normalizedEmail]) {
    throw new Error('EMAIL_EXISTS');
  }
  const id = `usr_${crypto.randomUUID()}`;
  const { salt, hash } = hashPassword(input.password);
  const nowIso = new Date().toISOString();

  const trialInvoice: InvoiceRecord = {
    id: `inv_${crypto.randomUUID()}`,
    date: nowIso,
    amount: 0,
    currency: 'EUR',
    planId: 'professional',
    status: 'trial',
    reference: `TRIAL-${Date.now().toString().slice(-6)}`,
  };

  const record: StoredUserRecord = {
    profile: {
      id,
      email: normalizedEmail,
      fullName: input.fullName.trim(),
      companyName: input.companyName.trim(),
      sector: input.sector.trim(),
      country: input.country.trim(),
      currency: input.currency.trim() || 'EUR',
      language: input.language.trim() || 'Français',
      website: '',
      brandVoice: 'Professionnel, persuasif et accessible',
      createdAt: nowIso,
      subscription: createInitialSubscription(),
      invoices: [trialInvoice],
    },
    passwordSalt: salt,
    passwordHash: hash,
    workspace: {
      contents: [],
      leads: [],
      scheduledPosts: [],
      assistantMessages: [
        {
          id: `msg_${crypto.randomUUID()}`,
          role: 'assistant',
          text: `Bonjour ${input.fullName.trim()} ! Je suis votre assistant AI Marketing Pro dédié à ${input.companyName.trim()}. Posez-moi une question sur votre stratégie d’acquisition, vos campagnes publicitaires, vos accroches TikTok ou votre conversion client.`,
          createdAt: nowIso,
        },
      ],
    },
  };

  db.users[id] = record;
  db.emailToUserId[normalizedEmail] = id;
  saveDb(db);
  return record;
}

export function getUserByEmail(email: string): StoredUserRecord | null {
  const db = loadDb();
  const id = db.emailToUserId[email.trim().toLowerCase()];
  if (!id) return null;
  return db.users[id] ?? null;
}

export function getUserById(userId: string): StoredUserRecord | null {
  const db = loadDb();
  return db.users[userId] ?? null;
}

export function getActivePlan(user: StoredUserRecord): PlanDefinition {
  return getPlanById(user.profile.subscription.planId);
}

export function consumeAiCredit(userId: string): { allowed: boolean; remaining: number; limit: number } {
  const db = loadDb();
  const user = db.users[userId];
  if (!user) return { allowed: false, remaining: 0, limit: 0 };

  const sub = user.profile.subscription;
  const plan = getPlanById(sub.planId);

  // Check if cancelled or expired trial
  if (sub.status === 'cancelled') {
    return { allowed: false, remaining: 0, limit: plan.aiMonthlyQuota };
  }

  if (sub.status === 'trial' && Date.now() > new Date(sub.trialEndsAt).getTime()) {
    sub.status = 'past_due';
    saveDb(db);
    return { allowed: false, remaining: 0, limit: plan.aiMonthlyQuota };
  }

  if (sub.aiCreditsUsed >= plan.aiMonthlyQuota) {
    return { allowed: false, remaining: 0, limit: plan.aiMonthlyQuota };
  }

  sub.aiCreditsUsed += 1;
  saveDb(db);
  return {
    allowed: true,
    remaining: Math.max(0, plan.aiMonthlyQuota - sub.aiCreditsUsed),
    limit: plan.aiMonthlyQuota,
  };
}

export function addGeneratedContent(userId: string, item: GeneratedContentItem): void {
  const db = loadDb();
  const user = db.users[userId];
  if (!user) return;
  user.workspace.contents.unshift(item);
  // Keep latest 300 records compact
  if (user.workspace.contents.length > 300) {
    user.workspace.contents = user.workspace.contents.slice(0, 300);
  }
  saveDb(db);
}

export function deleteGeneratedContent(userId: string, contentId: string): boolean {
  const db = loadDb();
  const user = db.users[userId];
  if (!user) return false;
  const before = user.workspace.contents.length;
  user.workspace.contents = user.workspace.contents.filter((c) => c.id !== contentId);
  if (user.workspace.contents.length === before) return false;
  saveDb(db);
  return true;
}

export function addLead(userId: string, lead: LeadRecord): { ok: true } | { ok: false; error: string } {
  const db = loadDb();
  const user = db.users[userId];
  if (!user) return { ok: false, error: 'Utilisateur introuvable' };
  const plan = getActivePlan(user);
  if (user.workspace.leads.length >= plan.maxLeads) {
    return {
      ok: false,
      error: `Limite atteinte pour l’offre ${plan.name} (${plan.maxLeads} contacts). Passez à une offre supérieure.`,
    };
  }
  user.workspace.leads.unshift(lead);
  saveDb(db);
  return { ok: true };
}

export function updateLead(userId: string, leadId: string, patch: Partial<LeadRecord>): LeadRecord | null {
  const db = loadDb();
  const user = db.users[userId];
  if (!user) return null;
  const idx = user.workspace.leads.findIndex((l) => l.id === leadId);
  if (idx === -1) return null;
  const updated: LeadRecord = {
    ...user.workspace.leads[idx],
    ...patch,
    id: leadId,
    updatedAt: new Date().toISOString(),
  };
  user.workspace.leads[idx] = updated;
  saveDb(db);
  return updated;
}

export function deleteLead(userId: string, leadId: string): boolean {
  const db = loadDb();
  const user = db.users[userId];
  if (!user) return false;
  const before = user.workspace.leads.length;
  user.workspace.leads = user.workspace.leads.filter((l) => l.id !== leadId);
  if (user.workspace.leads.length === before) return false;
  saveDb(db);
  return true;
}

export function addScheduledPost(
  userId: string,
  post: ScheduledPost
): { ok: true } | { ok: false; error: string } {
  const db = loadDb();
  const user = db.users[userId];
  if (!user) return { ok: false, error: 'Utilisateur introuvable' };
  const plan = getActivePlan(user);
  if (user.workspace.scheduledPosts.length >= plan.maxScheduledPosts) {
    return {
      ok: false,
      error: `Limite atteinte pour l’offre ${plan.name} (${plan.maxScheduledPosts} publications).`,
    };
  }
  user.workspace.scheduledPosts.push(post);
  user.workspace.scheduledPosts.sort(
    (a, b) => new Date(a.scheduledFor).getTime() - new Date(b.scheduledFor).getTime()
  );
  saveDb(db);
  return { ok: true };
}

export function updateScheduledPost(
  userId: string,
  postId: string,
  patch: Partial<ScheduledPost>
): ScheduledPost | null {
  const db = loadDb();
  const user = db.users[userId];
  if (!user) return null;
  const idx = user.workspace.scheduledPosts.findIndex((p) => p.id === postId);
  if (idx === -1) return null;
  const updated: ScheduledPost = {
    ...user.workspace.scheduledPosts[idx],
    ...patch,
    id: postId,
  };
  user.workspace.scheduledPosts[idx] = updated;
  user.workspace.scheduledPosts.sort(
    (a, b) => new Date(a.scheduledFor).getTime() - new Date(b.scheduledFor).getTime()
  );
  saveDb(db);
  return updated;
}

export function deleteScheduledPost(userId: string, postId: string): boolean {
  const db = loadDb();
  const user = db.users[userId];
  if (!user) return false;
  const before = user.workspace.scheduledPosts.length;
  user.workspace.scheduledPosts = user.workspace.scheduledPosts.filter((p) => p.id !== postId);
  if (user.workspace.scheduledPosts.length === before) return false;
  saveDb(db);
  return true;
}

export function appendAssistantMessages(userId: string, messages: AssistantMessage[]): void {
  const db = loadDb();
  const user = db.users[userId];
  if (!user) return;
  user.workspace.assistantMessages.push(...messages);
  if (user.workspace.assistantMessages.length > 80) {
    user.workspace.assistantMessages = user.workspace.assistantMessages.slice(-80);
  }
  saveDb(db);
}

export function clearAssistantMessages(userId: string): void {
  const db = loadDb();
  const user = db.users[userId];
  if (!user) return;
  user.workspace.assistantMessages = [
    {
      id: `msg_${crypto.randomUUID()}`,
      role: 'assistant',
      text: `Conversation réinitialisée. Comment puis-je aider ${user.profile.companyName} aujourd’hui ?`,
      createdAt: new Date().toISOString(),
    },
  ];
  saveDb(db);
}

export function changeSubscriptionPlan(
  userId: string,
  planId: SubscriptionPlanId,
  billingCycle: 'monthly' | 'annual',
  cardLast4?: string,
  cardBrand?: string
): UserProfile | null {
  const db = loadDb();
  const user = db.users[userId];
  if (!user) return null;

  const plan = getPlanById(planId);
  const now = new Date();
  const periodDays = billingCycle === 'annual' ? 365 : 30;
  const periodEnd = new Date(now.getTime() + periodDays * 24 * 60 * 60 * 1000);
  const computedAmount =
    billingCycle === 'annual' ? Math.round(plan.priceMonthly * 12 * 0.8) : plan.priceMonthly;

  user.profile.subscription = {
    ...user.profile.subscription,
    planId,
    status: 'active',
    billingCycle,
    currentPeriodStart: now.toISOString(),
    currentPeriodEnd: periodEnd.toISOString(),
    paymentMethodLast4: cardLast4 ?? user.profile.subscription.paymentMethodLast4 ?? '4242',
    paymentBrand: cardBrand ?? user.profile.subscription.paymentBrand ?? 'Carte bancaire',
    autoRenew: true,
  };

  const invoice: InvoiceRecord = {
    id: `inv_${crypto.randomUUID()}`,
    date: now.toISOString(),
    amount: computedAmount,
    currency: 'EUR',
    planId,
    status: 'paid',
    reference: `AMP-${now.getFullYear()}-${String(user.profile.invoices.length + 1).padStart(4, '0')}`,
  };
  user.profile.invoices.unshift(invoice);

  saveDb(db);
  return user.profile;
}

export function cancelSubscription(userId: string): UserProfile | null {
  const db = loadDb();
  const user = db.users[userId];
  if (!user) return null;
  user.profile.subscription.autoRenew = false;
  user.profile.subscription.status = 'cancelled';
  saveDb(db);
  return user.profile;
}

export function updateUserProfile(
  userId: string,
  patch: Partial<Pick<UserProfile, 'fullName' | 'companyName' | 'sector' | 'country' | 'currency' | 'language' | 'website' | 'brandVoice'>>
): UserProfile | null {
  const db = loadDb();
  const user = db.users[userId];
  if (!user) return null;
  user.profile = {
    ...user.profile,
    ...patch,
  };
  saveDb(db);
  return user.profile;
}

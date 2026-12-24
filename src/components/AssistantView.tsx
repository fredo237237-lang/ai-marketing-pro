import { Bot, Check, Copy, Loader2, RotateCcw, Send } from 'lucide-react';
import { type FormEvent, useEffect, useRef, useState } from 'react';
import { api } from '../lib/api';
import type { AssistantMessage, UserProfile } from '../types/marketing';

interface AssistantViewProps {
  profile: UserProfile;
  messages: AssistantMessage[];
  onMessagesAppended: (newMessages: AssistantMessage[], updatedProfile: UserProfile) => void;
  onMessagesReset: (messages: AssistantMessage[]) => void;
  onToast: (message: string, tone?: 'success' | 'error') => void;
}

const SUGGESTIONS = [
  'Propose 5 idées de vidéos TikTok virales pour mon secteur.',
  'Comment réduire le coût par prospect sur Facebook Ads ?',
  'Rédige une séquence de 3 messages de relance WhatsApp/e-mail pour un prospect.',
  'Quels KPIs dois-je suivre en priorité ce mois-ci ?',
];

export function AssistantView({
  profile,
  messages,
  onMessagesAppended,
  onMessagesReset,
  onToast,
}: AssistantViewProps) {
  const [input, setInput] = useState('');
  const [sending, setSending] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [copiedId, setCopiedId] = useState<string | null>(null);
  const endRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    endRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages.length, sending]);

  async function sendPrompt(text: string) {
    const trimmed = text.trim();
    if (!trimmed || sending) return;
    setInput('');
    setError(null);
    setSending(true);
    try {
      const res = await api.sendAssistantMessage(trimmed);
      onMessagesAppended(res.messages, res.profile);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Erreur de communication avec l’assistant.');
      setInput(trimmed);
    } finally {
      setSending(false);
    }
  }

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
    await sendPrompt(input);
  }

  async function handleReset() {
    try {
      const res = await api.resetAssistant();
      onMessagesReset(res.assistantMessages);
      onToast('Conversation réinitialisée.', 'success');
    } catch (err) {
      onToast(err instanceof Error ? err.message : 'Impossible de réinitialiser.', 'error');
    }
  }

  async function handleCopy(text: string, id: string) {
    try {
      await navigator.clipboard.writeText(text);
      setCopiedId(id);
      setTimeout(() => setCopiedId(null), 1600);
    } catch {
      onToast('Copie impossible.', 'error');
    }
  }

  return (
    <div className="flex flex-col h-[calc(100dvh-11rem)] lg:h-[calc(100dvh-6rem)] space-y-4">
      <div className="flex items-start justify-between gap-3 shrink-0">
        <div>
          <h1 className="font-display text-2xl sm:text-3xl font-bold tracking-tight text-[#0B132B]">
            Assistant IA marketing
          </h1>
          <p className="mt-1 text-xs sm:text-sm text-slate-600">
            Conseiller connecté à {profile.companyName} ({profile.sector} · {profile.country})
          </p>
        </div>
        <button
          type="button"
          onClick={handleReset}
          className="inline-flex min-h-[40px] items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3 text-xs font-medium text-slate-700 hover:bg-slate-50 shrink-0"
        >
          <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
          Réinitialiser
        </button>
      </div>

      {/* Quick suggestions */}
      {messages.length <= 2 && (
        <div className="flex flex-wrap gap-2 shrink-0">
          {SUGGESTIONS.map((s) => (
            <button
              key={s}
              type="button"
              onClick={() => sendPrompt(s)}
              className="rounded-xl border border-slate-200 bg-white px-3 py-2 text-left text-xs font-medium text-[#0B132B] hover:border-[#6D28D9] hover:text-[#6D28D9] transition-colors"
            >
              {s}
            </button>
          ))}
        </div>
      )}

      {/* Messages area */}
      <div className="flex-1 overflow-y-auto rounded-2xl border border-slate-200 bg-white p-4 sm:p-5 space-y-4">
        {messages.map((msg) => {
          const isUser = msg.role === 'user';
          return (
            <div key={msg.id} className={`flex ${isUser ? 'justify-end' : 'justify-start'}`}>
              <div
                className={`max-w-[88%] sm:max-w-[78%] rounded-2xl px-4 py-3 text-sm leading-relaxed whitespace-pre-wrap ${
                  isUser
                    ? 'bg-[#0B132B] text-white'
                    : 'bg-slate-50 text-[#0B132B] border border-slate-200/80'
                }`}
              >
                {!isUser && (
                  <div className="mb-1.5 flex items-center justify-between gap-4 text-xs text-slate-500">
                    <span className="inline-flex items-center gap-1 font-semibold text-[#6D28D9]">
                      <Bot className="h-3.5 w-3.5" aria-hidden="true" />
                      AI Marketing Pro
                    </span>
                    <button
                      type="button"
                      onClick={() => handleCopy(msg.text, msg.id)}
                      className="inline-flex items-center gap-1 hover:text-[#0B132B]"
                      aria-label="Copier la réponse"
                    >
                      {copiedId === msg.id ? (
                        <Check className="h-3.5 w-3.5 text-[#6D28D9]" />
                      ) : (
                        <Copy className="h-3.5 w-3.5" />
                      )}
                    </button>
                  </div>
                )}
                {msg.text}
              </div>
            </div>
          );
        })}

        {sending && (
          <div className="flex justify-start">
            <div className="inline-flex items-center gap-2 rounded-2xl border border-slate-200 bg-slate-50 px-4 py-3 text-xs text-slate-600">
              <Loader2 className="h-4 w-4 animate-spin text-[#6D28D9]" aria-hidden="true" />
              Analyse en cours avec Gemini...
            </div>
          </div>
        )}
        <div ref={endRef} />
      </div>

      {error && (
        <div role="alert" className="shrink-0 rounded-xl border border-red-200 bg-red-50 px-4 py-2.5 text-xs text-red-800">
          {error}
        </div>
      )}

      {/* Composer */}
      <form onSubmit={handleSubmit} className="flex items-center gap-2 shrink-0">
        <input
          type="text"
          value={input}
          onChange={(e) => setInput(e.target.value)}
          placeholder="Posez votre question marketing..."
          disabled={sending}
          className="flex-1 min-h-[48px] rounded-xl border border-slate-200 bg-white px-4 text-sm focus:border-[#6D28D9] focus:outline-none"
        />
        <button
          type="submit"
          disabled={sending || !input.trim()}
          aria-label="Envoyer"
          className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl bg-[#6D28D9] text-white hover:bg-[#5B21B6] disabled:opacity-50 transition-colors"
        >
          <Send className="h-5 w-5" />
        </button>
      </form>
    </div>
  );
}

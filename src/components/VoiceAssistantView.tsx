import React, { useCallback, useEffect, useRef, useState } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import {
  Mic,
  MicOff,
  Volume2,
  VolumeX,
  Send,
  Sparkles,
  ArrowRight,
  Globe,
  RotateCcw,
} from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { apiFetch } from '../lib/apiClient.ts';
import {
  SCHEDULED_INDIAN_LANGUAGES,
  getLanguageMeta,
} from '../i18n/i18n.ts';
import type { PlatformUser, SupportedLang } from '../types/platform.ts';

interface VoiceMessage {
  id: string;
  role: 'user' | 'assistant';
  text: string;
  speechText?: string;
  lang: SupportedLang;
  toolsUsed?: string[];
  suggestedRoute?: string | null;
}

interface SpeechRecognitionAlternativeLike {
  transcript: string;
}

interface SpeechRecognitionResultLike {
  isFinal: boolean;
  length: number;
  [index: number]: SpeechRecognitionAlternativeLike;
}

interface SpeechRecognitionEventLike {
  results: {
    length: number;
    [index: number]: SpeechRecognitionResultLike;
  };
}

interface SpeechRecognitionErrorEventLike {
  error: string;
}

interface SpeechRecognitionInstance {
  lang: string;
  interimResults: boolean;
  continuous: boolean;
  maxAlternatives: number;
  onstart: (() => void) | null;
  onresult: ((ev: SpeechRecognitionEventLike) => void) | null;
  onerror: ((ev: SpeechRecognitionErrorEventLike) => void) | null;
  onend: (() => void) | null;
  start: () => void;
  stop: () => void;
}

type SpeechRecognitionCtor = new () => SpeechRecognitionInstance;

function detectVoiceRouteCommand(text: string): string | null {
  const lower = text.toLowerCase();
  if (lower.includes('open marketplace') || lower.includes('ಮಾರುಕಟ್ಟೆ ತೆರೆ') || lower.includes('मंडी खोलो')) {
    return '/marketplace';
  }
  if (lower.includes('open my crops') || lower.includes('ನನ್ನ ಬೆಳೆ') || lower.includes('मेरी फसल')) {
    return '/my-crops';
  }
  if (lower.includes('open wallet') || lower.includes('ವ್ಯಾಲೆಟ್ ತೆರೆ') || lower.includes('वॉलेट खोलो')) {
    return '/wallet';
  }
  if (lower.includes('open early orders') || lower.includes('ಮುಂಗಡ ಆರ್ಡರ್') || lower.includes('अर्ली ऑर्डर')) {
    return '/early-orders';
  }
  return null;
}

interface VoiceAssistantViewProps {
  user: PlatformUser;
  onChangeLanguage: (lang: SupportedLang) => void;
}

export const VoiceAssistantView: React.FC<VoiceAssistantViewProps> = ({
  user,
  onChangeLanguage,
}) => {
  const { i18n } = useTranslation();
  const navigate = useNavigate();
  const [searchParams, setSearchParams] = useSearchParams();

  const initialMeta = getLanguageMeta(i18n.language);

  const [voiceLang, setVoiceLang] = useState<SupportedLang>(initialMeta.code);
  const [input, setInput] = useState('');
  const [interimText, setInterimText] = useState('');
  const [listening, setListening] = useState(false);
  const [autoSpeak, setAutoSpeak] = useState(true);
  const [speakingId, setSpeakingId] = useState<string | null>(null);
  const [ttsNotice, setTtsNotice] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [messages, setMessages] = useState<VoiceMessage[]>([
    {
      id: 'welcome_1',
      role: 'assistant',
      text: initialMeta.greeting,
      speechText: initialMeta.greeting,
      lang: initialMeta.code,
    },
  ]);

  const recognitionRef = useRef<SpeechRecognitionInstance | null>(null);
  const voicesRef = useRef<SpeechSynthesisVoice[]>([]);
  const scrollRef = useRef<HTMLDivElement | null>(null);

  const voiceMeta = getLanguageMeta(voiceLang);

  const speechApiSupported =
    typeof window !== 'undefined' &&
    Boolean(
      (window as unknown as { SpeechRecognition?: SpeechRecognitionCtor; webkitSpeechRecognition?: SpeechRecognitionCtor })
        .SpeechRecognition ||
        (window as unknown as { webkitSpeechRecognition?: SpeechRecognitionCtor })
          .webkitSpeechRecognition,
    );

  const ttsSupported =
    typeof window !== 'undefined' && 'speechSynthesis' in window;

  useEffect(() => {
    const synced = getLanguageMeta(i18n.language);
    setVoiceLang(synced.code);
  }, [i18n.language]);

  useEffect(() => {
    if (!ttsSupported) return;
    const loadVoices = () => {
      voicesRef.current = window.speechSynthesis.getVoices();
    };
    loadVoices();
    window.speechSynthesis.onvoiceschanged = loadVoices;
    return () => {
      window.speechSynthesis.cancel();
    };
  }, [ttsSupported]);

  useEffect(() => {
    if (scrollRef.current) {
      scrollRef.current.scrollTop = scrollRef.current.scrollHeight;
    }
  }, [messages, interimText]);

  const stopSpeaking = useCallback(() => {
    if (ttsSupported) {
      window.speechSynthesis.cancel();
    }
    setSpeakingId(null);
  }, [ttsSupported]);

  const speakMessage = useCallback(
    (msg: VoiceMessage) => {
      if (!ttsSupported) return;
      window.speechSynthesis.cancel();
      setTtsNotice('');

      const textToRead = msg.speechText || msg.text;
      if (!textToRead) return;

      const meta = getLanguageMeta(msg.lang);
      const utterance = new SpeechSynthesisUtterance(textToRead);
      utterance.lang = meta.bcp47;

      const voices =
        voicesRef.current.length > 0
          ? voicesRef.current
          : window.speechSynthesis.getVoices();

      const exact = voices.find(
        (v) => v.lang.toLowerCase() === meta.bcp47.toLowerCase(),
      );
      const prefix = voices.find((v) =>
        v.lang.toLowerCase().startsWith(meta.code.toLowerCase()),
      );
      const hindiFallback = voices.find((v) =>
        v.lang.toLowerCase().startsWith('hi'),
      );

      if (exact) {
        utterance.voice = exact;
      } else if (prefix) {
        utterance.voice = prefix;
      } else if (voices.length > 0 && meta.code !== 'en') {
        if (hindiFallback) utterance.voice = hindiFallback;
        setTtsNotice(
          `Your device/browser does not have a built-in ${meta.label} voice installed; reading with closest available browser speech engine.`,
        );
      }

      utterance.rate = 0.96;
      utterance.onstart = () => setSpeakingId(msg.id);
      utterance.onend = () => setSpeakingId(null);
      utterance.onerror = () => setSpeakingId(null);

      window.speechSynthesis.speak(utterance);
    },
    [ttsSupported],
  );

  const submitQuery = useCallback(
    async (rawText: string, langOverride?: SupportedLang, shouldSpeak?: boolean) => {
      const text = rawText.trim();
      if (!text || busy) return;

      const activeLang = langOverride || voiceLang;
      const meta = getLanguageMeta(activeLang);
      setError('');
      setInput('');
      setInterimText('');

      const directRoute = detectVoiceRouteCommand(text);
      const userMsg: VoiceMessage = {
        id: `usr_${Date.now()}`,
        role: 'user',
        text,
        lang: activeLang,
      };
      setMessages((prev) => [...prev, userMsg]);

      if (directRoute) {
        const navReply = `Opening ${directRoute} (${meta.native}).`;
        const botMsg: VoiceMessage = {
          id: `bot_${Date.now()}`,
          role: 'assistant',
          text: navReply,
          speechText: navReply,
          lang: activeLang,
          suggestedRoute: directRoute,
        };
        setMessages((prev) => [...prev, botMsg]);
        if (shouldSpeak ?? autoSpeak) speakMessage(botMsg);
        setTimeout(() => navigate(directRoute), 600);
        return;
      }

      setBusy(true);
      try {
        const historyPayload = messages.slice(-6).map((m) => ({
          role: m.role,
          text: m.text,
        }));

        const res = await apiFetch<{
          reply: string;
          speechText?: string;
          toolsUsed?: string[];
          suggestedRoute?: string | null;
        }>('/api/ai/assistant', {
          method: 'POST',
          body: JSON.stringify({
            message: text,
            language: activeLang,
            history: historyPayload,
          }),
        });

        const botMsg: VoiceMessage = {
          id: `bot_${Date.now()}`,
          role: 'assistant',
          text: res.reply,
          speechText: res.speechText || res.reply,
          lang: activeLang,
          toolsUsed: res.toolsUsed,
          suggestedRoute: res.suggestedRoute,
        };
        setMessages((prev) => [...prev, botMsg]);

        if (shouldSpeak ?? autoSpeak) {
          speakMessage(botMsg);
        }
      } catch (err: unknown) {
        setError(err instanceof Error ? err.message : 'Assistant request failed.');
      } finally {
        setBusy(false);
      }
    },
    [busy, voiceLang, messages, autoSpeak, speakMessage, navigate],
  );

  const startListening = useCallback(() => {
    setError('');
    stopSpeaking();

    const win = window as unknown as {
      SpeechRecognition?: SpeechRecognitionCtor;
      webkitSpeechRecognition?: SpeechRecognitionCtor;
    };
    const Ctor = win.SpeechRecognition || win.webkitSpeechRecognition;

    if (!Ctor) {
      setError(
        'Browser speech recognition is not supported here. Type your question or tap any quick prompt below.',
      );
      return;
    }

    try {
      const recognition = new Ctor();
      recognition.lang = voiceMeta.bcp47;
      recognition.interimResults = true;
      recognition.continuous = false;
      recognition.maxAlternatives = 1;

      let finalTranscript = '';

      recognition.onstart = () => {
        setListening(true);
        setInterimText('');
      };

      recognition.onresult = (ev) => {
        let interim = '';
        for (let i = 0; i < ev.results.length; i++) {
          const r = ev.results[i];
          const t = r[0]?.transcript || '';
          if (r.isFinal) {
            finalTranscript += t + ' ';
          } else {
            interim += t;
          }
        }
        setInterimText((finalTranscript + interim).trim());
      };

      recognition.onerror = (ev) => {
        setListening(false);
        if (ev.error === 'language-not-supported') {
          setError(
            `Browser mic STT does not have an offline pack for ${voiceMeta.label} (${voiceMeta.bcp47}). You can tap a ${voiceMeta.native} prompt or type below — the AI will reply in ${voiceMeta.native}.`,
          );
        } else if (ev.error !== 'aborted') {
          setError(`Microphone notice (${ev.error}). Check browser mic permission or tap a prompt below.`);
        }
      };

      recognition.onend = () => {
        setListening(false);
        const captured = finalTranscript.trim();
        if (captured) {
          submitQuery(captured, voiceLang, true);
        }
      };

      recognitionRef.current = recognition;
      recognition.start();
    } catch {
      setListening(false);
      setError('Unable to start browser microphone. Check mic permissions.');
    }
  }, [voiceLang, voiceMeta.bcp47, voiceMeta.label, voiceMeta.native, stopSpeaking, submitQuery]);

  const stopListening = useCallback(() => {
    recognitionRef.current?.stop();
    setListening(false);
  }, []);

  useEffect(() => {
    if (searchParams.get('listen') === '1') {
      setSearchParams({}, { replace: true });
      if (speechApiSupported && !listening) {
        startListening();
      }
    }
  }, [searchParams, setSearchParams, speechApiSupported, listening, startListening]);

  const handleSelectVoiceLang = (lang: SupportedLang) => {
    const meta = getLanguageMeta(lang);
    setVoiceLang(lang);
    onChangeLanguage(lang);
    stopSpeaking();
    setTtsNotice('');
    setMessages((prev) => [
      ...prev,
      {
        id: `lang_${Date.now()}`,
        role: 'assistant',
        text: meta.greeting,
        speechText: meta.greeting,
        lang: meta.code,
      },
    ]);
  };

  const handleResetChat = () => {
    stopSpeaking();
    setMessages([
      {
        id: `welcome_${Date.now()}`,
        role: 'assistant',
        text: voiceMeta.greeting,
        speechText: voiceMeta.greeting,
        lang: voiceLang,
      },
    ]);
  };

  return (
    <div className="space-y-6 max-w-5xl">
      {/* Header Banner */}
      <section className="rounded-3xl bg-gradient-to-r from-[#16452d] via-[#1c5538] to-[#2e8b57] dark:from-[#0f2419] dark:to-[#1a432d] text-[#fffef9] p-6 shadow-lg border border-white/10">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
          <div className="space-y-1">
            <div className="text-xs font-semibold uppercase tracking-[0.14em] text-[#e8b24a] flex items-center gap-2">
              <Sparkles className="w-3.5 h-3.5" />
              <span>23-Language Voice & Tool-Calling AI · {user.fullName}</span>
            </div>
            <h1 className="font-display text-2xl sm:text-3xl font-bold">
              {voiceMeta.native} ({voiceMeta.label}) Voice Assistant
            </h1>
            <p className="text-xs sm:text-sm text-[#dce6d1]">
              Supports English and all 22 Scheduled Indian Languages with live crop bids, market benchmarks, transport estimates, and price forecasts.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2.5">
            {/* Full 23-Language Selector */}
            <select
              value={voiceLang}
              onChange={(e) => handleSelectVoiceLang(e.target.value as SupportedLang)}
              aria-label="Choose voice assistant language"
              className="px-3.5 py-2 rounded-full bg-[#14392a] text-[#fffef9] border border-[#e8b24a]/50 text-xs font-semibold focus:outline-none"
            >
              {SCHEDULED_INDIAN_LANGUAGES.map((l) => (
                <option key={l.code} value={l.code}>
                  {l.native} — {l.label}
                </option>
              ))}
            </select>

            <button
              type="button"
              onClick={() => {
                if (autoSpeak) stopSpeaking();
                setAutoSpeak((v) => !v);
              }}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-full bg-white/15 hover:bg-white/25 text-xs font-semibold transition-colors"
            >
              {autoSpeak ? (
                <>
                  <Volume2 className="w-4 h-4 text-[#e8b24a]" />
                  <span>Auto-Speak On</span>
                </>
              ) : (
                <>
                  <VolumeX className="w-4 h-4" />
                  <span>Auto-Speak Off</span>
                </>
              )}
            </button>
          </div>
        </div>
      </section>

      {/* Primary Mic Control + Quick Multilingual Prompts */}
      <section className="grid lg:grid-cols-12 gap-5">
        <div className="lg:col-span-4 rounded-3xl bg-[#fffef9] dark:bg-[#18231a] border border-[#e3dac0] dark:border-[#2b3a2c] p-5 flex flex-col items-center text-center justify-between space-y-4 shadow-sm">
          <div className="space-y-1">
            <div className="text-xs font-semibold uppercase tracking-wider text-[#d99a1e] inline-flex items-center gap-1.5">
              <Globe className="w-3.5 h-3.5" />
              {voiceMeta.label} ({voiceMeta.bcp47})
            </div>
            <h2 className="font-display text-lg font-bold">
              {listening ? 'Listening... Speak Now' : `Tap Mic (${voiceMeta.native})`}
            </h2>
          </div>

          <button
            type="button"
            onClick={listening ? stopListening : startListening}
            aria-label={listening ? 'Stop voice recognition' : 'Start voice recognition'}
            className={`w-24 h-24 rounded-full flex items-center justify-center shadow-xl transition-all ${
              listening
                ? 'bg-[#b23a2b] text-white scale-105 ring-8 ring-[#b23a2b]/25'
                : 'bg-gradient-to-br from-[#16452d] to-[#2e8b57] text-[#fffef9] hover:scale-105 ring-4 ring-[#d99a1e]/30'
            }`}
          >
            {listening ? <MicOff className="w-9 h-9" /> : <Mic className="w-9 h-9" />}
          </button>

          {interimText ? (
            <div className="w-full rounded-2xl bg-[#f3efe0] dark:bg-[#111b13] p-3 text-xs font-medium text-[#1c2b1f] dark:text-[#efe9d6]">
              &ldquo;{interimText}&rdquo;
            </div>
          ) : (
            <p className="text-xs text-[#667060] dark:text-[#a8b5a0] leading-relaxed">
              {speechApiSupported
                ? `Speak in ${voiceMeta.native} or tap any prompt on the right.`
                : 'Live browser mic unavailable — tap any regional voice prompt or type below.'}
            </p>
          )}

          {/* Quick Language Chips */}
          <div className="w-full pt-2 border-t border-[#e3dac0] dark:border-[#2b3a2c] space-y-2">
            <div className="text-[11px] font-semibold uppercase tracking-wider text-[#667060] dark:text-[#a8b5a0]">
              Popular Regional Voices
            </div>
            <div className="flex flex-wrap justify-center gap-1.5">
              {(['en', 'kn', 'hi', 'ta', 'te', 'mr', 'ml', 'gu', 'bn', 'pa', 'or', 'ur'] as SupportedLang[]).map(
                (code) => {
                  const m = getLanguageMeta(code);
                  return (
                    <button
                      key={code}
                      type="button"
                      onClick={() => handleSelectVoiceLang(code)}
                      className={`px-2.5 py-1 rounded-full text-[11px] font-semibold border transition-colors ${
                        voiceLang === code
                          ? 'bg-[#16452d] text-[#fffef9] border-[#16452d]'
                          : 'bg-[#f3efe0] dark:bg-[#111b13] border-[#e3dac0] dark:border-[#2b3a2c] hover:border-[#d99a1e]'
                      }`}
                    >
                      {m.native}
                    </button>
                  );
                },
              )}
            </div>
          </div>

          <button
            type="button"
            onClick={handleResetChat}
            className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#667060] hover:text-[#16452d] dark:text-[#a8b5a0]"
          >
            <RotateCcw className="w-3.5 h-3.5" />
            <span>New Voice Conversation</span>
          </button>
        </div>

        <div className="lg:col-span-8 rounded-3xl bg-[#fffef9] dark:bg-[#18231a] border border-[#e3dac0] dark:border-[#2b3a2c] p-5 flex flex-col justify-between space-y-4 shadow-sm">
          {/* Conversation Thread */}
          <div
            ref={scrollRef}
            className="space-y-3 max-h-[430px] overflow-y-auto pr-1"
          >
            {messages.map((m) => {
              const msgMeta = getLanguageMeta(m.lang);
              return (
                <div
                  key={m.id}
                  className={`rounded-2xl p-4 text-sm leading-relaxed space-y-2 ${
                    m.role === 'user'
                      ? 'bg-[#16452d] text-[#fffef9] ml-auto max-w-[85%]'
                      : 'bg-[#f3efe0]/80 dark:bg-[#111b13] text-[#1c2b1f] dark:text-[#efe9d6] mr-auto max-w-[92%] border border-[#e3dac0] dark:border-[#2b3a2c]'
                  }`}
                >
                  <div className="whitespace-pre-wrap">{m.text}</div>

                  {m.role === 'assistant' && (
                    <div className="pt-2 border-t border-[#e3dac0]/70 dark:border-[#2b3a2c] flex flex-wrap items-center justify-between gap-2 text-xs">
                      <div className="flex flex-wrap items-center gap-2">
                        {ttsSupported && (
                          <button
                            type="button"
                            onClick={() =>
                              speakingId === m.id ? stopSpeaking() : speakMessage(m)
                            }
                            className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-[#16452d] text-[#fffef9] font-semibold hover:brightness-110"
                          >
                            {speakingId === m.id ? (
                              <>
                                <VolumeX className="w-3.5 h-3.5" />
                                <span>Stop Audio</span>
                              </>
                            ) : (
                              <>
                                <Volume2 className="w-3.5 h-3.5" />
                                <span>Listen ({msgMeta.native})</span>
                              </>
                            )}
                          </button>
                        )}

                        {m.suggestedRoute && (
                          <button
                            type="button"
                            onClick={() => navigate(m.suggestedRoute!)}
                            className="inline-flex items-center gap-1 px-3 py-1 rounded-full bg-[#d99a1e] text-[#14392a] font-semibold"
                          >
                            <span>Go to {m.suggestedRoute.replace('/', '')}</span>
                            <ArrowRight className="w-3 h-3" />
                          </button>
                        )}
                      </div>

                      {m.toolsUsed && m.toolsUsed.length > 0 && (
                        <span className="text-[11px] text-[#667060] dark:text-[#a8b5a0]">
                          Tools: {m.toolsUsed.join(' · ')}
                        </span>
                      )}
                    </div>
                  )}
                </div>
              );
            })}

            {busy && (
              <div className="rounded-2xl bg-[#f3efe0]/80 dark:bg-[#111b13] p-4 text-xs text-[#667060] dark:text-[#a8b5a0] max-w-[70%]">
                Checking live bids, market prices & transport tools in {voiceMeta.native}...
              </div>
            )}
          </div>

          {ttsNotice && (
            <div className="rounded-xl bg-[#d99a1e]/15 border border-[#d99a1e]/40 px-3.5 py-2 text-xs text-[#1c2b1f] dark:text-[#efe9d6]">
              {ttsNotice}
            </div>
          )}

          {error && (
            <div className="rounded-xl bg-[#b23a2b]/10 border border-[#b23a2b]/30 px-3.5 py-2.5 text-xs text-[#b23a2b] dark:text-[#f28b7d]">
              {error}
            </div>
          )}

          {/* Quick-Tap Voice Prompts */}
          <div className="space-y-2 pt-2 border-t border-[#e3dac0] dark:border-[#2b3a2c]">
            <div className="text-[11px] font-semibold uppercase tracking-wider text-[#667060] dark:text-[#a8b5a0]">
              Quick Tap Questions ({voiceMeta.native})
            </div>
            <div className="flex flex-wrap gap-2">
              {voiceMeta.prompts.map((prompt) => (
                <button
                  key={prompt}
                  type="button"
                  disabled={busy}
                  onClick={() => submitQuery(prompt, voiceLang, autoSpeak)}
                  className="text-left px-3 py-1.5 rounded-full bg-[#f3efe0] dark:bg-[#111b13] hover:border-[#d99a1e] border border-[#e3dac0] dark:border-[#2b3a2c] text-xs font-medium transition-colors"
                >
                  {prompt}
                </button>
              ))}
            </div>
          </div>

          {/* Text Input Fallback */}
          <form
            onSubmit={(e) => {
              e.preventDefault();
              submitQuery(input, voiceLang, autoSpeak);
            }}
            className="flex gap-2"
          >
            <input
              type="text"
              value={input}
              onChange={(e) => setInput(e.target.value)}
              placeholder={`Ask in ${voiceMeta.native} (${voiceMeta.label})...`}
              className="flex-1 px-4 py-3 rounded-full bg-[#f3efe0]/70 dark:bg-[#0f1710] border border-[#e3dac0] dark:border-[#2b3a2c] text-sm focus:outline-none focus:border-[#2e8b57]"
            />
            <button
              type="submit"
              disabled={busy || !input.trim()}
              className="px-5 py-3 rounded-full bg-gradient-to-r from-[#16452d] to-[#2e8b57] text-[#fffef9] text-sm font-semibold flex items-center gap-2 disabled:opacity-50"
            >
              <Send className="w-4 h-4" />
              <span>{busy ? 'Sending...' : 'Send'}</span>
            </button>
          </form>
        </div>
      </section>
    </div>
  );
};

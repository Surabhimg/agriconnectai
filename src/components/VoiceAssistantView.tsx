import React, { useCallback, useEffect, useRef, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  Mic,
  Square,
  Volume2,
  VolumeX,
  Send,
  Sparkles,
  ArrowRight,
  Globe,
  RotateCcw,
  Radio,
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

type MicEngine = 'recorder' | 'browser_stt';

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

function blobToBase64(blob: Blob): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onloadend = () => {
      const dataUrl = String(reader.result || '');
      const commaIdx = dataUrl.indexOf(',');
      if (commaIdx === -1) {
        reject(new Error('Failed to encode audio recording.'));
        return;
      }
      resolve(dataUrl.slice(commaIdx + 1));
    };
    reader.onerror = () => reject(new Error('Unable to read recorded audio.'));
    reader.readAsDataURL(blob);
  });
}

function getPreferredRecorderMimeType(): string {
  if (typeof MediaRecorder === 'undefined') return '';
  const candidates = [
    'audio/webm;codecs=opus',
    'audio/webm',
    'audio/mp4',
    'audio/ogg;codecs=opus',
  ];
  for (const mime of candidates) {
    if (MediaRecorder.isTypeSupported(mime)) {
      return mime;
    }
  }
  return '';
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

  const initialMeta = getLanguageMeta(i18n.language);

  const [voiceLang, setVoiceLang] = useState<SupportedLang>(initialMeta.code);
  const [micEngine, setMicEngine] = useState<MicEngine>('recorder');
  const [input, setInput] = useState('');
  const [interimText, setInterimText] = useState('');
  const [recording, setRecording] = useState(false);
  const [transcribing, setTranscribing] = useState(false);
  const [recordSeconds, setRecordSeconds] = useState(0);
  const [audioLevel, setAudioLevel] = useState(0);
  const [autoSpeak, setAutoSpeak] = useState(true);
  const [speakingId, setSpeakingId] = useState<string | null>(null);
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
  const recorderRef = useRef<MediaRecorder | null>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const audioCtxRef = useRef<AudioContext | null>(null);
  const rafRef = useRef<number | null>(null);
  const timerRef = useRef<number | null>(null);
  const chunksRef = useRef<Blob[]>([]);
  const voicesRef = useRef<SpeechSynthesisVoice[]>([]);
  const audioPlayerRef = useRef<HTMLAudioElement | null>(null);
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

  const mediaRecorderSupported =
    typeof window !== 'undefined' &&
    typeof navigator !== 'undefined' &&
    Boolean(navigator.mediaDevices?.getUserMedia) &&
    typeof MediaRecorder !== 'undefined';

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
  }, [messages, interimText, transcribing]);

  const cleanupRecorderResources = useCallback(() => {
    if (rafRef.current !== null) {
      cancelAnimationFrame(rafRef.current);
      rafRef.current = null;
    }
    if (timerRef.current !== null) {
      window.clearInterval(timerRef.current);
      timerRef.current = null;
    }
    if (streamRef.current) {
      streamRef.current.getTracks().forEach((track) => track.stop());
      streamRef.current = null;
    }
    if (audioCtxRef.current && audioCtxRef.current.state !== 'closed') {
      audioCtxRef.current.close().catch(() => {});
      audioCtxRef.current = null;
    }
    setAudioLevel(0);
    setRecordSeconds(0);
  }, []);

  useEffect(() => {
    return () => {
      cleanupRecorderResources();
      recognitionRef.current?.stop();
      if (audioPlayerRef.current) {
        audioPlayerRef.current.pause();
        audioPlayerRef.current = null;
      }
      if (ttsSupported) {
        window.speechSynthesis.cancel();
      }
    };
  }, [cleanupRecorderResources, ttsSupported]);

  const stopSpeaking = useCallback(() => {
    if (ttsSupported) {
      window.speechSynthesis.cancel();
    }
    if (audioPlayerRef.current) {
      audioPlayerRef.current.pause();
      audioPlayerRef.current = null;
    }
    setSpeakingId(null);
  }, [ttsSupported]);

  const playServerTts = useCallback(
    async (msg: VoiceMessage) => {
      const textToRead = (msg.speechText || msg.text).trim();
      if (!textToRead) return;
      try {
        setSpeakingId(msg.id);
        const res = await apiFetch<{ audioBase64: string; mimeType: string }>('/api/ai/speak', {
          method: 'POST',
          body: JSON.stringify({ text: textToRead, language: msg.lang }),
        });
        const audio = new Audio(`data:${res.mimeType};base64,${res.audioBase64}`);
        audioPlayerRef.current = audio;
        audio.onended = () => setSpeakingId(null);
        audio.onerror = () => setSpeakingId(null);
        await audio.play();
      } catch {
        setSpeakingId(null);
      }
    },
    [],
  );

  const speakMessage = useCallback(
    (msg: VoiceMessage, forceAiAudio = false) => {
      stopSpeaking();
      const textToRead = (msg.speechText || msg.text).trim();
      if (!textToRead) return;

      const meta = getLanguageMeta(msg.lang);
      const voices =
        ttsSupported && voicesRef.current.length > 0
          ? voicesRef.current
          : ttsSupported
            ? window.speechSynthesis.getVoices()
            : [];

      const exact = voices.find(
        (v) => v.lang.toLowerCase() === meta.bcp47.toLowerCase(),
      );
      const prefix = voices.find((v) =>
        v.lang.toLowerCase().startsWith(meta.code.toLowerCase()),
      );

      if (!forceAiAudio && ttsSupported && (exact || prefix)) {
        const utterance = new SpeechSynthesisUtterance(textToRead);
        utterance.lang = meta.bcp47;
        utterance.voice = exact || prefix || null;
        utterance.rate = 0.96;
        utterance.onstart = () => setSpeakingId(msg.id);
        utterance.onend = () => setSpeakingId(null);
        utterance.onerror = () => setSpeakingId(null);
        window.speechSynthesis.speak(utterance);
        return;
      }

      // Use Gemini AI WAV voice when browser lacks regional voice or user taps Natural AI Voice
      playServerTts(msg);
    },
    [ttsSupported, stopSpeaking, playServerTts],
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

  // --- Universal Microphone Recording (getUserMedia + MediaRecorder + Gemini Audio Transcribe) ---
  const startUniversalRecorder = useCallback(async () => {
    setError('');
    stopSpeaking();

    if (!mediaRecorderSupported) {
      setError(
        'Microphone recording is unavailable in this browser context. Please open in HTTPS or a modern browser (Chrome, Edge, Safari, Firefox).',
      );
      return;
    }

    try {
      const stream = await navigator.mediaDevices.getUserMedia({
        audio: {
          echoCancellation: true,
          noiseSuppression: true,
          autoGainControl: true,
        },
      });
      streamRef.current = stream;

      // Live audio level meter so user gets immediate visual feedback
      const AudioCtx =
        window.AudioContext ||
        (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
      if (AudioCtx) {
        const ctx = new AudioCtx();
        audioCtxRef.current = ctx;
        const source = ctx.createMediaStreamSource(stream);
        const analyser = ctx.createAnalyser();
        analyser.fftSize = 64;
        source.connect(analyser);
        const dataArray = new Uint8Array(analyser.frequencyBinCount);

        const updateMeter = () => {
          analyser.getByteFrequencyData(dataArray);
          let sum = 0;
          for (let i = 0; i < dataArray.length; i++) sum += dataArray[i];
          const avg = sum / dataArray.length;
          setAudioLevel(Math.min(100, Math.round((avg / 128) * 100)));
          rafRef.current = requestAnimationFrame(updateMeter);
        };
        rafRef.current = requestAnimationFrame(updateMeter);
      }

      const preferredMime = getPreferredRecorderMimeType();
      const recorder = preferredMime
        ? new MediaRecorder(stream, { mimeType: preferredMime })
        : new MediaRecorder(stream);

      chunksRef.current = [];
      recorder.ondataavailable = (ev) => {
        if (ev.data && ev.data.size > 0) {
          chunksRef.current.push(ev.data);
        }
      };

      recorder.onstop = async () => {
        const mimeType = recorder.mimeType || preferredMime || 'audio/webm';
        const audioBlob = new Blob(chunksRef.current, { type: mimeType });
        chunksRef.current = [];
        cleanupRecorderResources();
        setRecording(false);

        if (audioBlob.size < 400) {
          setError('Recording was too short. Hold or speak for at least 1 second, then tap Stop & Send.');
          return;
        }

        setTranscribing(true);
        try {
          const audioBase64 = await blobToBase64(audioBlob);
          const res = await apiFetch<{ transcript: string }>('/api/ai/transcribe', {
            method: 'POST',
            body: JSON.stringify({
              audioBase64,
              mimeType,
              language: voiceLang,
            }),
          });
          setTranscribing(false);
          await submitQuery(res.transcript, voiceLang, true);
        } catch (err: unknown) {
          setTranscribing(false);
          setError(
            err instanceof Error
              ? err.message
              : 'Could not transcribe audio. Please speak clearly or type below.',
          );
        }
      };

      recorderRef.current = recorder;
      recorder.start(250);
      setRecording(true);
      setRecordSeconds(0);
      timerRef.current = window.setInterval(() => {
        setRecordSeconds((s) => {
          if (s >= 29) {
            recorderRef.current?.stop();
            return s;
          }
          return s + 1;
        });
      }, 1000);
    } catch (err: unknown) {
      cleanupRecorderResources();
      setRecording(false);
      const name = err instanceof DOMException ? err.name : '';
      if (name === 'NotAllowedError' || name === 'PermissionDeniedError') {
        setError(
          'Microphone permission is blocked. Click the lock/mic icon in your browser address bar to allow microphone access, or open this app in a standalone tab.',
        );
      } else if (name === 'NotFoundError' || name === 'DevicesNotFoundError') {
        setError('No microphone device was found. Connect a microphone or headset and try again.');
      } else if (name === 'NotReadableError') {
        setError('Your microphone is currently in use by another application. Close other audio apps and retry.');
      } else {
        setError(
          err instanceof Error
            ? `Microphone unavailable (${err.message}). Allow mic access or tap a quick prompt below.`
            : 'Unable to access microphone.',
        );
      }
    }
  }, [mediaRecorderSupported, stopSpeaking, cleanupRecorderResources, voiceLang, submitQuery]);

  const stopUniversalRecorder = useCallback(() => {
    if (recorderRef.current && recorderRef.current.state !== 'inactive') {
      recorderRef.current.stop();
    } else {
      cleanupRecorderResources();
      setRecording(false);
    }
  }, [cleanupRecorderResources]);

  // --- Browser Live Speech Recognition (Optional Mode with Auto-Fallback to Universal Mic) ---
  const startBrowserSpeech = useCallback(() => {
    setError('');
    stopSpeaking();

    const win = window as unknown as {
      SpeechRecognition?: SpeechRecognitionCtor;
      webkitSpeechRecognition?: SpeechRecognitionCtor;
    };
    const Ctor = win.SpeechRecognition || win.webkitSpeechRecognition;

    if (!Ctor) {
      setMicEngine('recorder');
      startUniversalRecorder();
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
        setRecording(true);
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
        setRecording(false);
        if (
          ev.error === 'network' ||
          ev.error === 'service-not-allowed' ||
          ev.error === 'language-not-supported'
        ) {
          setMicEngine('recorder');
          setError(
            `Switched to Universal Mic Recording because Browser Live Dictation returned "${ev.error}" for ${voiceMeta.label}. Tap the microphone again to record cleanly.`,
          );
        } else if (ev.error === 'not-allowed') {
          setError(
            'Microphone permission was denied. Allow microphone access in your browser bar and try again.',
          );
        } else if (ev.error !== 'aborted') {
          setError(`Speech recognition notice (${ev.error}). Try Universal Mic Recording mode.`);
        }
      };

      recognition.onend = () => {
        setRecording(false);
        const captured = finalTranscript.trim();
        if (captured) {
          submitQuery(captured, voiceLang, true);
        }
      };

      recognitionRef.current = recognition;
      recognition.start();
    } catch {
      setRecording(false);
      setMicEngine('recorder');
      startUniversalRecorder();
    }
  }, [voiceLang, voiceMeta.bcp47, voiceMeta.label, stopSpeaking, submitQuery, startUniversalRecorder]);

  const handleMicToggle = () => {
    if (transcribing || busy) return;
    if (recording) {
      if (micEngine === 'recorder') {
        stopUniversalRecorder();
      } else {
        recognitionRef.current?.stop();
        setRecording(false);
      }
      return;
    }

    if (micEngine === 'recorder') {
      startUniversalRecorder();
    } else {
      startBrowserSpeech();
    }
  };

  const handleSelectVoiceLang = (lang: SupportedLang) => {
    const meta = getLanguageMeta(lang);
    setVoiceLang(lang);
    onChangeLanguage(lang);
    stopSpeaking();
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

  const meterBars = [18, 35, 55, 75, 92];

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
              Universal Microphone recording + spoken replies across English and all 22 Scheduled Indian Languages.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2.5">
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
          <div className="space-y-1.5 w-full">
            <div className="text-xs font-semibold uppercase tracking-wider text-[#d99a1e] inline-flex items-center gap-1.5">
              <Globe className="w-3.5 h-3.5" />
              {voiceMeta.label} ({voiceMeta.bcp47})
            </div>
            <h2 className="font-display text-lg font-bold">
              {recording
                ? micEngine === 'recorder'
                  ? `Recording (${recordSeconds}s) · Tap to Send`
                  : 'Listening... Speak Now'
                : transcribing
                  ? 'Transcribing Speech...'
                  : `Tap Mic to Speak (${voiceMeta.native})`}
            </h2>

            {/* Mic Engine Toggle */}
            <div className="inline-flex items-center bg-[#f3efe0] dark:bg-[#111b13] border border-[#e3dac0] dark:border-[#2b3a2c] rounded-full p-0.5 text-[11px]">
              <button
                type="button"
                disabled={recording}
                onClick={() => setMicEngine('recorder')}
                className={`px-2.5 py-1 rounded-full font-semibold transition-colors ${
                  micEngine === 'recorder'
                    ? 'bg-[#16452d] text-[#fffef9]'
                    : 'text-[#667060] dark:text-[#a8b5a0]'
                }`}
              >
                Universal AI Mic
              </button>
              {speechApiSupported && (
                <button
                  type="button"
                  disabled={recording}
                  onClick={() => setMicEngine('browser_stt')}
                  className={`px-2.5 py-1 rounded-full font-semibold transition-colors ${
                    micEngine === 'browser_stt'
                      ? 'bg-[#16452d] text-[#fffef9]'
                      : 'text-[#667060] dark:text-[#a8b5a0]'
                  }`}
                >
                  Browser Live STT
                </button>
              )}
            </div>
          </div>

          <button
            type="button"
            disabled={transcribing || busy}
            onClick={handleMicToggle}
            aria-label={recording ? 'Stop recording and send voice' : 'Start microphone'}
            className={`w-24 h-24 rounded-full flex flex-col items-center justify-center shadow-xl transition-all disabled:opacity-50 ${
              recording
                ? 'bg-[#b23a2b] text-white scale-105 ring-8 ring-[#b23a2b]/25'
                : 'bg-gradient-to-br from-[#16452d] to-[#2e8b57] text-[#fffef9] hover:scale-105 ring-4 ring-[#d99a1e]/30'
            }`}
          >
            {recording ? (
              <>
                <Square className="w-7 h-7 mb-1 fill-current" />
                <span className="text-[10px] font-bold uppercase tracking-wider">Send</span>
              </>
            ) : (
              <Mic className="w-9 h-9" />
            )}
          </button>

          {/* Live Microphone Audio Level Meter while Recording */}
          {recording && micEngine === 'recorder' && (
            <div className="w-full space-y-1.5">
              <div className="flex items-end justify-center gap-1.5 h-8">
                {meterBars.map((threshold, idx) => {
                  const active = audioLevel >= threshold * 0.45;
                  return (
                    <div
                      key={idx}
                      className={`w-2.5 rounded-full transition-all duration-75 ${
                        active ? 'bg-[#2e8b57] dark:bg-[#6cc08a]' : 'bg-[#e3dac0] dark:bg-[#2b3a2c]'
                      }`}
                      style={{
                        height: active
                          ? `${Math.max(10, Math.min(32, 10 + audioLevel * 0.25))}px`
                          : '8px',
                      }}
                    />
                  );
                })}
              </div>
              <div className="text-[11px] font-medium text-[#16452d] dark:text-[#6cc08a] inline-flex items-center gap-1 tabular-nums">
                <Radio className="w-3 h-3" />
                <span>Mic Active · Tap Stop button above when finished</span>
              </div>
            </div>
          )}

          {interimText ? (
            <div className="w-full rounded-2xl bg-[#f3efe0] dark:bg-[#111b13] p-3 text-xs font-medium text-[#1c2b1f] dark:text-[#efe9d6]">
              &ldquo;{interimText}&rdquo;
            </div>
          ) : (
            !recording && (
              <p className="text-xs text-[#667060] dark:text-[#a8b5a0] leading-relaxed">
                {micEngine === 'recorder'
                  ? `Tap Mic, speak your question in ${voiceMeta.native}, then tap Send.`
                  : 'Browser Live Speech mode active (auto-falls back to Universal AI Mic if unsupported).'}
              </p>
            )
          )}

          {/* Quick Language Chips */}
          <div className="w-full pt-2 border-t border-[#e3dac0] dark:border-[#2b3a2c] space-y-2">
            <div className="text-[11px] font-semibold uppercase tracking-wider text-[#667060] dark:text-[#a8b5a0]">
              Quick Language Switch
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
                        <button
                          type="button"
                          onClick={() =>
                            speakingId === m.id ? stopSpeaking() : speakMessage(m, false)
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

                        {speakingId !== m.id && (
                          <button
                            type="button"
                            onClick={() => speakMessage(m, true)}
                            className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full border border-[#e3dac0] dark:border-[#2b3a2c] text-[11px] font-semibold hover:border-[#d99a1e]"
                            title="Play high-clarity server AI voice"
                          >
                            AI Voice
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

            {transcribing && (
              <div className="rounded-2xl bg-[#f3efe0]/80 dark:bg-[#111b13] p-4 text-xs text-[#16452d] dark:text-[#6cc08a] max-w-[75%]">
                Transcribing your {voiceMeta.native} voice recording...
              </div>
            )}

            {busy && (
              <div className="rounded-2xl bg-[#f3efe0]/80 dark:bg-[#111b13] p-4 text-xs text-[#667060] dark:text-[#a8b5a0] max-w-[75%]">
                Checking live bids, market prices & transport tools in {voiceMeta.native}...
              </div>
            )}
          </div>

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
                  disabled={busy || transcribing}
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
              disabled={busy || transcribing || !input.trim()}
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

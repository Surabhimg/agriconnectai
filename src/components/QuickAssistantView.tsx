import React, { useState } from 'react';
import { Send, Sparkles, Mic } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { apiFetch } from '../lib/apiClient.ts';

interface ChatItem {
  role: 'user' | 'assistant';
  text: string;
}

export const QuickAssistantView: React.FC = () => {
  const { i18n } = useTranslation();
  const [input, setInput] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [messages, setMessages] = useState<ChatItem[]>([
    {
      role: 'assistant',
      text:
        i18n.language === 'kn'
          ? 'ನಮಸ್ಕಾರ! ನಾನು AgriConnect AI ಸಹಾಯಕ. ಟೊಮೇಟೊ, ರಾಗಿ ಅಥವಾ ಅರಿಶಿನ ಬೆಲೆ ಮತ್ತು ಬಿಡ್ ಮಾಹಿತಿ ಕೇಳಿ.'
          : i18n.language === 'hi'
            ? 'नमस्ते! मैं AgriConnect AI सहायक हूँ। टमाटर, रागी या हल्दी की कीमत और बोली के बारे में पूछें।'
            : 'Hello! I am AgriConnect AI. Ask about active crop bids, simulated market hubs, or harvest planning.',
    },
  ]);

  const handleSend = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!input.trim() || busy) return;
    const text = input.trim();
    setInput('');
    setError('');
    setMessages((prev) => [...prev, { role: 'user', text }]);
    setBusy(true);
    try {
      const res = await apiFetch<{ reply: string }>('/api/ai/assistant', {
        method: 'POST',
        body: JSON.stringify({ message: text, language: i18n.language }),
      });
      setMessages((prev) => [...prev, { role: 'assistant', text: res.reply }]);
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : 'Assistant request failed.');
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="space-y-5 max-w-4xl">
      <div>
        <h1 className="font-display text-2xl sm:text-3xl font-bold flex items-center gap-2">
          <Sparkles className="w-6 h-6 text-[#d99a1e]" />
          <span>AgriConnect AI Assistant</span>
        </h1>
        <p className="text-sm text-[#667060] dark:text-[#a8b5a0]">
          Server-side Gemini agricultural assistant in English, Kannada, and Hindi. (Tool-calling DB functions & Web Speech voice controls expand in Phase 5.)
        </p>
      </div>

      <div className="rounded-3xl bg-[#fffef9] dark:bg-[#18231a] border border-[#e3dac0] dark:border-[#2b3a2c] p-5 space-y-4 shadow-sm">
        <div className="space-y-3 max-h-[55vh] overflow-y-auto pr-1">
          {messages.map((m, idx) => (
            <div
              key={idx}
              className={`rounded-2xl p-4 text-sm leading-relaxed ${
                m.role === 'user'
                  ? 'bg-[#16452d] text-[#fffef9] ml-auto max-w-[85%]'
                  : 'bg-[#f3efe0] dark:bg-[#111b13] text-[#1c2b1f] dark:text-[#efe9d6] mr-auto max-w-[88%]'
              }`}
            >
              {m.text}
            </div>
          ))}
        </div>

        {error && (
          <div className="rounded-xl bg-[#b23a2b]/10 border border-[#b23a2b]/30 px-3.5 py-2 text-xs text-[#b23a2b]">
            {error}
          </div>
        )}

        <form onSubmit={handleSend} className="flex gap-2">
          <div className="relative flex-1">
            <Mic className="w-4 h-4 text-[#667060] absolute left-3.5 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={input}
              onChange={(e) => setInput(e.target.value)}
              placeholder="Ask e.g. Where can I get the best price for Shivamogga tomatoes?"
              className="w-full pl-10 pr-4 py-3 rounded-full bg-[#f3efe0]/70 dark:bg-[#0f1710] border border-[#e3dac0] dark:border-[#2b3a2c] text-sm"
            />
          </div>
          <button
            type="submit"
            disabled={busy || !input.trim()}
            className="px-5 py-3 rounded-full bg-gradient-to-r from-[#16452d] to-[#2e8b57] text-white text-sm font-semibold flex items-center gap-2 disabled:opacity-50"
          >
            <Send className="w-4 h-4" />
            <span>{busy ? 'Thinking...' : 'Ask'}</span>
          </button>
        </form>
      </div>
    </div>
  );
};

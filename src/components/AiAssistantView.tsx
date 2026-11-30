import React, { useState } from 'react';
import { Send, Bot, User as UserIcon, AlertCircle } from 'lucide-react';
import type { Language, UserProfile } from '../types/agri';
import { askGeminiAssistant } from '../lib/agriService';

interface AiAssistantViewProps {
  profile: UserProfile;
  language: Language;
  listingsCount: number;
  activeBidsCount: number;
}

interface ChatMessage {
  id: string;
  role: 'user' | 'model';
  text: string;
}

export const AiAssistantView: React.FC<AiAssistantViewProps> = ({
  profile,
  language,
  listingsCount,
  activeBidsCount,
}) => {
  const isKn = language === 'kn';

  const [messages, setMessages] = useState<ChatMessage[]>([
    {
      id: 'welcome',
      role: 'model',
      text: isKn
        ? `ನಮಸ್ಕಾರ ${profile.fullName}! ನಾನು AgriConnect AI ಕೃಷಿ ಸಹಾಯಕ. ಬೆಳೆ ಪಟ್ಟಿ ಮಾಡುವುದು, ಬಿಡ್ಡಿಂಗ್ ಪ್ರಕ್ರಿಯೆ, ಬೆಳೆ ಸಂಗ್ರಹಣೆ ಅಥವಾ ಮಾರುಕಟ್ಟೆ ಮಾಹಿತಿ ಬಗ್ಗೆ ಕೇಳಿ.`
        : `Hello ${profile.fullName}! I am your AgriConnect AI Agricultural Assistant. Ask me about listing your crops, understanding competitive bids and transactions, post-harvest storage, or how to read the sample Market Intelligence charts.`,
    },
  ]);
  const [input, setInput] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const quickPrompts = isKn
    ? [
        'ಉತ್ತಮ ಬೆಳೆ ಪಟ್ಟಿಯನ್ನು ಹೇಗೆ ರಚಿಸುವುದು?',
        'ಬಿಡ್ ಸ್ವೀಕರಿಸಿದ ನಂತರ ವಹಿವಾಟು ಹೇಗೆ ನಡೆಯುತ್ತದೆ?',
        'ರಾಗಿ ಮತ್ತು ಅರಿಶಿನ ಬೆಳೆಯ ಸಂಗ್ರಹಣೆ ಸಲಹೆ ನೀಡಿ.',
        'ಮಾರುಕಟ್ಟೆ ಚಾರ್ಟ್ ದತ್ತಾಂಶವನ್ನು ಹೇಗೆ ಅರ್ಥಮಾಡಿಕೊಳ್ಳುವುದು?',
      ]
    : [
        'How should I write a strong crop listing to attract higher bids?',
        'Explain what happens when a farmer accepts a buyer bid.',
        'What moisture level is recommended before storing finger millet (ragi)?',
        'How should I use the sample Market Intelligence charts?',
      ];

  const sendMessage = async (textToSend: string) => {
    const trimmed = textToSend.trim();
    if (!trimmed || loading) return;

    setError(null);
    const userMsg: ChatMessage = {
      id: `u_${Date.now()}`,
      role: 'user',
      text: trimmed,
    };

    const nextHistory = [...messages, userMsg];
    setMessages(nextHistory);
    setInput('');
    setLoading(true);

    try {
      const reply = await askGeminiAssistant({
        message: trimmed,
        history: nextHistory
          .filter((m) => m.id !== 'welcome')
          .map((m) => ({ role: m.role, text: m.text })),
        language,
        contextSummary: `User role: ${profile.role}, Name: ${profile.fullName}, Marketplace listings visible: ${listingsCount}, User bids count: ${activeBidsCount}.`,
      });

      setMessages((prev) => [
        ...prev,
        {
          id: `m_${Date.now()}`,
          role: 'model',
          text: reply,
        },
      ]);
    } catch (err: unknown) {
      setError(
        err instanceof Error
          ? err.message
          : 'Could not reach the Gemini AI assistant endpoint.',
      );
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="space-y-5">
      <div>
        <h1 className="font-display text-2xl sm:text-3xl font-bold text-[#11261B] tracking-tight">
          {isKn ? 'AI ಕೃಷಿ ಸಹಾಯಕ' : 'AI Agricultural Assistant'}
        </h1>
        <p className="text-sm text-[#4A5E52] mt-1">
          {isKn
            ? 'ಬೆಳೆ ಪಟ್ಟಿ, ಬಿಡ್ ಪ್ರಕ್ರಿಯೆ ಮತ್ತು ಕೃಷಿ ಮಾರ್ಗದರ್ಶನಕ್ಕಾಗಿ ಸುರಕ್ಷಿತ ಸರ್ವರ್-ಸೈಡ್ ಜೆಮಿನಿ AI ಸಹಾಯ.'
            : 'Ask questions about AgriConnect AI workflows, crop grading, storage, and sample market benchmarks.'}
        </p>
      </div>

      {/* Quick Prompt Chips */}
      <div className="flex flex-wrap gap-2">
        {quickPrompts.map((prompt) => (
          <button
            key={prompt}
            type="button"
            disabled={loading}
            onClick={() => sendMessage(prompt)}
            className="px-3 py-1.5 text-xs font-medium bg-white border border-[#D5CEBE] text-[#143D29] rounded-lg hover:bg-[#FAF8F3] transition-colors cursor-pointer text-left"
          >
            {prompt}
          </button>
        ))}
      </div>

      {error && (
        <div className="p-3.5 rounded-xl bg-[#FEF2F2] border border-[#FECACA] text-xs text-[#991B1B] flex items-start gap-2.5">
          <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
          <span>{error}</span>
        </div>
      )}

      {/* Chat Viewport */}
      <div className="bg-white border border-[#E3DDD0] rounded-xl flex flex-col h-[520px]">
        <div className="flex-1 overflow-y-auto p-5 space-y-4">
          {messages.map((msg) => (
            <div
              key={msg.id}
              className={`flex items-start gap-3 ${
                msg.role === 'user' ? 'flex-row-reverse' : ''
              }`}
            >
              <div
                className={`w-8 h-8 rounded-lg flex items-center justify-center shrink-0 ${
                  msg.role === 'user'
                    ? 'bg-[#1B4D3E] text-white'
                    : 'bg-[#EFECE4] text-[#143D29]'
                }`}
              >
                {msg.role === 'user' ? (
                  <UserIcon className="w-4 h-4" />
                ) : (
                  <Bot className="w-4 h-4" />
                )}
              </div>

              <div
                className={`max-w-[82%] rounded-xl px-4 py-3 text-sm leading-relaxed whitespace-pre-wrap ${
                  msg.role === 'user'
                    ? 'bg-[#1B4D3E] text-white'
                    : 'bg-[#FAF8F3] border border-[#E3DDD0] text-[#11261B]'
                }`}
              >
                {msg.text}
              </div>
            </div>
          ))}

          {loading && (
            <div className="flex items-center gap-3 text-xs text-[#5C7064]">
              <div className="w-8 h-8 rounded-lg bg-[#EFECE4] flex items-center justify-center">
                <Bot className="w-4 h-4 text-[#143D29]" />
              </div>
              <span>{isKn ? 'ಉತ್ತರವನ್ನು ಸಿದ್ಧಪಡಿಸಲಾಗುತ್ತಿದೆ...' : 'Thinking...'}</span>
            </div>
          )}
        </div>

        <form
          onSubmit={(e) => {
            e.preventDefault();
            sendMessage(input);
          }}
          className="p-4 border-t border-[#E3DDD0] flex items-center gap-3 bg-[#FAF8F3] rounded-b-xl"
        >
          <input
            type="text"
            value={input}
            onChange={(e) => setInput(e.target.value)}
            placeholder={
              isKn
                ? 'ನಿಮ್ಮ ಕೃಷಿ ಅಥವಾ ವ್ಯಾಪಾರ ಪ್ರಶ್ನೆಯನ್ನು ಇಲ್ಲಿ ಟೈಪ್ ಮಾಡಿ...'
                : 'Ask about crop listings, bidding, storage, or sample market trends...'
            }
            className="flex-1 px-4 py-2.5 text-sm bg-white border border-[#D5CEBE] rounded-lg focus:outline-none focus:border-[#1B4D3E]"
          />
          <button
            type="submit"
            disabled={loading || !input.trim()}
            className="inline-flex items-center gap-1.5 px-4 py-2.5 bg-[#1B4D3E] text-white text-sm font-semibold rounded-lg hover:bg-[#143D29] disabled:opacity-50 cursor-pointer"
          >
            <Send className="w-4 h-4" />
            <span>{isKn ? 'ಕಳುಹಿಸಿ' : 'Send'}</span>
          </button>
        </form>
      </div>
    </div>
  );
};

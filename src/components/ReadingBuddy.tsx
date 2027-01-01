import React, { useEffect, useRef, useState } from 'react';
import { motion } from 'framer-motion';
import StatusBanner from './StatusBanner';
import { useApiMode } from '../hooks/useApiMode';
import { recordActivity } from '../lib/progress';

interface Message {
  role: 'user' | 'assistant';
  content: string;
}

interface ReadingBuddyProps {
  lexileLevel: number;
}

const STARTERS = [
  'Hello! I want to talk about my day.',
  'Can you help me with a new word?',
  'I just read a short story.',
];

const ReadingBuddy: React.FC<ReadingBuddyProps> = ({ lexileLevel }) => {
  const [messages, setMessages] = useState<Message[]>([]);
  const [input, setInput] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [savedTurn, setSavedTurn] = useState(false);
  const listRef = useRef<HTMLDivElement>(null);
  const apiMode = useApiMode();

  useEffect(() => {
    if (listRef.current) {
      listRef.current.scrollTop = listRef.current.scrollHeight;
    }
  }, [messages, isLoading]);

  const systemMessage = {
    role: 'system',
    content: `You are a friendly reading assistant for a student with a Lexile level of ${lexileLevel}.
    Use vocabulary for this level, explain hard words simply, ask one follow-up question, and keep replies short.`,
  };

  const sendMessage = async (text: string) => {
    const trimmed = text.trim();
    if (!trimmed || isLoading) return;

    const userMessage: Message = { role: 'user', content: trimmed };
    const nextMessages = [...messages, userMessage];
    setMessages(nextMessages);
    setInput('');
    setIsLoading(true);
    setError(null);

    try {
      const response = await fetch('/api/chat', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          messages: [systemMessage, ...nextMessages],
          lexileLevel,
        }),
      });

      if (!response.ok) throw new Error('Failed to get response');
      const data = await response.json();
      if (!data.success) throw new Error(data.error || 'Failed to get response');

      setMessages((prev) => [...prev, { role: 'assistant', content: data.response }]);
      if (!savedTurn) {
        recordActivity({
          kind: 'buddy',
          title: 'Talking Buddy conversation',
          detail: `Lexile ${lexileLevel} · ${data.demo ? 'demo replies' : 'live replies'}`,
        });
        setSavedTurn(true);
      }
    } catch {
      setError('The buddy could not reply. Check the connection and try again.');
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div className="card overflow-hidden">
      <div className="border-b border-indigo-50 px-5 py-4">
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <h2 className="text-xl font-bold text-ink">Conversation</h2>
            <p className="text-sm text-slate-600">Current level: Lexile {lexileLevel}</p>
          </div>
          <span className={`rounded-full px-3 py-1 text-xs font-extrabold uppercase tracking-wide ${
            apiMode.chat === 'openai' ? 'bg-emerald-50 text-emerald-800' : 'bg-amber-50 text-amber-800'
          }`}>
            {apiMode.loading ? 'Checking mode' : apiMode.chat === 'openai' ? 'Live AI replies' : 'Demo replies'}
          </span>
        </div>
        <div className="mt-3">
          {apiMode.chat === 'openai' ? (
            <StatusBanner tone="success">Live mode is on. Replies come from the configured AI service.</StatusBanner>
          ) : (
            <StatusBanner tone="demo">Demo mode is on because no OpenAI API key is configured. Replies are labeled and stay on this practice flow.</StatusBanner>
          )}
        </div>
      </div>

      <div ref={listRef} className="h-[420px] space-y-4 overflow-y-auto px-5 py-4">
        {messages.length === 0 && !isLoading && (
          <div className="rounded-2xl bg-paper p-5">
            <p className="font-bold text-ink">Start with a short hello</p>
            <p className="mt-2 text-sm text-slate-600">Pick a starter or type your own sentence. The buddy will answer and ask one question back.</p>
            <div className="mt-4 flex flex-col gap-2">
              {STARTERS.map((starter) => (
                <button
                  key={starter}
                  type="button"
                  className="rounded-xl bg-white px-3 py-2 text-left text-sm font-semibold text-primary shadow-sm"
                  onClick={() => sendMessage(starter)}
                >
                  {starter}
                </button>
              ))}
            </div>
          </div>
        )}

        {messages.map((message, index) => (
          <motion.div
            key={`${message.role}-${index}`}
            initial={{ opacity: 0, y: 8 }}
            animate={{ opacity: 1, y: 0 }}
            className={`flex ${message.role === 'user' ? 'justify-end' : 'justify-start'}`}
          >
            <div className={`max-w-[85%] rounded-2xl px-4 py-3 ${
              message.role === 'user' ? 'bg-primary text-white' : 'bg-paper text-ink'
            }`}>
              <p className="mb-1 text-[11px] font-extrabold uppercase tracking-wide opacity-70">
                {message.role === 'user' ? 'You' : 'Buddy'}
              </p>
              {message.content}
            </div>
          </motion.div>
        ))}

        {isLoading && (
          <div className="inline-flex rounded-2xl bg-paper px-4 py-3 text-sm font-semibold text-slate-600">
            Buddy is thinking...
          </div>
        )}
        {error && <StatusBanner tone="error">{error}</StatusBanner>}
      </div>

      <form
        onSubmit={(event) => {
          event.preventDefault();
          sendMessage(input);
        }}
        className="flex flex-col gap-3 border-t border-indigo-50 p-4 sm:flex-row"
      >
        <input
          type="text"
          value={input}
          onChange={(event) => setInput(event.target.value)}
          placeholder="Type a sentence to practice..."
          className="field flex-1"
        />
        <button type="submit" disabled={isLoading || !input.trim()} className="btn-primary">
          Send
        </button>
      </form>
    </div>
  );
};

export default ReadingBuddy;

import React, { useEffect, useRef, useState } from 'react';
import StatusBanner from './StatusBanner';
import { useApiMode } from '../hooks/useApiMode';
import { recordActivity } from '../lib/progress';
import { replyToLearner } from '../lib/buddyEngine.js';

interface Message {
  role: 'user' | 'assistant';
  content: string;
}

interface ReadingBuddyProps {
  lexileLevel: number;
}

const STARTERS = [
  'Hello, I want to talk about my day.',
  'Can you help me with a new word?',
  'I just read a short story.',
];

async function readJson(response: Response) {
  const type = response.headers.get('content-type') || '';
  if (!type.includes('application/json')) {
    throw new Error('Not JSON');
  }
  return response.json();
}

const ReadingBuddy: React.FC<ReadingBuddyProps> = ({ lexileLevel }) => {
  const [messages, setMessages] = useState<Message[]>([]);
  const [input, setInput] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [savedTurn, setSavedTurn] = useState(false);
  const [lastFeedback, setLastFeedback] = useState<string | null>(null);
  const listRef = useRef<HTMLDivElement>(null);
  const apiMode = useApiMode();

  useEffect(() => {
    if (listRef.current) {
      listRef.current.scrollTop = listRef.current.scrollHeight;
    }
  }, [messages, isLoading]);

  const sendMessage = async (text: string) => {
    const trimmed = text.trim();
    if (!trimmed || isLoading) return;

    const userMessage: Message = { role: 'user', content: trimmed };
    const nextMessages = [...messages, userMessage];
    setMessages(nextMessages);
    setInput('');
    setIsLoading(true);
    setError(null);

    const local = replyToLearner({
      text: trimmed,
      lexileLevel,
      history: nextMessages,
    });

    let reply = local.reply;
    let usedModel = false;

    if (apiMode.chat === 'openai') {
      try {
        const response = await fetch('/api/chat', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            messages: nextMessages,
            lexileLevel,
          }),
        });
        const data = await readJson(response);
        if (response.ok && data.success && data.response) {
          reply = data.response;
          usedModel = !data.local;
        }
      } catch {
        reply = local.reply;
      }
    }

    setLastFeedback(local.feedback[0] || null);
    setMessages((prev) => [...prev, { role: 'assistant', content: reply }]);
    if (!savedTurn) {
      recordActivity({
        kind: 'buddy',
        title: 'Talking Buddy conversation',
        detail: `Lexile ${lexileLevel} · ${usedModel ? 'model replies' : 'on-device replies'}`,
      });
      setSavedTurn(true);
    }
    setIsLoading(false);
  };

  return (
    <div className="card overflow-hidden">
      <div className="border-b border-stone-300 px-4 py-3">
        <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <h2 className="text-lg font-semibold text-stone-900">Conversation</h2>
            <p className="text-sm text-stone-600">Level: Lexile {lexileLevel}</p>
          </div>
          <p className="text-sm text-stone-700">
            {apiMode.loading
              ? 'Checking reply mode'
              : apiMode.chat === 'openai'
                ? 'Model replies from the server'
                : 'On-device replies. No model key is configured.'}
          </p>
        </div>
        <div className="mt-3">
          {apiMode.chat === 'openai' ? (
            <StatusBanner tone="success">The server uses a model key for replies. The key stays on the server.</StatusBanner>
          ) : (
            <StatusBanner>
              Replies are made on this device. The buddy checks the sentence, answers the idea, and asks a follow-up. This is not a language model.
            </StatusBanner>
          )}
        </div>
      </div>

      <div ref={listRef} className="h-[420px] space-y-3 overflow-y-auto px-4 py-4">
        {messages.length === 0 && !isLoading && (
          <div className="border border-stone-200 bg-stone-50 p-4">
            <p className="font-semibold text-stone-900">Start with one sentence</p>
            <p className="mt-1 text-sm text-stone-600">The buddy will comment on the sentence and ask one question back.</p>
            <div className="mt-3 flex flex-col gap-2">
              {STARTERS.map((starter) => (
                <button
                  key={starter}
                  type="button"
                  className="border border-stone-300 bg-white px-3 py-2 text-left text-sm text-stone-800"
                  onClick={() => sendMessage(starter)}
                >
                  {starter}
                </button>
              ))}
            </div>
          </div>
        )}

        {messages.map((message, index) => (
          <div
            key={`${message.role}-${index}`}
            className={`flex ${message.role === 'user' ? 'justify-end' : 'justify-start'}`}
          >
            <div className={`max-w-[85%] border px-3 py-2 ${
              message.role === 'user' ? 'border-stone-800 bg-stone-900 text-white' : 'border-stone-300 bg-stone-50 text-stone-900'
            }`}>
              <p className="mb-1 text-xs uppercase tracking-wide opacity-70">
                {message.role === 'user' ? 'You' : 'Buddy'}
              </p>
              {message.content}
            </div>
          </div>
        ))}

        {isLoading && (
          <p className="text-sm text-stone-600">Buddy is preparing a reply...</p>
        )}
        {error && <StatusBanner tone="error">{error}</StatusBanner>}
        {lastFeedback && messages.length > 0 && (
          <p className="text-sm text-stone-600">Sentence note: {lastFeedback}</p>
        )}
      </div>

      <form
        onSubmit={(event) => {
          event.preventDefault();
          sendMessage(input);
        }}
        className="flex flex-col gap-3 border-t border-stone-300 p-4 sm:flex-row"
      >
        <input
          type="text"
          value={input}
          onChange={(event) => setInput(event.target.value)}
          placeholder="Type a sentence"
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

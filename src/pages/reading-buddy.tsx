import React, { useEffect, useState } from 'react';
import PageHeader from '../components/PageHeader';
import ReadingBuddy from '../components/ReadingBuddy';

const LEVELS = [
  { id: 600, label: 'Beginner', detail: 'Short sentences and everyday words', lexile: 'Lexile 600-750' },
  { id: 800, label: 'Intermediate', detail: 'Longer answers and school topics', lexile: 'Lexile 750-950' },
  { id: 1000, label: 'Advanced', detail: 'Richer vocabulary and opinions', lexile: 'Lexile 950+' },
];

const ReadingBuddyPage = () => {
  const [lexileLevel, setLexileLevel] = useState<number>(() => {
    const saved = localStorage.getItem('literai-buddy-level');
    return saved ? Number(saved) : 800;
  });

  useEffect(() => {
    localStorage.setItem('literai-buddy-level', String(lexileLevel));
  }, [lexileLevel]);

  return (
    <div className="page-wrap py-8 sm:py-12">
      <PageHeader
        eyebrow="Conversation practice"
        title="Talking Buddy"
        description="Choose a reading level, then talk about books, words, or your day. The buddy answers one idea at a time."
      />

      <div className="mb-6 grid gap-3 md:grid-cols-3">
        {LEVELS.map((level) => (
          <button
            key={level.id}
            type="button"
            onClick={() => setLexileLevel(level.id)}
            className={`card p-4 text-left ${lexileLevel === level.id ? 'ring-2 ring-primary' : ''}`}
          >
            <p className="font-bold text-ink">{level.label}</p>
            <p className="mt-1 text-sm text-slate-600">{level.detail}</p>
            <p className="mt-2 text-xs font-bold uppercase tracking-wide text-primary">{level.lexile}</p>
          </button>
        ))}
      </div>

      <ReadingBuddy lexileLevel={lexileLevel} />
    </div>
  );
};

export default ReadingBuddyPage;

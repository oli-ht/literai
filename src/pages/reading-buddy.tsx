import React, { useEffect, useState } from 'react';
import PageHeader from '../components/PageHeader';
import ReadingBuddy from '../components/ReadingBuddy';

const LEVELS = [
  { id: 600, label: 'Beginner', detail: 'Short sentences and everyday words' },
  { id: 800, label: 'Intermediate', detail: 'Longer answers and school topics' },
  { id: 1000, label: 'Advanced', detail: 'Reasons, examples, and opinions' },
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
    <div className="page-wrap py-8">
      <PageHeader
        title="Talking Buddy"
        description="Choose a level, then send a sentence. The buddy replies and asks one question."
      />

      <div className="mb-4 grid gap-2 md:grid-cols-3">
        {LEVELS.map((level) => (
          <button
            key={level.id}
            type="button"
            onClick={() => setLexileLevel(level.id)}
            className={`border px-3 py-3 text-left ${lexileLevel === level.id ? 'border-stone-900 bg-white' : 'border-stone-300 bg-stone-50'}`}
          >
            <p className="font-semibold text-stone-900">{level.label}</p>
            <p className="mt-1 text-sm text-stone-600">{level.detail}</p>
          </button>
        ))}
      </div>

      <ReadingBuddy lexileLevel={lexileLevel} />
    </div>
  );
};

export default ReadingBuddyPage;

import React from 'react';
import { Link } from 'react-router-dom';
import PageHeader from './PageHeader';

const GAME_OPTIONS = [
  {
    id: 'matching',
    title: 'Word Match',
    description: 'Read a word, then choose the matching picture. Rounds keep score and show what to practice.',
    icon: '🔤',
    path: '/phonics/matching',
  },
  {
    id: 'drawing',
    title: 'Word Drawing',
    description: 'Read a word and draw it. Track finished words, time, and session progress.',
    icon: '✏️',
    path: '/phonics/drawing',
  },
];

const PhonicsGamesMenu: React.FC = () => {
  return (
    <div className="page-wrap py-10 sm:py-14">
      <PageHeader
        eyebrow="Phonics studio"
        title="Choose a phonics game"
        description="Both games use short word lists. Start with Word Match if you want pictures, or Word Drawing if you want to show what a word means."
      />
      <div className="grid gap-5 md:grid-cols-2">
        {GAME_OPTIONS.map((game) => (
          <Link key={game.id} to={game.path} className="card p-6 transition hover:shadow-card">
            <div className="text-4xl">{game.icon}</div>
            <h2 className="mt-4 text-2xl font-bold text-ink">{game.title}</h2>
            <p className="mt-2 text-slate-600">{game.description}</p>
            <p className="mt-5 font-bold text-primary">Start game →</p>
          </Link>
        ))}
      </div>
    </div>
  );
};

export default PhonicsGamesMenu;

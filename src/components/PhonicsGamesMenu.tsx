import React from 'react';
import { Link } from 'react-router-dom';
import PageHeader from './PageHeader';

const GAME_OPTIONS = [
  {
    id: 'matching',
    title: 'Word Match',
    description: 'Read the word, then choose the matching picture.',
    path: '/phonics/matching',
  },
  {
    id: 'drawing',
    title: 'Word Drawing',
    description: 'Draw the word. A vision model checks the drawing when a server key is configured.',
    path: '/phonics/drawing',
  },
];

const PhonicsGamesMenu: React.FC = () => {
  return (
    <div className="page-wrap py-8">
      <PageHeader
        title="Phonics"
        description="Choose matching or drawing."
      />
      <ul className="divide-y divide-stone-300 border border-stone-300 bg-white">
        {GAME_OPTIONS.map((game) => (
          <li key={game.id}>
            <Link to={game.path} className="block px-4 py-4 hover:bg-stone-50">
              <h2 className="font-semibold text-stone-900">{game.title}</h2>
              <p className="mt-1 text-sm text-stone-600">{game.description}</p>
            </Link>
          </li>
        ))}
      </ul>
    </div>
  );
};

export default PhonicsGamesMenu;

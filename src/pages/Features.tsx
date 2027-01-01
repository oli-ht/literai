import React from 'react';
import { Link } from 'react-router-dom';
import PageHeader from '../components/PageHeader';

const features = [
  { title: 'Word Match', description: 'Match each word to its picture.', path: '/phonics/matching' },
  { title: 'Word Drawing', description: 'Draw the word. A blank canvas is not accepted.', path: '/phonics/drawing' },
  { title: 'Reading', description: 'Read a passage and answer the questions.', path: '/analyzer' },
  { title: 'Talking Buddy', description: 'Send a sentence and get a reply at your level.', path: '/reading-buddy' },
  { title: 'Story prompt', description: 'Use a prompt for speaking or writing.', path: '/story-prompt' },
  { title: 'Progress', description: 'Review practice saved in this browser.', path: '/progress' },
];

const Features = () => {
  return (
    <div className="page-wrap py-8">
      <PageHeader
        title="Activities"
        description="Pick one activity and finish it before you switch."
      />
      <ul className="divide-y divide-stone-300 border border-stone-300 bg-white">
        {features.map((feature) => (
          <li key={feature.path}>
            <Link to={feature.path} className="block px-4 py-4 hover:bg-stone-50">
              <h2 className="font-semibold text-stone-900">{feature.title}</h2>
              <p className="mt-1 text-sm text-stone-600">{feature.description}</p>
            </Link>
          </li>
        ))}
      </ul>
    </div>
  );
};

export default Features;

import React from 'react';
import { Link } from 'react-router-dom';

const features = [
  {
    title: 'Phonics games',
    description: 'Match words to pictures and draw vocabulary with instant feedback.',
    icon: '🔤',
    to: '/phonics',
  },
  {
    title: 'Reading practice',
    description: 'Check a passage’s level, then answer comprehension questions.',
    icon: '📖',
    to: '/analyzer',
  },
  {
    title: 'Talking Buddy',
    description: 'Practice everyday conversation at a beginner, intermediate, or advanced level.',
    icon: '💬',
    to: '/reading-buddy',
  },
  {
    title: 'Story prompts',
    description: 'Get a writing prompt, hear it aloud, and practice speaking it back.',
    icon: '✏️',
    to: '/story-prompt',
  },
];

const Features = () => {
  return (
    <section className="bg-white py-16">
      <div className="page-wrap">
        <div className="mb-10 max-w-2xl">
          <p className="text-sm font-extrabold uppercase tracking-[0.18em] text-secondary">Practice tools</p>
          <h2 className="mt-2 text-3xl font-bold text-ink">Four activities, one literacy routine</h2>
          <p className="mt-3 text-lg text-slate-600">Each activity is short enough for a class station or a home practice block.</p>
        </div>
        <div className="grid gap-5 sm:grid-cols-2">
          {features.map((feature) => (
            <Link key={feature.title} to={feature.to} className="card p-6 transition hover:-translate-y-0.5 hover:shadow-card">
              <div className="text-3xl">{feature.icon}</div>
              <h3 className="mt-4 text-2xl font-bold text-ink">{feature.title}</h3>
              <p className="mt-2 text-slate-600">{feature.description}</p>
              <p className="mt-4 font-bold text-primary">Open activity →</p>
            </Link>
          ))}
        </div>
      </div>
    </section>
  );
};

export default Features;

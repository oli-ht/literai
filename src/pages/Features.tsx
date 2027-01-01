import React from 'react';
import { Link } from 'react-router-dom';
import PageHeader from '../components/PageHeader';

const features = [
  {
    title: 'Phonics games',
    description: 'Build word recognition with matching and drawing games.',
    path: '/phonics',
    icon: '🔤',
    action: 'Play now',
  },
  {
    title: 'Reading comprehension',
    description: 'Analyze a passage, then answer leveled questions.',
    path: '/analyzer',
    icon: '📖',
    action: 'Start reading',
  },
  {
    title: 'Talking Buddy',
    description: 'Practice conversation at the reading level you choose.',
    path: '/reading-buddy',
    icon: '💬',
    action: 'Start chatting',
  },
  {
    title: 'Story prompts',
    description: 'Generate a prompt, hear it aloud, and practice speaking.',
    path: '/story-prompt',
    icon: '✏️',
    action: 'Get a prompt',
  },
  {
    title: 'Progress',
    description: 'See what you practiced on this device. No login required.',
    path: '/progress',
    icon: '📈',
    action: 'View progress',
  },
];

const Features = () => {
  return (
    <div className="page-wrap py-10 sm:py-14">
      <PageHeader
        eyebrow="Practice library"
        title="Choose an activity"
        description="Each tool is built for a short literacy session. Pick one, finish it, and your progress is saved on this device."
      />
      <div className="grid gap-5 md:grid-cols-2">
        {features.map((feature) => (
          <Link key={feature.path} to={feature.path} className="card flex gap-4 p-6 transition hover:shadow-card">
            <div className="text-3xl">{feature.icon}</div>
            <div>
              <h2 className="text-2xl font-bold text-ink">{feature.title}</h2>
              <p className="mt-2 text-slate-600">{feature.description}</p>
              <p className="mt-4 font-bold text-primary">{feature.action} →</p>
            </div>
          </Link>
        ))}
      </div>
    </div>
  );
};

export default Features;

import React from 'react';
import { BrowserRouter as Router, Routes, Route, Link } from 'react-router-dom';
import Navbar from './components/Navbar';
import Footer from './components/Footer';
import PhonicsDrawingGame from './components/PhonicsDrawingGame';
import PhonicsGamesMenu from './components/PhonicsGamesMenu';
import StoryPromptGenerator from './components/StoryPromptGenerator';
import PhonicsGame from './components/PhonicsGame';
import ReadingLevelAnalyzer from './components/ReadingLevelAnalyzer';
import FeaturesPage from './pages/Features';
import ReadingBuddyPage from './pages/reading-buddy';
import ProgressPage from './pages/Progress';
import NotFound from './pages/NotFound';

const ACTIVITIES = [
  { to: '/phonics/matching', title: 'Word Match', detail: 'Read a word and choose the matching picture.' },
  { to: '/phonics/drawing', title: 'Word Drawing', detail: 'Draw the word. The canvas checker looks at ink and shape.' },
  { to: '/analyzer', title: 'Reading', detail: 'Read a short passage and answer the questions.' },
  { to: '/reading-buddy', title: 'Talking Buddy', detail: 'Write a sentence and get a reply at your level.' },
  { to: '/story-prompt', title: 'Story prompt', detail: 'Read a prompt, then say or write your idea.' },
  { to: '/progress', title: 'Progress', detail: 'See the practice saved on this device.' },
];

function HomePage() {
  return (
    <div className="page-wrap py-8">
      <h1 className="text-3xl font-semibold text-stone-900">Literacy practice</h1>
      <p className="mt-2 max-w-2xl text-stone-700">
        Choose one activity. Work through it, then come back for the next one.
      </p>
      <ul className="mt-6 divide-y divide-stone-300 border border-stone-300 bg-white">
        {ACTIVITIES.map((activity) => (
          <li key={activity.to}>
            <Link to={activity.to} className="flex flex-col gap-1 px-4 py-4 hover:bg-stone-50 sm:flex-row sm:items-baseline sm:justify-between">
              <span className="font-semibold text-stone-900">{activity.title}</span>
              <span className="text-sm text-stone-600 sm:max-w-md sm:text-right">{activity.detail}</span>
            </Link>
          </li>
        ))}
      </ul>
    </div>
  );
}

function App() {
  return (
    <Router>
      <div className="flex min-h-screen flex-col">
        <Navbar />
        <main id="main" className="flex-grow">
          <Routes>
            <Route path="/" element={<HomePage />} />
            <Route path="/story-prompt" element={<StoryPromptGenerator />} />
            <Route path="/phonics" element={<PhonicsGamesMenu />} />
            <Route path="/phonics/matching" element={<PhonicsGame />} />
            <Route path="/phonics/drawing" element={<PhonicsDrawingGame />} />
            <Route path="/features/phonics" element={<PhonicsGamesMenu />} />
            <Route path="/features/phonics/matching" element={<PhonicsGame />} />
            <Route path="/features/phonics/drawing" element={<PhonicsDrawingGame />} />
            <Route path="/analyzer" element={<ReadingLevelAnalyzer />} />
            <Route path="/features" element={<FeaturesPage />} />
            <Route path="/reading-buddy" element={<ReadingBuddyPage />} />
            <Route path="/progress" element={<ProgressPage />} />
            <Route path="*" element={<NotFound />} />
          </Routes>
        </main>
        <Footer />
      </div>
    </Router>
  );
}

export default App;

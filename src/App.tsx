import React from 'react';
import { BrowserRouter as Router, Routes, Route } from 'react-router-dom';
import Navbar from './components/Navbar';
import Footer from './components/Footer';
import Hero from './components/Hero';
import Features from './components/Features';
import Testimonials from './components/Testimonials';
import PhonicsDrawingGame from './components/PhonicsDrawingGame';
import PhonicsGamesMenu from './components/PhonicsGamesMenu';
import StoryPromptGenerator from './components/StoryPromptGenerator';
import PhonicsGame from './components/PhonicsGame';
import ReadingLevelAnalyzer from './components/ReadingLevelAnalyzer';
import FeaturesPage from './pages/Features';
import ReadingBuddyPage from './pages/reading-buddy';
import ProgressPage from './pages/Progress';
import NotFound from './pages/NotFound';

function HomePage() {
  return (
    <>
      <Hero />
      <section className="bg-white py-16">
        <div className="page-wrap max-w-3xl text-center">
          <p className="text-sm font-extrabold uppercase tracking-[0.18em] text-secondary">Our mission</p>
          <h2 className="mt-2 text-3xl font-bold text-ink">Every learner deserves practice that meets them where they are</h2>
          <p className="mt-4 text-lg text-slate-600">
            LiterAI is a literacy studio for K-12 students and English learners. Activities stay short, feedback stays specific, and progress stays on the learner’s device.
          </p>
        </div>
      </section>
      <Features />
      <section className="bg-white py-16">
        <div className="page-wrap">
          <div className="mb-8 max-w-2xl">
            <p className="text-sm font-extrabold uppercase tracking-[0.18em] text-secondary">Why it helps</p>
            <h2 className="mt-2 text-3xl font-bold text-ink">Built around how literacy grows</h2>
          </div>
          <div className="grid gap-5 md:grid-cols-3">
            {[
              ['Personalized pace', 'Learners choose beginner, intermediate, or advanced practice and can repeat a round without penalty.'],
              ['Active engagement', 'Matching, drawing, speaking, and answering questions keep students doing the reading work, not just watching it.'],
              ['Visible progress', 'Completed sessions appear on a local progress page so students and families can see what was practiced.'],
            ].map(([title, copy]) => (
              <article key={title} className="card p-6">
                <h3 className="text-xl font-bold text-ink">{title}</h3>
                <p className="mt-3 text-slate-600">{copy}</p>
              </article>
            ))}
          </div>
        </div>
      </section>
      <Testimonials />
    </>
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

import React from 'react';
import { Link } from 'react-router-dom';

const Footer = () => {
  return (
    <footer className="mt-auto bg-ink text-white">
      <div className="page-wrap py-12">
        <div className="grid gap-8 md:grid-cols-3">
          <div>
            <h3 className="font-display text-2xl font-bold">LiterAI</h3>
            <p className="mt-3 max-w-sm text-indigo-100">
              Literacy practice for K-12 students and English learners. Phonics, reading, conversation, and stories in one place.
            </p>
          </div>
          <div>
            <h4 className="text-sm font-extrabold uppercase tracking-wider text-indigo-200">Practice</h4>
            <ul className="mt-3 space-y-2 text-indigo-100">
              <li><Link to="/phonics" className="hover:text-white">Phonics games</Link></li>
              <li><Link to="/analyzer" className="hover:text-white">Reading comprehension</Link></li>
              <li><Link to="/reading-buddy" className="hover:text-white">Talking Buddy</Link></li>
              <li><Link to="/story-prompt" className="hover:text-white">Story prompts</Link></li>
            </ul>
          </div>
          <div>
            <h4 className="text-sm font-extrabold uppercase tracking-wider text-indigo-200">Learner tools</h4>
            <ul className="mt-3 space-y-2 text-indigo-100">
              <li><Link to="/progress" className="hover:text-white">Local progress</Link></li>
              <li><Link to="/features" className="hover:text-white">All activities</Link></li>
            </ul>
            <p className="mt-4 text-sm text-indigo-200">Progress stays on this device. No account needed.</p>
          </div>
        </div>
        <div className="mt-10 border-t border-indigo-800 pt-6 text-sm text-indigo-200">
          © {new Date().getFullYear()} LiterAI. Built for classroom and home practice.
        </div>
      </div>
    </footer>
  );
};

export default Footer;

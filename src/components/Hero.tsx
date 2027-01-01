import React from 'react';
import { motion } from 'framer-motion';
import { Link } from 'react-router-dom';

const Hero = () => {
  return (
    <section className="relative overflow-hidden bg-gradient-to-br from-indigo-50 via-white to-emerald-50">
      <div className="page-wrap grid items-center gap-10 py-16 lg:grid-cols-[1.2fr_0.8fr] lg:py-20">
        <div>
          <p className="mb-3 text-sm font-extrabold uppercase tracking-[0.2em] text-secondary">
            Literacy for K-12 and English learners
          </p>
          <motion.h1
            initial={{ opacity: 0, y: 16 }}
            animate={{ opacity: 1, y: 0 }}
            className="text-4xl font-bold leading-tight text-ink sm:text-5xl"
          >
            Making literacy practice feel clear, kind, and doable.
          </motion.h1>
          <motion.p
            initial={{ opacity: 0, y: 16 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.1 }}
            className="mt-5 max-w-xl text-lg text-slate-600"
          >
            LiterAI helps students build phonics, reading, speaking, and writing habits with short activities they can finish in one sitting.
          </motion.p>
          <div className="mt-8 flex flex-col gap-3 sm:flex-row">
            <Link to="/features" className="btn-primary">Start Learning</Link>
            <Link to="/phonics" className="btn-secondary">Try a phonics game</Link>
          </div>
        </div>
        <div className="card p-6 shadow-card">
          <p className="text-sm font-extrabold uppercase tracking-wider text-primary">Today’s path</p>
          <ol className="mt-4 space-y-4">
            {[
              ['1', 'Warm up with word matching', '/phonics/matching'],
              ['2', 'Read a short passage', '/analyzer'],
              ['3', 'Talk about what you read', '/reading-buddy'],
            ].map(([step, label, to]) => (
              <li key={step}>
                <Link to={to} className="flex items-center gap-3 rounded-xl bg-paper px-3 py-3 hover:bg-indigo-50">
                  <span className="flex h-8 w-8 items-center justify-center rounded-full bg-primary text-sm font-bold text-white">{step}</span>
                  <span className="font-bold text-ink">{label}</span>
                </Link>
              </li>
            ))}
          </ol>
        </div>
      </div>
    </section>
  );
};

export default Hero;

import React from 'react';
import { Link } from 'react-router-dom';

const NotFound = () => {
  return (
    <div className="page-wrap py-20 text-center">
      <p className="text-sm font-extrabold uppercase tracking-[0.18em] text-secondary">Page missing</p>
      <h1 className="mt-3 text-4xl font-bold text-ink">That page is not in LiterAI</h1>
      <p className="mx-auto mt-3 max-w-lg text-slate-600">
        The link may be old. Head back to practice and pick an activity from the menu.
      </p>
      <div className="mt-8 flex justify-center gap-3">
        <Link to="/" className="btn-secondary">Home</Link>
        <Link to="/features" className="btn-primary">Open practice</Link>
      </div>
    </div>
  );
};

export default NotFound;

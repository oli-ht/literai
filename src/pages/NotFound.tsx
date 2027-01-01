import React from 'react';
import { Link } from 'react-router-dom';

const NotFound = () => {
  return (
    <div className="page-wrap py-16">
      <h1 className="text-2xl font-semibold text-stone-900">That page is not in LiterAI</h1>
      <p className="mt-2 max-w-lg text-stone-700">
        The link may be old. Go back to the activity list and choose a practice page.
      </p>
      <div className="mt-6 flex gap-3">
        <Link to="/" className="btn-secondary">Home</Link>
        <Link to="/features" className="btn-primary">Activities</Link>
      </div>
    </div>
  );
};

export default NotFound;

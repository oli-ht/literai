import React from 'react';
import { Link } from 'react-router-dom';

const Footer = () => {
  return (
    <footer className="mt-auto border-t border-stone-300 bg-white">
      <div className="page-wrap flex flex-col gap-2 py-4 text-sm text-stone-600 sm:flex-row sm:items-center sm:justify-between">
        <p>LiterAI practice stays on this device.</p>
        <div className="flex gap-4">
          <Link to="/features" className="hover:text-stone-900">Activities</Link>
          <Link to="/progress" className="hover:text-stone-900">Progress</Link>
        </div>
      </div>
    </footer>
  );
};

export default Footer;

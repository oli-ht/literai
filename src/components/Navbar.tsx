import React, { useEffect, useState } from 'react';
import { Link, NavLink, useLocation } from 'react-router-dom';

const links = [
  { to: '/features', label: 'Activities' },
  { to: '/phonics', label: 'Phonics' },
  { to: '/analyzer', label: 'Reading' },
  { to: '/reading-buddy', label: 'Talking Buddy' },
  { to: '/story-prompt', label: 'Stories' },
  { to: '/progress', label: 'Progress' },
];

const Navbar: React.FC = () => {
  const [open, setOpen] = useState(false);
  const location = useLocation();

  useEffect(() => {
    setOpen(false);
  }, [location.pathname]);

  return (
    <header className="border-b border-stone-300 bg-white">
      <a href="#main" className="sr-only focus:not-sr-only focus:absolute focus:left-4 focus:top-3 focus:bg-white focus:px-3 focus:py-2">
        Skip to content
      </a>
      <div className="page-wrap">
        <div className="flex h-14 items-center justify-between gap-4">
          <Link to="/" className="text-lg font-semibold text-stone-900">
            LiterAI
          </Link>
          <nav className="hidden items-center gap-1 lg:flex">
            {links.map((link) => (
              <NavLink
                key={link.to}
                to={link.to}
                className={({ isActive }) =>
                  `px-2 py-1 text-sm ${isActive ? 'font-semibold text-stone-900 underline' : 'text-stone-700 hover:text-stone-900'}`
                }
              >
                {link.label}
              </NavLink>
            ))}
          </nav>
          <button
            type="button"
            className="inline-flex h-9 items-center border border-stone-400 px-3 text-sm lg:hidden"
            onClick={() => setOpen((value) => !value)}
            aria-expanded={open}
            aria-label="Toggle navigation"
          >
            {open ? 'Close' : 'Menu'}
          </button>
        </div>
      </div>
      {open && (
        <div className="border-t border-stone-300 bg-white px-4 py-2 lg:hidden">
          <div className="page-wrap space-y-1 px-0">
            {links.map((link) => (
              <NavLink
                key={link.to}
                to={link.to}
                className={({ isActive }) =>
                  `block px-1 py-2 text-base ${isActive ? 'font-semibold text-stone-900' : 'text-stone-800'}`
                }
              >
                {link.label}
              </NavLink>
            ))}
          </div>
        </div>
      )}
    </header>
  );
};

export default Navbar;

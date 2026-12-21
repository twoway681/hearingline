'use client';

import { useState } from 'react';

export function FiltersPanel({ children }: { children: React.ReactNode }) {
  const [open, setOpen] = useState(false);
  return (
    <div className={`filters-panel${open ? ' is-open' : ''}`}>
      <button
        type="button"
        className="filters-toggle"
        onClick={() => setOpen((v) => !v)}
        aria-expanded={open}
        aria-controls="filters-body"
      >
        Filters <span>{open ? 'Hide' : 'Show'}</span>
      </button>
      <div className="filters-body" id="filters-body">
        {children}
      </div>
    </div>
  );
}

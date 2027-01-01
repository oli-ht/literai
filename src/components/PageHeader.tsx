import React from 'react';

interface PageHeaderProps {
  eyebrow?: string;
  title: string;
  description: string;
  actions?: React.ReactNode;
}

const PageHeader: React.FC<PageHeaderProps> = ({ eyebrow, title, description, actions }) => {
  return (
    <div className="mb-6 flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
      <div className="max-w-3xl">
        {eyebrow && <p className="mb-1 text-sm text-stone-600">{eyebrow}</p>}
        <h1 className="text-2xl font-semibold text-stone-900 sm:text-3xl">{title}</h1>
        <p className="mt-2 text-stone-700">{description}</p>
      </div>
      {actions}
    </div>
  );
};

export default PageHeader;

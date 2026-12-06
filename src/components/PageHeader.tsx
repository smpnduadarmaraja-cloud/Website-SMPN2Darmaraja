import React from 'react';
import { Link } from 'react-router-dom';
import { ChevronRight } from 'lucide-react';

interface Crumb {
  label: string;
  to?: string;
}

interface PageHeaderProps {
  breadcrumbs: Crumb[];
  kicker?: string;
  title: string;
  description?: string;
  actions?: React.ReactNode;
}

export function PageHeader({
  breadcrumbs,
  kicker,
  title,
  description,
  actions,
}: PageHeaderProps) {
  return (
    <section className="bg-[#0B1F3A] text-white border-b border-[#C8A23E]/40 hero-architectural-grid">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12 sm:py-16">
        <nav aria-label="Breadcrumb" className="flex flex-wrap items-center gap-1.5 text-xs text-slate-300 mb-4">
          <Link to="/" className="hover:text-[#DFBE63] transition-colors">
            Home
          </Link>
          {breadcrumbs.map((crumb, idx) => (
            <React.Fragment key={`${crumb.label}-${idx}`}>
              <ChevronRight className="w-3.5 h-3.5 text-slate-500 shrink-0" aria-hidden="true" />
              {crumb.to ? (
                <Link to={crumb.to} className="hover:text-[#DFBE63] transition-colors">
                  {crumb.label}
                </Link>
              ) : (
                <span className="text-[#DFBE63] font-medium">{crumb.label}</span>
              )}
            </React.Fragment>
          ))}
        </nav>

        <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-6">
          <div className="max-w-3xl">
            {kicker && (
              <p className="text-xs font-medium tracking-wide text-[#DFBE63] mb-2">{kicker}</p>
            )}
            <h1 className="font-serif text-3xl sm:text-4xl font-semibold tracking-tight text-white">
              {title}
            </h1>
            {description && (
              <p className="mt-3 text-sm sm:text-base text-slate-300 leading-relaxed max-w-2xl">
                {description}
              </p>
            )}
          </div>
          {actions && <div className="shrink-0">{actions}</div>}
        </div>
      </div>
    </section>
  );
}

import React from 'react';
import { Link } from 'react-router-dom';
import { ArrowRight } from 'lucide-react';

interface EmptyStateProps {
  icon: React.ReactNode;
  title: string;
  description: string;
  showAdminHint?: boolean;
  adminLabel?: string;
  compact?: boolean;
}

export function EmptyState({
  icon,
  title,
  description,
  showAdminHint = true,
  adminLabel = 'Kelola melalui Administrator',
  compact = false,
}: EmptyStateProps) {
  return (
    <div
      className={`border border-dashed border-slate-300 bg-white text-center flex flex-col items-center justify-center ${
        compact ? 'px-6 py-10 rounded-lg' : 'px-8 py-14 rounded-lg'
      }`}
    >
      <div className="w-11 h-11 rounded-lg bg-[#0B1F3A]/[0.05] text-[#0B1F3A] flex items-center justify-center mb-3.5">
        {icon}
      </div>
      <h3 className="text-base font-semibold text-[#0B1F3A]">{title}</h3>
      <p className="text-sm text-slate-600 max-w-lg mt-1.5 leading-relaxed">{description}</p>
      {showAdminHint && (
        <Link
          to="/admin"
          className="mt-5 inline-flex items-center gap-1.5 text-xs font-semibold text-[#1D4ED8] hover:text-[#0B1F3A] transition-colors whitespace-nowrap"
        >
          <span>{adminLabel}</span>
          <ArrowRight className="w-3.5 h-3.5" aria-hidden="true" />
        </Link>
      )}
    </div>
  );
}

import React from 'react';
import { Sprout } from 'lucide-react';
import { AdvisoryData } from '../types';

interface AdvisoryCardProps {
  advisory: AdvisoryData | null;
}

export const AdvisoryCard: React.FC<AdvisoryCardProps> = ({ advisory }) => {
  if (!advisory) return null;

  const isAgri = advisory.category === 'AGRICULTURE';

  return (
    <div className="rounded-2xl p-4 border border-emerald-500/20 bg-[#0a141a] space-y-2.5">
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-2">
          <div className="flex h-6 w-6 items-center justify-center rounded-lg bg-emerald-500/20 text-emerald-400">
            <Sprout className="h-3.5 w-3.5" />
          </div>
          <h4 className="text-xs font-bold text-white">
            {isAgri ? `Agricultural Advisory: ${advisory.crop_name || 'Crop Guidance'}` : 'Weather Advisory'}
          </h4>
        </div>
        <span
          className={`text-[9px] font-bold px-2 py-0.5 rounded uppercase tracking-wider ${
            advisory.risk_level === 'HIGH'
              ? 'bg-rose-500 text-white'
              : advisory.risk_level === 'MODERATE'
              ? 'bg-amber-500 text-slate-950'
              : 'bg-emerald-500/20 text-emerald-300'
          }`}
        >
          {advisory.risk_level} RISK
        </span>
      </div>

      <p className="text-xs text-slate-300 font-medium">{advisory.advisory_text}</p>

      <div className="rounded-xl bg-[#081017] p-2.5 border border-emerald-500/20 text-xs font-semibold text-emerald-300">
        {advisory.recommendation}
      </div>

      <p className="text-[10px] text-slate-500 italic">{advisory.disclaimer}</p>
    </div>
  );
};

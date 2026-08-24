import React from 'react';
import { AlertTriangle, ShieldAlert, Info, CheckCircle2 } from 'lucide-react';
import { AlertsResponse, AlertSeverity } from '../types';

interface AlertCardProps {
  alerts: AlertsResponse | null;
}

export const AlertCard: React.FC<AlertCardProps> = ({ alerts }) => {
  if (!alerts || alerts.active_alerts.length === 0) {
    return null;
  }

  const getSeverityStyle = (severity: AlertSeverity) => {
    switch (severity) {
      case 'SEVERE':
        return {
          border: 'border-rose-500/40 bg-rose-950/20',
          badge: 'bg-rose-500 text-white',
          text: 'text-rose-300',
          icon: <AlertTriangle className="h-4 w-4 text-rose-400 animate-pulse" />
        };
      case 'WARNING':
        return {
          border: 'border-orange-500/30 bg-orange-950/20',
          badge: 'bg-orange-500 text-white',
          text: 'text-orange-300',
          icon: <AlertTriangle className="h-4 w-4 text-orange-400" />
        };
      case 'WATCH':
        return {
          border: 'border-amber-500/30 bg-amber-950/20',
          badge: 'bg-amber-500 text-slate-950 font-bold',
          text: 'text-amber-300',
          icon: <ShieldAlert className="h-4 w-4 text-amber-400" />
        };
      default:
        return {
          border: 'border-sky-500/30 bg-sky-950/20',
          badge: 'bg-sky-500/20 text-sky-300 border border-sky-500/30',
          text: 'text-sky-300',
          icon: <Info className="h-4 w-4 text-sky-400" />
        };
    }
  };

  return (
    <div className="space-y-2.5">
      {alerts.active_alerts.map((alert) => {
        const style = getSeverityStyle(alert.severity);
        return (
          <div
            key={alert.id}
            className={`rounded-2xl p-4 border ${style.border} transition-all`}
          >
            <div className="flex items-start gap-3">
              <div className="mt-0.5">{style.icon}</div>
              <div className="w-full">
                <div className="flex flex-wrap items-center gap-2">
                  <h4 className={`text-xs font-bold ${style.text}`}>{alert.event}</h4>
                  <span className={`text-[10px] px-2 py-0.2 rounded font-bold uppercase tracking-wider ${style.badge}`}>
                    {alert.severity}
                  </span>
                  <span className="text-[10px] px-2 py-0.2 rounded bg-[#0e1320] text-slate-400 font-medium">
                    {alert.is_official ? 'OFFICIAL WARNING' : 'AI ADVISORY'}
                  </span>
                </div>
                <p className="mt-1 text-xs text-slate-300 font-medium">{alert.headline}</p>
                <p className="mt-0.5 text-[11px] text-slate-400">{alert.description}</p>
                {alert.instruction && (
                  <div className="mt-2 rounded-xl bg-[#0c101a] p-2.5 text-xs text-amber-200/90 border border-amber-500/20">
                    <span className="font-semibold text-amber-400">Action: </span>
                    {alert.instruction}
                  </div>
                )}
              </div>
            </div>
          </div>
        );
      })}
    </div>
  );
};

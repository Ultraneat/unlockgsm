import React, { useEffect, useState } from 'react';
import { 
  CheckCircle2, 
  AlertCircle, 
  Info, 
  AlertTriangle, 
  X, 
  Sparkles, 
  Sliders, 
  Coins, 
  ShieldCheck, 
  Cpu, 
  Database, 
  Layers, 
  Save, 
  Tag, 
  Users, 
  Zap 
} from 'lucide-react';

export interface AdminNotification {
  id: string;
  type: 'success' | 'error' | 'info' | 'warning';
  title: string;
  message: string;
  badge?: string;
  iconType?: 'save' | 'crypto' | 'security' | 'server' | 'database' | 'pricing' | 'users' | 'api' | 'default';
  timestamp: string;
  duration?: number; // ms
}

interface AdminNotificationToastProps {
  notifications: AdminNotification[];
  onDismiss: (id: string) => void;
}

export const AdminNotificationToast: React.FC<AdminNotificationToastProps> = ({
  notifications,
  onDismiss,
}) => {
  if (!notifications || notifications.length === 0) return null;

  return (
    <div className="fixed top-5 right-5 z-[9999] flex flex-col gap-3 max-w-md w-full pointer-events-none">
      {notifications.map((notif) => (
        <SingleToast key={notif.id} notification={notif} onDismiss={onDismiss} />
      ))}
    </div>
  );
};

interface SingleToastProps {
  notification: AdminNotification;
  onDismiss: (id: string) => void;
}

const SingleToast: React.FC<SingleToastProps> = ({ notification, onDismiss }) => {
  const [progress, setProgress] = useState(100);
  const duration = notification.duration || 4500;

  useEffect(() => {
    const startTime = Date.now();
    const interval = setInterval(() => {
      const elapsed = Date.now() - startTime;
      const remaining = Math.max(0, 100 - (elapsed / duration) * 100);
      setProgress(remaining);
      if (remaining <= 0) {
        clearInterval(interval);
        onDismiss(notification.id);
      }
    }, 40);

    return () => clearInterval(interval);
  }, [notification.id, duration, onDismiss]);

  const getThemeStyles = () => {
    switch (notification.type) {
      case 'success':
        return {
          border: 'border-emerald-500/40 shadow-emerald-500/15',
          bgGlow: 'from-emerald-950/90 via-slate-900/95 to-slate-950/95',
          badgeBg: 'bg-emerald-500/20 text-emerald-300 border-emerald-500/30',
          iconBg: 'bg-emerald-500/20 text-emerald-400 border-emerald-500/40',
          progressBar: 'bg-gradient-to-r from-emerald-500 to-teal-400',
          ring: 'ring-1 ring-emerald-500/30',
        };
      case 'warning':
        return {
          border: 'border-amber-500/40 shadow-amber-500/15',
          bgGlow: 'from-amber-950/90 via-slate-900/95 to-slate-950/95',
          badgeBg: 'bg-amber-500/20 text-amber-300 border-amber-500/30',
          iconBg: 'bg-amber-500/20 text-amber-400 border-amber-500/40',
          progressBar: 'bg-gradient-to-r from-amber-500 to-yellow-400',
          ring: 'ring-1 ring-amber-500/30',
        };
      case 'error':
        return {
          border: 'border-rose-500/40 shadow-rose-500/15',
          bgGlow: 'from-rose-950/90 via-slate-900/95 to-slate-950/95',
          badgeBg: 'bg-rose-500/20 text-rose-300 border-rose-500/30',
          iconBg: 'bg-rose-500/20 text-rose-400 border-rose-500/40',
          progressBar: 'bg-gradient-to-r from-rose-500 to-red-400',
          ring: 'ring-1 ring-rose-500/30',
        };
      case 'info':
      default:
        return {
          border: 'border-sky-500/40 shadow-sky-500/15',
          bgGlow: 'from-sky-950/90 via-slate-900/95 to-slate-950/95',
          badgeBg: 'bg-sky-500/20 text-sky-300 border-sky-500/30',
          iconBg: 'bg-sky-500/20 text-sky-400 border-sky-500/40',
          progressBar: 'bg-gradient-to-r from-sky-500 to-indigo-400',
          ring: 'ring-1 ring-sky-500/30',
        };
    }
  };

  const theme = getThemeStyles();

  const renderIcon = () => {
    switch (notification.iconType) {
      case 'crypto':
        return <Coins className="w-5 h-5 stroke-[2.2]" />;
      case 'security':
        return <ShieldCheck className="w-5 h-5 stroke-[2.2]" />;
      case 'server':
        return <Cpu className="w-5 h-5 stroke-[2.2]" />;
      case 'database':
        return <Database className="w-5 h-5 stroke-[2.2]" />;
      case 'pricing':
        return <Tag className="w-5 h-5 stroke-[2.2]" />;
      case 'users':
        return <Users className="w-5 h-5 stroke-[2.2]" />;
      case 'api':
        return <Zap className="w-5 h-5 stroke-[2.2]" />;
      case 'save':
        return <Save className="w-5 h-5 stroke-[2.2]" />;
      default:
        if (notification.type === 'success') return <CheckCircle2 className="w-5 h-5 stroke-[2.2]" />;
        if (notification.type === 'error') return <AlertCircle className="w-5 h-5 stroke-[2.2]" />;
        if (notification.type === 'warning') return <AlertTriangle className="w-5 h-5 stroke-[2.2]" />;
        return <Sparkles className="w-5 h-5 stroke-[2.2]" />;
    }
  };

  return (
    <div
      className={`pointer-events-auto relative overflow-hidden rounded-2xl bg-gradient-to-br ${theme.bgGlow} border ${theme.border} ${theme.ring} shadow-2xl p-4 backdrop-blur-xl transition-all duration-300 animate-in slide-in-from-top-4 fade-in`}
    >
      {/* Glow pulse decoration */}
      <div className="absolute -top-10 -right-10 w-28 h-28 bg-emerald-500/10 rounded-full blur-2xl pointer-events-none" />

      <div className="flex items-start gap-3.5 relative z-10">
        {/* Icon Circle */}
        <div className={`p-2.5 rounded-xl border ${theme.iconBg} shrink-0 shadow-inner flex items-center justify-center`}>
          {renderIcon()}
        </div>

        {/* Text Details */}
        <div className="flex-1 min-w-0 pr-6">
          <div className="flex items-center gap-2 flex-wrap mb-1">
            <h4 className="text-xs sm:text-sm font-extrabold text-slate-100 tracking-tight leading-snug">
              {notification.title}
            </h4>
            {notification.badge && (
              <span className={`text-[9px] font-black uppercase tracking-wider px-2 py-0.5 rounded-full border ${theme.badgeBg}`}>
                {notification.badge}
              </span>
            )}
          </div>
          
          <p className="text-[11px] sm:text-xs text-slate-300 leading-relaxed break-words font-medium">
            {notification.message}
          </p>

          <div className="text-[10px] text-slate-400 mt-1.5 flex items-center gap-2 font-['JetBrains_Mono']">
            <span>Enregistré à {notification.timestamp}</span>
            <span>•</span>
            <span className="text-emerald-400 font-semibold">Synchronisé en BDD</span>
          </div>
        </div>

        {/* Close Button */}
        <button
          onClick={() => onDismiss(notification.id)}
          className="absolute top-3 right-3 p-1 rounded-lg text-slate-400 hover:text-slate-100 hover:bg-slate-800/60 transition-colors"
          title="Fermer"
        >
          <X className="w-4 h-4" />
        </button>
      </div>

      {/* Progress Bar Indicator */}
      <div className="absolute bottom-0 left-0 right-0 h-1 bg-slate-800/60 overflow-hidden">
        <div
          className={`h-full ${theme.progressBar} transition-all duration-75 ease-linear`}
          style={{ width: `${progress}%` }}
        />
      </div>
    </div>
  );
};

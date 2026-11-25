import React, { useEffect, useState } from 'react';
import { Clock } from 'lucide-react';

interface FlashCountdownTimerProps {
  expiresAt?: string | null;
  label?: string;
  compact?: boolean;
}

export const FlashCountdownTimer: React.FC<FlashCountdownTimerProps> = ({
  expiresAt,
  label = 'Fin dans',
  compact = false,
}) => {
  const [remainingMs, setRemainingMs] = useState<number>(() => {
    if (!expiresAt) return 0;
    return Math.max(0, new Date(expiresAt).getTime() - Date.now());
  });

  useEffect(() => {
    if (!expiresAt) {
      setRemainingMs(0);
      return;
    }
    const update = () => {
      setRemainingMs(Math.max(0, new Date(expiresAt).getTime() - Date.now()));
    };
    update();
    const id = setInterval(update, 1000);
    return () => clearInterval(id);
  }, [expiresAt]);

  if (!expiresAt || remainingMs <= 0) return null;

  const totalSeconds = Math.floor(remainingMs / 1000);
  const days = Math.floor(totalSeconds / 86400);
  const hours = Math.floor((totalSeconds % 86400) / 3600);
  const minutes = Math.floor((totalSeconds % 3600) / 60);
  const seconds = totalSeconds % 60;

  const pad = (n: number) => String(n).padStart(2, '0');
  const formatted =
    days > 0
      ? `${days}j ${pad(hours)}h ${pad(minutes)}m ${pad(seconds)}s`
      : `${pad(hours)}h ${pad(minutes)}m ${pad(seconds)}s`;

  return (
    <span
      className={`inline-flex items-center gap-1.5 font-['JetBrains_Mono'] tabular-nums font-bold ${
        compact
          ? 'text-[10px] px-2 py-0.5 rounded-md bg-rose-500/15 text-rose-300 border border-rose-500/30'
          : 'text-[11px] px-2.5 py-1 rounded-lg bg-rose-500/15 text-rose-300 border border-rose-500/30'
      }`}
    >
      <Clock className="w-3 h-3 text-rose-400 shrink-0" />
      <span>
        {label} {formatted}
      </span>
    </span>
  );
};

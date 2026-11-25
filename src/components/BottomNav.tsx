import React from 'react';
import { 
  Home, 
  Wrench, 
  Bot, 
  Wallet, 
  ClipboardList, 
  Sparkles 
} from 'lucide-react';
import { useTranslation } from '../i18n/LanguageContext';

interface BottomNavProps {
  activeTab: string;
  setActiveTab: (tab: string) => void;
  orderCount: number;
}

export const BottomNav: React.FC<BottomNavProps> = ({
  activeTab,
  setActiveTab,
  orderCount,
}) => {
  const { t } = useTranslation();

  const tabs = [
    { id: 'home', label: t('header.home'), icon: Home },
    { id: 'services', label: t('nav.catalog'), icon: Wrench },
    { id: 'chat', label: t('nav.support'), icon: Bot, isAi: true },
    { id: 'wallet', label: t('header.balance'), icon: Wallet },
    { id: 'orders', label: t('nav.myOrders'), icon: ClipboardList, badge: orderCount },
  ];

  const handleTabClick = (tabId: string) => {
    // Visual / haptic feedback
    if (typeof navigator !== 'undefined' && 'vibrate' in navigator) {
      try {
        navigator.vibrate(10);
      } catch (e) {
        // ignore if not allowed in iframe
      }
    }
    setActiveTab(tabId);
  };

  return (
    <div className="md:hidden fixed bottom-0 left-0 right-0 z-50 bg-slate-950/95 backdrop-blur-lg border-t border-slate-800/80 px-2 py-1.5 pb-safe transition-all shadow-2xl">
      <div className="grid grid-cols-5 items-center justify-around gap-1 max-w-lg mx-auto">
        {tabs.map((tab) => {
          const Icon = tab.icon;
          const isActive = activeTab === tab.id;

          return (
            <button
              key={tab.id}
              onClick={() => handleTabClick(tab.id)}
              className={`relative flex flex-col items-center justify-center py-1.5 px-1 rounded-xl transition-all duration-200 ${
                isActive 
                  ? 'text-emerald-400 font-semibold' 
                  : 'text-slate-400 hover:text-slate-200'
              }`}
            >
              {/* Highlight Background pill */}
              {isActive && (
                <span className="absolute inset-0 bg-emerald-500/10 rounded-xl -z-10 border border-emerald-500/20"></span>
              )}

              <div className="relative">
                <Icon className={`w-5 h-5 transition-transform duration-200 ${isActive ? 'scale-110 text-emerald-400' : ''}`} />
                
                {tab.isAi && (
                  <span className="absolute -top-1 -right-2 flex h-2.5 w-2.5">
                    <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-emerald-400 opacity-75"></span>
                    <span className="relative inline-flex rounded-full h-2.5 w-2.5 bg-emerald-500"></span>
                  </span>
                )}

                {tab.badge && tab.badge > 0 ? (
                  <span className="absolute -top-1.5 -right-2.5 bg-emerald-500 text-slate-950 font-black text-[10px] w-4 h-4 rounded-full flex items-center justify-center shadow-md">
                    {tab.badge}
                  </span>
                ) : null}
              </div>

              <span className="text-[10px] mt-1 leading-tight tracking-tight flex items-center gap-0.5">
                {tab.label}
              </span>
            </button>
          );
        })}
      </div>
    </div>
  );
};

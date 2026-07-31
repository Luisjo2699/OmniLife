import React from 'react';

interface NavigationProps {
  activeTab: string;
  onTabChange: (tab: string) => void;
}

export const Navigation: React.FC<NavigationProps> = ({ activeTab, onTabChange }) => {
  const navItems = [
    { id: 'sport', label: 'Sport', icon: 'directions_run' },
    { id: 'training', label: 'Training', icon: 'fitness_center' },
    { id: 'activities', label: 'Activities', icon: 'calendar_today' },
    { id: 'finance', label: 'Finance', icon: 'account_balance_wallet' },
  ];

  return (
    <div className="md:hidden fixed bottom-0 left-0 w-full z-50 flex flex-col bg-surface dark:bg-primary-container border-t border-outline-variant/30 shadow-lg">
      <div className="text-[10px] font-bold text-center text-secondary py-0.5 bg-secondary/5 border-b border-outline-variant/10 flex items-center justify-center gap-1.5">
        <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 animate-pulse"></span>
        <span>Created by Luis Sánchez</span>
      </div>
      <nav className="flex justify-around items-center px-2 py-1.5">
        {navItems.map((item) => {
          const isActive = activeTab === item.id;
          return (
            <button
              key={item.id}
              onClick={() => onTabChange(item.id)}
              className={`flex flex-col items-center justify-center px-3 py-1 rounded-xl transition-all ${
                isActive
                  ? 'text-secondary font-bold bg-secondary/10'
                  : 'text-on-surface-variant hover:text-primary'
              }`}
            >
              <span
                className="material-symbols-outlined text-xl"
                style={{ fontVariationSettings: isActive ? "'FILL' 1" : "'FILL' 0" }}
              >
                {item.icon}
              </span>
              <span className="text-[10px] mt-0.5">{item.label}</span>
            </button>
          );
        })}
      </nav>
    </div>
  );
};

export const DesktopSidebar: React.FC<NavigationProps> = ({ activeTab, onTabChange }) => {
  const navItems = [
    { id: 'sport', label: 'Sport & Nutrition', icon: 'directions_run' },
    { id: 'training', label: 'Training Routines', icon: 'fitness_center' },
    { id: 'activities', label: 'Activity Calendar', icon: 'calendar_today' },
    { id: 'finance', label: 'Multi-Currency Finance', icon: 'account_balance_wallet' },
  ];

  return (
    <aside className="hidden md:flex flex-col w-64 bg-surface dark:bg-primary-container border-r border-outline-variant/20 min-h-[calc(100vh-4rem)] p-4 shrink-0">
      <div className="text-xs font-bold uppercase tracking-wider text-on-surface-variant/70 px-3 mb-3">
        Navigation Modules
      </div>
      <nav className="space-y-1.5 flex-1">
        {navItems.map((item) => {
          const isActive = activeTab === item.id;
          return (
            <button
              key={item.id}
              onClick={() => onTabChange(item.id)}
              className={`w-full flex items-center gap-3.5 px-4 py-3 rounded-2xl text-sm font-semibold transition-all ${
                isActive
                  ? 'bg-secondary-container text-on-secondary-container shadow-xs font-bold'
                  : 'text-on-surface-variant hover:bg-surface-container-high hover:text-primary'
              }`}
            >
              <span
                className="material-symbols-outlined text-xl"
                style={{ fontVariationSettings: isActive ? "'FILL' 1" : "'FILL' 0" }}
              >
                {item.icon}
              </span>
              <span>{item.label}</span>
            </button>
          );
        })}
      </nav>

      {/* Sidebar Footer Credit */}
      <div className="pt-4 border-t border-outline-variant/20 px-3 text-xs text-on-surface-variant/80 space-y-1">
        <p className="font-bold text-primary flex items-center gap-1.5">
          <span className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse"></span>
          OmniLife Active
        </p>
        <p className="text-[11px] text-secondary font-semibold">Created by Luis Sánchez</p>
      </div>
    </aside>
  );
};

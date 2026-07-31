import React, { useState } from 'react';
import { NotificationItem } from '../types';

interface HeaderProps {
  notifications: NotificationItem[];
  onMarkNotificationsRead: () => void;
  activeTab: string;
}

export const Header: React.FC<HeaderProps> = ({
  notifications,
  onMarkNotificationsRead,
  activeTab,
}) => {
  const [showNotifications, setShowNotifications] = useState(false);
  const unreadCount = notifications.filter((n) => n.unread).length;

  const getTitle = () => {
    switch (activeTab) {
      case 'sport':
        return 'Sport & Nutrition Dashboard';
      case 'training':
        return 'Training Routines & Workouts';
      case 'activities':
        return 'Activity Calendar & Reminders';
      case 'finance':
        return 'Multi-Currency Finance Hub';
      default:
        return 'Life Management System';
    }
  };

  return (
    <header className="bg-surface dark:bg-primary-container shadow-xs flex justify-between items-center px-4 md:px-6 h-16 w-full z-40 sticky top-0 border-b border-outline-variant/20">
      <div className="flex items-center gap-3">
        {/* App Circular Logo Design */}
        <div className="w-10 h-10 rounded-full bg-gradient-to-tr from-emerald-600 via-teal-500 to-indigo-600 flex items-center justify-center text-white shadow-md ring-2 ring-emerald-300/60 dark:ring-emerald-500/40">
          <span className="material-symbols-outlined text-xl font-extrabold">all_inclusive</span>
        </div>
        <div>
          <h1 className="font-extrabold text-lg md:text-xl text-primary dark:text-primary-fixed leading-tight tracking-tight">
            OmniLife App
          </h1>
          <span className="text-xs text-slate-600 dark:text-slate-300 font-semibold block leading-tight">
            {getTitle()}
          </span>
        </div>
      </div>

      <div className="flex items-center gap-3">
        {/* Notification Bell Dropdown */}
        <div className="relative">
          <button
            onClick={() => {
              setShowNotifications(!showNotifications);
              if (unreadCount > 0) {
                onMarkNotificationsRead();
              }
            }}
            className="p-2.5 rounded-full bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 text-slate-800 dark:text-amber-300 border border-slate-300/80 dark:border-slate-700 shadow-xs relative focus:outline-none transition-all cursor-pointer flex items-center justify-center"
            title="Notifications"
          >
            <span className="material-symbols-outlined text-xl font-bold">notifications</span>
            {unreadCount > 0 && (
              <span className="absolute -top-0.5 -right-0.5 w-3 h-3 bg-rose-500 rounded-full ring-2 ring-white dark:ring-slate-900 animate-pulse"></span>
            )}
          </button>

          {showNotifications && (
            <div className="absolute right-0 mt-2 w-80 sm:w-96 bg-surface-container-lowest rounded-2xl shadow-xl border border-outline-variant/20 z-50 overflow-hidden animate-in fade-in slide-in-from-top-2 duration-200">
              <div className="p-4 bg-surface-container-low border-b border-outline-variant/20 flex justify-between items-center">
                <h3 className="font-bold text-sm text-primary">Notifications</h3>
                <span className="text-xs bg-secondary/10 text-secondary font-semibold px-2 py-0.5 rounded-full">
                  {notifications.length} recent
                </span>
              </div>
              <div className="max-h-80 overflow-y-auto divide-y divide-outline-variant/10">
                {notifications.length === 0 ? (
                  <div className="p-6 text-center text-on-surface-variant text-sm font-medium">
                    No pending notifications.
                  </div>
                ) : (
                  notifications.map((notif) => (
                    <div
                      key={notif.id}
                      className={`p-3.5 hover:bg-surface-container transition-colors ${
                        notif.unread ? 'bg-secondary/5' : ''
                      }`}
                    >
                      <div className="flex justify-between items-start mb-1">
                        <span className="font-semibold text-xs text-primary">
                          {notif.title}
                        </span>
                        <span className="text-[10px] text-on-surface-variant">
                          {notif.time}
                        </span>
                      </div>
                      <p className="text-xs text-on-surface-variant leading-relaxed">
                        {notif.message}
                      </p>
                    </div>
                  ))
                )}
              </div>
            </div>
          )}
        </div>

        {/* User Badge */}
        <div className="flex items-center gap-2.5 bg-slate-100 dark:bg-slate-800/90 px-3.5 py-1.5 rounded-full border border-slate-300/80 dark:border-slate-700 shadow-2xs">
          <div className="w-7 h-7 rounded-full bg-gradient-to-tr from-emerald-600 to-teal-500 text-white flex items-center justify-center text-xs font-extrabold shadow-xs ring-1 ring-emerald-400">
            LS
          </div>
          <span className="text-xs font-bold text-slate-800 dark:text-slate-100 hidden md:inline-block">
            Luis Sánchez
          </span>
        </div>
      </div>
    </header>
  );
};

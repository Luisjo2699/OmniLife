import React, { useState } from 'react';
import { CalendarActivity, ActivityCategory, ActivityStatus, CustomAlert } from '../types';

interface ActivitiesCalendarProps {
  activities: CalendarActivity[];
  onAddActivity: (
    newActivity: Omit<CalendarActivity, 'id'>
  ) => Promise<{ emailAlertSent: boolean; telegramAlertSent: boolean }>;
  onUpdateActivityStatus: (
    id: string,
    status: ActivityStatus,
    newDateStr?: string,
    newTimeStr?: string
  ) => Promise<void>;
  onToggleActivity: (id: string) => Promise<void>;
  onTriggerTestAlert?: (id: string) => Promise<void>;
}

export const ActivitiesCalendar: React.FC<ActivitiesCalendarProps> = ({
  activities,
  onAddActivity,
  onUpdateActivityStatus,
  onToggleActivity,
  onTriggerTestAlert,
}) => {
  // Navigation State for Calendar (Year and Month)
  const [currentYear, setCurrentYear] = useState<number>(2026);
  const [currentMonthIndex, setCurrentMonthIndex] = useState<number>(9); // 0-indexed: 9 = October
  const [selectedDateStr, setSelectedDateStr] = useState<string>('2026-10-12');
  const [selectedCategoryFilter, setSelectedCategoryFilter] = useState<string>('ALL');

  // Form State
  const [title, setTitle] = useState('');
  const [time, setTime] = useState('09:00 AM');
  const [description, setDescription] = useState('');
  const [category, setCategory] = useState<ActivityCategory>('Studies');
  const [dateStr, setDateStr] = useState('2026-10-12');

  // Custom Alerts State
  const [selectedAlerts, setSelectedAlerts] = useState<CustomAlert[]>([
    { id: 'preset_0', label: 'At event time', timeOffsetMinutes: 0 },
    { id: 'preset_15', label: '15 minutes before', timeOffsetMinutes: 15 },
  ]);
  const [customAlertNum, setCustomAlertNum] = useState<number>(30);
  const [customAlertUnit, setCustomAlertUnit] = useState<'minutes' | 'hours' | 'days'>('minutes');

  // Notification Options State
  const [notifyViaEmail, setNotifyViaEmail] = useState(false);
  const [recipientEmail, setRecipientEmail] = useState('luissanchezboada@gmail.com');
  const [notifyViaTelegram, setNotifyViaTelegram] = useState(false);
  const [telegramChatId, setTelegramChatId] = useState('@luissanchez_omni');

  const [isSubmitting, setIsSubmitting] = useState(false);
  const [feedbackMsg, setFeedbackMsg] = useState<string | null>(null);

  // Postpone Modal State
  const [showPostponeModal, setShowPostponeModal] = useState(false);
  const [postponeActivityId, setPostponeActivityId] = useState<string | null>(null);
  const [newPostponeDate, setNewPostponeDate] = useState('2026-10-15');
  const [newPostponeTime, setNewPostponeTime] = useState('10:00 AM');

  const presetAlertOptions = [
    { label: 'At event time', minutes: 0 },
    { label: '10 minutes before', minutes: 10 },
    { label: '15 minutes before', minutes: 15 },
    { label: '30 minutes before', minutes: 30 },
    { label: '1 hour before', minutes: 60 },
    { label: '1 day before', minutes: 1440 },
  ];

  const isAlertSelected = (minutes: number) => {
    return selectedAlerts.some((a) => a.timeOffsetMinutes === minutes);
  };

  const togglePresetAlert = (label: string, minutes: number) => {
    if (isAlertSelected(minutes)) {
      setSelectedAlerts(selectedAlerts.filter((a) => a.timeOffsetMinutes !== minutes));
    } else {
      setSelectedAlerts([
        ...selectedAlerts,
        { id: `alt_${Date.now()}_${minutes}`, label, timeOffsetMinutes: minutes },
      ]);
    }
  };

  const handleAddCustomAlert = () => {
    if (isNaN(customAlertNum) || customAlertNum <= 0) return;
    let totalMinutes = customAlertNum;
    let unitLabel = `${customAlertNum} minutes before`;
    if (customAlertUnit === 'hours') {
      totalMinutes = customAlertNum * 60;
      unitLabel = `${customAlertNum} ${customAlertNum === 1 ? 'hour' : 'hours'} before`;
    } else if (customAlertUnit === 'days') {
      totalMinutes = customAlertNum * 1440;
      unitLabel = `${customAlertNum} ${customAlertNum === 1 ? 'day' : 'days'} before`;
    }

    if (!selectedAlerts.some((a) => a.timeOffsetMinutes === totalMinutes)) {
      setSelectedAlerts([
        ...selectedAlerts,
        { id: `alt_custom_${Date.now()}`, label: unitLabel, timeOffsetMinutes: totalMinutes },
      ]);
    }
  };

  const handleRemoveAlert = (id: string) => {
    setSelectedAlerts(selectedAlerts.filter((a) => a.id !== id));
  };

  const months = [
    'January',
    'February',
    'March',
    'April',
    'May',
    'June',
    'July',
    'August',
    'September',
    'October',
    'November',
    'December',
  ];

  const handlePrevMonth = () => {
    if (currentMonthIndex === 0) {
      setCurrentMonthIndex(11);
      setCurrentYear(currentYear - 1);
    } else {
      setCurrentMonthIndex(currentMonthIndex - 1);
    }
  };

  const handleNextMonth = () => {
    if (currentMonthIndex === 11) {
      setCurrentMonthIndex(0);
      setCurrentYear(currentYear + 1);
    } else {
      setCurrentMonthIndex(currentMonthIndex + 1);
    }
  };

  // Generate Calendar Grid Days
  const getDaysInMonth = (year: number, monthIndex: number) => {
    return new Date(year, monthIndex + 1, 0).getDate();
  };

  const getFirstDayOfWeek = (year: number, monthIndex: number) => {
    // 0 = Sunday, 1 = Monday... Shift to Monday-first (0 = Mon, 6 = Sun)
    const day = new Date(year, monthIndex, 1).getDay();
    return (day + 6) % 7;
  };

  const totalDays = getDaysInMonth(currentYear, currentMonthIndex);
  const startOffset = getFirstDayOfWeek(currentYear, currentMonthIndex);

  const formatMonthStr = (monthIdx: number) => {
    return (monthIdx + 1).toString().padStart(2, '0');
  };

  const currentMonthFormatted = `${currentYear}-${formatMonthStr(currentMonthIndex)}`;

  // Filter Activities for selected date or filter category
  const activitiesForSelectedDate = activities.filter((act) => {
    const matchesDate = act.dateStr === selectedDateStr;
    const matchesCat =
      selectedCategoryFilter === 'ALL' || act.category === selectedCategoryFilter;
    return matchesDate && matchesCat;
  });

  const handleCreateActivitySubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!title) return;

    setIsSubmitting(true);
    const result = await onAddActivity({
      title,
      time,
      description,
      category,
      dateStr,
      status: 'PENDING',
      notifyViaEmail,
      recipientEmail: notifyViaEmail ? recipientEmail : undefined,
      notifyViaTelegram,
      telegramChatId: notifyViaTelegram ? telegramChatId : undefined,
      alerts: selectedAlerts,
      completed: false,
    });

    setIsSubmitting(false);
    setTitle('');
    setDescription('');

    const alertDetails: string[] = [];
    if (selectedAlerts.length > 0) {
      alertDetails.push(`${selectedAlerts.length} timing alert(s)`);
    }
    if (result.emailAlertSent) alertDetails.push(`Email (${recipientEmail})`);
    if (result.telegramAlertSent) alertDetails.push(`Telegram (${telegramChatId})`);

    if (alertDetails.length > 0) {
      setFeedbackMsg(`Activity saved and notifications scheduled with ${alertDetails.join(' & ')}!`);
    } else {
      setFeedbackMsg('Activity scheduled successfully in calendar and notifications!');
    }

    setTimeout(() => setFeedbackMsg(null), 4000);
  };

  const handleTestAlertClick = async (act: CalendarActivity) => {
    if (onTriggerTestAlert) {
      await onTriggerTestAlert(act.id);
      const targets: string[] = ['Notifications'];
      if (act.notifyViaEmail) targets.push(`Email (${act.recipientEmail || 'enabled'})`);
      if (act.notifyViaTelegram) targets.push(`Telegram (${act.telegramChatId || 'enabled'})`);

      setFeedbackMsg(`🔔 Test alert triggered and immediately reflected in ${targets.join(', ')} for "${act.title}"!`);
      setTimeout(() => setFeedbackMsg(null), 4000);
    }
  };

  const handleOpenPostpone = (act: CalendarActivity) => {
    setPostponeActivityId(act.id);
    setNewPostponeDate(act.dateStr);
    setNewPostponeTime(act.time);
    setShowPostponeModal(true);
  };

  const handleConfirmPostpone = async () => {
    if (postponeActivityId) {
      await onUpdateActivityStatus(
        postponeActivityId,
        'POSTPONED',
        newPostponeDate,
        newPostponeTime
      );
      setShowPostponeModal(false);
      setPostponeActivityId(null);
      setFeedbackMsg('Activity rescheduled to new date & time!');
      setTimeout(() => setFeedbackMsg(null), 3000);
    }
  };

  const getCategoryBadgeClass = (cat: ActivityCategory) => {
    switch (cat) {
      case 'Studies':
        return 'bg-purple-100 text-purple-800 border-purple-200';
      case 'Work':
        return 'bg-blue-100 text-blue-800 border-blue-200';
      case 'Sport':
        return 'bg-emerald-100 text-emerald-800 border-emerald-200';
      case 'Finance':
        return 'bg-amber-100 text-amber-800 border-amber-200';
      case 'Training':
        return 'bg-rose-100 text-rose-800 border-rose-200';
      default:
        return 'bg-slate-100 text-slate-800 border-slate-200';
    }
  };

  const getStatusBadge = (status: ActivityStatus) => {
    switch (status) {
      case 'COMPLETED':
        return (
          <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-emerald-100 text-emerald-800 flex items-center gap-1">
            <span className="material-symbols-outlined text-[12px]">check_circle</span>
            Completed
          </span>
        );
      case 'IN_PROGRESS':
        return (
          <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-sky-100 text-sky-800 flex items-center gap-1">
            <span className="material-symbols-outlined text-[12px]">pending</span>
            In Progress
          </span>
        );
      case 'POSTPONED':
        return (
          <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-amber-100 text-amber-800 flex items-center gap-1">
            <span className="material-symbols-outlined text-[12px]">schedule</span>
            Rescheduled
          </span>
        );
      default:
        return (
          <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-slate-100 text-slate-700 flex items-center gap-1">
            <span className="material-symbols-outlined text-[12px]">radio_button_unchecked</span>
            Pending
          </span>
        );
    }
  };

  return (
    <div className="space-y-6 pb-24 max-w-7xl mx-auto">
      {/* Module Overview Header */}
      <div className="bg-surface-container-low p-5 md:p-6 rounded-3xl border border-outline-variant/30 flex flex-col md:flex-row justify-between items-start md:items-center gap-4 shadow-2xs">
        <div>
          <div className="flex items-center gap-2 mb-1">
            <span className="material-symbols-outlined text-secondary text-2xl">
              calendar_month
            </span>
            <h2 className="text-xl font-black text-primary tracking-tight">
              Calendar & Reminders Hub
            </h2>
          </div>
          <p className="text-xs md:text-sm text-on-surface-variant font-medium">
            Schedule activities across Studies, Work, Fitness & Finance with automated email and Telegram alerts.
          </p>
        </div>

        {/* Quick Filter Pill Buttons */}
        <div className="flex flex-wrap items-center gap-1.5 self-stretch md:self-auto">
          {['ALL', 'Studies', 'Work', 'Sport', 'Finance', 'Training'].map((cat) => (
            <button
              key={cat}
              onClick={() => setSelectedCategoryFilter(cat)}
              className={`px-3 py-1.5 rounded-xl text-xs font-bold transition-all ${
                selectedCategoryFilter === cat
                  ? 'bg-secondary text-on-secondary shadow-2xs'
                  : 'bg-surface border border-outline-variant/30 text-on-surface-variant hover:border-secondary'
              }`}
            >
              {cat === 'ALL' ? 'All Activities' : cat}
            </button>
          ))}
        </div>
      </div>

      {feedbackMsg && (
        <div className="p-4 rounded-2xl bg-emerald-50 border border-emerald-300 text-emerald-900 text-xs font-extrabold flex items-center gap-2 shadow-2xs animate-in fade-in duration-300">
          <span className="material-symbols-outlined text-emerald-600">check_circle</span>
          {feedbackMsg}
        </div>
      )}

      {/* Main Grid: Interactive Calendar & Scheduled Daily Feed */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* Left Col: Calendar Month Grid View (7 cols) */}
        <div className="lg:col-span-7 bg-surface-container-lowest p-5 md:p-6 rounded-3xl border border-outline-variant/20 shadow-xs space-y-5">
          {/* Calendar Month Selector Header */}
          <div className="flex justify-between items-center pb-2 border-b border-outline-variant/20">
            <div className="flex items-center gap-2">
              <h3 className="text-lg font-black text-primary">
                {months[currentMonthIndex]} {currentYear}
              </h3>
            </div>
            <div className="flex items-center gap-1">
              <button
                onClick={handlePrevMonth}
                className="p-2 rounded-xl hover:bg-surface-container transition-colors text-primary"
                title="Previous Month"
              >
                <span className="material-symbols-outlined text-xl">chevron_left</span>
              </button>
              <button
                onClick={() => {
                  setCurrentYear(2026);
                  setCurrentMonthIndex(9);
                  setSelectedDateStr('2026-10-12');
                }}
                className="px-3 py-1 text-xs font-extrabold rounded-lg bg-surface-container hover:bg-surface-container-high text-primary transition-colors"
              >
                Today
              </button>
              <button
                onClick={handleNextMonth}
                className="p-2 rounded-xl hover:bg-surface-container transition-colors text-primary"
                title="Next Month"
              >
                <span className="material-symbols-outlined text-xl">chevron_right</span>
              </button>
            </div>
          </div>

          {/* Days of Week Row */}
          <div className="grid grid-cols-7 text-center font-bold text-xs text-on-surface-variant/80 pb-1">
            <span>Mon</span>
            <span>Tue</span>
            <span>Wed</span>
            <span>Thu</span>
            <span>Fri</span>
            <span>Sat</span>
            <span>Sun</span>
          </div>

          {/* Calendar Day Cells Grid */}
          <div className="grid grid-cols-7 gap-1.5 md:gap-2">
            {/* Empty Offset Cells */}
            {Array.from({ length: startOffset }).map((_, idx) => (
              <div key={`offset_${idx}`} className="h-14 md:h-16 rounded-2xl bg-surface-container-lowest/40 opacity-30"></div>
            ))}

            {/* Days Cells */}
            {Array.from({ length: totalDays }).map((_, idx) => {
              const dayNum = idx + 1;
              const dayFormatted = dayNum.toString().padStart(2, '0');
              const cellDateStr = `${currentMonthFormatted}-${dayFormatted}`;

              // Count activities on this date
              const dayActivities = activities.filter((a) => a.dateStr === cellDateStr);
              const isSelected = selectedDateStr === cellDateStr;
              const isToday = cellDateStr === '2026-10-12';

              return (
                <button
                  key={cellDateStr}
                  onClick={() => {
                    setSelectedDateStr(cellDateStr);
                    setDateStr(cellDateStr);
                  }}
                  className={`h-14 md:h-16 rounded-2xl p-1.5 md:p-2 flex flex-col justify-between transition-all text-left relative group ${
                    isSelected
                      ? 'bg-primary text-on-primary shadow-md scale-[1.03] z-10 ring-2 ring-primary-container'
                      : isToday
                      ? 'bg-secondary/15 text-primary border-2 border-secondary font-black'
                      : 'bg-surface-container-low hover:bg-surface-container text-on-surface hover:shadow-2xs'
                  }`}
                >
                  <div className="flex justify-between items-center w-full">
                    <span
                      className={`text-xs md:text-sm font-extrabold ${
                        isSelected ? 'text-white' : 'text-primary'
                      }`}
                    >
                      {dayNum}
                    </span>
                    {isToday && !isSelected && (
                      <span className="w-1.5 h-1.5 rounded-full bg-secondary"></span>
                    )}
                  </div>

                  {/* Activity Indicators */}
                  {dayActivities.length > 0 && (
                    <div className="flex items-center gap-1 flex-wrap mt-auto">
                      {dayActivities.slice(0, 3).map((act, i) => (
                        <span
                          key={act.id || i}
                          className={`w-2 h-2 rounded-full ${
                            isSelected
                              ? 'bg-emerald-300'
                              : act.category === 'Studies'
                              ? 'bg-purple-500'
                              : act.category === 'Work'
                              ? 'bg-blue-500'
                              : act.category === 'Sport'
                              ? 'bg-emerald-500'
                              : 'bg-amber-500'
                          }`}
                        ></span>
                      ))}
                      {dayActivities.length > 3 && (
                        <span className={`text-[9px] font-black ${isSelected ? 'text-white' : 'text-on-surface-variant'}`}>
                          +{dayActivities.length - 3}
                        </span>
                      )}
                    </div>
                  )}
                </button>
              );
            })}
          </div>
        </div>

        {/* Right Col: Schedule Activity Form & Custom Alert Settings (5 cols) */}
        <div className="lg:col-span-5 space-y-6">
          <form
            onSubmit={handleCreateActivitySubmit}
            className="bg-surface-container-lowest p-5 md:p-6 rounded-3xl border border-outline-variant/20 shadow-xs space-y-4"
          >
            <div className="flex items-center justify-between pb-2 border-b border-outline-variant/20">
              <h3 className="font-extrabold text-base text-primary flex items-center gap-2">
                <span className="material-symbols-outlined text-secondary">add_task</span>
                Schedule New Activity
              </h3>
              <span className="text-xs font-bold text-secondary bg-secondary/10 px-2.5 py-0.5 rounded-full">
                {dateStr}
              </span>
            </div>

            <div className="space-y-3">
              <div>
                <label className="block text-xs font-bold text-on-surface-variant mb-1">
                  Activity Title
                </label>
                <input
                  type="text"
                  required
                  placeholder="e.g. Machine Learning Exam, Client Strategy Call..."
                  value={title}
                  onChange={(e) => setTitle(e.target.value)}
                  className="w-full bg-surface border border-outline-variant/40 rounded-xl px-3.5 py-2 text-sm focus:ring-2 focus:ring-secondary/50 outline-none font-medium"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-bold text-on-surface-variant mb-1">
                    Date
                  </label>
                  <input
                    type="date"
                    required
                    value={dateStr}
                    onChange={(e) => {
                      setDateStr(e.target.value);
                      setSelectedDateStr(e.target.value);
                    }}
                    className="w-full bg-surface border border-outline-variant/40 rounded-xl px-3 py-2 text-xs focus:ring-2 focus:ring-secondary/50 outline-none font-medium"
                  />
                </div>

                <div>
                  <label className="block text-xs font-bold text-on-surface-variant mb-1">
                    Time
                  </label>
                  <input
                    type="text"
                    required
                    value={time}
                    onChange={(e) => setTime(e.target.value)}
                    className="w-full bg-surface border border-outline-variant/40 rounded-xl px-3 py-2 text-xs focus:ring-2 focus:ring-secondary/50 outline-none font-medium"
                    placeholder="e.g. 10:00 AM"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-bold text-on-surface-variant mb-1">
                    Category (Includes Studies & Work)
                  </label>
                  <select
                    value={category}
                    onChange={(e) => setCategory(e.target.value as ActivityCategory)}
                    className="w-full bg-surface border border-outline-variant/40 rounded-xl px-3 py-2 text-sm font-bold focus:ring-2 focus:ring-secondary/50 outline-none cursor-pointer"
                  >
                    <option value="Studies">Studies</option>
                    <option value="Work">Work</option>
                    <option value="Sport">Sport & Health</option>
                    <option value="Finance">Finance</option>
                    <option value="Training">Training Workout</option>
                    <option value="Activities">General Activities</option>
                  </select>
                </div>

                <div>
                  <label className="block text-xs font-bold text-on-surface-variant mb-1">
                    Description
                  </label>
                  <input
                    type="text"
                    placeholder="Brief details or objectives..."
                    value={description}
                    onChange={(e) => setDescription(e.target.value)}
                    className="w-full bg-surface border border-outline-variant/40 rounded-xl px-3.5 py-2 text-sm focus:ring-2 focus:ring-secondary/50 outline-none"
                  />
                </div>
              </div>

              {/* Custom Alerts & Timings Section */}
              <div className="p-4 bg-surface rounded-xl border border-outline-variant/30 space-y-3">
                <div className="flex items-center justify-between">
                  <p className="text-xs font-extrabold text-primary uppercase tracking-wider flex items-center gap-1.5">
                    <span className="material-symbols-outlined text-sm text-secondary">notifications_active</span>
                    Alert & Timing Settings
                  </p>
                  <span className="text-[10px] bg-secondary/10 text-secondary font-bold px-2 py-0.5 rounded-full">
                    {selectedAlerts.length} active
                  </span>
                </div>

                <p className="text-xs text-on-surface-variant">
                  Choose notification timing triggers (sent to Notifications, Email & Telegram):
                </p>

                {/* Preset Alert Option Pills */}
                <div className="flex flex-wrap gap-1.5">
                  {presetAlertOptions.map((opt) => {
                    const active = isAlertSelected(opt.minutes);
                    return (
                      <button
                        key={opt.minutes}
                        type="button"
                        onClick={() => togglePresetAlert(opt.label, opt.minutes)}
                        className={`px-3 py-1 rounded-lg text-xs font-bold transition-all flex items-center gap-1 ${
                          active
                            ? 'bg-secondary text-on-secondary shadow-2xs scale-102'
                            : 'bg-white border border-outline-variant/40 text-on-surface-variant hover:border-secondary'
                        }`}
                      >
                        <span className="material-symbols-outlined text-xs">
                          {active ? 'check_circle' : 'alarm'}
                        </span>
                        {opt.label}
                      </button>
                    );
                  })}
                </div>

                {/* Custom Alert Input */}
                <div className="pt-2 border-t border-outline-variant/15 flex flex-wrap items-center gap-2">
                  <span className="text-xs font-bold text-primary shrink-0">Custom Alert:</span>
                  <input
                    type="number"
                    min="1"
                    max="999"
                    value={customAlertNum}
                    onChange={(e) => setCustomAlertNum(parseInt(e.target.value, 10) || 1)}
                    className="w-16 bg-white border border-outline-variant/40 rounded-lg px-2.5 py-1 text-xs font-bold outline-none text-center"
                  />
                  <select
                    value={customAlertUnit}
                    onChange={(e) => setCustomAlertUnit(e.target.value as 'minutes' | 'hours' | 'days')}
                    className="bg-white border border-outline-variant/40 rounded-lg px-2.5 py-1 text-xs font-bold outline-none cursor-pointer"
                  >
                    <option value="minutes">minutes before</option>
                    <option value="hours">hours before</option>
                    <option value="days">days before</option>
                  </select>
                  <button
                    type="button"
                    onClick={handleAddCustomAlert}
                    className="px-3 py-1 rounded-lg bg-primary text-white text-xs font-bold hover:bg-primary/90 transition-colors shadow-2xs"
                  >
                    + Add
                  </button>
                </div>

                {/* Active Selected Alerts Tags */}
                {selectedAlerts.length > 0 && (
                  <div className="flex flex-wrap gap-1.5 pt-1">
                    {selectedAlerts.map((alt) => (
                      <span
                        key={alt.id}
                        className="text-[11px] font-bold bg-amber-100 text-amber-900 border border-amber-300 px-2.5 py-0.5 rounded-full flex items-center gap-1"
                      >
                        ⏰ {alt.label}
                        <button
                          type="button"
                          onClick={() => handleRemoveAlert(alt.id)}
                          className="hover:text-red-600 font-extrabold ml-0.5"
                          title="Remove alert"
                        >
                          ×
                        </button>
                      </span>
                    ))}
                  </div>
                )}
              </div>

              {/* Notification Delivery Options */}
              <div className="p-4 bg-surface rounded-xl border border-outline-variant/30 space-y-4">
                <p className="text-xs font-extrabold text-primary uppercase tracking-wider">
                  Notification Delivery Channels
                </p>

                {/* Email Toggle */}
                <div className="space-y-2">
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-3">
                      <div className="p-2 bg-secondary/10 rounded-lg text-secondary">
                        <span className="material-symbols-outlined">mail</span>
                      </div>
                      <div>
                        <p className="font-bold text-xs text-primary">Email Notification</p>
                        <p className="text-[11px] text-on-surface-variant">
                          Receive email reminder before event
                        </p>
                      </div>
                    </div>
                    <input
                      type="checkbox"
                      checked={notifyViaEmail}
                      onChange={(e) => setNotifyViaEmail(e.target.checked)}
                      className="custom-cb scale-125 cursor-pointer"
                    />
                  </div>

                  {notifyViaEmail && (
                    <div className="pt-1 pl-11 animate-in fade-in duration-200">
                      <input
                        type="email"
                        required={notifyViaEmail}
                        value={recipientEmail}
                        onChange={(e) => setRecipientEmail(e.target.value)}
                        placeholder="luissanchezboada@gmail.com"
                        className="w-full bg-white border border-outline-variant/40 rounded-xl px-3.5 py-2 text-xs focus:ring-2 focus:ring-secondary/50 outline-none font-medium"
                      />
                    </div>
                  )}
                </div>

                {/* Telegram Toggle */}
                <div className="space-y-2 pt-2 border-t border-outline-variant/15">
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-3">
                      <div className="p-2 bg-sky-100 rounded-lg text-sky-700">
                        <span className="material-symbols-outlined">send</span>
                      </div>
                      <div>
                        <p className="font-bold text-xs text-primary">Telegram Bot Alert</p>
                        <p className="text-[11px] text-on-surface-variant">
                          Send instant alert to your Telegram Chat
                        </p>
                      </div>
                    </div>
                    <input
                      type="checkbox"
                      checked={notifyViaTelegram}
                      onChange={(e) => setNotifyViaTelegram(e.target.checked)}
                      className="custom-cb scale-125 cursor-pointer"
                    />
                  </div>

                  {notifyViaTelegram && (
                    <div className="pt-1 pl-11 animate-in fade-in duration-200">
                      <input
                        type="text"
                        required={notifyViaTelegram}
                        value={telegramChatId}
                        onChange={(e) => setTelegramChatId(e.target.value)}
                        placeholder="@luissanchez_omni"
                        className="w-full bg-white border border-outline-variant/40 rounded-xl px-3.5 py-2 text-xs focus:ring-2 focus:ring-secondary/50 outline-none font-medium"
                      />
                    </div>
                  )}
                </div>
              </div>

              <button
                type="submit"
                disabled={isSubmitting}
                className="w-full py-3 px-4 bg-primary text-on-primary font-bold text-sm rounded-2xl hover:bg-primary/90 transition-all shadow-xs flex items-center justify-center gap-2 disabled:opacity-50"
              >
                <span className="material-symbols-outlined">event_available</span>
                {isSubmitting ? 'Saving...' : 'Save & Schedule Activity'}
              </button>
            </div>
          </form>
        </div>
      </div>

      {/* Selected Day Agenda Feed */}
      <div className="bg-surface-container-lowest p-5 md:p-6 rounded-3xl border border-outline-variant/20 shadow-xs space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 pb-3 border-b border-outline-variant/20">
          <div>
            <h3 className="text-base font-black text-primary flex items-center gap-2">
              <span className="material-symbols-outlined text-secondary">list_alt</span>
              Scheduled Activities for {selectedDateStr}
            </h3>
            <p className="text-xs text-on-surface-variant">
              {activitiesForSelectedDate.length} activity item(s) logged on this day
            </p>
          </div>
        </div>

        {activitiesForSelectedDate.length === 0 ? (
          <div className="p-8 text-center bg-surface-container-low rounded-2xl border border-dashed border-outline-variant/40 space-y-2">
            <span className="material-symbols-outlined text-3xl text-on-surface-variant/50">
              event_busy
            </span>
            <p className="text-sm font-bold text-primary">No activities scheduled for this date.</p>
            <p className="text-xs text-on-surface-variant">
              Use the schedule form above to add a new activity or reminder for {selectedDateStr}.
            </p>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            {activitiesForSelectedDate.map((act) => (
              <div
                key={act.id}
                className={`p-4 rounded-2xl border transition-all space-y-3 ${
                  act.completed
                    ? 'bg-emerald-50/50 border-emerald-200 opacity-80'
                    : 'bg-surface-container-low border-outline-variant/30 hover:border-secondary shadow-2xs'
                }`}
              >
                <div className="flex items-start justify-between gap-2">
                  <div className="flex items-center gap-2.5">
                    <button
                      onClick={() => onToggleActivity(act.id)}
                      className={`w-6 h-6 rounded-lg border-2 flex items-center justify-center transition-all cursor-pointer ${
                        act.completed
                          ? 'bg-emerald-600 border-emerald-700 text-white shadow-xs'
                          : 'border-slate-600 hover:border-emerald-600 hover:bg-emerald-50 bg-white shadow-2xs'
                      }`}
                      title="Toggle complete"
                    >
                      {act.completed && (
                        <span className="material-symbols-outlined text-sm font-extrabold">check</span>
                      )}
                    </button>
                    <div>
                      <h4
                        className={`text-sm font-extrabold text-primary ${
                          act.completed ? 'line-through text-emerald-900/70' : ''
                        }`}
                      >
                        {act.title}
                      </h4>
                      <p className="text-xs font-bold text-secondary flex items-center gap-1 mt-0.5">
                        <span className="material-symbols-outlined text-xs">schedule</span>
                        {act.time}
                      </p>
                    </div>
                  </div>
                  {getStatusBadge(act.status)}
                </div>

                {act.description && (
                  <p className="text-xs text-on-surface-variant leading-relaxed">
                    {act.description}
                  </p>
                )}

                {/* Configured Custom Alert Chips */}
                {act.alerts && act.alerts.length > 0 && (
                  <div className="flex flex-wrap gap-1">
                    {act.alerts.map((alt) => (
                      <span
                        key={alt.id}
                        className="text-[10px] font-bold bg-amber-50 text-amber-800 border border-amber-200 px-2 py-0.5 rounded flex items-center gap-0.5"
                      >
                        <span className="material-symbols-outlined text-[10px]">alarm</span>
                        {alt.label}
                      </span>
                    ))}
                  </div>
                )}

                {/* Footer Actions & Notifications Badges */}
                <div className="flex flex-wrap items-center justify-between gap-2 pt-2 border-t border-outline-variant/15">
                  <span
                    className={`text-[10px] font-extrabold px-2.5 py-0.5 rounded-full border ${getCategoryBadgeClass(
                      act.category
                    )}`}
                  >
                    {act.category}
                  </span>

                  <div className="flex flex-wrap items-center gap-1.5">
                    {/* Test Alert Trigger Button */}
                    <button
                      type="button"
                      onClick={() => handleTestAlertClick(act)}
                      className="px-2 py-0.5 rounded text-[10px] font-bold bg-secondary/15 text-secondary hover:bg-secondary/25 transition-all flex items-center gap-1 shadow-2xs"
                      title="Trigger test alert now"
                    >
                      <span className="material-symbols-outlined text-xs">notifications_active</span>
                      Test Alert
                    </button>

                    {/* Alert Indicators */}
                    {act.notifyViaEmail && (
                      <span
                        className="text-[10px] font-bold text-secondary bg-secondary/10 px-2 py-0.5 rounded flex items-center gap-0.5"
                        title={`Email: ${act.recipientEmail}`}
                      >
                        <span className="material-symbols-outlined text-[10px]">mail</span>
                        Email
                      </span>
                    )}
                    {act.notifyViaTelegram && (
                      <span
                        className="text-[10px] font-bold text-sky-700 bg-sky-100 px-2 py-0.5 rounded flex items-center gap-0.5"
                        title={`Telegram: ${act.telegramChatId}`}
                      >
                        <span className="material-symbols-outlined text-[10px]">send</span>
                        Telegram
                      </span>
                    )}

                    <button
                      onClick={() => handleOpenPostpone(act)}
                      className="text-xs font-bold text-amber-700 hover:text-amber-900 bg-amber-100 hover:bg-amber-200 px-2 py-0.5 rounded-lg transition-colors flex items-center gap-0.5"
                      title="Reschedule / Postpone"
                    >
                      <span className="material-symbols-outlined text-xs">update</span>
                      Postpone
                    </button>
                  </div>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Postpone Activity Reschedule Modal */}
      {showPostponeModal && (
        <div className="fixed inset-0 bg-black/50 z-50 flex items-center justify-center p-4 backdrop-blur-xs animate-in fade-in duration-200">
          <div className="bg-surface-container-lowest p-6 rounded-3xl max-w-md w-full border border-outline-variant/30 shadow-2xl space-y-4">
            <div className="flex items-center justify-between pb-2 border-b border-outline-variant/20">
              <h3 className="font-extrabold text-base text-primary flex items-center gap-2">
                <span className="material-symbols-outlined text-amber-600">update</span>
                Reschedule Activity
              </h3>
              <button
                onClick={() => setShowPostponeModal(false)}
                className="text-on-surface-variant hover:text-primary font-bold text-lg"
              >
                ✕
              </button>
            </div>

            <p className="text-xs text-on-surface-variant">
              Select the new target date and time to postpone this activity:
            </p>

            <div className="space-y-3">
              <div>
                <label className="block text-xs font-bold text-on-surface-variant mb-1">
                  New Date
                </label>
                <input
                  type="date"
                  value={newPostponeDate}
                  onChange={(e) => setNewPostponeDate(e.target.value)}
                  className="w-full bg-surface border border-outline-variant/40 rounded-xl px-3 py-2 text-sm focus:ring-2 focus:ring-secondary/50 outline-none font-medium"
                />
              </div>

              <div>
                <label className="block text-xs font-bold text-on-surface-variant mb-1">
                  New Time
                </label>
                <input
                  type="text"
                  value={newPostponeTime}
                  onChange={(e) => setNewPostponeTime(e.target.value)}
                  className="w-full bg-surface border border-outline-variant/40 rounded-xl px-3 py-2 text-sm focus:ring-2 focus:ring-secondary/50 outline-none font-medium"
                  placeholder="e.g. 11:30 AM"
                />
              </div>
            </div>

            <div className="flex justify-end gap-2 pt-2">
              <button
                onClick={() => setShowPostponeModal(false)}
                className="px-4 py-2 rounded-xl border border-outline-variant/40 text-xs font-bold text-on-surface-variant hover:bg-surface-container"
              >
                Cancel
              </button>
              <button
                onClick={handleConfirmPostpone}
                className="px-4 py-2 rounded-xl bg-amber-600 text-white text-xs font-bold hover:bg-amber-700 shadow-2xs"
              >
                Confirm Reschedule
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

import React, { useState, useMemo } from 'react';
import { SportData, Meal, StepHistoryItem } from '../types';

const getTodayDateStr = (): string => {
  const d = new Date();
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${y}-${m}-${day}`;
};

const getMonthLabel = (monthKey: string): string => {
  const parts = monthKey.split('-');
  if (parts.length < 2) return monthKey;
  const year = parts[0];
  const monthIndex = parseInt(parts[1], 10) - 1;
  const monthNames = [
    'Enero', 'Febrero', 'Marzo', 'Abril', 'Mayo', 'Junio',
    'Julio', 'Agosto', 'Septiembre', 'Octubre', 'Noviembre', 'Diciembre'
  ];
  return `${monthNames[monthIndex] || 'Mes'} ${year}`;
};

const timeTo24Hour = (timeStr: string): string => {
  if (!timeStr) return '08:00';
  const trimmed = timeStr.trim().toUpperCase();

  // "08:00 AM" or "07:30 PM"
  const ampmMatch = trimmed.match(/^(\d{1,2}):(\d{2})\s*(AM|PM)?$/);
  if (ampmMatch) {
    let hrs = parseInt(ampmMatch[1], 10);
    const mins = ampmMatch[2];
    const period = ampmMatch[3];
    if (period === 'PM' && hrs < 12) hrs += 12;
    if (period === 'AM' && hrs === 12) hrs = 0;
    return `${String(hrs).padStart(2, '0')}:${mins}`;
  }

  // "7PM" or "7 PM"
  const simpleAmPm = trimmed.match(/^(\d{1,2})\s*(AM|PM)$/);
  if (simpleAmPm) {
    let hrs = parseInt(simpleAmPm[1], 10);
    const period = simpleAmPm[2];
    if (period === 'PM' && hrs < 12) hrs += 12;
    if (period === 'AM' && hrs === 12) hrs = 0;
    return `${String(hrs).padStart(2, '0')}:00`;
  }

  if (/^\d{2}:\d{2}$/.test(trimmed)) {
    return trimmed;
  }

  return '08:00';
};

const formatStandardTime = (timeStr: string): string => {
  if (!timeStr) return '08:00 AM';
  const trimmed = timeStr.trim().toUpperCase();

  // If already "08:00 AM" or "07:30 PM"
  const ampmMatch = trimmed.match(/^(\d{1,2}):(\d{2})\s*(AM|PM)$/);
  if (ampmMatch) {
    let hrs = parseInt(ampmMatch[1], 10);
    const mins = ampmMatch[2];
    const period = ampmMatch[3];
    if (hrs > 12) hrs = hrs % 12;
    if (hrs === 0) hrs = 12;
    return `${String(hrs).padStart(2, '0')}:${mins} ${period}`;
  }

  // "19:30" or "08:00"
  const militaryMatch = trimmed.match(/^(\d{1,2}):(\d{2})$/);
  if (militaryMatch) {
    let hrs = parseInt(militaryMatch[1], 10);
    const mins = militaryMatch[2];
    const period = hrs >= 12 ? 'PM' : 'AM';
    let hrs12 = hrs % 12;
    if (hrs12 === 0) hrs12 = 12;
    return `${String(hrs12).padStart(2, '0')}:${mins} ${period}`;
  }

  // "7PM" or "7 PM"
  const simpleAmPm = trimmed.match(/^(\d{1,2})\s*(AM|PM)$/);
  if (simpleAmPm) {
    let hrs = parseInt(simpleAmPm[1], 10);
    const period = simpleAmPm[2];
    let hrs12 = hrs % 12;
    if (hrs12 === 0) hrs12 = 12;
    return `${String(hrs12).padStart(2, '0')}:00 ${period}`;
  }

  return timeStr;
};

interface SportModuleProps {
  data: SportData;
  onAddMeal: (meal: Omit<Meal, 'id'>) => Promise<void>;
  onUpdateMeal: (id: string, updatedMeal: Partial<Meal>) => Promise<void>;
  onDeleteMeal: (id: string) => Promise<void>;
  onLogSteps: (params: {
    steps: number;
    date?: string;
    distanceKm?: number;
    mode?: 'add' | 'set';
  }) => Promise<void>;
  onUpdateGoals?: (goals: { calorieTarget?: number; stepGoal?: number }) => Promise<void>;
}

export const SportModule: React.FC<SportModuleProps> = ({
  data,
  onAddMeal,
  onUpdateMeal,
  onDeleteMeal,
  onLogSteps,
  onUpdateGoals,
}) => {
  const [activeSubTab, setActiveSubTab] = useState<'nutrition' | 'activity' | 'history'>('nutrition');
  const [selectedPeriodIndex, setSelectedPeriodIndex] = useState<number>(0);

  // Edit Goals Modal State
  const [showGoalModal, setShowGoalModal] = useState(false);
  const [goalCalories, setGoalCalories] = useState<number | ''>(data.calorieTarget || 2200);
  const [goalSteps, setGoalSteps] = useState<number | ''>(data.stepGoal || 10000);

  const handleOpenGoalModal = () => {
    setGoalCalories(data.calorieTarget || 2200);
    setGoalSteps(data.stepGoal || 10000);
    setShowGoalModal(true);
  };

  const handleGoalSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (onUpdateGoals) {
      setIsSubmitting(true);
      await onUpdateGoals({
        calorieTarget: goalCalories ? Number(goalCalories) : undefined,
        stepGoal: goalSteps ? Number(goalSteps) : undefined,
      });
      setIsSubmitting(false);
    }
    setShowGoalModal(false);
  };

  // Calorie Trend Filter
  const [calorieTrendFilter, setCalorieTrendFilter] = useState<'weekly' | 'monthly'>('weekly');

  // Step History Filter / Month Filter
  const [stepHistoryFilter, setStepHistoryFilter] = useState<'weekly' | 'monthly'>('weekly');
  const [stepMonthFilter, setStepMonthFilter] = useState<string>('ALL');

  // Selected Date Filter for Activity Summary Cards
  const [selectedMetricDate, setSelectedMetricDate] = useState<string>(getTodayDateStr());

  // Meals Filter State
  const [selectedTagFilter, setSelectedTagFilter] = useState<string>('ALL');

  // Log Step Input Modal/Form State
  const [showStepModal, setShowStepModal] = useState(false);
  const [stepInputVal, setStepInputVal] = useState<number | ''>('');
  const [stepInputDate, setStepInputDate] = useState<string>(getTodayDateStr());
  const [stepInputDistance, setStepInputDistance] = useState<number | ''>('');
  const [stepInputMode, setStepInputMode] = useState<'add' | 'set'>('add');

  // Log Meal Modal State
  const [showMealModal, setShowMealModal] = useState(false);
  const [editingMeal, setEditingMeal] = useState<Meal | null>(null);
  const [mealTitle, setMealTitle] = useState('');
  const [mealDate, setMealDate] = useState<string>(getTodayDateStr());
  const [mealTime, setMealTime] = useState('08:00');
  const [mealTag, setMealTag] = useState('Breakfast');
  const [mealCalories, setMealCalories] = useState<number | ''>('');
  const [mealProtein, setMealProtein] = useState<number | ''>('');
  const [isSubmitting, setIsSubmitting] = useState(false);

  const handleOpenAddMeal = () => {
    setEditingMeal(null);
    setMealTitle('');
    setMealDate(getTodayDateStr());
    setMealTime('08:00');
    setMealTag('Breakfast');
    setMealCalories('');
    setMealProtein('');
    setShowMealModal(true);
  };

  const handleOpenEditMeal = (meal: Meal) => {
    setEditingMeal(meal);
    setMealTitle(meal.title);
    setMealDate(meal.date || getTodayDateStr());
    setMealTime(timeTo24Hour(meal.time));
    setMealTag(meal.tag);
    setMealCalories(meal.calories);
    setMealProtein(meal.protein);
    setShowMealModal(true);
  };

  const handleMealSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!mealTitle || !mealCalories) return;

    setIsSubmitting(true);
    const stdTime = formatStandardTime(mealTime);

    if (editingMeal) {
      await onUpdateMeal(editingMeal.id, {
        title: mealTitle,
        date: mealDate,
        time: stdTime,
        tag: mealTag,
        calories: Number(mealCalories),
        protein: Number(mealProtein) || 0,
      });
    } else {
      await onAddMeal({
        title: mealTitle,
        date: mealDate,
        time: stdTime,
        tag: mealTag,
        calories: Number(mealCalories),
        protein: Number(mealProtein) || 0,
      });
    }

    setIsSubmitting(false);
    setShowMealModal(false);
    setEditingMeal(null);
  };

  const handleStepSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!stepInputVal || Number(stepInputVal) <= 0) return;

    setIsSubmitting(true);
    await onLogSteps({
      steps: Number(stepInputVal),
      date: stepInputDate,
      distanceKm: stepInputDistance !== '' ? Number(stepInputDistance) : undefined,
      mode: stepInputMode,
    });

    setIsSubmitting(false);
    setShowStepModal(false);
    setStepInputVal('');
  };

  // Dynamic Calorie Trends Calculation from Logged Meals
  const computedWeeklyCalorieTrend = useMemo(() => {
    const days = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'];
    const now = new Date();
    const currentDayIdx = (now.getDay() + 6) % 7; // 0=Mon, ..., 6=Sun

    return days.map((dayName, idx) => {
      const dt = new Date(now);
      dt.setDate(now.getDate() - currentDayIdx + idx);
      const y = dt.getFullYear();
      const m = String(dt.getMonth() + 1).padStart(2, '0');
      const d = String(dt.getDate()).padStart(2, '0');
      const dateStr = `${y}-${m}-${d}`;

      let totalMealCals = 0;
      (data.meals || []).forEach((meal) => {
        if (meal.date === dateStr) {
          totalMealCals += meal.calories || 0;
        } else if (!meal.date && idx === currentDayIdx) {
          totalMealCals += meal.calories || 0;
        }
      });

      const fallbackItem = (data.weeklyCalorieTrend || []).find(
        (item) => item.date === dateStr || item.day === dayName
      );
      const finalCalories = totalMealCals > 0 ? totalMealCals : (fallbackItem?.calories || 0);

      return {
        day: dayName,
        calories: finalCalories,
        date: dateStr,
        isToday: idx === currentDayIdx,
      };
    });
  }, [data.meals, data.weeklyCalorieTrend]);

  const computedMonthlyCalorieTrend = useMemo(() => {
    const weeks = ['Week 1', 'Week 2', 'Week 3', 'Week 4'];

    return weeks.map((weekLabel, wIdx) => {
      let totalMealCals = 0;
      (data.meals || []).forEach((meal) => {
        if (meal.date) {
          const parts = meal.date.split('-');
          if (parts.length === 3) {
            const dayNum = parseInt(parts[2], 10);
            const mealWeekIdx = Math.min(3, Math.floor((dayNum - 1) / 7));
            if (mealWeekIdx === wIdx) {
              totalMealCals += meal.calories || 0;
            }
          }
        }
      });

      const fallbackItem = (data.monthlyCalorieTrend || []).find((item) => item.week === weekLabel);
      const finalCals = totalMealCals > 0 ? totalMealCals : (fallbackItem?.calories || 0);

      return {
        week: weekLabel,
        calories: finalCals,
        label: weekLabel,
      };
    });
  }, [data.meals, data.monthlyCalorieTrend]);

  const activeCalorieList =
    calorieTrendFilter === 'weekly' ? computedWeeklyCalorieTrend : computedMonthlyCalorieTrend;

  const maxCaloriesInTrend = useMemo(() => {
    const maxVal = Math.max(
      ...activeCalorieList.map((c) => c.calories),
      data.calorieTarget || 2200
    );
    return maxVal > 0 ? maxVal : 2200;
  }, [activeCalorieList, data.calorieTarget]);

  // Selected Date Metric Calculations
  const todayStr = getTodayDateStr();
  const isSelectedToday = selectedMetricDate === todayStr;

  const handleShiftMetricDate = (days: number) => {
    const dt = new Date(`${selectedMetricDate}T00:00:00`);
    dt.setDate(dt.getDate() + days);
    const y = dt.getFullYear();
    const m = String(dt.getMonth() + 1).padStart(2, '0');
    const day = String(dt.getDate()).padStart(2, '0');
    setSelectedMetricDate(`${y}-${m}-${day}`);
  };

  const selectedDateEntry = (data.stepsHistory || []).find((s) => s.date === selectedMetricDate);

  const selectedMetricSteps = selectedDateEntry
    ? selectedDateEntry.steps
    : isSelectedToday
    ? (data.todaySteps || 0)
    : 0;

  const selectedMetricDistance = selectedDateEntry
    ? (selectedDateEntry.distanceKm !== undefined
        ? selectedDateEntry.distanceKm
        : Number((selectedDateEntry.steps * 0.00075).toFixed(1)))
    : isSelectedToday
    ? (data.todayDistanceKm || 0)
    : 0;

  const selectedMetricActiveMins = selectedDateEntry
    ? (selectedDateEntry.activeMinutes !== undefined
        ? selectedDateEntry.activeMinutes
        : Math.round(selectedDateEntry.steps / 120))
    : isSelectedToday
    ? (data.todayActiveMinutes || 0)
    : 0;

  const selectedProgressPercent = Math.min(
    100,
    Math.round((selectedMetricSteps / (data.stepGoal || 10000)) * 100)
  );

  // Group Steps History by Month
  const groupedStepHistory = useMemo(() => {
    const groups: { [key: string]: StepHistoryItem[] } = {};

    (data.stepsHistory || []).forEach((item) => {
      if (!item.date) return;
      const key = item.date.substring(0, 7); // "YYYY-MM"
      if (!groups[key]) groups[key] = [];
      groups[key].push(item);
    });

    const keys = Object.keys(groups).sort((a, b) => b.localeCompare(a));

    return keys.map((key) => {
      const entries = groups[key].sort((a, b) => b.date.localeCompare(a.date));
      const totalSteps = entries.reduce((sum, e) => sum + (e.steps || 0), 0);
      const avgSteps = Math.round(totalSteps / entries.length);
      const totalDistance = Number(
        entries
          .reduce(
            (sum, e) =>
              sum + (e.distanceKm !== undefined ? e.distanceKm : Number((e.steps * 0.00075).toFixed(1))),
            0
          )
          .toFixed(1)
      );

      return {
        monthKey: key,
        monthName: getMonthLabel(key),
        entries,
        totalSteps,
        avgSteps,
        totalDistance,
      };
    });
  }, [data.stepsHistory]);

  const weeklyStepsList = data.stepsHistory || [];
  const monthlyStepsList = data.monthlyStepHistory || [];
  const maxWeeklySteps = weeklyStepsList.length > 0
    ? Math.max(...weeklyStepsList.map((s) => s.steps), 10000)
    : 10000;
  const maxMonthlySteps = monthlyStepsList.length > 0
    ? Math.max(...monthlyStepsList.map((s) => s.avgSteps), 10000)
    : 10000;

  const stepProgressPercent = Math.min(100, Math.round(((data.todaySteps || 0) / (data.stepGoal || 10000)) * 100));

  const filteredMeals = (data.meals || []).filter((m) =>
    selectedTagFilter === 'ALL' ? true : m.tag === selectedTagFilter
  );

  const historicalList = data.historicalPeriods || [];
  const activeHistoricalPeriod = historicalList[selectedPeriodIndex] || null;

  return (
    <div className="space-y-6 pb-24 max-w-7xl mx-auto">
      {/* Module Navigation Sub-Tabs Header */}
      <div className="bg-surface-container-low p-5 md:p-6 rounded-3xl border border-outline-variant/30 flex flex-col md:flex-row justify-between items-start md:items-center gap-4 shadow-2xs">
        <div>
          <div className="flex items-center gap-2 mb-1">
            <span className="material-symbols-outlined text-secondary text-2xl">
              directions_run
            </span>
            <h2 className="text-xl font-black text-primary tracking-tight">
              Sport & Nutrition Performance
            </h2>
          </div>
          <p className="text-xs md:text-sm text-on-surface-variant font-medium">
            Monitor daily calorie goals, step counting metrics, macronutrients, and historical trends.
          </p>
        </div>

        {/* Sub-tab pills */}
        <div className="flex items-center gap-1.5 bg-surface-container p-1 rounded-2xl border border-outline-variant/20 self-stretch md:self-auto">
          <button
            onClick={() => setActiveSubTab('nutrition')}
            className={`flex-1 md:flex-none px-4 py-2 rounded-xl text-xs font-extrabold transition-all flex items-center justify-center gap-1.5 ${
              activeSubTab === 'nutrition'
                ? 'bg-secondary text-on-secondary shadow-2xs'
                : 'text-on-surface-variant hover:text-primary'
            }`}
          >
            <span className="material-symbols-outlined text-base">restaurant</span>
            Nutrition
          </button>
          <button
            onClick={() => setActiveSubTab('activity')}
            className={`flex-1 md:flex-none px-4 py-2 rounded-xl text-xs font-extrabold transition-all flex items-center justify-center gap-1.5 ${
              activeSubTab === 'activity'
                ? 'bg-secondary text-on-secondary shadow-2xs'
                : 'text-on-surface-variant hover:text-primary'
            }`}
          >
            <span className="material-symbols-outlined text-base">footprint</span>
            Activity & Steps
          </button>
          <button
            onClick={() => setActiveSubTab('history')}
            className={`flex-1 md:flex-none px-4 py-2 rounded-xl text-xs font-extrabold transition-all flex items-center justify-center gap-1.5 ${
              activeSubTab === 'history'
                ? 'bg-secondary text-on-secondary shadow-2xs'
                : 'text-on-surface-variant hover:text-primary'
            }`}
          >
            <span className="material-symbols-outlined text-base">history</span>
            History
          </button>
        </div>
      </div>

      {/* --- SUB TAB 1: NUTRITION & CALORIES --- */}
      {activeSubTab === 'nutrition' && (
        <div className="space-y-6 animate-in fade-in duration-300">
          {/* Calorie Stats Metric Cards */}
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <div className="bg-surface-container-lowest p-5 rounded-3xl border border-outline-variant/20 shadow-xs space-y-2">
              <div className="flex justify-between items-center text-on-surface-variant">
                <span className="text-xs font-bold uppercase tracking-wider">Total Weekly Calories</span>
                <span className="material-symbols-outlined text-amber-500">local_fire_department</span>
              </div>
              <div className="text-2xl font-black text-primary">
                {(data.weeklyCaloriesTotal || 0).toLocaleString()} kcal
              </div>
              <p className="text-xs text-on-surface-variant">
                Weekly sum from recorded meals
              </p>
            </div>

            <div className="bg-surface-container-lowest p-5 rounded-3xl border border-outline-variant/20 shadow-xs space-y-2">
              <div className="flex justify-between items-center text-on-surface-variant">
                <span className="text-xs font-bold uppercase tracking-wider">Daily Calorie Target</span>
                <button
                  onClick={handleOpenGoalModal}
                  className="p-1 hover:bg-surface-container rounded-lg text-secondary transition-colors cursor-pointer"
                  title="Edit Calorie & Step Goals"
                >
                  <span className="material-symbols-outlined text-base">edit</span>
                </button>
              </div>
              <div className="text-2xl font-black text-primary">
                {(data.calorieTarget || 2200).toLocaleString()} kcal
              </div>
              <p className="text-xs text-emerald-600 font-semibold">Recommended daily goal</p>
            </div>

            <div className="bg-surface-container-lowest p-5 rounded-3xl border border-outline-variant/20 shadow-xs space-y-2 flex flex-col justify-between">
              <div className="flex justify-between items-center text-on-surface-variant">
                <span className="text-xs font-bold uppercase tracking-wider">Log Meal Item</span>
                <span className="material-symbols-outlined text-secondary">add_circle</span>
              </div>
              <button
                onClick={handleOpenAddMeal}
                className="w-full py-2.5 bg-secondary text-on-secondary font-bold text-xs rounded-xl hover:bg-secondary/90 transition-all shadow-2xs flex items-center justify-center gap-1"
              >
                + Add Meal
              </button>
            </div>
          </div>

          {/* Calorie Trends Chart & Meals List */}
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
            {/* Calorie Trends Bar Chart (7 cols) */}
            <div className="lg:col-span-7 bg-surface-container-lowest p-5 md:p-6 rounded-3xl border border-outline-variant/20 shadow-xs space-y-4">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 pb-2 border-b border-outline-variant/20">
                <div>
                  <h3 className="font-extrabold text-base text-primary flex items-center gap-2">
                    <span className="material-symbols-outlined text-secondary">bar_chart</span>
                    Calorie Consumption Trends
                  </h3>
                  <p className="text-xs text-on-surface-variant">
                    Weekly & monthly intake progress
                  </p>
                </div>

                <div className="flex items-center gap-1 bg-surface-container p-1 rounded-xl border border-outline-variant/20 self-start sm:self-auto">
                  <button
                    onClick={() => setCalorieTrendFilter('weekly')}
                    className={`px-3 py-1 text-xs font-bold rounded-lg transition-all ${
                      calorieTrendFilter === 'weekly'
                        ? 'bg-secondary text-on-secondary shadow-2xs'
                        : 'text-on-surface-variant hover:text-primary'
                    }`}
                  >
                    Weekly
                  </button>
                  <button
                    onClick={() => setCalorieTrendFilter('monthly')}
                    className={`px-3 py-1 text-xs font-bold rounded-lg transition-all ${
                      calorieTrendFilter === 'monthly'
                        ? 'bg-secondary text-on-secondary shadow-2xs'
                        : 'text-on-surface-variant hover:text-primary'
                    }`}
                  >
                    Monthly
                  </button>
                </div>
              </div>

              {activeCalorieList.length === 0 ? (
                <div className="h-48 flex flex-col items-center justify-center text-center p-6 bg-surface-container-low rounded-2xl border border-dashed border-outline-variant/40 space-y-2">
                  <span className="material-symbols-outlined text-3xl text-on-surface-variant/40">
                    local_fire_department
                  </span>
                  <p className="text-sm font-bold text-primary">No calorie trend data recorded yet.</p>
                  <p className="text-xs text-on-surface-variant">
                    Log meals to generate daily and weekly calorie intake charts.
                  </p>
                </div>
              ) : (
                <div className="h-56 pt-6 flex items-end justify-between gap-2 px-2">
                  {activeCalorieList.map((item, idx) => {
                    const label = 'day' in item ? item.day : item.week;
                    const cals = item.calories || 0;
                    const heightPercent = cals > 0 ? Math.max(12, Math.round((cals / maxCaloriesInTrend) * 100)) : 8;
                    const isToday = 'isToday' in item && item.isToday;

                    return (
                      <div key={idx} className="flex-1 flex flex-col items-center h-full justify-end group">
                        {isToday && (
                          <span className="text-[9px] font-black uppercase text-amber-800 bg-amber-100 px-1.5 py-0.5 rounded border border-amber-300 mb-1">
                            Today
                          </span>
                        )}
                        <span className="text-[10px] font-bold text-on-surface-variant opacity-0 group-hover:opacity-100 transition-opacity mb-1">
                          {cals} kcal
                        </span>
                        <div
                          style={{ height: `${heightPercent}%` }}
                          className={`w-full max-w-[36px] rounded-t-xl transition-all duration-300 relative ${
                            isToday
                              ? 'bg-amber-500 hover:bg-amber-600 ring-2 ring-amber-400/60 shadow-xs'
                              : cals > 0
                              ? 'bg-amber-500/80 group-hover:bg-amber-600'
                              : 'bg-outline-variant/30 group-hover:bg-outline-variant/50'
                          }`}
                        ></div>
                        <span className={`text-xs font-bold mt-2 ${isToday ? 'text-amber-800 font-extrabold underline' : 'text-primary'}`}>
                          {label}
                        </span>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>

            {/* Meals Log Feed (5 cols) */}
            <div className="lg:col-span-5 bg-surface-container-lowest p-5 md:p-6 rounded-3xl border border-outline-variant/20 shadow-xs space-y-4">
              <div className="flex items-center justify-between pb-2 border-b border-outline-variant/20">
                <h3 className="font-extrabold text-base text-primary flex items-center gap-2">
                  <span className="material-symbols-outlined text-secondary">restaurant_menu</span>
                  Logged Meals
                </h3>
                <select
                  value={selectedTagFilter}
                  onChange={(e) => setSelectedTagFilter(e.target.value)}
                  className="bg-surface border border-outline-variant/40 rounded-xl px-2.5 py-1 text-xs font-bold outline-none cursor-pointer"
                >
                  <option value="ALL">All Meals</option>
                  <option value="Breakfast">Breakfast</option>
                  <option value="Lunch">Lunch</option>
                  <option value="Dinner">Dinner</option>
                  <option value="Snack">Snack</option>
                </select>
              </div>

              {filteredMeals.length === 0 ? (
                <div className="p-6 text-center bg-surface-container-low rounded-2xl border border-dashed border-outline-variant/40 space-y-2">
                  <span className="material-symbols-outlined text-3xl text-on-surface-variant/40">
                    set_meal
                  </span>
                  <p className="text-sm font-bold text-primary">No meals logged yet.</p>
                  <p className="text-xs text-on-surface-variant">
                    Click "+ Add Meal" above to record your first nutritional entry.
                  </p>
                </div>
              ) : (
                <div className="space-y-3 max-h-[360px] overflow-y-auto pr-1">
                  {filteredMeals.map((meal) => (
                    <div
                      key={meal.id}
                      className="p-3.5 bg-surface-container-low rounded-2xl border border-outline-variant/30 hover:border-secondary transition-all flex items-center justify-between gap-3"
                    >
                      <div className="flex items-center gap-3">
                        <div className="w-10 h-10 rounded-xl bg-amber-100 text-amber-800 flex items-center justify-center font-bold text-sm shrink-0">
                          <span className="material-symbols-outlined text-xl">restaurant</span>
                        </div>
                        <div>
                          <h4 className="text-xs md:text-sm font-extrabold text-primary">
                            {meal.title}
                          </h4>
                          <p className="text-[11px] text-on-surface-variant flex items-center gap-1.5 flex-wrap">
                            <span className="font-bold text-secondary">{meal.tag}</span>
                            <span>•</span>
                            <span className="font-medium">{meal.date || getTodayDateStr()}</span>
                            <span>•</span>
                            <span>{formatStandardTime(meal.time)}</span>
                          </p>
                        </div>
                      </div>

                      <div className="flex items-center gap-2">
                        <div className="text-right">
                          <div className="text-xs font-black text-primary">
                            {meal.calories} kcal
                          </div>
                          {meal.protein > 0 && (
                            <div className="text-[10px] text-emerald-700 font-bold">
                              {meal.protein}g protein
                            </div>
                          )}
                        </div>

                        <div className="flex items-center gap-1">
                          <button
                            onClick={() => handleOpenEditMeal(meal)}
                            className="p-1 text-on-surface-variant hover:text-primary rounded-lg transition-colors"
                            title="Edit meal"
                          >
                            <span className="material-symbols-outlined text-sm">edit</span>
                          </button>
                          <button
                            onClick={() => onDeleteMeal(meal.id)}
                            className="p-1 text-rose-600 hover:bg-rose-50 rounded-lg transition-colors"
                            title="Delete meal"
                          >
                            <span className="material-symbols-outlined text-sm">delete</span>
                          </button>
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
        </div>
      )}

      {/* --- SUB TAB 2: ACTIVITY & STEPS --- */}
      {activeSubTab === 'activity' && (
        <div className="space-y-6 animate-in fade-in duration-300">
          {/* Date Selector Header Bar for Metrics */}
          <div className="bg-surface-container-lowest p-4 rounded-3xl border border-outline-variant/30 flex flex-col md:flex-row md:items-center justify-between gap-3 shadow-2xs">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-2xl bg-secondary/10 text-secondary flex items-center justify-center font-bold">
                <span className="material-symbols-outlined text-xl">calendar_today</span>
              </div>
              <div>
                <h4 className="text-xs font-black text-primary uppercase tracking-wider">
                  Filtro de Fecha para Métricas Diario
                </h4>
                <p className="text-xs text-on-surface-variant font-medium flex items-center gap-1.5 mt-0.5">
                  <span className="font-bold text-secondary">
                    {isSelectedToday ? '📅 Pasos de Hoy' : `📅 Día Seleccionado: ${selectedMetricDate}`}
                  </span>
                </p>
              </div>
            </div>

            <div className="flex items-center gap-2 self-stretch md:self-auto justify-between md:justify-end">
              <div className="flex items-center gap-1 bg-surface-container p-1 rounded-2xl border border-outline-variant/20">
                <button
                  type="button"
                  onClick={() => handleShiftMetricDate(-1)}
                  className="p-1.5 rounded-xl hover:bg-surface text-primary font-bold transition-all"
                  title="Día anterior"
                >
                  <span className="material-symbols-outlined text-sm">chevron_left</span>
                </button>

                <input
                  type="date"
                  value={selectedMetricDate}
                  onChange={(e) => setSelectedMetricDate(e.target.value)}
                  className="bg-surface border border-outline-variant/40 rounded-xl px-2.5 py-1 text-xs font-bold text-primary outline-none focus:ring-2 focus:ring-secondary/50 cursor-pointer"
                />

                <button
                  type="button"
                  onClick={() => handleShiftMetricDate(1)}
                  className="p-1.5 rounded-xl hover:bg-surface text-primary font-bold transition-all"
                  title="Día siguiente"
                >
                  <span className="material-symbols-outlined text-sm">chevron_right</span>
                </button>
              </div>

              {!isSelectedToday && (
                <button
                  type="button"
                  onClick={() => setSelectedMetricDate(getTodayDateStr())}
                  className="px-3.5 py-2 rounded-xl bg-secondary text-on-secondary text-xs font-extrabold hover:bg-secondary/90 transition-all shadow-2xs"
                >
                  Ir a Hoy
                </button>
              )}
            </div>
          </div>

          {/* Selected Day Step Progress & Metric Cards */}
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            {/* Card 1: Selected Day's Steps & Goal Ring Progress */}
            <div className="bg-surface-container-lowest p-5 rounded-3xl border border-outline-variant/20 shadow-xs space-y-3">
              <div className="flex justify-between items-center text-on-surface-variant">
                <span className="text-xs font-bold uppercase tracking-wider">
                  {isSelectedToday ? "Today's Steps" : `Pasos (${selectedMetricDate})`}
                </span>
                <button
                  onClick={handleOpenGoalModal}
                  className="p-1 hover:bg-surface-container rounded-lg text-secondary transition-colors cursor-pointer"
                  title="Edit Calorie & Step Goals"
                >
                  <span className="material-symbols-outlined text-base">edit</span>
                </button>
              </div>
              <div className="flex items-baseline justify-between">
                <div className="text-2xl font-black text-primary">
                  {selectedMetricSteps.toLocaleString()}
                </div>
                <span className="text-xs font-bold text-on-surface-variant">
                  / {(data.stepGoal || 10000).toLocaleString()} goal
                </span>
              </div>
              <div className="w-full bg-surface-container h-2.5 rounded-full overflow-hidden">
                <div
                  style={{ width: `${selectedProgressPercent}%` }}
                  className="h-full bg-emerald-500 rounded-full transition-all duration-500"
                ></div>
              </div>
            </div>

            {/* Card 2: Distance in KM */}
            <div className="bg-surface-container-lowest p-5 rounded-3xl border border-outline-variant/20 shadow-xs space-y-2">
              <div className="flex justify-between items-center text-on-surface-variant">
                <span className="text-xs font-bold uppercase tracking-wider">Distance Walked</span>
                <span className="material-symbols-outlined text-sky-500">route</span>
              </div>
              <div className="text-2xl font-black text-primary">
                {selectedMetricDistance} km
              </div>
              <p className="text-xs text-on-surface-variant">
                Distancia en el día seleccionado
              </p>
            </div>

            {/* Card 3: Active Minutes */}
            <div className="bg-surface-container-lowest p-5 rounded-3xl border border-outline-variant/20 shadow-xs space-y-2">
              <div className="flex justify-between items-center text-on-surface-variant">
                <span className="text-xs font-bold uppercase tracking-wider">Active Time</span>
                <span className="material-symbols-outlined text-purple-500">timer</span>
              </div>
              <div className="text-2xl font-black text-primary">
                {selectedMetricActiveMins} mins
              </div>
              <p className="text-xs text-on-surface-variant">Tiempo activo del día</p>
            </div>

            {/* Card 4: Action to Log Steps */}
            <div className="bg-surface-container-lowest p-5 rounded-3xl border border-outline-variant/20 shadow-xs space-y-2 flex flex-col justify-between">
              <div className="flex justify-between items-center text-on-surface-variant">
                <span className="text-xs font-bold uppercase tracking-wider">Step Logger</span>
                <span className="material-symbols-outlined text-secondary">add_location</span>
              </div>
              <button
                type="button"
                onClick={() => {
                  setStepInputVal('');
                  setStepInputDate(selectedMetricDate || getTodayDateStr());
                  setStepInputDistance('');
                  setStepInputMode('add');
                  setShowStepModal(true);
                }}
                className="w-full py-2.5 bg-secondary text-on-secondary font-bold text-xs rounded-xl hover:bg-secondary/90 transition-all shadow-2xs flex items-center justify-center gap-1"
              >
                + Log Steps
              </button>
            </div>
          </div>

          {/* Step Count History Grouped by Month */}
          <div className="bg-surface-container-lowest p-5 md:p-6 rounded-3xl border border-outline-variant/20 shadow-xs space-y-6">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-3 border-b border-outline-variant/20">
              <div>
                <h3 className="font-extrabold text-base text-primary flex items-center gap-2">
                  <span className="material-symbols-outlined text-secondary">footprint</span>
                  Step Count History (Organizado por Meses)
                </h3>
                <p className="text-xs text-on-surface-variant">
                  Historial detallado agrupado cronológicamente por cada mes registrado
                </p>
              </div>

              {groupedStepHistory.length > 0 && (
                <div className="flex items-center gap-2">
                  <span className="text-xs font-bold text-on-surface-variant">Filtrar Mes:</span>
                  <select
                    value={stepMonthFilter}
                    onChange={(e) => setStepMonthFilter(e.target.value)}
                    className="bg-surface border border-outline-variant/40 rounded-xl px-3 py-1.5 text-xs font-bold text-primary outline-none cursor-pointer"
                  >
                    <option value="ALL">Todos los Meses ({groupedStepHistory.length})</option>
                    {groupedStepHistory.map((mg) => (
                      <option key={mg.monthKey} value={mg.monthKey}>
                        {mg.monthName} ({mg.entries.length} registros)
                      </option>
                    ))}
                  </select>
                </div>
              )}
            </div>

            {groupedStepHistory.length === 0 ? (
              <div className="h-48 flex flex-col items-center justify-center text-center p-6 bg-surface-container-low rounded-2xl border border-dashed border-outline-variant/40 space-y-2">
                <span className="material-symbols-outlined text-3xl text-on-surface-variant/40">
                  directions_walk
                </span>
                <p className="text-sm font-bold text-primary">No hay registros de pasos guardados.</p>
                <p className="text-xs text-on-surface-variant">
                  Haz clic en "+ Log Steps" para comenzar a registrar tu actividad diaria.
                </p>
              </div>
            ) : (
              <div className="space-y-8">
                {groupedStepHistory
                  .filter((mg) => stepMonthFilter === 'ALL' || mg.monthKey === stepMonthFilter)
                  .map((monthGroup) => {
                    const maxStepsInMonth = Math.max(
                      ...monthGroup.entries.map((e) => e.steps),
                      10000
                    );

                    return (
                      <div
                        key={monthGroup.monthKey}
                        className="bg-surface-container-low p-5 md:p-6 rounded-2xl border border-outline-variant/30 space-y-5"
                      >
                        {/* Month Banner Header */}
                        <div className="flex flex-col md:flex-row md:items-center justify-between gap-3 pb-3 border-b border-outline-variant/20">
                          <div className="flex items-center gap-2.5">
                            <div className="w-9 h-9 rounded-xl bg-secondary/15 text-secondary flex items-center justify-center font-bold">
                              <span className="material-symbols-outlined text-lg">calendar_month</span>
                            </div>
                            <div>
                              <h4 className="text-sm md:text-base font-black text-primary">
                                {monthGroup.monthName}
                              </h4>
                              <span className="text-[11px] text-on-surface-variant font-medium">
                                {monthGroup.entries.length} día(s) con actividad registrada
                              </span>
                            </div>
                          </div>

                          <div className="flex flex-wrap items-center gap-2">
                            <span className="px-3 py-1 bg-surface rounded-xl border border-outline-variant/30 text-[11px] font-bold text-primary">
                              Total: <span className="text-secondary">{monthGroup.totalSteps.toLocaleString()}</span> pasos
                            </span>
                            <span className="px-3 py-1 bg-surface rounded-xl border border-outline-variant/30 text-[11px] font-bold text-primary">
                              Promedio: <span className="text-emerald-600">{monthGroup.avgSteps.toLocaleString()}</span> / día
                            </span>
                            <span className="px-3 py-1 bg-surface rounded-xl border border-outline-variant/30 text-[11px] font-bold text-primary">
                              Distancia: <span className="text-sky-600">{monthGroup.totalDistance}</span> km
                            </span>
                          </div>
                        </div>

                        {/* Month Bar Chart Visualization */}
                        <div className="space-y-2">
                          <span className="text-xs font-bold text-on-surface-variant block">
                            Gráfica del Mes ({monthGroup.monthName})
                          </span>
                          <div className="h-44 pt-6 flex items-end justify-between gap-1.5 px-2 bg-surface rounded-xl border border-outline-variant/20 overflow-x-auto">
                            {monthGroup.entries
                              .slice()
                              .reverse()
                              .map((item, idx) => {
                                const st = item.steps || 0;
                                const heightPercent = Math.max(12, Math.round((st / maxStepsInMonth) * 100));
                                const isSelected = item.date === selectedMetricDate;

                                return (
                                  <div
                                    key={idx}
                                    onClick={() => setSelectedMetricDate(item.date)}
                                    className="flex-1 min-w-[28px] max-w-[48px] flex flex-col items-center h-full justify-end group cursor-pointer"
                                    title={`Click para filtrar fecha: ${item.date}`}
                                  >
                                    <span className="text-[9px] font-bold text-on-surface-variant opacity-0 group-hover:opacity-100 transition-opacity mb-1 whitespace-nowrap">
                                      {st.toLocaleString()}
                                    </span>
                                    <div
                                      style={{ height: `${heightPercent}%` }}
                                      className={`w-full rounded-t-lg transition-all duration-300 ${
                                        isSelected
                                          ? 'bg-amber-500 ring-2 ring-amber-300'
                                          : item.isToday
                                          ? 'bg-emerald-500'
                                          : 'bg-secondary/70 group-hover:bg-secondary'
                                      }`}
                                    ></div>
                                    <span className="text-[10px] font-bold text-primary mt-1.5 truncate w-full text-center">
                                      {item.date.split('-')[2]}
                                    </span>
                                  </div>
                                );
                              })}
                          </div>
                        </div>

                        {/* Month Daily Logs Table */}
                        <div className="space-y-2">
                          <span className="text-xs font-bold text-on-surface-variant block">
                            Listado Diario de Pasos - {monthGroup.monthName}
                          </span>
                          <div className="space-y-2">
                            {monthGroup.entries.map((item) => {
                              const st = item.steps || 0;
                              const dist = item.distanceKm !== undefined ? item.distanceKm : Number((st * 0.00075).toFixed(1));
                              const mins = item.activeMinutes !== undefined ? item.activeMinutes : Math.round(st / 120);
                              const pct = Math.min(100, Math.round((st / (data.stepGoal || 10000)) * 100));
                              const isSelected = item.date === selectedMetricDate;

                              return (
                                <div
                                  key={item.date}
                                  className={`p-3.5 rounded-xl border transition-all flex flex-col sm:flex-row sm:items-center justify-between gap-3 ${
                                    isSelected
                                      ? 'bg-secondary/10 border-secondary ring-1 ring-secondary/40'
                                      : 'bg-surface border-outline-variant/30 hover:border-secondary/50'
                                  }`}
                                >
                                  <div className="flex items-center gap-3">
                                    <div className="w-10 h-10 rounded-xl bg-surface-container text-primary font-black text-xs flex flex-col items-center justify-center shrink-0 border border-outline-variant/30">
                                      <span>{item.date.split('-')[2]}</span>
                                      <span className="text-[9px] uppercase font-bold text-secondary">
                                        {item.fullDayName || item.day}
                                      </span>
                                    </div>
                                    <div>
                                      <div className="flex items-center gap-2">
                                        <h5 className="text-xs font-black text-primary">
                                          {item.date}
                                        </h5>
                                        {item.isToday && (
                                          <span className="px-2 py-0.5 bg-emerald-100 text-emerald-800 text-[9px] font-bold rounded-full">
                                            HOY
                                          </span>
                                        )}
                                      </div>
                                      <p className="text-[11px] text-on-surface-variant flex items-center gap-2 mt-0.5">
                                        <span>🚶 {dist} km</span>
                                        <span>•</span>
                                        <span>⏱️ {mins} mins</span>
                                      </p>
                                    </div>
                                  </div>

                                  <div className="flex items-center gap-4 justify-between sm:justify-end">
                                    <div className="text-right">
                                      <div className="text-xs font-black text-primary">
                                        {st.toLocaleString()} <span className="text-[10px] text-on-surface-variant font-medium">pasos</span>
                                      </div>
                                      <div className="text-[10px] font-bold text-emerald-600">
                                        {pct}% del objetivo
                                      </div>
                                    </div>

                                    <button
                                      type="button"
                                      onClick={() => setSelectedMetricDate(item.date)}
                                      className={`px-3 py-1.5 rounded-xl text-xs font-bold transition-all ${
                                        isSelected
                                          ? 'bg-secondary text-on-secondary shadow-2xs'
                                          : 'bg-surface-container border border-outline-variant/30 text-primary hover:border-secondary'
                                      }`}
                                    >
                                      {isSelected ? 'Seleccionado' : 'Filtrar Día'}
                                    </button>
                                  </div>
                                </div>
                              );
                            })}
                          </div>
                        </div>
                      </div>
                    );
                  })}
              </div>
            )}
          </div>
        </div>
      )}

      {/* --- SUB TAB 3: HISTORICAL PERIODS --- */}
      {activeSubTab === 'history' && (
        <div className="space-y-6 animate-in fade-in duration-300">
          <div className="bg-surface-container-lowest p-5 md:p-6 rounded-3xl border border-outline-variant/20 shadow-xs space-y-4">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-3 border-b border-outline-variant/20">
              <div>
                <h3 className="font-extrabold text-base text-primary flex items-center gap-2">
                  <span className="material-symbols-outlined text-secondary">manage_history</span>
                  Historical Performance Periods
                </h3>
                <p className="text-xs text-on-surface-variant">
                  Review historical weekly and monthly activity records
                </p>
              </div>

              {historicalList.length > 0 && (
                <div className="flex items-center gap-1.5 overflow-x-auto pb-1">
                  {historicalList.map((period, idx) => (
                    <button
                      key={idx}
                      onClick={() => setSelectedPeriodIndex(idx)}
                      className={`px-3 py-1.5 rounded-xl text-xs font-bold transition-all shrink-0 ${
                        selectedPeriodIndex === idx
                          ? 'bg-secondary text-on-secondary shadow-2xs'
                          : 'bg-surface border border-outline-variant/30 text-on-surface-variant hover:border-secondary'
                      }`}
                    >
                      {period.periodLabel}
                    </button>
                  ))}
                </div>
              )}
            </div>

            {!activeHistoricalPeriod ? (
              <div className="p-8 text-center bg-surface-container-low rounded-2xl border border-dashed border-outline-variant/40 space-y-2">
                <span className="material-symbols-outlined text-3xl text-on-surface-variant/40">
                  history_toggle_off
                </span>
                <p className="text-sm font-bold text-primary">No historical periods archived yet.</p>
                <p className="text-xs text-on-surface-variant">
                  Historical period summaries will archive automatically over time.
                </p>
              </div>
            ) : (
              <div className="space-y-4">
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div className="p-4 bg-surface-container-low rounded-2xl border border-outline-variant/30">
                    <span className="text-xs font-bold text-on-surface-variant">
                      Total Period Calories
                    </span>
                    <div className="text-xl font-black text-primary mt-1">
                      {activeHistoricalPeriod.weeklyCaloriesTotal.toLocaleString()} kcal
                    </div>
                  </div>

                  <div className="p-4 bg-surface-container-low rounded-2xl border border-outline-variant/30">
                    <span className="text-xs font-bold text-on-surface-variant">
                      Avg Daily Steps
                    </span>
                    <div className="text-xl font-black text-primary mt-1">
                      {activeHistoricalPeriod.avgDailySteps.toLocaleString()} steps/day
                    </div>
                  </div>
                </div>
              </div>
            )}
          </div>
        </div>
      )}

      {/* Log Step Modal */}
      {showStepModal && (
        <div className="fixed inset-0 bg-black/50 z-50 flex items-center justify-center p-4 backdrop-blur-xs animate-in fade-in duration-200">
          <div className="bg-surface-container-lowest p-6 rounded-3xl max-w-md w-full border border-outline-variant/30 shadow-2xl space-y-4">
            <div className="flex items-center justify-between pb-2 border-b border-outline-variant/20">
              <h3 className="font-extrabold text-base text-primary flex items-center gap-2">
                <span className="material-symbols-outlined text-secondary">directions_walk</span>
                Log Step Count
              </h3>
              <button
                onClick={() => setShowStepModal(false)}
                className="text-on-surface-variant hover:text-primary font-bold text-lg"
              >
                ✕
              </button>
            </div>

            <form onSubmit={handleStepSubmit} className="space-y-4">
              <div className="grid grid-cols-2 gap-2 p-1 bg-surface-container rounded-2xl border border-outline-variant/20">
                <button
                  type="button"
                  onClick={() => setStepInputMode('add')}
                  className={`py-2 rounded-xl text-xs font-bold transition-all ${
                    stepInputMode === 'add'
                      ? 'bg-secondary text-on-secondary shadow-2xs'
                      : 'text-on-surface-variant hover:text-primary'
                  }`}
                >
                  + Add to Current
                </button>
                <button
                  type="button"
                  onClick={() => setStepInputMode('set')}
                  className={`py-2 rounded-xl text-xs font-bold transition-all ${
                    stepInputMode === 'set'
                      ? 'bg-secondary text-on-secondary shadow-2xs'
                      : 'text-on-surface-variant hover:text-primary'
                  }`}
                >
                  Set Total directly
                </button>
              </div>

              <div>
                <label className="block text-xs font-bold text-on-surface-variant mb-1">
                  Step Count
                </label>
                <input
                  type="number"
                  required
                  placeholder="e.g. 5000"
                  value={stepInputVal}
                  onChange={(e) =>
                    setStepInputVal(e.target.value ? parseInt(e.target.value, 10) : '')
                  }
                  className="w-full bg-surface border border-outline-variant/40 rounded-xl px-3.5 py-2 text-sm font-bold text-primary focus:ring-2 focus:ring-secondary/50 outline-none"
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
                    value={stepInputDate}
                    onChange={(e) => setStepInputDate(e.target.value)}
                    className="w-full bg-surface border border-outline-variant/40 rounded-xl px-3 py-2 text-xs focus:ring-2 focus:ring-secondary/50 outline-none font-medium"
                  />
                </div>

                <div>
                  <label className="block text-xs font-bold text-on-surface-variant mb-1">
                    Custom Distance (KM)
                  </label>
                  <input
                    type="number"
                    step="0.1"
                    placeholder="Auto-calculated if empty"
                    value={stepInputDistance}
                    onChange={(e) =>
                      setStepInputDistance(e.target.value ? parseFloat(e.target.value) : '')
                    }
                    className="w-full bg-surface border border-outline-variant/40 rounded-xl px-3 py-2 text-xs focus:ring-2 focus:ring-secondary/50 outline-none font-medium"
                  />
                </div>
              </div>

              <div className="flex justify-end gap-2 pt-2 border-t border-outline-variant/20">
                <button
                  type="button"
                  onClick={() => setShowStepModal(false)}
                  className="px-4 py-2 rounded-xl border border-outline-variant/40 text-xs font-bold text-on-surface-variant hover:bg-surface-container"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={isSubmitting}
                  className="px-5 py-2 rounded-xl bg-primary text-on-primary text-xs font-bold hover:bg-primary/90 shadow-2xs disabled:opacity-50"
                >
                  {isSubmitting ? 'Saving...' : 'Save Step Entry'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Log Meal Modal */}
      {showMealModal && (
        <div className="fixed inset-0 bg-black/50 z-50 flex items-center justify-center p-4 backdrop-blur-xs animate-in fade-in duration-200">
          <div className="bg-surface-container-lowest p-6 rounded-3xl max-w-md w-full border border-outline-variant/30 shadow-2xl space-y-4">
            <div className="flex items-center justify-between pb-2 border-b border-outline-variant/20">
              <h3 className="font-extrabold text-base text-primary flex items-center gap-2">
                <span className="material-symbols-outlined text-secondary">restaurant</span>
                {editingMeal ? 'Edit Meal' : 'Add Meal Entry'}
              </h3>
              <button
                onClick={() => setShowMealModal(false)}
                className="text-on-surface-variant hover:text-primary font-bold text-lg"
              >
                ✕
              </button>
            </div>

            <form onSubmit={handleMealSubmit} className="space-y-4">
              <div>
                <label className="block text-xs font-bold text-on-surface-variant mb-1">
                  Meal Name / Description
                </label>
                <input
                  type="text"
                  required
                  placeholder="e.g. Oatmeal & Protein Shake, Chicken Salad..."
                  value={mealTitle}
                  onChange={(e) => setMealTitle(e.target.value)}
                  className="w-full bg-surface border border-outline-variant/40 rounded-xl px-3.5 py-2 text-sm focus:ring-2 focus:ring-secondary/50 outline-none font-medium"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-bold text-on-surface-variant mb-1 flex items-center gap-1">
                    <span className="material-symbols-outlined text-xs text-secondary">calendar_today</span>
                    Date
                  </label>
                  <input
                    type="date"
                    required
                    value={mealDate}
                    onChange={(e) => setMealDate(e.target.value)}
                    className="w-full bg-surface border border-outline-variant/40 rounded-xl px-3 py-2 text-xs font-bold text-primary focus:ring-2 focus:ring-secondary/50 outline-none cursor-pointer"
                  />
                </div>

                <div>
                  <label className="block text-xs font-bold text-on-surface-variant mb-1 flex items-center gap-1">
                    <span className="material-symbols-outlined text-xs text-secondary">schedule</span>
                    Time
                  </label>
                  <input
                    type="time"
                    required
                    value={mealTime}
                    onChange={(e) => setMealTime(e.target.value)}
                    className="w-full bg-surface border border-outline-variant/40 rounded-xl px-3 py-2 text-xs font-bold text-primary focus:ring-2 focus:ring-secondary/50 outline-none cursor-pointer"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-bold text-on-surface-variant mb-1">
                  Meal Type
                </label>
                <select
                  value={mealTag}
                  onChange={(e) => setMealTag(e.target.value)}
                  className="w-full bg-surface border border-outline-variant/40 rounded-xl px-3 py-2 text-sm font-bold focus:ring-2 focus:ring-secondary/50 outline-none cursor-pointer"
                >
                  <option value="Breakfast">Breakfast</option>
                  <option value="Lunch">Lunch</option>
                  <option value="Dinner">Dinner</option>
                  <option value="Snack">Snack</option>
                </select>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-bold text-on-surface-variant mb-1">
                    Calories (kcal)
                  </label>
                  <input
                    type="number"
                    required
                    placeholder="e.g. 550"
                    value={mealCalories}
                    onChange={(e) =>
                      setMealCalories(e.target.value ? parseInt(e.target.value, 10) : '')
                    }
                    className="w-full bg-surface border border-outline-variant/40 rounded-xl px-3.5 py-2 text-sm font-bold text-primary focus:ring-2 focus:ring-secondary/50 outline-none"
                  />
                </div>

                <div>
                  <label className="block text-xs font-bold text-on-surface-variant mb-1">
                    Protein (grams)
                  </label>
                  <input
                    type="number"
                    placeholder="e.g. 35"
                    value={mealProtein}
                    onChange={(e) =>
                      setMealProtein(e.target.value ? parseInt(e.target.value, 10) : '')
                    }
                    className="w-full bg-surface border border-outline-variant/40 rounded-xl px-3.5 py-2 text-sm font-bold focus:ring-2 focus:ring-secondary/50 outline-none"
                  />
                </div>
              </div>

              <div className="flex justify-end gap-2 pt-2 border-t border-outline-variant/20">
                <button
                  type="button"
                  onClick={() => setShowMealModal(false)}
                  className="px-4 py-2 rounded-xl border border-outline-variant/40 text-xs font-bold text-on-surface-variant hover:bg-surface-container"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={isSubmitting}
                  className="px-5 py-2 rounded-xl bg-primary text-on-primary text-xs font-bold hover:bg-primary/90 shadow-2xs disabled:opacity-50"
                >
                  {isSubmitting ? 'Saving...' : editingMeal ? 'Save Changes' : 'Add Meal'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
      {/* Edit Daily Goals Modal */}
      {showGoalModal && (
        <div className="fixed inset-0 bg-black/50 z-50 flex items-center justify-center p-4 backdrop-blur-xs animate-in fade-in duration-200">
          <div className="bg-surface-container-lowest p-6 rounded-3xl max-w-md w-full border border-outline-variant/30 shadow-2xl space-y-4">
            <div className="flex items-center justify-between pb-2 border-b border-outline-variant/20">
              <h3 className="font-extrabold text-base text-primary flex items-center gap-2">
                <span className="material-symbols-outlined text-secondary">flag</span>
                Edit Daily Sport Goals
              </h3>
              <button
                onClick={() => setShowGoalModal(false)}
                className="text-on-surface-variant hover:text-primary font-bold text-lg cursor-pointer"
              >
                ✕
              </button>
            </div>

            <form onSubmit={handleGoalSubmit} className="space-y-4">
              <div>
                <label className="block text-xs font-bold text-on-surface-variant mb-1">
                  Daily Calorie Target (kcal)
                </label>
                <input
                  type="number"
                  required
                  placeholder="2200"
                  value={goalCalories}
                  onChange={(e) => setGoalCalories(e.target.value ? parseInt(e.target.value, 10) : '')}
                  className="w-full bg-surface border border-outline-variant/40 rounded-xl px-3.5 py-2 text-sm focus:ring-2 focus:ring-secondary/50 outline-none font-bold text-primary"
                />
              </div>

              <div>
                <label className="block text-xs font-bold text-on-surface-variant mb-1">
                  Daily Step Goal
                </label>
                <input
                  type="number"
                  required
                  placeholder="10000"
                  value={goalSteps}
                  onChange={(e) => setGoalSteps(e.target.value ? parseInt(e.target.value, 10) : '')}
                  className="w-full bg-surface border border-outline-variant/40 rounded-xl px-3.5 py-2 text-sm focus:ring-2 focus:ring-secondary/50 outline-none font-bold text-primary"
                />
              </div>

              <div className="flex justify-end gap-2 pt-2 border-t border-outline-variant/20">
                <button
                  type="button"
                  onClick={() => setShowGoalModal(false)}
                  className="px-4 py-2 rounded-xl border border-outline-variant/40 text-xs font-bold text-on-surface-variant hover:bg-surface-container cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={isSubmitting}
                  className="px-5 py-2 rounded-xl bg-primary text-on-primary text-xs font-bold hover:bg-primary/90 shadow-2xs disabled:opacity-50 cursor-pointer"
                >
                  {isSubmitting ? 'Saving...' : 'Save Goals'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};

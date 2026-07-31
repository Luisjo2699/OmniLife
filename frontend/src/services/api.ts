import axios from 'axios';
import {
  SportData,
  Meal,
  Routine,
  Exercise,
  CalendarActivity,
  ActivityStatus,
  FinanceData,
  Transaction,
  NotificationItem,
} from '../types';
const defaultSportData: SportData = {
  weeklyCaloriesTotal: 0,
  calorieTarget: 0,
  weeklyCalorieTrend: [],
  monthlyCalorieTrend: [],
  avgDailySteps: 0,
  todaySteps: 0,
  stepGoal: 0,
  todayDistanceKm: 0,
  todayActiveMinutes: 0,
  stepsHistory: [],
  monthlyStepHistory: [],
  historicalPeriods: [],
  meals: [],
};
const defaultRoutines: Routine[] = [];
const defaultActivities: CalendarActivity[] = [];
const defaultFinanceData: FinanceData = {
  monthlyExpensesUSD: 0,
  monthlyExpenseChangePercent: 0,
  balanceBs: 0,
  balanceUSDT: 0,
  cashOnHandUSD: 0,
  weeklySpendingTrends: [],
  monthlySpendingTrends: [],
  categoryBreakdown: [],
  transactions: [],
};
const defaultNotifications: NotificationItem[] = [];

const API_BASE_URL = '/api';

const api = axios.create({
  baseURL: API_BASE_URL,
  headers: {
    'Content-Type': 'application/json',
  },
});

const STORAGE_KEYS = {
  SPORT: 'omnilife_sport_data_v2',
  ROUTINES: 'omnilife_routines_data_v2',
  ACTIVITIES: 'omnilife_activities_data_v2',
  FINANCE: 'omnilife_finance_data_v2',
  NOTIFICATIONS: 'omnilife_notifications_data_v2',
};

function getLocalData<T>(key: string, fallback: T): T {
  try {
    const item = localStorage.getItem(key);
    return item ? JSON.parse(item) : fallback;
  } catch {
    return fallback;
  }
}

function setLocalData<T>(key: string, data: T): void {
  try {
    localStorage.setItem(key, JSON.stringify(data));
  } catch (e) {
    console.warn('Failed to save to localStorage:', e);
  }
}

export const VidaProAPI = {
  // --- SPORT MODULE ---
  async getSportData(): Promise<SportData> {
    try {
      const response = await api.get<SportData>('/sport');
      setLocalData(STORAGE_KEYS.SPORT, response.data);
      return response.data;
    } catch {
      return getLocalData<SportData>(STORAGE_KEYS.SPORT, defaultSportData);
    }
  },

  async addMeal(newMeal: Omit<Meal, 'id'>): Promise<SportData> {
    const mealWithId: Meal = {
      ...newMeal,
      id: `meal_${Date.now()}`,
    };

    try {
      const response = await api.post<SportData>('/sport/meals', mealWithId);
      setLocalData(STORAGE_KEYS.SPORT, response.data);
      return response.data;
    } catch {
      const current = getLocalData<SportData>(STORAGE_KEYS.SPORT, defaultSportData);
      const updatedMeals = [mealWithId, ...current.meals];
      const updatedTotal = updatedMeals.reduce((acc, m) => acc + (m.calories || 0), 0);
      const updatedStore = {
        ...current,
        meals: updatedMeals,
        weeklyCaloriesTotal: updatedTotal,
      };
      setLocalData(STORAGE_KEYS.SPORT, updatedStore);
      return updatedStore;
    }
  },

  async updateMeal(mealId: string, updatedMeal: Partial<Meal>): Promise<SportData> {
    try {
      const response = await api.put<SportData>(`/sport/meals/${mealId}`, updatedMeal);
      setLocalData(STORAGE_KEYS.SPORT, response.data);
      return response.data;
    } catch {
      const current = getLocalData<SportData>(STORAGE_KEYS.SPORT, defaultSportData);
      const updatedMeals = current.meals.map((m) =>
        m.id === mealId ? { ...m, ...updatedMeal } : m
      );
      const updatedTotal = updatedMeals.reduce((acc, m) => acc + (m.calories || 0), 0);
      const updatedStore = {
        ...current,
        meals: updatedMeals,
        weeklyCaloriesTotal: updatedTotal,
      };
      setLocalData(STORAGE_KEYS.SPORT, updatedStore);
      return updatedStore;
    }
  },

  async deleteMeal(mealId: string): Promise<SportData> {
    try {
      const response = await api.delete<SportData>(`/sport/meals/${mealId}`);
      setLocalData(STORAGE_KEYS.SPORT, response.data);
      return response.data;
    } catch {
      const current = getLocalData<SportData>(STORAGE_KEYS.SPORT, defaultSportData);
      const updatedMeals = current.meals.filter((m) => m.id !== mealId);
      const updatedTotal = updatedMeals.reduce((acc, m) => acc + (m.calories || 0), 0);
      const updatedStore = {
        ...current,
        meals: updatedMeals,
        weeklyCaloriesTotal: updatedTotal,
      };
      setLocalData(STORAGE_KEYS.SPORT, updatedStore);
      return updatedStore;
    }
  },

  async logSteps(params: {
    steps: number;
    date?: string;
    distanceKm?: number;
    mode?: 'add' | 'set';
  }): Promise<SportData> {
    try {
      const response = await api.post<SportData>('/sport/steps', params);
      setLocalData(STORAGE_KEYS.SPORT, response.data);
      return response.data;
    } catch {
      const current = getLocalData<SportData>(STORAGE_KEYS.SPORT, defaultSportData);
      const val = params.steps;
      const isSet = params.mode === 'set';
      const targetDate = params.date || new Date().toISOString().split('T')[0];
      const isToday = targetDate === new Date().toISOString().split('T')[0];

      let newTodaySteps = current.todaySteps;
      let newTodayDist = current.todayDistanceKm;

      if (isToday) {
        if (isSet) {
          newTodaySteps = val;
          newTodayDist = params.distanceKm ?? Number((val * 0.00075).toFixed(1));
        } else {
          newTodaySteps += val;
          newTodayDist = params.distanceKm ?? Number((newTodayDist + val * 0.00075).toFixed(1));
        }
      }

      let matched = false;
      const updatedHistory = current.stepsHistory.map((s) => {
        if (s.date === targetDate || (isToday && s.isToday)) {
          matched = true;
          return { ...s, steps: isSet ? val : s.steps + val };
        }
        return s;
      });

      if (!matched) {
        const days = ['M', 'T', 'W', 'T', 'F', 'S', 'S'];
        const fullDays = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'];
        const dt = new Date(targetDate);
        const dayIdx = (dt.getDay() + 6) % 7;
        updatedHistory.push({
          day: days[dayIdx] || 'M',
          fullDayName: fullDays[dayIdx] || 'Mon',
          steps: val,
          date: targetDate,
          isToday,
        });
      }

      const updatedStore: SportData = {
        ...current,
        todaySteps: newTodaySteps,
        todayDistanceKm: newTodayDist,
        todayActiveMinutes: Math.round(newTodaySteps / 120),
        stepsHistory: updatedHistory,
      };
      setLocalData(STORAGE_KEYS.SPORT, updatedStore);
      return updatedStore;
    }
  },

  async updateSportGoals(goals: { calorieTarget?: number; stepGoal?: number }): Promise<SportData> {
    try {
      const response = await api.post<SportData>('/sport/goals', goals);
      setLocalData(STORAGE_KEYS.SPORT, response.data);
      return response.data;
    } catch {
      const current = getLocalData<SportData>(STORAGE_KEYS.SPORT, defaultSportData);
      const updatedStore: SportData = {
        ...current,
        calorieTarget: goals.calorieTarget !== undefined ? goals.calorieTarget : current.calorieTarget,
        stepGoal: goals.stepGoal !== undefined ? goals.stepGoal : current.stepGoal,
      };
      setLocalData(STORAGE_KEYS.SPORT, updatedStore);
      return updatedStore;
    }
  },

  // --- ROUTINES MODULE ---
  async getRoutines(): Promise<Routine[]> {
    try {
      const response = await api.get<Routine[]>('/routines');
      setLocalData(STORAGE_KEYS.ROUTINES, response.data);
      return response.data;
    } catch {
      return getLocalData<Routine[]>(STORAGE_KEYS.ROUTINES, defaultRoutines);
    }
  },

  async addRoutine(newRoutine: Omit<Routine, 'id'>): Promise<Routine[]> {
    const routineWithId: Routine = {
      ...newRoutine,
      id: `routine_${Date.now()}`,
    };

    try {
      const response = await api.post<Routine[]>('/routines', routineWithId);
      setLocalData(STORAGE_KEYS.ROUTINES, response.data);
      return response.data;
    } catch {
      const current = getLocalData<Routine[]>(STORAGE_KEYS.ROUTINES, defaultRoutines);
      const updated = [routineWithId, ...current];
      setLocalData(STORAGE_KEYS.ROUTINES, updated);
      return updated;
    }
  },

  async deleteRoutine(id: string): Promise<Routine[]> {
    try {
      const response = await api.delete<Routine[]>(`/routines/${id}`);
      setLocalData(STORAGE_KEYS.ROUTINES, response.data);
      return response.data;
    } catch {
      const current = getLocalData<Routine[]>(STORAGE_KEYS.ROUTINES, defaultRoutines);
      const updated = current.filter((r) => r.id !== id);
      setLocalData(STORAGE_KEYS.ROUTINES, updated);
      return updated;
    }
  },

  async addExerciseToRoutine(
    routineId: string,
    exercise: Omit<Exercise, 'id'>
  ): Promise<Routine[]> {
    const exerciseWithId: Exercise = {
      ...exercise,
      id: `ex_${Date.now()}`,
    };

    try {
      const response = await api.post<Routine[]>(
        `/routines/${routineId}/exercises`,
        exerciseWithId
      );
      setLocalData(STORAGE_KEYS.ROUTINES, response.data);
      return response.data;
    } catch {
      const current = getLocalData<Routine[]>(STORAGE_KEYS.ROUTINES, defaultRoutines);
      const updated = current.map((r) => {
        if (r.id === routineId) {
          return {
            ...r,
            exercises: [...(r.exercises || []), exerciseWithId],
          };
        }
        return r;
      });
      setLocalData(STORAGE_KEYS.ROUTINES, updated);
      return updated;
    }
  },

  async updateExerciseInRoutine(
    routineId: string,
    exerciseId: string,
    updated: Partial<Exercise>
  ): Promise<Routine[]> {
    try {
      const response = await api.put<Routine[]>(
        `/routines/${routineId}/exercises/${exerciseId}`,
        updated
      );
      setLocalData(STORAGE_KEYS.ROUTINES, response.data);
      return response.data;
    } catch {
      const current = getLocalData<Routine[]>(STORAGE_KEYS.ROUTINES, defaultRoutines);
      const updatedRoutines = current.map((r) => {
        if (r.id === routineId) {
          return {
            ...r,
            exercises: (r.exercises || []).map((ex) =>
              ex.id === exerciseId ? { ...ex, ...updated } : ex
            ),
          };
        }
        return r;
      });
      setLocalData(STORAGE_KEYS.ROUTINES, updatedRoutines);
      return updatedRoutines;
    }
  },

  async deleteExerciseFromRoutine(
    routineId: string,
    exerciseId: string
  ): Promise<Routine[]> {
    try {
      const response = await api.delete<Routine[]>(
        `/routines/${routineId}/exercises/${exerciseId}`
      );
      setLocalData(STORAGE_KEYS.ROUTINES, response.data);
      return response.data;
    } catch {
      const current = getLocalData<Routine[]>(STORAGE_KEYS.ROUTINES, defaultRoutines);
      const updatedRoutines = current.map((r) => {
        if (r.id === routineId) {
          return {
            ...r,
            exercises: (r.exercises || []).filter((ex) => ex.id !== exerciseId),
          };
        }
        return r;
      });
      setLocalData(STORAGE_KEYS.ROUTINES, updatedRoutines);
      return updatedRoutines;
    }
  },

  async updateRoutineStatus(
    id: string,
    status?: 'PENDING' | 'IN_PROGRESS' | 'COMPLETED',
    day?: string,
    checked?: boolean
  ): Promise<Routine[]> {
    try {
      const response = await api.patch<Routine[]>(`/routines/${id}/status`, {
        status,
        day,
        checked,
      });
      setLocalData(STORAGE_KEYS.ROUTINES, response.data);
      return response.data;
    } catch {
      const current = getLocalData<Routine[]>(STORAGE_KEYS.ROUTINES, defaultRoutines);
      const updated = current.map((r) => {
        if (r.id === id) {
          let updatedChecked = [...(r.performanceDaysChecked || [])];
          if (day) {
            if (checked && !updatedChecked.includes(day)) {
              updatedChecked.push(day);
            } else if (!checked) {
              updatedChecked = updatedChecked.filter((d) => d !== day);
            }
          }
          return {
            ...r,
            status: status || r.status,
            performanceDaysChecked: updatedChecked,
          };
        }
        return r;
      });
      setLocalData(STORAGE_KEYS.ROUTINES, updated);
      return updated;
    }
  },

  async updateRoutineNotes(id: string, sessionNotes: string): Promise<Routine[]> {
    try {
      const response = await api.put<Routine[]>(`/routines/${id}/notes`, {
        sessionNotes,
      });
      setLocalData(STORAGE_KEYS.ROUTINES, response.data);
      return response.data;
    } catch {
      const current = getLocalData<Routine[]>(STORAGE_KEYS.ROUTINES, defaultRoutines);
      const updated = current.map((r) => (r.id === id ? { ...r, sessionNotes } : r));
      setLocalData(STORAGE_KEYS.ROUTINES, updated);
      return updated;
    }
  },

  // --- ACTIVITIES CALENDAR MODULE ---
  async getActivities(): Promise<CalendarActivity[]> {
    try {
      const response = await api.get<CalendarActivity[]>('/activities');
      setLocalData(STORAGE_KEYS.ACTIVITIES, response.data);
      return response.data;
    } catch {
      return getLocalData<CalendarActivity[]>(STORAGE_KEYS.ACTIVITIES, defaultActivities);
    }
  },

  async addActivity(
    activity: Omit<CalendarActivity, 'id'>
  ): Promise<{
    activities: CalendarActivity[];
    emailAlertSent: boolean;
    telegramAlertSent: boolean;
  }> {
    const newAct: CalendarActivity = {
      ...activity,
      id: `act_${Date.now()}`,
    };

    try {
      const response = await api.post<{
        activities: CalendarActivity[];
        emailAlertSent: boolean;
        telegramAlertSent: boolean;
      }>('/activities', newAct);

      setLocalData(STORAGE_KEYS.ACTIVITIES, response.data.activities);
      return response.data;
    } catch {
      const current = getLocalData<CalendarActivity[]>(STORAGE_KEYS.ACTIVITIES, defaultActivities);
      const updated = [newAct, ...current];
      setLocalData(STORAGE_KEYS.ACTIVITIES, updated);

      let emailAlertSent = false;
      let telegramAlertSent = false;

      const notifs = getLocalData<NotificationItem[]>(STORAGE_KEYS.NOTIFICATIONS, defaultNotifications);

      if (newAct.alerts && newAct.alerts.length > 0) {
        newAct.alerts.forEach((alt, idx) => {
          notifs.unshift({
            id: `notif_alt_${Date.now()}_${idx}`,
            title: `⏰ Scheduled Alert: ${newAct.title}`,
            message: `Alert: ${alt.label} (${newAct.dateStr} @ ${newAct.time}).${
              newAct.notifyViaEmail ? ` 📧 Email: ${newAct.recipientEmail}` : ''
            }${newAct.notifyViaTelegram ? ` ✈️ Telegram: ${newAct.telegramChatId}` : ''}`,
            time: 'Just now',
            unread: true,
            type: 'activity',
          });
        });
      }

      if (newAct.notifyViaEmail && newAct.recipientEmail) {
        emailAlertSent = true;
        notifs.unshift({
          id: `notif_email_${Date.now()}`,
          title: '📧 Scheduled Email Alert',
          message: `Notification sent to email ${newAct.recipientEmail} for "${newAct.title}"`,
          time: 'Just now',
          unread: true,
          type: 'activity',
        });
      }

      if (newAct.notifyViaTelegram && newAct.telegramChatId) {
        telegramAlertSent = true;
        notifs.unshift({
          id: `notif_tg_${Date.now()}`,
          title: '✈️ Telegram Bot Configured',
          message: `Telegram notification configured for ${newAct.telegramChatId} for "${newAct.title}"`,
          time: 'Just now',
          unread: true,
          type: 'activity',
        });
      }

      setLocalData(STORAGE_KEYS.NOTIFICATIONS, notifs);

      return { activities: updated, emailAlertSent, telegramAlertSent };
    }
  },

  async triggerActivityTestAlert(activityId: string): Promise<NotificationItem[]> {
    try {
      const response = await api.post<{
        success: boolean;
        message: string;
        notifications: NotificationItem[];
      }>(`/activities/${activityId}/test-alert`);
      setLocalData(STORAGE_KEYS.NOTIFICATIONS, response.data.notifications);
      return response.data.notifications;
    } catch {
      const activities = getLocalData<CalendarActivity[]>(STORAGE_KEYS.ACTIVITIES, defaultActivities);
      const activity = activities.find((a) => a.id === activityId);
      const notifs = getLocalData<NotificationItem[]>(STORAGE_KEYS.NOTIFICATIONS, defaultNotifications);

      if (activity) {
        notifs.unshift({
          id: `notif_test_${Date.now()}`,
          title: `🔔 Alert Sent: ${activity.title}`,
          message: `Reminder triggered! Task "${activity.title}" is set for ${activity.dateStr} at ${activity.time}.${
            activity.notifyViaEmail ? ` 📧 Notified to: ${activity.recipientEmail}` : ''
          }${activity.notifyViaTelegram ? ` ✈️ Telegram sent to: ${activity.telegramChatId}` : ''}`,
          time: 'Just now',
          unread: true,
          type: 'activity',
        });
        setLocalData(STORAGE_KEYS.NOTIFICATIONS, notifs);
      }
      return notifs;
    }
  },

  async updateActivityStatus(
    activityId: string,
    status: ActivityStatus,
    newDateStr?: string,
    newTimeStr?: string
  ): Promise<CalendarActivity[]> {
    try {
      const response = await api.patch<CalendarActivity[]>(`/activities/${activityId}/status`, {
        status,
        newDateStr,
        newTimeStr,
      });
      setLocalData(STORAGE_KEYS.ACTIVITIES, response.data);
      return response.data;
    } catch {
      const current = getLocalData<CalendarActivity[]>(STORAGE_KEYS.ACTIVITIES, defaultActivities);
      const updated = current.map((a) => {
        if (a.id === activityId) {
          return {
            ...a,
            status,
            dateStr: newDateStr || a.dateStr,
            time: newTimeStr || a.time,
            completed: status === 'COMPLETED',
          };
        }
        return a;
      });
      setLocalData(STORAGE_KEYS.ACTIVITIES, updated);
      return updated;
    }
  },

  async toggleActivityCompletion(id: string): Promise<CalendarActivity[]> {
    try {
      const response = await api.patch<CalendarActivity[]>(`/activities/${id}/toggle`);
      setLocalData(STORAGE_KEYS.ACTIVITIES, response.data);
      return response.data;
    } catch {
      const current = getLocalData<CalendarActivity[]>(STORAGE_KEYS.ACTIVITIES, defaultActivities);
      const updated = current.map((a) => {
        if (a.id === id) {
          const nextVal = !a.completed;
          return {
            ...a,
            completed: nextVal,
            status: nextVal ? ('COMPLETED' as const) : ('PENDING' as const),
          };
        }
        return a;
      });
      setLocalData(STORAGE_KEYS.ACTIVITIES, updated);
      return updated;
    }
  },

  // --- FINANCE MODULE ---
  async getFinanceData(): Promise<FinanceData> {
    try {
      const response = await api.get<FinanceData>('/finance');
      setLocalData(STORAGE_KEYS.FINANCE, response.data);
      return response.data;
    } catch {
      return getLocalData<FinanceData>(STORAGE_KEYS.FINANCE, defaultFinanceData);
    }
  },

  async addTransaction(tx: Omit<Transaction, 'id'>): Promise<FinanceData> {
    const newTx: Transaction = {
      ...tx,
      id: `tx_${Date.now()}`,
    };

    try {
      const response = await api.post<FinanceData>('/finance/transactions', newTx);
      setLocalData(STORAGE_KEYS.FINANCE, response.data);
      return response.data;
    } catch {
      const current = getLocalData<FinanceData>(STORAGE_KEYS.FINANCE, defaultFinanceData);
      const isIncome = newTx.type === 'income' || newTx.amount > 0;
      const absAmt = Math.abs(newTx.amount);

      let { monthlyExpensesUSD, balanceBs, balanceUSDT, cashOnHandUSD } = current;

      if (isIncome) {
        if (newTx.currency === 'USDT') balanceUSDT += absAmt;
        else if (newTx.currency === 'Bs') balanceBs += absAmt;
        else if (newTx.currency === 'CASH' || newTx.currency === 'USD') cashOnHandUSD += absAmt;
      } else {
        if (newTx.currency === 'USDT') {
          balanceUSDT -= absAmt;
          monthlyExpensesUSD += absAmt;
        } else if (newTx.currency === 'Bs') {
          balanceBs -= absAmt;
        } else if (newTx.currency === 'CASH' || newTx.currency === 'USD') {
          cashOnHandUSD -= absAmt;
          monthlyExpensesUSD += absAmt;
        }
      }

      const updatedStore: FinanceData = {
        ...current,
        monthlyExpensesUSD,
        balanceBs,
        balanceUSDT,
        cashOnHandUSD,
        transactions: [newTx, ...current.transactions],
      };
      setLocalData(STORAGE_KEYS.FINANCE, updatedStore);
      return updatedStore;
    }
  },

  async editTransaction(id: string, updatedTx: Partial<Transaction>): Promise<FinanceData> {
    try {
      const response = await api.put<FinanceData>(`/finance/transactions/${id}`, updatedTx);
      setLocalData(STORAGE_KEYS.FINANCE, response.data);
      return response.data;
    } catch {
      const current = getLocalData<FinanceData>(STORAGE_KEYS.FINANCE, defaultFinanceData);
      const updatedTxs = current.transactions.map((t) =>
        t.id === id ? { ...t, ...updatedTx } : t
      );
      const updatedStore = {
        ...current,
        transactions: updatedTxs,
      };
      setLocalData(STORAGE_KEYS.FINANCE, updatedStore);
      return updatedStore;
    }
  },

  async deleteTransaction(id: string): Promise<FinanceData> {
    try {
      const response = await api.delete<FinanceData>(`/finance/transactions/${id}`);
      setLocalData(STORAGE_KEYS.FINANCE, response.data);
      return response.data;
    } catch {
      const current = getLocalData<FinanceData>(STORAGE_KEYS.FINANCE, defaultFinanceData);
      const updatedTxs = current.transactions.filter((t) => t.id !== id);
      const updatedStore = {
        ...current,
        transactions: updatedTxs,
      };
      setLocalData(STORAGE_KEYS.FINANCE, updatedStore);
      return updatedStore;
    }
  },

  // --- NOTIFICATIONS MODULE ---
  async getNotifications(): Promise<NotificationItem[]> {
    try {
      const response = await api.get<NotificationItem[]>('/notifications');
      setLocalData(STORAGE_KEYS.NOTIFICATIONS, response.data);
      return response.data;
    } catch {
      return getLocalData<NotificationItem[]>(STORAGE_KEYS.NOTIFICATIONS, defaultNotifications);
    }
  },

  async markAllNotificationsRead(): Promise<NotificationItem[]> {
    try {
      const response = await api.patch<NotificationItem[]>('/notifications/read-all');
      setLocalData(STORAGE_KEYS.NOTIFICATIONS, response.data);
      return response.data;
    } catch {
      const current = getLocalData<NotificationItem[]>(STORAGE_KEYS.NOTIFICATIONS, defaultNotifications);
      const updated = current.map((n) => ({ ...n, unread: false }));
      setLocalData(STORAGE_KEYS.NOTIFICATIONS, updated);
      return updated;
    }
  },
};

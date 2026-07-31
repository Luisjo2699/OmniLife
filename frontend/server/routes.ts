import { Router, Request, Response } from 'express';
import {
  initialSportData,
  initialRoutines,
  initialActivities,
  initialFinanceData,
  initialNotifications,
} from './mockData';
import {
  SportData,
  Routine,
  CalendarActivity,
  FinanceData,
  Transaction,
  Meal,
  NotificationItem,
} from '../frontend/src/types';

let sportStore: SportData = { ...initialSportData };
let routinesStore: Routine[] = [...initialRoutines];
let activitiesStore: CalendarActivity[] = [...initialActivities];
let financeStore: FinanceData = { ...initialFinanceData };
let notificationsStore: NotificationItem[] = [...initialNotifications];

export const apiRouter = Router();

// --- SPORT ROUTES ---
apiRouter.get('/sport', (_req: Request, res: Response) => {
  res.json(sportStore);
});

apiRouter.post('/sport/meals', (req: Request, res: Response) => {
  const meal: Meal = req.body;
  sportStore.meals = [meal, ...sportStore.meals];
  sportStore.weeklyCaloriesTotal += meal.calories || 0;
  res.json(sportStore);
});

apiRouter.put('/sport/meals/:id', (req: Request, res: Response) => {
  const { id } = req.params;
  const updatedMeal: Meal = req.body;
  sportStore.meals = sportStore.meals.map((m) => (m.id === id ? { ...m, ...updatedMeal } : m));
  sportStore.weeklyCaloriesTotal = sportStore.meals.reduce((acc, m) => acc + (m.calories || 0), 0);
  res.json(sportStore);
});

apiRouter.delete('/sport/meals/:id', (req: Request, res: Response) => {
  const { id } = req.params;
  sportStore.meals = sportStore.meals.filter((m) => m.id !== id);
  sportStore.weeklyCaloriesTotal = sportStore.meals.reduce((acc, m) => acc + (m.calories || 0), 0);
  res.json(sportStore);
});

function getTodayStr(): string {
  const now = new Date();
  const year = now.getFullYear();
  const month = String(now.getMonth() + 1).padStart(2, '0');
  const day = String(now.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}

apiRouter.post('/sport/steps', (req: Request, res: Response) => {
  const { steps, date, date_str, distanceKm, distance_km, mode } = req.body;
  const val = Number(steps) || 0;
  const customDistance = distanceKm !== undefined && distanceKm !== '' ? Number(distanceKm) : (distance_km !== undefined && distance_km !== '' ? Number(distance_km) : null);
  const isSetMode = mode === 'set';

  const todayStr = getTodayStr();
  const targetDate = date || date_str || todayStr;

  let matched = false;
  sportStore.stepsHistory = sportStore.stepsHistory.map((s) => {
    if (s.date === targetDate) {
      matched = true;
      const newSteps = isSetMode ? val : s.steps + val;
      const calcDist = customDistance !== null ? customDistance : Number((newSteps * 0.00075).toFixed(1));
      const calcMins = Math.round(newSteps / 120);
      return {
        ...s,
        steps: newSteps,
        distanceKm: calcDist,
        activeMinutes: calcMins,
        isToday: targetDate === todayStr,
      };
    }
    return {
      ...s,
      isToday: s.date === todayStr,
    };
  });

  if (!matched) {
    const days = ['M', 'T', 'W', 'T', 'F', 'S', 'S'];
    const fullDays = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'];
    const dt = new Date(`${targetDate}T00:00:00`);
    const dayIdx = (dt.getDay() + 6) % 7;
    const calcDist = customDistance !== null ? customDistance : Number((val * 0.00075).toFixed(1));
    const calcMins = Math.round(val / 120);

    sportStore.stepsHistory.push({
      day: days[dayIdx] || 'M',
      fullDayName: fullDays[dayIdx] || 'Mon',
      steps: val,
      distanceKm: calcDist,
      activeMinutes: calcMins,
      date: targetDate,
      isToday: targetDate === todayStr,
    });
  }

  // Sort history descending by date
  sportStore.stepsHistory.sort((a, b) => b.date.localeCompare(a.date));

  // Update today totals
  const todayEntry = sportStore.stepsHistory.find((s) => s.date === todayStr);
  if (todayEntry) {
    sportStore.todaySteps = todayEntry.steps;
    sportStore.todayDistanceKm = todayEntry.distanceKm || Number((todayEntry.steps * 0.00075).toFixed(1));
    sportStore.todayActiveMinutes = todayEntry.activeMinutes || Math.round(todayEntry.steps / 120);
  }

  res.json(sportStore);
});

apiRouter.post('/sport/goals', (req: Request, res: Response) => {
  const { calorieTarget, stepGoal } = req.body;
  if (calorieTarget !== undefined && !isNaN(Number(calorieTarget))) {
    sportStore.calorieTarget = Number(calorieTarget);
  }
  if (stepGoal !== undefined && !isNaN(Number(stepGoal))) {
    sportStore.stepGoal = Number(stepGoal);
  }
  res.json(sportStore);
});

// --- ROUTINES ROUTES ---
apiRouter.get('/routines', (_req: Request, res: Response) => {
  res.json(routinesStore);
});

apiRouter.post('/routines', (req: Request, res: Response) => {
  const newRoutine: Routine = req.body;
  if (!newRoutine.id) {
    newRoutine.id = `routine_${Date.now()}`;
  }
  routinesStore = [newRoutine, ...routinesStore];
  res.json(routinesStore);
});

apiRouter.post('/routines/:id/exercises', (req: Request, res: Response) => {
  const { id } = req.params;
  const newExercise = req.body;
  if (!newExercise.id) {
    newExercise.id = `ex_${Date.now()}`;
  }
  routinesStore = routinesStore.map((r) => {
    if (r.id === id) {
      return {
        ...r,
        exercises: [...(r.exercises || []), newExercise],
      };
    }
    return r;
  });
  res.json(routinesStore);
});

apiRouter.delete('/routines/:id', (req: Request, res: Response) => {
  const { id } = req.params;
  routinesStore = routinesStore.filter((r) => r.id !== id);
  res.json(routinesStore);
});

apiRouter.put('/routines/:id/exercises/:exerciseId', (req: Request, res: Response) => {
  const { id, exerciseId } = req.params;
  const updatedExercise = req.body;
  routinesStore = routinesStore.map((r) => {
    if (r.id === id) {
      return {
        ...r,
        exercises: (r.exercises || []).map((ex) =>
          ex.id === exerciseId ? { ...ex, ...updatedExercise } : ex
        ),
      };
    }
    return r;
  });
  res.json(routinesStore);
});

apiRouter.delete('/routines/:id/exercises/:exerciseId', (req: Request, res: Response) => {
  const { id, exerciseId } = req.params;
  routinesStore = routinesStore.map((r) => {
    if (r.id === id) {
      return {
        ...r,
        exercises: (r.exercises || []).filter((ex) => ex.id !== exerciseId),
      };
    }
    return r;
  });
  res.json(routinesStore);
});

apiRouter.patch('/routines/:id/status', (req: Request, res: Response) => {
  const { id } = req.params;
  const { status, day, checked } = req.body;

  routinesStore = routinesStore.map((r) => {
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
  res.json(routinesStore);
});

apiRouter.put('/routines/:id/notes', (req: Request, res: Response) => {
  const { id } = req.params;
  const { sessionNotes } = req.body;
  routinesStore = routinesStore.map((r) => (r.id === id ? { ...r, sessionNotes } : r));
  res.json(routinesStore);
});

// --- ACTIVITIES ROUTES ---
apiRouter.get('/activities', (_req: Request, res: Response) => {
  res.json(activitiesStore);
});

apiRouter.post('/activities', (req: Request, res: Response) => {
  const newActivity: CalendarActivity = req.body;
  if (!newActivity.id) {
    newActivity.id = `act_${Date.now()}`;
  }
  activitiesStore = [newActivity, ...activitiesStore];

  let emailAlertSent = false;
  let telegramAlertSent = false;

  const newNotifications: NotificationItem[] = [];

  if (newActivity.alerts && newActivity.alerts.length > 0) {
    newActivity.alerts.forEach((alt, idx) => {
      newNotifications.push({
        id: `notif_alt_${Date.now()}_${idx}`,
        title: `⏰ Scheduled Alert: ${newActivity.title}`,
        message: `Alert timing: ${alt.label} (${newActivity.dateStr} @ ${newActivity.time}). ${
          newActivity.notifyViaEmail ? `📧 Email: ${newActivity.recipientEmail} ` : ''
        }${newActivity.notifyViaTelegram ? `✈️ Telegram: ${newActivity.telegramChatId}` : ''}`,
        time: 'Just now',
        unread: true,
        type: 'activity',
      });
    });
  } else {
    newNotifications.push({
      id: `notif_act_${Date.now()}`,
      title: `📅 New Activity: ${newActivity.title}`,
      message: `Scheduled for ${newActivity.dateStr} at ${newActivity.time}.`,
      time: 'Just now',
      unread: true,
      type: 'activity',
    });
  }

  if (newActivity.notifyViaEmail && newActivity.recipientEmail) {
    emailAlertSent = true;
    newNotifications.push({
      id: `notif_email_${Date.now()}`,
      title: '📧 Scheduled Email Alert',
      message: `Notification successfully sent to email ${newActivity.recipientEmail} for "${newActivity.title}".`,
      time: 'Just now',
      unread: true,
      type: 'activity',
    });
  }

  if (newActivity.notifyViaTelegram && newActivity.telegramChatId) {
    telegramAlertSent = true;
    newNotifications.push({
      id: `notif_tg_${Date.now()}`,
      title: '✈️ Telegram Bot Configured',
      message: `Direct Telegram alert queued for ${newActivity.telegramChatId} for "${newActivity.title}".`,
      time: 'Just now',
      unread: true,
      type: 'activity',
    });
  }

  notificationsStore = [...newNotifications, ...notificationsStore];

  res.json({ activities: activitiesStore, emailAlertSent, telegramAlertSent });
});

apiRouter.post('/activities/:id/test-alert', (req: Request, res: Response) => {
  const { id } = req.params;
  const activity = activitiesStore.find((a) => a.id === id);

  if (!activity) {
    return res.status(404).json({ error: 'Activity not found' });
  }

  const alertNotif: NotificationItem = {
    id: `notif_test_${Date.now()}`,
    title: `🔔 Alert Sent: ${activity.title}`,
    message: `Reminder triggered! Task "${activity.title}" is set for ${activity.dateStr} at ${activity.time}.${
      activity.notifyViaEmail ? ` 📧 Notified to: ${activity.recipientEmail}` : ''
    }${activity.notifyViaTelegram ? ` ✈️ Telegram sent to: ${activity.telegramChatId}` : ''}`,
    time: 'Just now',
    unread: true,
    type: 'activity',
  };

  notificationsStore = [alertNotif, ...notificationsStore];

  res.json({
    success: true,
    message: `Test alert sent for "${activity.title}"!`,
    notifications: notificationsStore,
  });
});

apiRouter.patch('/activities/:id/toggle', (req: Request, res: Response) => {
  const { id } = req.params;
  activitiesStore = activitiesStore.map((a) => {
    if (a.id === id) {
      const nextCompleted = !a.completed;
      return {
        ...a,
        completed: nextCompleted,
        status: nextCompleted ? 'COMPLETED' : 'PENDING',
      };
    }
    return a;
  });
  res.json(activitiesStore);
});

apiRouter.patch('/activities/:id/status', (req: Request, res: Response) => {
  const { id } = req.params;
  const { status, newDateStr, newTimeStr } = req.body;
  activitiesStore = activitiesStore.map((a) => {
    if (a.id === id) {
      return {
        ...a,
        status: status || a.status,
        dateStr: newDateStr || a.dateStr,
        time: newTimeStr || a.time,
        completed: status === 'COMPLETED',
      };
    }
    return a;
  });
  res.json(activitiesStore);
});

// --- FINANCE ROUTES ---
apiRouter.get('/finance', (_req: Request, res: Response) => {
  res.json(financeStore);
});

apiRouter.post('/finance/transactions', (req: Request, res: Response) => {
  const tx: Transaction = req.body;
  if (!tx.id) {
    tx.id = `tx_${Date.now()}`;
  }

  financeStore.transactions = [tx, ...financeStore.transactions];

  const isIncome = tx.type === 'income' || tx.amount > 0;
  const absAmt = Math.abs(tx.amount);

  if (isIncome) {
    if (tx.currency === 'USDT') financeStore.balanceUSDT += absAmt;
    else if (tx.currency === 'Bs') financeStore.balanceBs += absAmt;
    else if (tx.currency === 'CASH' || tx.currency === 'USD') financeStore.cashOnHandUSD += absAmt;
  } else {
    if (tx.currency === 'USDT') {
      financeStore.balanceUSDT -= absAmt;
      financeStore.monthlyExpensesUSD += absAmt;
    } else if (tx.currency === 'Bs') {
      financeStore.balanceBs -= absAmt;
    } else if (tx.currency === 'CASH' || tx.currency === 'USD') {
      financeStore.cashOnHandUSD -= absAmt;
      financeStore.monthlyExpensesUSD += absAmt;
    }
  }

  res.json(financeStore);
});

apiRouter.put('/finance/transactions/:id', (req: Request, res: Response) => {
  const { id } = req.params;
  const updatedTx: Transaction = req.body;

  const oldTx = financeStore.transactions.find((t) => t.id === id);
  if (oldTx) {
    const oldIsIncome = oldTx.type === 'income' || oldTx.amount > 0;
    const oldAbs = Math.abs(oldTx.amount);

    if (oldIsIncome) {
      if (oldTx.currency === 'USDT') financeStore.balanceUSDT -= oldAbs;
      else if (oldTx.currency === 'Bs') financeStore.balanceBs -= oldAbs;
      else if (oldTx.currency === 'CASH' || oldTx.currency === 'USD') financeStore.cashOnHandUSD -= oldAbs;
    } else {
      if (oldTx.currency === 'USDT') {
        financeStore.balanceUSDT += oldAbs;
        financeStore.monthlyExpensesUSD = Math.max(0, financeStore.monthlyExpensesUSD - oldAbs);
      } else if (oldTx.currency === 'Bs') {
        financeStore.balanceBs += oldAbs;
      } else if (oldTx.currency === 'CASH' || oldTx.currency === 'USD') {
        financeStore.cashOnHandUSD += oldAbs;
        financeStore.monthlyExpensesUSD = Math.max(0, financeStore.monthlyExpensesUSD - oldAbs);
      }
    }
  }

  financeStore.transactions = financeStore.transactions.map((t) => (t.id === id ? { ...t, ...updatedTx } : t));

  const newIsIncome = updatedTx.type === 'income' || updatedTx.amount > 0;
  const newAbs = Math.abs(updatedTx.amount);

  if (newIsIncome) {
    if (updatedTx.currency === 'USDT') financeStore.balanceUSDT += newAbs;
    else if (updatedTx.currency === 'Bs') financeStore.balanceBs += newAbs;
    else if (updatedTx.currency === 'CASH' || updatedTx.currency === 'USD') financeStore.cashOnHandUSD += newAbs;
  } else {
    if (updatedTx.currency === 'USDT') {
      financeStore.balanceUSDT -= newAbs;
      financeStore.monthlyExpensesUSD += newAbs;
    } else if (updatedTx.currency === 'Bs') {
      financeStore.balanceBs -= newAbs;
    } else if (updatedTx.currency === 'CASH' || updatedTx.currency === 'USD') {
      financeStore.cashOnHandUSD -= newAbs;
      financeStore.monthlyExpensesUSD += newAbs;
    }
  }

  res.json(financeStore);
});

apiRouter.delete('/finance/transactions/:id', (req: Request, res: Response) => {
  const { id } = req.params;
  const tx = financeStore.transactions.find((t) => t.id === id);

  if (tx) {
    const isIncome = tx.type === 'income' || tx.amount > 0;
    const absAmt = Math.abs(tx.amount);

    if (isIncome) {
      if (tx.currency === 'USDT') financeStore.balanceUSDT -= absAmt;
      else if (tx.currency === 'Bs') financeStore.balanceBs -= absAmt;
      else if (tx.currency === 'CASH' || tx.currency === 'USD') financeStore.cashOnHandUSD -= absAmt;
    } else {
      if (tx.currency === 'USDT') {
        financeStore.balanceUSDT += absAmt;
        financeStore.monthlyExpensesUSD = Math.max(0, financeStore.monthlyExpensesUSD - absAmt);
      } else if (tx.currency === 'Bs') {
        financeStore.balanceBs += absAmt;
      } else if (tx.currency === 'CASH' || tx.currency === 'USD') {
        financeStore.cashOnHandUSD += absAmt;
        financeStore.monthlyExpensesUSD = Math.max(0, financeStore.monthlyExpensesUSD - absAmt);
      }
    }

    financeStore.transactions = financeStore.transactions.filter((t) => t.id !== id);
  }

  res.json(financeStore);
});

// --- NOTIFICATIONS ROUTES ---
apiRouter.get('/notifications', (_req: Request, res: Response) => {
  res.json(notificationsStore);
});

apiRouter.patch('/notifications/read-all', (_req: Request, res: Response) => {
  notificationsStore = notificationsStore.map((n) => ({ ...n, unread: false }));
  res.json(notificationsStore);
});

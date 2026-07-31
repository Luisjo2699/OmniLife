import { SportData, Routine, CalendarActivity, FinanceData, NotificationItem } from '../frontend/src/types';

export const initialSportData: SportData = {
  weeklyCaloriesTotal: 0,
  calorieTarget: 2200,
  weeklyCalorieTrend: [],
  monthlyCalorieTrend: [],
  avgDailySteps: 0,
  todaySteps: 0,
  stepGoal: 10000,
  todayDistanceKm: 0,
  todayActiveMinutes: 0,
  stepsHistory: [],
  monthlyStepHistory: [],
  historicalPeriods: [],
  meals: [],
};

export const initialRoutines: Routine[] = [];

export const initialActivities: CalendarActivity[] = [];

export const initialFinanceData: FinanceData = {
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

export const initialNotifications: NotificationItem[] = [];

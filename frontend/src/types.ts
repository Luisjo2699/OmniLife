export type ActivityCategory =
  | 'Studies'
  | 'Work'
  | 'Sport'
  | 'Finance'
  | 'Training'
  | 'Activities';

export type ActivityStatus = 'PENDING' | 'IN_PROGRESS' | 'COMPLETED' | 'POSTPONED';

export interface CustomAlert {
  id: string;
  label: string;
  timeOffsetMinutes: number; // e.g. 0 = at event time, 15 = 15 mins before, 60 = 1 hour before
}

export interface CalendarActivity {
  id: string;
  title: string;
  time: string;
  description?: string;
  category: ActivityCategory;
  dateStr: string; // YYYY-MM-DD
  status: ActivityStatus;
  notifyViaEmail?: boolean;
  recipientEmail?: string;
  notifyViaTelegram?: boolean;
  telegramChatId?: string;
  alerts?: CustomAlert[];
  completed?: boolean;
}

export interface Exercise {
  id: string;
  name: string;
  target: string;
  restTime: string;
  icon: string;
  completed: boolean;
  status?: 'COMPLETED' | 'UNABLE' | 'PENDING';
}

export interface Routine {
  id: string;
  title: string;
  categoryTag: string;
  description: string;
  status: 'PENDING' | 'IN_PROGRESS' | 'COMPLETED';
  exercises: Exercise[];
  assignedDays: string[]; // e.g. ['Mon', 'Thu']
  performanceDaysChecked?: string[]; // Days checked off for routine completion
  sessionNotes?: string;
}

export interface Meal {
  id: string;
  title: string;
  time: string;
  tag: string;
  calories: number;
  protein: number;
  imageUrl?: string;
  date?: string;
}

export interface StepHistoryItem {
  day: string;
  fullDayName: string;
  steps: number;
  date: string;
  distanceKm?: number;
  activeMinutes?: number;
  isToday?: boolean;
}

export interface CalorieTrendItem {
  day: string;
  calories: number;
  date: string;
}

export interface MonthlyCalorieItem {
  week: string;
  calories: number;
  label: string;
}

export interface MonthlyStepItem {
  label: string;
  avgSteps: number;
}

export interface HistoricalPeriodData {
  periodLabel: string;
  weeklyCaloriesTotal: number;
  weeklyCalorieTrend: CalorieTrendItem[];
  avgDailySteps: number;
  stepsHistory: StepHistoryItem[];
}

export interface SportData {
  weeklyCaloriesTotal: number;
  calorieTarget: number;
  weeklyCalorieTrend: CalorieTrendItem[];
  monthlyCalorieTrend: MonthlyCalorieItem[];
  avgDailySteps: number;
  todaySteps: number;
  stepGoal: number;
  todayDistanceKm: number;
  todayActiveMinutes: number;
  stepsHistory: StepHistoryItem[];
  monthlyStepHistory: MonthlyStepItem[];
  historicalPeriods: HistoricalPeriodData[];
  meals: Meal[];
}

export type CurrencyType = 'USDT' | 'Bs' | 'CASH' | 'USD';
export type CategoryType = 'Food' | 'Shopping' | 'Services' | 'Transport' | 'Housing' | 'Salary' | 'Debt collection' | 'Others';

export interface CategoryBreakdownItem {
  category: CategoryType;
  percentage: number;
  color: string;
  amount: number;
}

export interface SpendingTrendItem {
  label: string;
  amount: number;
}

export interface Transaction {
  id: string;
  category: CategoryType;
  icon: string;
  merchant: string;
  date: string;
  currency: CurrencyType;
  amount: number; // Negative for expense, positive for income
  type?: 'expense' | 'income';
}

export interface FinanceData {
  monthlyExpensesUSD: number;
  monthlyExpenseChangePercent: number;
  balanceBs: number;
  balanceUSDT: number;
  cashOnHandUSD: number;
  weeklySpendingTrends: SpendingTrendItem[];
  monthlySpendingTrends: SpendingTrendItem[];
  categoryBreakdown: CategoryBreakdownItem[];
  transactions: Transaction[];
}

export interface NotificationItem {
  id: string;
  title: string;
  message: string;
  time: string;
  unread: boolean;
  type: 'activity' | 'training' | 'finance' | 'sport';
}

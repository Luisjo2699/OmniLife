import React, { useState, useEffect } from 'react';
import { Header } from './components/Header';
import { Navigation, DesktopSidebar } from './components/Navigation';
import { SportModule } from './components/SportModule';
import { TrainingRoutines } from './components/TrainingRoutines';
import { ActivitiesCalendar } from './components/ActivitiesCalendar';
import { FinanceDashboard } from './components/FinanceDashboard';
import { VidaProAPI } from './services/api';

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
} from './types';

export function App() {
  const [activeTab, setActiveTab] = useState('activities');

  const [sportData, setSportData] = useState<SportData | null>(null);
  const [routines, setRoutines] = useState<Routine[]>([]);
  const [activities, setActivities] = useState<CalendarActivity[]>([]);
  const [financeData, setFinanceData] = useState<FinanceData | null>(null);
  const [notifications, setNotifications] = useState<NotificationItem[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    async function loadAllData() {
      setLoading(true);
      try {
        const [sportRes, routinesRes, activitiesRes, financeRes, notifsRes] =
          await Promise.all([
            VidaProAPI.getSportData(),
            VidaProAPI.getRoutines(),
            VidaProAPI.getActivities(),
            VidaProAPI.getFinanceData(),
            VidaProAPI.getNotifications(),
          ]);

        setSportData(sportRes);
        setRoutines(routinesRes);
        setActivities(activitiesRes);
        setFinanceData(financeRes);
        setNotifications(notifsRes);
      } catch (err) {
        console.error('Failed to load initial data:', err);
      } finally {
        setLoading(false);
      }
    }

    loadAllData();
  }, []);

  // --- Handlers for Sport ---
  const handleAddMeal = async (newMeal: Omit<Meal, 'id'>) => {
    const updated = await VidaProAPI.addMeal(newMeal);
    setSportData(updated);
  };

  const handleUpdateMeal = async (id: string, updatedMeal: Partial<Meal>) => {
    const updated = await VidaProAPI.updateMeal(id, updatedMeal);
    setSportData(updated);
  };

  const handleDeleteMeal = async (id: string) => {
    const updated = await VidaProAPI.deleteMeal(id);
    setSportData(updated);
  };

  const handleLogSteps = async (params: {
    steps: number;
    date?: string;
    distanceKm?: number;
    mode?: 'add' | 'set';
  }) => {
    const updated = await VidaProAPI.logSteps(params);
    setSportData(updated);
  };

  const handleUpdateGoals = async (goals: { calorieTarget?: number; stepGoal?: number }) => {
    const updated = await VidaProAPI.updateSportGoals(goals);
    setSportData(updated);
  };

  // --- Handlers for Routines ---
  const handleAddRoutine = async (newRoutine: Omit<Routine, 'id'>) => {
    const updated = await VidaProAPI.addRoutine(newRoutine);
    setRoutines(updated);
  };

  const handleDeleteRoutine = async (id: string) => {
    const updated = await VidaProAPI.deleteRoutine(id);
    setRoutines(updated);
  };

  const handleAddExercise = async (
    routineId: string,
    exercise: Omit<Exercise, 'id'>
  ) => {
    const updated = await VidaProAPI.addExerciseToRoutine(routineId, exercise);
    setRoutines(updated);
  };

  const handleUpdateExercise = async (
    routineId: string,
    exerciseId: string,
    updatedEx: Partial<Exercise>
  ) => {
    const updated = await VidaProAPI.updateExerciseInRoutine(
      routineId,
      exerciseId,
      updatedEx
    );
    setRoutines(updated);
  };

  const handleDeleteExercise = async (routineId: string, exerciseId: string) => {
    const updated = await VidaProAPI.deleteExerciseFromRoutine(routineId, exerciseId);
    setRoutines(updated);
  };

  const handleUpdateRoutineStatus = async (
    id: string,
    status?: 'PENDING' | 'IN_PROGRESS' | 'COMPLETED',
    day?: string,
    checked?: boolean
  ) => {
    const updated = await VidaProAPI.updateRoutineStatus(id, status, day, checked);
    setRoutines(updated);
  };

  const handleUpdateRoutineNotes = async (id: string, notes: string) => {
    const updated = await VidaProAPI.updateRoutineNotes(id, notes);
    setRoutines(updated);
  };

  // --- Handlers for Activities ---
  const handleAddActivity = async (newAct: Omit<CalendarActivity, 'id'>) => {
    const res = await VidaProAPI.addActivity(newAct);
    setActivities(res.activities);
    const updatedNotifs = await VidaProAPI.getNotifications();
    setNotifications(updatedNotifs);
    return {
      emailAlertSent: res.emailAlertSent,
      telegramAlertSent: res.telegramAlertSent,
    };
  };

  const handleUpdateActivityStatus = async (
    id: string,
    status: ActivityStatus,
    newDateStr?: string,
    newTimeStr?: string
  ) => {
    const updated = await VidaProAPI.updateActivityStatus(
      id,
      status,
      newDateStr,
      newTimeStr
    );
    setActivities(updated);
  };

  const handleToggleActivity = async (id: string) => {
    const updated = await VidaProAPI.toggleActivityCompletion(id);
    setActivities(updated);
  };

  const handleTriggerTestAlert = async (id: string) => {
    const updatedNotifs = await VidaProAPI.triggerActivityTestAlert(id);
    setNotifications(updatedNotifs);
  };

  // --- Handlers for Finance ---
  const handleAddTransaction = async (tx: Omit<Transaction, 'id'>) => {
    const updated = await VidaProAPI.addTransaction(tx);
    setFinanceData(updated);
  };

  const handleEditTransaction = async (
    id: string,
    updatedTx: Partial<Transaction>
  ) => {
    const updated = await VidaProAPI.editTransaction(id, updatedTx);
    setFinanceData(updated);
  };

  const handleDeleteTransaction = async (id: string) => {
    const updated = await VidaProAPI.deleteTransaction(id);
    setFinanceData(updated);
  };

  // --- Handlers for Notifications ---
  const handleMarkNotificationsRead = async () => {
    const updated = await VidaProAPI.markAllNotificationsRead();
    setNotifications(updated);
  };

  return (
    <div className="min-h-screen bg-surface dark:bg-background text-on-surface dark:text-on-background flex flex-col font-sans antialiased">
      <Header
        notifications={notifications}
        onMarkNotificationsRead={handleMarkNotificationsRead}
        activeTab={activeTab}
      />

      <div className="flex flex-1 w-full">
        <DesktopSidebar activeTab={activeTab} onTabChange={setActiveTab} />

        <main className="flex-1 p-4 md:p-8 overflow-y-auto w-full">
          {loading ? (
            <div className="min-h-[60vh] flex flex-col items-center justify-center space-y-3">
              <div className="w-10 h-10 border-4 border-secondary border-t-transparent rounded-full animate-spin"></div>
              <p className="text-sm font-bold text-primary">Loading OmniLife App...</p>
            </div>
          ) : (
            <>
              {activeTab === 'sport' && sportData && (
                <SportModule
                  data={sportData}
                  onAddMeal={handleAddMeal}
                  onUpdateMeal={handleUpdateMeal}
                  onDeleteMeal={handleDeleteMeal}
                  onLogSteps={handleLogSteps}
                  onUpdateGoals={handleUpdateGoals}
                />
              )}

              {activeTab === 'training' && (
                <TrainingRoutines
                  routines={routines}
                  onAddRoutine={handleAddRoutine}
                  onDeleteRoutine={handleDeleteRoutine}
                  onAddExercise={handleAddExercise}
                  onUpdateExercise={handleUpdateExercise}
                  onDeleteExercise={handleDeleteExercise}
                  onUpdateRoutineStatus={handleUpdateRoutineStatus}
                  onUpdateRoutineNotes={handleUpdateRoutineNotes}
                />
              )}

              {activeTab === 'activities' && (
                <ActivitiesCalendar
                  activities={activities}
                  onAddActivity={handleAddActivity}
                  onUpdateActivityStatus={handleUpdateActivityStatus}
                  onToggleActivity={handleToggleActivity}
                  onTriggerTestAlert={handleTriggerTestAlert}
                />
              )}

              {activeTab === 'finance' && financeData && (
                <FinanceDashboard
                  data={financeData}
                  onAddTransaction={handleAddTransaction}
                  onEditTransaction={handleEditTransaction}
                  onDeleteTransaction={handleDeleteTransaction}
                />
              )}
            </>
          )}
        </main>
      </div>

      <Navigation activeTab={activeTab} onTabChange={setActiveTab} />
    </div>
  );
}

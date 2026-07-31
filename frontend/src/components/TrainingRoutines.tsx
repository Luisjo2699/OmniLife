import React, { useState } from 'react';
import { Routine, Exercise } from '../types';

interface TrainingRoutinesProps {
  routines: Routine[];
  onAddRoutine: (routine: Omit<Routine, 'id'>) => Promise<void>;
  onDeleteRoutine: (id: string) => Promise<void>;
  onAddExercise: (routineId: string, exercise: Omit<Exercise, 'id'>) => Promise<void>;
  onUpdateExercise: (
    routineId: string,
    exerciseId: string,
    updated: Partial<Exercise>
  ) => Promise<void>;
  onDeleteExercise: (routineId: string, exerciseId: string) => Promise<void>;
  onUpdateRoutineStatus: (
    id: string,
    status?: 'PENDING' | 'IN_PROGRESS' | 'COMPLETED',
    day?: string,
    checked?: boolean
  ) => Promise<void>;
  onUpdateRoutineNotes: (id: string, sessionNotes: string) => Promise<void>;
}

export const TrainingRoutines: React.FC<TrainingRoutinesProps> = ({
  routines,
  onAddRoutine,
  onDeleteRoutine,
  onAddExercise,
  onUpdateExercise,
  onDeleteExercise,
  onUpdateRoutineStatus,
  onUpdateRoutineNotes,
}) => {
  const [selectedRoutineId, setSelectedRoutineId] = useState<string | null>(
    routines.length > 0 ? routines[0].id : null
  );

  // New Routine Modal State
  const [showAddRoutineModal, setShowAddRoutineModal] = useState(false);
  const [newRoutineTitle, setNewRoutineTitle] = useState('');
  const [newRoutineTag, setNewRoutineTag] = useState('Upper Body');
  const [newRoutineDesc, setNewRoutineDesc] = useState('');
  const [newRoutineDays, setNewRoutineDays] = useState<string[]>(['Mon', 'Wed', 'Fri']);

  // New Exercise Modal State
  const [showAddExerciseModal, setShowAddExerciseModal] = useState(false);
  const [exName, setExName] = useState('');
  const [exTarget, setExTarget] = useState('4 sets x 10 reps');
  const [exRestTime, setExRestTime] = useState('90s rest');

  // Edit Exercise Modal State
  const [editingExercise, setEditingExercise] = useState<{ exercise: Exercise; routineId: string } | null>(null);
  const [editExName, setEditExName] = useState('');
  const [editExTarget, setEditExTarget] = useState('');
  const [editExRestTime, setEditExRestTime] = useState('');

  const [isSubmitting, setIsSubmitting] = useState(false);

  // Active Selected Routine
  const activeRoutine =
    routines.find((r) => r.id === selectedRoutineId) || (routines.length > 0 ? routines[0] : null);

  const daysOfWeek = [
    { day: 'Mon', full: 'Monday' },
    { day: 'Tue', full: 'Tuesday' },
    { day: 'Wed', full: 'Wednesday' },
    { day: 'Thu', full: 'Thursday' },
    { day: 'Fri', full: 'Friday' },
    { day: 'Sat', full: 'Saturday' },
    { day: 'Sun', full: 'Sunday' },
  ];

  const handleDayToggle = (day: string) => {
    if (newRoutineDays.includes(day)) {
      setNewRoutineDays(newRoutineDays.filter((d) => d !== day));
    } else {
      setNewRoutineDays([...newRoutineDays, day]);
    }
  };

  const handleCreateRoutineSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newRoutineTitle) return;

    setIsSubmitting(true);
    await onAddRoutine({
      title: newRoutineTitle,
      categoryTag: newRoutineTag,
      description: newRoutineDesc,
      status: 'PENDING',
      exercises: [],
      assignedDays: newRoutineDays,
      performanceDaysChecked: [],
      sessionNotes: '',
    });

    setIsSubmitting(false);
    setShowAddRoutineModal(false);
    setNewRoutineTitle('');
    setNewRoutineDesc('');
  };

  const handleAddExerciseSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!activeRoutine || !exName) return;

    setIsSubmitting(true);
    await onAddExercise(activeRoutine.id, {
      name: exName,
      target: exTarget,
      restTime: exRestTime,
      icon: 'fitness_center',
      completed: false,
      status: 'PENDING',
    });

    setIsSubmitting(false);
    setShowAddExerciseModal(false);
    setExName('');
  };

  const handleOpenEditExercise = (routineId: string, exercise: Exercise) => {
    setEditingExercise({ exercise, routineId });
    setEditExName(exercise.name);
    setEditExTarget(exercise.target);
    setEditExRestTime(exercise.restTime);
  };

  const handleEditExerciseSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingExercise || !editExName) return;

    setIsSubmitting(true);
    await onUpdateExercise(editingExercise.routineId, editingExercise.exercise.id, {
      name: editExName,
      target: editExTarget,
      restTime: editExRestTime,
    });

    setIsSubmitting(false);
    setEditingExercise(null);
  };

  const handleToggleDayCheck = async (day: string, currentChecked: boolean) => {
    if (!activeRoutine) return;
    await onUpdateRoutineStatus(activeRoutine.id, undefined, day, !currentChecked);
  };

  const handleSetExerciseStatus = async (exercise: Exercise, status: 'COMPLETED' | 'UNABLE' | 'PENDING') => {
    if (!activeRoutine) return;
    const isCompleted = status === 'COMPLETED';
    await onUpdateExercise(activeRoutine.id, exercise.id, {
      completed: isCompleted,
      status: status,
    });
  };

  return (
    <div className="space-y-6 pb-24 max-w-7xl mx-auto">
      {/* Top Header Banner */}
      <div className="bg-surface-container-low p-5 md:p-6 rounded-3xl border border-outline-variant/30 flex flex-col md:flex-row justify-between items-start md:items-center gap-4 shadow-2xs">
        <div>
          <div className="flex items-center gap-2 mb-1">
            <span className="material-symbols-outlined text-secondary text-2xl">
              fitness_center
            </span>
            <h2 className="text-xl font-black text-primary tracking-tight">
              Training Routines & Workout Tracker
            </h2>
          </div>
          <p className="text-xs md:text-sm text-on-surface-variant font-medium">
            Plan strength, hypertrophic & cardio sessions, edit/delete exercises, track status (completed/unable).
          </p>
        </div>

        <button
          onClick={() => setShowAddRoutineModal(true)}
          className="px-5 py-3 rounded-2xl bg-primary text-on-primary font-bold text-sm hover:bg-primary/90 transition-all shadow-xs flex items-center gap-2 shrink-0 cursor-pointer"
        >
          <span className="material-symbols-outlined text-lg">add_circle</span>
          + New Routine
        </button>
      </div>

      {/* Main Grid: Routines Sidebar List & Active Workout Plan View */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* Left Col: Routines List (4 cols) */}
        <div className="lg:col-span-4 bg-surface-container-lowest p-5 rounded-3xl border border-outline-variant/20 shadow-xs space-y-4">
          <div className="flex items-center justify-between pb-2 border-b border-outline-variant/20">
            <h3 className="font-extrabold text-sm text-primary flex items-center gap-2">
              <span className="material-symbols-outlined text-secondary">format_list_bulleted</span>
              Your Routines
            </h3>
            <span className="text-xs font-bold bg-secondary/10 text-secondary px-2 py-0.5 rounded-full">
              {routines.length} total
            </span>
          </div>

          {routines.length === 0 ? (
            <div className="p-6 text-center bg-surface-container-low rounded-2xl border border-dashed border-outline-variant/40 space-y-2">
              <span className="material-symbols-outlined text-3xl text-on-surface-variant/40">
                fitness_center
              </span>
              <p className="text-sm font-bold text-primary">No routines created yet.</p>
              <p className="text-xs text-on-surface-variant">
                Click "+ New Routine" above to build your first workout plan.
              </p>
            </div>
          ) : (
            <div className="space-y-2.5">
              {routines.map((routine) => {
                const isSelected = activeRoutine?.id === routine.id;
                const completedExCount = (routine.exercises || []).filter((e) => e.completed || e.status === 'COMPLETED').length;
                const totalExCount = (routine.exercises || []).length;

                return (
                  <div
                    key={routine.id}
                    onClick={() => setSelectedRoutineId(routine.id)}
                    className={`p-4 rounded-2xl border transition-all cursor-pointer space-y-2 ${
                      isSelected
                        ? 'bg-secondary-container/30 border-secondary shadow-2xs'
                        : 'bg-surface-container-low border-outline-variant/30 hover:border-secondary/60'
                    }`}
                  >
                    <div className="flex justify-between items-start">
                      <h4 className="font-extrabold text-sm text-primary">{routine.title}</h4>
                      <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-surface text-secondary border border-outline-variant/30">
                        {routine.categoryTag}
                      </span>
                    </div>

                    <p className="text-xs text-on-surface-variant line-clamp-1">
                      {routine.description || 'No description provided'}
                    </p>

                    <div className="flex justify-between items-center text-[11px] font-semibold text-on-surface-variant pt-1 border-t border-outline-variant/10">
                      <span>
                        {totalExCount === 0
                          ? '0 exercises'
                          : `${completedExCount}/${totalExCount} completed`}
                      </span>
                      <button
                        onClick={(e) => {
                          e.stopPropagation();
                          onDeleteRoutine(routine.id);
                        }}
                        className="text-rose-600 hover:text-rose-800 p-0.5 cursor-pointer"
                        title="Delete routine"
                      >
                        <span className="material-symbols-outlined text-sm">delete</span>
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>

        {/* Right Col: Active Routine Detail & Exercise List (8 cols) */}
        <div className="lg:col-span-8 space-y-6">
          {!activeRoutine ? (
            <div className="bg-surface-container-lowest p-10 rounded-3xl border border-outline-variant/20 shadow-xs text-center space-y-3">
              <span className="material-symbols-outlined text-4xl text-on-surface-variant/40">
                sports_gymnastics
              </span>
              <h3 className="text-base font-bold text-primary">No routine selected</h3>
              <p className="text-xs text-on-surface-variant">
                Select a routine from the left panel or create a new routine to start logging exercises.
              </p>
            </div>
          ) : (
            <>
              {/* Active Routine Header & Days Checklist */}
              <div className="bg-surface-container-lowest p-5 md:p-6 rounded-3xl border border-outline-variant/20 shadow-xs space-y-4">
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-3 border-b border-outline-variant/20">
                  <div>
                    <div className="flex items-center gap-2">
                      <span className="text-xs font-bold bg-secondary/15 text-secondary px-2.5 py-0.5 rounded-full border border-secondary/20">
                        {activeRoutine.categoryTag}
                      </span>
                      <h3 className="text-lg font-black text-primary">{activeRoutine.title}</h3>
                    </div>
                    {activeRoutine.description && (
                      <p className="text-xs text-on-surface-variant mt-1">
                        {activeRoutine.description}
                      </p>
                    )}
                  </div>

                  <button
                    onClick={() => setShowAddExerciseModal(true)}
                    className="px-4 py-2 rounded-xl bg-secondary text-on-secondary font-bold text-xs hover:bg-secondary/90 transition-all shadow-2xs flex items-center gap-1.5 self-start sm:self-auto cursor-pointer"
                  >
                    <span className="material-symbols-outlined text-sm">add</span>
                    + Add Exercise
                  </button>
                </div>

                {/* Days Assigned & Performance Checkboxes */}
                <div>
                  <label className="block text-xs font-extrabold uppercase tracking-wider text-on-surface-variant mb-2">
                    Weekly Performance Tracker (Check when completed)
                  </label>
                  <div className="grid grid-cols-7 gap-1.5 text-center">
                    {daysOfWeek.map((d) => {
                      const isAssigned = (activeRoutine.assignedDays || []).includes(d.day);
                      const isChecked = (activeRoutine.performanceDaysChecked || []).includes(d.day);

                      return (
                        <button
                          key={d.day}
                          onClick={() => handleToggleDayCheck(d.day, isChecked)}
                          className={`p-2 rounded-2xl border transition-all flex flex-col items-center justify-center gap-1 cursor-pointer ${
                            isChecked
                              ? 'bg-cyan-500 text-white border-cyan-500 shadow-2xs'
                              : isAssigned
                              ? 'bg-surface-container-low border-secondary/40 text-primary hover:border-secondary'
                              : 'bg-surface/50 border-outline-variant/20 text-on-surface-variant/50 hover:bg-surface-container'
                          }`}
                        >
                          <span className="text-xs font-extrabold">{d.day}</span>
                          <span className="material-symbols-outlined text-sm">
                            {isChecked ? 'check_circle' : isAssigned ? 'schedule' : 'circle'}
                          </span>
                        </button>
                      );
                    })}
                  </div>
                </div>
              </div>

              {/* Exercise List */}
              <div className="bg-surface-container-lowest p-5 md:p-6 rounded-3xl border border-outline-variant/20 shadow-xs space-y-4">
                <div className="flex items-center justify-between pb-2 border-b border-outline-variant/20">
                  <h4 className="font-extrabold text-sm text-primary flex items-center gap-2">
                    <span className="material-symbols-outlined text-secondary">exercise</span>
                    Exercises in this Workout ({ (activeRoutine.exercises || []).length })
                  </h4>
                </div>

                {(activeRoutine.exercises || []).length === 0 ? (
                  <div className="p-6 text-center bg-surface-container-low rounded-2xl border border-dashed border-outline-variant/40 space-y-2">
                    <span className="material-symbols-outlined text-3xl text-on-surface-variant/40">
                      fitness_center
                    </span>
                    <p className="text-sm font-bold text-primary">No exercises in this routine.</p>
                    <p className="text-xs text-on-surface-variant">
                      Click "+ Add Exercise" above to insert sets, reps, and targets.
                    </p>
                  </div>
                ) : (
                  <div className="space-y-3">
                    {(activeRoutine.exercises || []).map((ex) => {
                      const exStatus = ex.status || (ex.completed ? 'COMPLETED' : 'PENDING');
                      const isCompleted = exStatus === 'COMPLETED';
                      const isUnable = exStatus === 'UNABLE';

                      return (
                        <div
                          key={ex.id}
                          className={`p-4 rounded-2xl border transition-all flex flex-col sm:flex-row sm:items-center justify-between gap-3 ${
                            isCompleted
                              ? 'bg-emerald-50/70 border-emerald-300'
                              : isUnable
                              ? 'bg-rose-50/70 border-rose-300'
                              : 'bg-surface-container-low border-outline-variant/30 hover:border-secondary'
                          }`}
                        >
                          <div className="flex items-start sm:items-center gap-3">
                            {/* Checkbox Controls for Completed / Unable / Pending */}
                            <div className="flex items-center gap-1">
                              <button
                                onClick={() => handleSetExerciseStatus(ex, isCompleted ? 'PENDING' : 'COMPLETED')}
                                className={`w-7 h-7 rounded-lg border-2 flex items-center justify-center transition-all cursor-pointer ${
                                  isCompleted
                                    ? 'bg-emerald-600 border-emerald-700 text-white shadow-xs'
                                    : 'border-slate-600 hover:border-emerald-600 hover:bg-emerald-50 bg-white text-slate-700 shadow-2xs'
                                }`}
                                title="Mark as Completed"
                              >
                                <span className="material-symbols-outlined text-sm font-extrabold">check</span>
                              </button>

                              <button
                                onClick={() => handleSetExerciseStatus(ex, isUnable ? 'PENDING' : 'UNABLE')}
                                className={`w-7 h-7 rounded-lg border-2 flex items-center justify-center transition-all cursor-pointer ${
                                  isUnable
                                    ? 'bg-rose-600 border-rose-700 text-white shadow-xs'
                                    : 'border-slate-600 hover:border-rose-600 hover:bg-rose-50 bg-white text-slate-700 shadow-2xs'
                                }`}
                                title="Mark as Unable to perform"
                              >
                                <span className="material-symbols-outlined text-sm font-extrabold">close</span>
                              </button>
                            </div>

                            <div>
                              <h5
                                className={`text-sm font-extrabold text-primary ${
                                  isCompleted ? 'line-through text-emerald-900/70' : isUnable ? 'text-rose-900' : ''
                                }`}
                              >
                                {ex.name}
                              </h5>
                              <p className="text-xs text-on-surface-variant flex items-center gap-2 mt-0.5">
                                <span className="font-bold text-secondary">{ex.target}</span>
                                <span>•</span>
                                <span>⏱️ {ex.restTime}</span>
                              </p>
                            </div>
                          </div>

                          <div className="flex items-center justify-between sm:justify-end gap-3 pt-2 sm:pt-0 border-t sm:border-t-0 border-outline-variant/10">
                            {/* Status Badge */}
                            <span
                              className={`text-xs font-bold px-2.5 py-1 rounded-full ${
                                isCompleted
                                  ? 'bg-emerald-100 text-emerald-800'
                                  : isUnable
                                  ? 'bg-rose-100 text-rose-800'
                                  : 'bg-surface text-on-surface-variant'
                              }`}
                            >
                              {isCompleted ? '✓ Completed' : isUnable ? '✕ Unable to do' : 'Pending'}
                            </span>

                            {/* Edit & Delete Exercise Action Buttons */}
                            <div className="flex items-center gap-1">
                              <button
                                onClick={() => handleOpenEditExercise(activeRoutine.id, ex)}
                                className="p-1.5 text-on-surface-variant hover:text-primary hover:bg-surface-container rounded-lg transition-colors cursor-pointer"
                                title="Edit Exercise"
                              >
                                <span className="material-symbols-outlined text-sm">edit</span>
                              </button>
                              <button
                                onClick={() => onDeleteExercise(activeRoutine.id, ex.id)}
                                className="p-1.5 text-rose-600 hover:bg-rose-50 rounded-lg transition-colors cursor-pointer"
                                title="Delete Exercise from Routine"
                              >
                                <span className="material-symbols-outlined text-sm">delete</span>
                              </button>
                            </div>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                )}
              </div>

              {/* Session Notes Textarea */}
              <div className="bg-surface-container-lowest p-5 md:p-6 rounded-3xl border border-outline-variant/20 shadow-xs space-y-3">
                <label className="block text-xs font-extrabold uppercase tracking-wider text-primary flex items-center gap-1.5">
                  <span className="material-symbols-outlined text-secondary text-base">edit_note</span>
                  Workout Session Notes & Progress Logs
                </label>
                <textarea
                  rows={3}
                  placeholder="Record weight increases, PRs, or form observations..."
                  value={activeRoutine.sessionNotes || ''}
                  onChange={(e) => onUpdateRoutineNotes(activeRoutine.id, e.target.value)}
                  className="w-full bg-surface border border-outline-variant/40 rounded-2xl p-3.5 text-xs focus:ring-2 focus:ring-secondary/50 outline-none leading-relaxed"
                ></textarea>
              </div>
            </>
          )}
        </div>
      </div>

      {/* Add Routine Modal */}
      {showAddRoutineModal && (
        <div className="fixed inset-0 bg-black/50 z-50 flex items-center justify-center p-4 backdrop-blur-xs animate-in fade-in duration-200">
          <div className="bg-surface-container-lowest p-6 rounded-3xl max-w-md w-full border border-outline-variant/30 shadow-2xl space-y-4">
            <div className="flex items-center justify-between pb-2 border-b border-outline-variant/20">
              <h3 className="font-extrabold text-base text-primary flex items-center gap-2">
                <span className="material-symbols-outlined text-secondary">fitness_center</span>
                Create New Workout Routine
              </h3>
              <button
                onClick={() => setShowAddRoutineModal(false)}
                className="text-on-surface-variant hover:text-primary font-bold text-lg cursor-pointer"
              >
                ✕
              </button>
            </div>

            <form onSubmit={handleCreateRoutineSubmit} className="space-y-4">
              <div>
                <label className="block text-xs font-bold text-on-surface-variant mb-1">
                  Routine Title
                </label>
                <input
                  type="text"
                  required
                  placeholder="e.g. Upper Body Hypertrophy, Leg Day..."
                  value={newRoutineTitle}
                  onChange={(e) => setNewRoutineTitle(e.target.value)}
                  className="w-full bg-surface border border-outline-variant/40 rounded-xl px-3.5 py-2 text-sm focus:ring-2 focus:ring-secondary/50 outline-none font-medium"
                />
              </div>

              <div>
                <label className="block text-xs font-bold text-on-surface-variant mb-1">
                  Category Tag
                </label>
                <select
                  value={newRoutineTag}
                  onChange={(e) => setNewRoutineTag(e.target.value)}
                  className="w-full bg-surface border border-outline-variant/40 rounded-xl px-3.5 py-2 text-sm font-bold focus:ring-2 focus:ring-secondary/50 outline-none cursor-pointer"
                >
                  <option value="Upper Body">Upper Body</option>
                  <option value="Lower Body">Lower Body</option>
                  <option value="Push">Push</option>
                  <option value="Pull">Pull</option>
                  <option value="Legs">Legs</option>
                  <option value="Cardio & Core">Cardio & Core</option>
                  <option value="Full Body">Full Body</option>
                </select>
              </div>

              <div>
                <label className="block text-xs font-bold text-on-surface-variant mb-1">
                  Description
                </label>
                <input
                  type="text"
                  placeholder="Focus areas or workout goals..."
                  value={newRoutineDesc}
                  onChange={(e) => setNewRoutineDesc(e.target.value)}
                  className="w-full bg-surface border border-outline-variant/40 rounded-xl px-3.5 py-2 text-sm focus:ring-2 focus:ring-secondary/50 outline-none"
                />
              </div>

              <div>
                <label className="block text-xs font-bold text-on-surface-variant mb-2">
                  Assigned Workout Days
                </label>
                <div className="flex flex-wrap gap-1.5">
                  {['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'].map((d) => {
                    const active = newRoutineDays.includes(d);
                    return (
                      <button
                        key={d}
                        type="button"
                        onClick={() => handleDayToggle(d)}
                        className={`px-3 py-1.5 rounded-xl text-xs font-bold transition-all cursor-pointer ${
                          active
                            ? 'bg-secondary text-on-secondary shadow-2xs'
                            : 'bg-surface border border-outline-variant/40 text-on-surface-variant'
                        }`}
                      >
                        {d}
                      </button>
                    );
                  })}
                </div>
              </div>

              <div className="flex justify-end gap-2 pt-2 border-t border-outline-variant/20">
                <button
                  type="button"
                  onClick={() => setShowAddRoutineModal(false)}
                  className="px-4 py-2 rounded-xl border border-outline-variant/40 text-xs font-bold text-on-surface-variant hover:bg-surface-container cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={isSubmitting}
                  className="px-5 py-2 rounded-xl bg-primary text-on-primary text-xs font-bold hover:bg-primary/90 shadow-2xs disabled:opacity-50 cursor-pointer"
                >
                  {isSubmitting ? 'Saving...' : 'Create Routine'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Add Exercise Modal */}
      {showAddExerciseModal && (
        <div className="fixed inset-0 bg-black/50 z-50 flex items-center justify-center p-4 backdrop-blur-xs animate-in fade-in duration-200">
          <div className="bg-surface-container-lowest p-6 rounded-3xl max-w-md w-full border border-outline-variant/30 shadow-2xl space-y-4">
            <div className="flex items-center justify-between pb-2 border-b border-outline-variant/20">
              <h3 className="font-extrabold text-base text-primary flex items-center gap-2">
                <span className="material-symbols-outlined text-secondary">exercise</span>
                Add Exercise to Routine
              </h3>
              <button
                onClick={() => setShowAddExerciseModal(false)}
                className="text-on-surface-variant hover:text-primary font-bold text-lg cursor-pointer"
              >
                ✕
              </button>
            </div>

            <form onSubmit={handleAddExerciseSubmit} className="space-y-4">
              <div>
                <label className="block text-xs font-bold text-on-surface-variant mb-1">
                  Exercise Name
                </label>
                <input
                  type="text"
                  required
                  placeholder="e.g. Incline Dumbbell Press, Squats..."
                  value={exName}
                  onChange={(e) => setExName(e.target.value)}
                  className="w-full bg-surface border border-outline-variant/40 rounded-xl px-3.5 py-2 text-sm focus:ring-2 focus:ring-secondary/50 outline-none font-medium"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-bold text-on-surface-variant mb-1">
                    Target Sets & Reps
                  </label>
                  <input
                    type="text"
                    required
                    placeholder="e.g. 4 sets x 10 reps"
                    value={exTarget}
                    onChange={(e) => setExTarget(e.target.value)}
                    className="w-full bg-surface border border-outline-variant/40 rounded-xl px-3 py-2 text-xs focus:ring-2 focus:ring-secondary/50 outline-none font-medium"
                  />
                </div>

                <div>
                  <label className="block text-xs font-bold text-on-surface-variant mb-1">
                    Rest Interval
                  </label>
                  <input
                    type="text"
                    required
                    placeholder="e.g. 90s rest"
                    value={exRestTime}
                    onChange={(e) => setExRestTime(e.target.value)}
                    className="w-full bg-surface border border-outline-variant/40 rounded-xl px-3 py-2 text-xs focus:ring-2 focus:ring-secondary/50 outline-none font-medium"
                  />
                </div>
              </div>

              <div className="flex justify-end gap-2 pt-2 border-t border-outline-variant/20">
                <button
                  type="button"
                  onClick={() => setShowAddExerciseModal(false)}
                  className="px-4 py-2 rounded-xl border border-outline-variant/40 text-xs font-bold text-on-surface-variant hover:bg-surface-container cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={isSubmitting}
                  className="px-5 py-2 rounded-xl bg-primary text-on-primary text-xs font-bold hover:bg-primary/90 shadow-2xs disabled:opacity-50 cursor-pointer"
                >
                  {isSubmitting ? 'Saving...' : 'Add Exercise'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Edit Exercise Modal */}
      {editingExercise && (
        <div className="fixed inset-0 bg-black/50 z-50 flex items-center justify-center p-4 backdrop-blur-xs animate-in fade-in duration-200">
          <div className="bg-surface-container-lowest p-6 rounded-3xl max-w-md w-full border border-outline-variant/30 shadow-2xl space-y-4">
            <div className="flex items-center justify-between pb-2 border-b border-outline-variant/20">
              <h3 className="font-extrabold text-base text-primary flex items-center gap-2">
                <span className="material-symbols-outlined text-secondary">edit</span>
                Edit Exercise
              </h3>
              <button
                onClick={() => setEditingExercise(null)}
                className="text-on-surface-variant hover:text-primary font-bold text-lg cursor-pointer"
              >
                ✕
              </button>
            </div>

            <form onSubmit={handleEditExerciseSubmit} className="space-y-4">
              <div>
                <label className="block text-xs font-bold text-on-surface-variant mb-1">
                  Exercise Name
                </label>
                <input
                  type="text"
                  required
                  value={editExName}
                  onChange={(e) => setEditExName(e.target.value)}
                  className="w-full bg-surface border border-outline-variant/40 rounded-xl px-3.5 py-2 text-sm focus:ring-2 focus:ring-secondary/50 outline-none font-medium"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-bold text-on-surface-variant mb-1">
                    Target Sets & Reps
                  </label>
                  <input
                    type="text"
                    required
                    value={editExTarget}
                    onChange={(e) => setEditExTarget(e.target.value)}
                    className="w-full bg-surface border border-outline-variant/40 rounded-xl px-3 py-2 text-xs focus:ring-2 focus:ring-secondary/50 outline-none font-medium"
                  />
                </div>

                <div>
                  <label className="block text-xs font-bold text-on-surface-variant mb-1">
                    Rest Interval
                  </label>
                  <input
                    type="text"
                    required
                    value={editExRestTime}
                    onChange={(e) => setEditExRestTime(e.target.value)}
                    className="w-full bg-surface border border-outline-variant/40 rounded-xl px-3 py-2 text-xs focus:ring-2 focus:ring-secondary/50 outline-none font-medium"
                  />
                </div>
              </div>

              <div className="flex justify-end gap-2 pt-2 border-t border-outline-variant/20">
                <button
                  type="button"
                  onClick={() => setEditingExercise(null)}
                  className="px-4 py-2 rounded-xl border border-outline-variant/40 text-xs font-bold text-on-surface-variant hover:bg-surface-container cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={isSubmitting}
                  className="px-5 py-2 rounded-xl bg-primary text-on-primary text-xs font-bold hover:bg-primary/90 shadow-2xs disabled:opacity-50 cursor-pointer"
                >
                  {isSubmitting ? 'Saving...' : 'Save Changes'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};

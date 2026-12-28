import React, { useState, useMemo, useEffect } from 'react';
import {
  X,
  Search,
  RefreshCw,
  Dumbbell,
  Activity,
  Check,
  History
} from 'lucide-react';
import {
  CustomExercise,
  Exercise,
  MuscleGroup,
  PROFESSIONAL_MUSCLE_GROUPS,
  WorkoutLogEntry,
  normalizeMuscleGroup
} from '../../types/hyrox';
import {
  UnifiedCatalogItem,
  getUnifiedExerciseCatalog,
  normalizeExerciseName
} from '../../utils/customExercisesUtils';

type SwapFilterOption = 'ALL' | 'CARDIO' | MuscleGroup;

interface SwapExerciseModalProps {
  isOpen: boolean;
  onClose: () => void;
  currentExercise: Exercise;
  customExercises?: CustomExercise[];
  workoutLogs?: WorkoutLogEntry[];
  onConfirmSwap: (selectedItem: UnifiedCatalogItem) => void;
}

export const SwapExerciseModal: React.FC<SwapExerciseModalProps> = ({
  isOpen,
  onClose,
  currentExercise,
  customExercises = [],
  workoutLogs = [],
  onConfirmSwap,
}) => {
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedFilter, setSelectedFilter] = useState<SwapFilterOption>('ALL');
  const [selectedItem, setSelectedItem] = useState<UnifiedCatalogItem | null>(null);

  // Reset modal state whenever opened for a different exercise
  useEffect(() => {
    if (!isOpen) return;
    setSearchQuery('');
    setSelectedItem(null);
    const isCardio =
      currentExercise.category === 'cardio' || currentExercise.exerciseType === 'RUNNING';
    if (isCardio) {
      setSelectedFilter('CARDIO');
    } else if (currentExercise.muscleGroup) {
      setSelectedFilter(normalizeMuscleGroup(currentExercise.muscleGroup));
    } else {
      setSelectedFilter('ALL');
    }
  }, [isOpen, currentExercise.id, currentExercise.category, currentExercise.exerciseType, currentExercise.muscleGroup]);

  const unifiedCatalog = useMemo(
    () => getUnifiedExerciseCatalog(customExercises),
    [customExercises]
  );

  // Pre-index last logged date per normalized exercise name and exerciseId for quick history lookup
  const { lastLoggedDateByName, lastLoggedDateById } = useMemo(() => {
    const byName = new Map<string, string>();
    const byId = new Map<string, string>();
    (workoutLogs || []).forEach((log) => {
      if (log.completed === false) return;
      const dateStr = log.dateStr || log.timestamp?.split('T')[0] || '';
      if (!dateStr) return;

      const norm = normalizeExerciseName(log.exerciseName);
      if (norm) {
        const prev = byName.get(norm);
        if (!prev || dateStr > prev) {
          byName.set(norm, dateStr);
        }
      }
      if (log.exerciseId) {
        const prevId = byId.get(log.exerciseId);
        if (!prevId || dateStr > prevId) {
          byId.set(log.exerciseId, dateStr);
        }
      }
    });
    return { lastLoggedDateByName: byName, lastLoggedDateById: byId };
  }, [workoutLogs]);

  const getLastLoggedDate = (item: UnifiedCatalogItem): string | undefined => {
    const byName = lastLoggedDateByName.get(normalizeExerciseName(item.name));
    const byId = lastLoggedDateById.get(item.id);
    if (byName && byId) return byName > byId ? byName : byId;
    return byName || byId;
  };

  const currentNormName = normalizeExerciseName(currentExercise.name);

  const filteredItems = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return unifiedCatalog.filter((item) => {
      if (selectedFilter === 'CARDIO') {
        if (item.category !== 'cardio') return false;
      } else if (selectedFilter !== 'ALL') {
        if (item.category === 'cardio') return false;
        if (!item.muscleGroup || normalizeMuscleGroup(item.muscleGroup) !== selectedFilter) {
          return false;
        }
      }

      if (!q) return true;
      return (
        item.name.toLowerCase().includes(q) ||
        (item.muscleGroup && item.muscleGroup.toLowerCase().includes(q))
      );
    });
  }, [unifiedCatalog, selectedFilter, searchQuery]);

  if (!isOpen) return null;

  const handleConfirm = () => {
    if (!selectedItem) return;
    onConfirmSwap(selectedItem);
    onClose();
  };

  const plannedSetsCount =
    Array.isArray(currentExercise.plannedSetsDetails) && currentExercise.plannedSetsDetails.length > 0
      ? currentExercise.plannedSetsDetails.length
      : currentExercise.plannedSets || 1;
  const restSec = currentExercise.restBetweenSetsSec || currentExercise.restSeconds || 90;

  return (
    <div
      className="fixed inset-0 z-[75] flex items-center justify-center p-2.5 sm:p-4 bg-black/85 backdrop-blur-sm overflow-hidden"
      onClick={onClose}
    >
      <div
        className="bg-neutral-900 border border-neutral-700 rounded-3xl w-full max-w-xl max-h-[90dvh] flex flex-col shadow-2xl relative overflow-hidden animate-in fade-in zoom-in-95 text-left"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="p-4 sm:p-5 border-b border-neutral-800 flex items-center justify-between gap-3 bg-neutral-950/90 shrink-0">
          <div className="flex items-center gap-2.5 min-w-0">
            <div className="w-10 h-10 rounded-2xl bg-amber-400 text-black flex items-center justify-center font-black shadow-md shadow-amber-400/20 shrink-0">
              <RefreshCw className="w-5 h-5" />
            </div>
            <div className="min-w-0">
              <h3 className="text-base font-black text-white font-heading truncate">
                Podmień ćwiczenie
              </h3>
              <p className="text-[11px] text-neutral-400 truncate">
                Obecne: <span className="text-neutral-200 font-semibold">{currentExercise.name}</span>
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            className="p-2 rounded-xl bg-neutral-900 hover:bg-neutral-800 text-neutral-400 hover:text-white border border-neutral-800 transition-colors cursor-pointer shrink-0"
            aria-label="Zamknij"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Search + Muscle Group Filter Chips */}
        <div className="p-3.5 sm:p-4 border-b border-neutral-800/80 bg-neutral-950/50 space-y-2.5 shrink-0">
          <div className="relative">
            <Search className="w-4 h-4 text-neutral-500 absolute left-3 top-2.5" />
            <input
              type="text"
              autoFocus
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Szukaj ćwiczenia po nazwie..."
              className="w-full bg-neutral-900 text-white border border-neutral-700 rounded-xl pl-9 pr-9 py-2 text-xs font-medium placeholder:text-neutral-500 focus:outline-none focus:border-amber-400 focus:ring-1 focus:ring-amber-400"
            />
            {searchQuery && (
              <button
                type="button"
                onClick={() => setSearchQuery('')}
                className="absolute right-2.5 top-2 text-neutral-400 hover:text-white p-0.5 cursor-pointer"
                aria-label="Wyczyść szukanie"
              >
                <X className="w-3.5 h-3.5" />
              </button>
            )}
          </div>

          {/* Filter Chips */}
          <div className="flex items-center gap-1.5 overflow-x-auto pb-1 scrollbar-none">
            <button
              type="button"
              onClick={() => setSelectedFilter('ALL')}
              className={`px-2.5 py-1.5 rounded-xl text-[11px] font-bold whitespace-nowrap shrink-0 transition-colors cursor-pointer ${
                selectedFilter === 'ALL'
                  ? 'bg-amber-400 text-black font-black shadow-sm'
                  : 'bg-neutral-900 text-neutral-300 border border-neutral-800 hover:border-neutral-700'
              }`}
            >
              Wszystkie ({unifiedCatalog.length})
            </button>

            {PROFESSIONAL_MUSCLE_GROUPS.map((mg) => {
              const isActive = selectedFilter === mg;
              return (
                <button
                  key={mg}
                  type="button"
                  onClick={() => setSelectedFilter(mg)}
                  className={`px-2.5 py-1.5 rounded-xl text-[11px] font-bold whitespace-nowrap shrink-0 transition-colors cursor-pointer ${
                    isActive
                      ? 'bg-amber-400 text-black font-black shadow-sm'
                      : 'bg-neutral-900 text-neutral-300 border border-neutral-800 hover:border-neutral-700'
                  }`}
                >
                  {mg}
                </button>
              );
            })}

            <button
              type="button"
              onClick={() => setSelectedFilter('CARDIO')}
              className={`px-2.5 py-1.5 rounded-xl text-[11px] font-bold whitespace-nowrap shrink-0 transition-colors cursor-pointer flex items-center gap-1 ${
                selectedFilter === 'CARDIO'
                  ? 'bg-amber-400 text-black font-black shadow-sm'
                  : 'bg-neutral-900 text-neutral-300 border border-neutral-800 hover:border-neutral-700'
              }`}
            >
              <Activity className="w-3 h-3" />
              <span>Cardio / Bieg</span>
            </button>
          </div>

          <div className="flex items-center justify-between gap-2 text-[10px] text-neutral-400 px-0.5">
            <span className="truncate">
              {selectedItem ? (
                getLastLoggedDate(selectedItem) ? (
                  <>
                    Zaciągnie serie z ostatniego wykonania (
                    <strong className="text-amber-300">{getLastLoggedDate(selectedItem)}</strong>) • przerwa{' '}
                    <strong className="text-neutral-200">{restSec}s</strong>
                  </>
                ) : (
                  <>
                    Brak historii — zachowa: <strong className="text-neutral-200">{plannedSetsCount} serie</strong> • przerwa{' '}
                    <strong className="text-neutral-200">{restSec}s</strong>
                  </>
                )
              ) : (
                <>
                  Automatycznie zaciąga ostatnie serie z historii (lub zachowa{' '}
                  <strong className="text-neutral-200">{plannedSetsCount} serie</strong> • {restSec}s)
                </>
              )}
            </span>
            <span className="font-mono-numbers shrink-0">
              Wyniki: {filteredItems.length}
            </span>
          </div>
        </div>

        {/* Scrollable Exercise List */}
        <div className="flex-1 min-h-0 overflow-y-auto p-3 sm:p-4 space-y-1.5 overscroll-contain">
          {filteredItems.length > 0 ? (
            filteredItems.map((item) => {
              const isSelected = selectedItem?.id === item.id;
              const isSameAsCurrent = normalizeExerciseName(item.name) === currentNormName;
              const lastDate = getLastLoggedDate(item);

              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => setSelectedItem(item)}
                  className={`w-full text-left p-3 rounded-2xl border transition-all flex items-center justify-between gap-2.5 cursor-pointer ${
                    isSelected
                      ? 'bg-amber-400/15 border-amber-400 ring-1 ring-amber-400/60 shadow-md'
                      : isSameAsCurrent
                      ? 'bg-neutral-950/60 border-neutral-800/60 opacity-65 hover:opacity-100 hover:border-neutral-700'
                      : 'bg-neutral-950/75 border-neutral-800 hover:bg-neutral-800/80 hover:border-neutral-700'
                  }`}
                >
                  <div className="flex items-center gap-2.5 min-w-0 flex-1">
                    <div
                      className={`w-8 h-8 rounded-xl flex items-center justify-center shrink-0 ${
                        isSelected
                          ? 'bg-amber-400 text-black'
                          : item.category === 'cardio'
                          ? 'bg-blue-500/15 text-blue-300 border border-blue-500/25'
                          : 'bg-neutral-900 text-neutral-400 border border-neutral-800'
                      }`}
                    >
                      {isSelected ? (
                        <Check className="w-4 h-4 stroke-[3]" />
                      ) : item.category === 'cardio' ? (
                        <Activity className="w-4 h-4" />
                      ) : (
                        <Dumbbell className="w-4 h-4" />
                      )}
                    </div>

                    <div className="min-w-0 flex-1">
                      <div className="flex items-center gap-1.5 flex-wrap">
                        <span
                          className={`text-xs font-bold truncate ${
                            isSelected ? 'text-amber-300' : 'text-white'
                          }`}
                        >
                          {item.name}
                        </span>
                        {item.isCustom && (
                          <span className="px-1.5 py-0.5 rounded text-[9px] font-black uppercase tracking-wider bg-emerald-500/15 text-emerald-300 border border-emerald-500/30 shrink-0">
                            Własne
                          </span>
                        )}
                        {isSameAsCurrent && (
                          <span className="px-1.5 py-0.5 rounded text-[9px] font-bold bg-neutral-800 text-neutral-400 shrink-0">
                            Obecne
                          </span>
                        )}
                      </div>

                      <div className="flex items-center gap-2 text-[10px] text-neutral-400 mt-0.5 flex-wrap">
                        <span>
                          {item.category === 'cardio'
                            ? 'Cardio / Bieg'
                            : item.muscleGroup || 'Ogólne'}
                        </span>
                        {lastDate && (
                          <span className="inline-flex items-center gap-1 text-amber-400/80 font-medium">
                            <History className="w-2.5 h-2.5" />
                            <span>Ostatnio: {lastDate}</span>
                          </span>
                        )}
                      </div>
                    </div>
                  </div>
                </button>
              );
            })
          ) : (
            <div className="py-10 px-4 text-center space-y-2">
              <div className="text-xs font-bold text-neutral-300">
                Nie znaleziono pasujących ćwiczeń
              </div>
              <p className="text-[11px] text-neutral-500 max-w-xs mx-auto">
                Zmień frazę wyszukiwania lub wybierz filtr „Wszystkie”, aby zobaczyć całą bazę ćwiczeń.
              </p>
            </div>
          )}
        </div>

        {/* Footer Confirm Bar */}
        <div className="p-3.5 sm:p-4 border-t border-neutral-800 bg-neutral-950/90 flex items-center justify-between gap-2.5 shrink-0">
          <button
            type="button"
            onClick={onClose}
            className="px-4 py-2.5 rounded-xl bg-neutral-900 hover:bg-neutral-800 text-neutral-300 border border-neutral-800 text-xs font-bold transition-colors cursor-pointer"
          >
            Anuluj
          </button>

          <button
            type="button"
            disabled={!selectedItem}
            onClick={handleConfirm}
            className={`flex-1 sm:flex-initial px-5 py-2.5 rounded-xl text-xs font-black uppercase tracking-wider transition-all flex items-center justify-center gap-2 ${
              selectedItem
                ? 'bg-amber-400 hover:bg-amber-300 text-black shadow-lg shadow-amber-400/20 cursor-pointer active:scale-[0.98]'
                : 'bg-neutral-800 text-neutral-500 border border-neutral-700 cursor-not-allowed opacity-60'
            }`}
          >
            <RefreshCw className="w-3.5 h-3.5" />
            <span>Zatwierdź podmianę</span>
          </button>
        </div>
      </div>
    </div>
  );
};

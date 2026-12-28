import React, { useState, useEffect } from 'react';
import {
  X,
  Plus,
  Trash2,
  Check,
  Search,
  Dumbbell,
  Clock,
  Sparkles,
  Flame,
  Activity,
  HeartPulse
} from 'lucide-react';
import {
  Exercise,
  MuscleGroup,
  ExerciseType,
  ExerciseCategory,
  ExerciseUnit,
  ExercisePlannedSet,
  CustomExercise,
  RUNNING_TYPES,
  RunningType,
  PROFESSIONAL_MUSCLE_GROUPS,
  normalizeMuscleGroup
} from '../../types/hyrox';
import {
  getUnifiedExerciseCatalog,
  UnifiedCatalogItem
} from '../../utils/customExercisesUtils';
import { formatSpeedForInput, paceToSpeed, speedToPace } from '../../utils/runningUtils';

interface ExerciseEditModalProps {
  isOpen: boolean;
  onClose: () => void;
  exerciseToEdit?: Exercise | null;
  onSaveExercise: (exercise: Exercise) => void;
  onDeleteExercise?: (exerciseId: string) => void;
  customExercises?: CustomExercise[];
}

export interface FormPlannedSet {
  setNumber: number;
  reps: string;
  weightKg: string;
  rir: string;
  rpe: string;
  distance: string;
  distanceUnit: 'm' | 'km';
  pace: string;
  speed: string;
  targetHr: string;
}

export const ExerciseEditModal: React.FC<ExerciseEditModalProps> = ({
  isOpen,
  onClose,
  exerciseToEdit,
  onSaveExercise,
  onDeleteExercise,
  customExercises = [],
}) => {
  const isEditing = !!exerciseToEdit;

  // Category: 'strength' | 'cardio'
  const [category, setCategory] = useState<ExerciseCategory>('strength');
  const [runningType, setRunningType] = useState<RunningType>('Easy Run');

  // Basic Info
  const [name, setName] = useState('');
  const [muscleGroup, setMuscleGroup] = useState<MuscleGroup>('Klatka piersiowa');
  const [exerciseType, setExerciseType] = useState<ExerciseType>('STRENGTH');
  const [unit, setUnit] = useState<ExerciseUnit>('kg');

  // Rows of Planned Sets with string values for ergonomic cursor & decimal typing
  const [sets, setSets] = useState<FormPlannedSet[]>([
    {
      setNumber: 1,
      reps: '8',
      weightKg: '60',
      rir: '2',
      rpe: '8',
      distance: '800',
      distanceUnit: 'm',
      pace: '4:20',
      speed: formatSpeedForInput(undefined, '4:20'),
      targetHr: '165',
    },
  ]);

  // Bottom Toggles & Settings
  const [restBetweenSetsSec, setRestBetweenSetsSec] = useState<string>('90');
  const [restAfterExerciseSec, setRestAfterExerciseSec] = useState<string>('120');
  const [enableRunningMetrics, setEnableRunningMetrics] = useState<boolean>(false);
  const [targetDistance, setTargetDistance] = useState<string>('');
  const [distanceUnit, setDistanceUnit] = useState<'km' | 'm'>('m');
  const [targetPace, setTargetPace] = useState<string>('');
  const [targetHR, setTargetHR] = useState<string>('');
  const [tempo, setTempo] = useState<string>('');
  const [techniqueNotes, setTechniqueNotes] = useState<string>('');

  // Catalog Picker Helpers
  const [catalogSearch, setCatalogSearch] = useState('');
  const [catalogMuscleFilter, setCatalogMuscleFilter] = useState<'ALL' | MuscleGroup>('ALL');
  const [showCatalog, setShowCatalog] = useState(false);
  const [selectedTemplateId, setSelectedTemplateId] = useState<string | undefined>(undefined);

  // Initialize or reset state when modal opens or exerciseToEdit changes
  useEffect(() => {
    setCatalogSearch('');
    setCatalogMuscleFilter('ALL');
    setShowCatalog(false);
    setSelectedTemplateId(exerciseToEdit?.templateId);
    if (exerciseToEdit) {
      const isCardio =
        exerciseToEdit.category === 'cardio' ||
        exerciseToEdit.exerciseType === 'RUNNING' ||
        RUNNING_TYPES.includes(exerciseToEdit.name as RunningType);

      setCategory(isCardio ? 'cardio' : 'strength');
      if (isCardio) {
        const matchRunning = RUNNING_TYPES.find(
          (rt) => rt.toLowerCase() === exerciseToEdit.name.toLowerCase()
        ) || RUNNING_TYPES.find(
          (rt) => exerciseToEdit.name.toLowerCase().includes(rt.toLowerCase())
        );
        setRunningType(matchRunning || 'Easy Run');
      }

      setName(exerciseToEdit.name);
      if (exerciseToEdit.muscleGroup) {
        setMuscleGroup(normalizeMuscleGroup(exerciseToEdit.muscleGroup));
      }
      setExerciseType(exerciseToEdit.exerciseType || (isCardio ? 'RUNNING' : 'STRENGTH'));
      setUnit(exerciseToEdit.unit || (isCardio ? (exerciseToEdit.distanceUnit || 'm') : 'kg'));

      // Populate sets from plannedSetsDetails or fallback to plannedSets
      if (exerciseToEdit.plannedSetsDetails && exerciseToEdit.plannedSetsDetails.length > 0) {
        setSets(
          exerciseToEdit.plannedSetsDetails.map((s, idx) => {
            const paceVal = String(s.pace ?? exerciseToEdit.targetPace ?? '4:20');
            return {
              setNumber: idx + 1,
              reps: String(s.reps ?? '8'),
              weightKg: String(s.weightKg ?? '0'),
              rir: String(s.rir ?? '2'),
              rpe: String(s.rpe ?? '8'),
              distance: String(s.distance ?? exerciseToEdit.targetDistance ?? '800'),
              distanceUnit: (s.distanceUnit || exerciseToEdit.distanceUnit || 'm') as 'm' | 'km',
              pace: paceVal,
              speed: formatSpeedForInput(s.speed, paceVal),
              targetHr: String(s.targetHr ?? s.targetHR ?? exerciseToEdit.targetHR ?? '165'),
            };
          })
        );
      } else {
        const count = exerciseToEdit.plannedSets || 1;
        const defaultReps = parseInt(String(exerciseToEdit.targetRepsRange).split('-')[0]) || 8;
        const defaultPace = exerciseToEdit.targetPace || '4:20';
        const initialSets: FormPlannedSet[] = Array.from({ length: count }, (_, i) => ({
          setNumber: i + 1,
          reps: String(defaultReps),
          weightKg: String(exerciseToEdit.defaultWeightKg || 0),
          rir: String(exerciseToEdit.targetRIR ?? 2),
          rpe: String(exerciseToEdit.targetRPE || 8),
          distance: String(exerciseToEdit.targetDistance || '800'),
          distanceUnit: (exerciseToEdit.distanceUnit || 'm') as 'm' | 'km',
          pace: defaultPace,
          speed: formatSpeedForInput(undefined, defaultPace),
          targetHr: String(exerciseToEdit.targetHR || '165'),
        }));
        setSets(initialSets);
      }

      setRestBetweenSetsSec(String(exerciseToEdit.restBetweenSetsSec || exerciseToEdit.restSeconds || 90));
      setRestAfterExerciseSec(String(exerciseToEdit.restAfterExerciseSec || 120));
      const hasRunning = !!(
        exerciseToEdit.targetDistance ||
        exerciseToEdit.targetPace ||
        exerciseToEdit.targetHR ||
        exerciseToEdit.exerciseType === 'RUNNING' ||
        exerciseToEdit.exerciseType === 'INTERVAL_CARDIO'
      );
      setEnableRunningMetrics(hasRunning);
      setTargetDistance(exerciseToEdit.targetDistance ? String(exerciseToEdit.targetDistance) : '');
      setDistanceUnit(exerciseToEdit.distanceUnit || 'm');
      setTargetPace(exerciseToEdit.targetPace || '');
      setTargetHR(exerciseToEdit.targetHR ? String(exerciseToEdit.targetHR) : '');
      setTempo(exerciseToEdit.tempo || '');
      setTechniqueNotes(exerciseToEdit.techniqueNotes || '');
    } else {
      setCategory('strength');
      setRunningType('Easy Run');
      setName('');
      setMuscleGroup('Klatka piersiowa');
      setExerciseType('STRENGTH');
      setUnit('kg');
      // Default to 1 set on clean creation
      setSets([
        {
          setNumber: 1,
          reps: '8',
          weightKg: '60',
          rir: '2',
          rpe: '8',
          distance: '800',
          distanceUnit: 'm',
          pace: '4:20',
          speed: formatSpeedForInput(undefined, '4:20'),
          targetHr: '165',
        },
      ]);
      setRestBetweenSetsSec('90');
      setRestAfterExerciseSec('120');
      setEnableRunningMetrics(false);
      setTargetDistance('');
      setDistanceUnit('m');
      setTargetPace('');
      setTargetHR('');
      setTempo('');
      setTechniqueNotes('');
    }
  }, [exerciseToEdit, isOpen]);

  if (!isOpen) return null;

  // Switch between Strength and Cardio modes
  const handleSwitchCategory = (newCat: ExerciseCategory) => {
    setCategory(newCat);
    setCatalogMuscleFilter('ALL');
    if (newCat === 'cardio') {
      setExerciseType('RUNNING');
      setUnit('m');
      if (!name || !RUNNING_TYPES.includes(name as RunningType)) {
        setName(runningType);
      }
      setSets((prev) =>
        prev.map((s, idx) => {
          const paceVal = s.pace || '4:20';
          return {
            ...s,
            setNumber: idx + 1,
            distance: s.distance || '800',
            distanceUnit: s.distanceUnit || 'm',
            pace: paceVal,
            speed: formatSpeedForInput(s.speed, paceVal),
            targetHr: s.targetHr || '165',
          };
        })
      );
    } else {
      setExerciseType('STRENGTH');
      setUnit('kg');
      if (RUNNING_TYPES.includes(name as RunningType)) {
        setName('');
      }
    }
  };

  const handleRunningTypeSelect = (rt: RunningType) => {
    setRunningType(rt);
    setName(rt);
  };

  // Unified catalog (built-in + customExercises)
  const unifiedCatalog = getUnifiedExerciseCatalog(customExercises);

  // Catalog items matching active category tab (Siła vs Cardio)
  const categoryCatalogItems = unifiedCatalog.filter((item) => {
    if (category === 'cardio') {
      return item.category === 'cardio';
    }
    return item.category !== 'cardio';
  });

  // Catalog items filtered by search and muscle group
  const filteredCatalog = categoryCatalogItems.filter((item) => {
    if (category === 'strength' && catalogMuscleFilter !== 'ALL') {
      if (!item.muscleGroup || normalizeMuscleGroup(item.muscleGroup) !== catalogMuscleFilter) {
        return false;
      }
    }
    if (!catalogSearch.trim()) return true;
    const q = catalogSearch.trim().toLowerCase();
    return (
      item.name.toLowerCase().includes(q) ||
      (item.muscleGroup && item.muscleGroup.toLowerCase().includes(q)) ||
      (item.hyroxRelevance && item.hyroxRelevance.toLowerCase().includes(q))
    );
  });

  // Pick an exercise from unified catalog
  const handleSelectCatalogItem = (catItem: UnifiedCatalogItem) => {
    const isCardio = catItem.category === 'cardio' || RUNNING_TYPES.includes(catItem.name as RunningType);
    const prevCategory = category;

    if (isCardio) {
      setCategory('cardio');
      const matchRunning = RUNNING_TYPES.find(
        (rt) => rt.toLowerCase() === catItem.name.toLowerCase()
      );
      setRunningType(matchRunning || 'Easy Run');
      setExerciseType('RUNNING');
      setUnit((catItem.distanceUnit as ExerciseUnit) || 'm');
    } else {
      setCategory('strength');
      setExerciseType('STRENGTH');
      setUnit('kg');
    }

    setName(catItem.name);
    setSelectedTemplateId(catItem.id);
    if (catItem.muscleGroup) {
      setMuscleGroup(normalizeMuscleGroup(catItem.muscleGroup));
    }

    // When creating a new exercise (or switching category), apply template defaults;
    // when editing an existing exercise of the same category, preserve existing planned sets & rests.
    if (!isEditing || prevCategory !== (isCardio ? 'cardio' : 'strength')) {
      setTempo(catItem.techniqueNotes?.includes('tempo') ? '3-0-1-0' : '');
      const initialReps = parseInt(String(catItem.defaultReps).split('-')[0], 10) || 8;
      const catPace = catItem.pace || '4:20';
      const newSets: FormPlannedSet[] = [
        {
          setNumber: 1,
          reps: String(initialReps),
          weightKg: String(catItem.defaultWeight || 0),
          rir: String(catItem.defaultRIR ?? 2),
          rpe: String(catItem.defaultRPE || 8),
          distance: String(catItem.distance || 800),
          distanceUnit: catItem.distanceUnit || 'm',
          pace: catPace,
          speed: formatSpeedForInput(undefined, catPace),
          targetHr: String(catItem.targetHr || 165),
        },
      ];
      setSets(newSets);
      setRestBetweenSetsSec(String(catItem.restSeconds || 90));
      setTechniqueNotes(catItem.techniqueNotes || '');
    }

    setShowCatalog(false);
  };

  // Add Set button handler: copies previous row values automatically
  const handleAddSet = () => {
    setSets((prev) => {
      const last = prev[prev.length - 1];
      const nextPace = last ? last.pace : '4:20';
      const newSet: FormPlannedSet = {
        setNumber: prev.length + 1,
        reps: last ? last.reps : '8',
        weightKg: last ? last.weightKg : '50',
        rir: last ? last.rir : '2',
        rpe: last ? last.rpe : '8',
        distance: last ? last.distance : '800',
        distanceUnit: last ? last.distanceUnit : 'm',
        pace: nextPace,
        speed: last ? last.speed : formatSpeedForInput(undefined, nextPace),
        targetHr: last ? last.targetHr : '165',
      };
      return [...prev, newSet];
    });
  };

  const handleRemoveSet = (index: number) => {
    if (sets.length <= 1) return;
    const updated = sets
      .filter((_, i) => i !== index)
      .map((s, idx) => ({ ...s, setNumber: idx + 1 }));
    setSets(updated);
  };

  const handleUpdateSet = (index: number, field: keyof FormPlannedSet, val: string) => {
    if (field === 'pace') {
      setSets((prev) => {
        const next = [...prev];
        const computedSpeed = paceToSpeed(val);
        next[index] = {
          ...next[index],
          pace: val,
          ...(computedSpeed !== null ? { speed: String(computedSpeed) } : {}),
        };
        return next;
      });
      return;
    }

    if (field === 'distanceUnit') {
      setSets((prev) => {
        const next = [...prev];
        next[index] = { ...next[index], distanceUnit: val as 'm' | 'km' };
        return next;
      });
      return;
    }

    const normalized = val.replace(',', '.');
    if (normalized === '' || /^[0-9]*\.?[0-9]*$/.test(normalized)) {
      setSets((prev) => {
        const next = [...prev];
        if (field === 'speed') {
          const computedPace = speedToPace(normalized);
          next[index] = {
            ...next[index],
            speed: normalized,
            ...(computedPace !== null ? { pace: computedPace } : {}),
          };
        } else {
          next[index] = { ...next[index], [field]: normalized };
        }
        return next;
      });
    }
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const finalName = category === 'cardio' ? (name.trim() || runningType) : name.trim();
    if (!finalName) return;

    const restSec = parseInt(restBetweenSetsSec, 10) || 90;
    const restAfterSec = parseInt(restAfterExerciseSec, 10) || 120;

    let savedExercise: Exercise;

    if (category === 'cardio') {
      const plannedSetsDetails: ExercisePlannedSet[] = sets.map((s, idx) => {
        const parsedDist = parseFloat(s.distance.replace(',', '.'));
        const parsedHR = parseInt(s.targetHr, 10);
        const parsedSpeed = parseFloat(s.speed.replace(',', '.'));
        const finalPace = s.pace.trim() || '4:20';
        const derivedSpeed = paceToSpeed(finalPace, true);
        const finalSpeed =
          !isNaN(parsedSpeed) && parsedSpeed > 0
            ? Math.round(parsedSpeed * 10) / 10
            : derivedSpeed ?? undefined;
        return {
          setNumber: idx + 1,
          reps: 1,
          weightKg: 0,
          rir: 2,
          rpe: 8,
          distance: !isNaN(parsedDist) ? parsedDist : 800,
          distanceUnit: s.distanceUnit || 'm',
          pace: finalPace,
          speed: finalSpeed,
          targetHr: !isNaN(parsedHR) ? parsedHR : undefined,
          targetHR: !isNaN(parsedHR) ? parsedHR : undefined,
        };
      });

      const firstSet = plannedSetsDetails[0] || {
        distance: 800,
        distanceUnit: 'm' as const,
        pace: '4:20',
        targetHr: 165,
      };

      const distList = plannedSetsDetails.map((s) => s.distance || 800);
      const minDist = Math.min(...distList);
      const maxDist = Math.max(...distList);
      const targetRepsRange =
        minDist === maxDist
          ? `${minDist} ${firstSet.distanceUnit || 'm'}`
          : `${minDist}-${maxDist} ${firstSet.distanceUnit || 'm'}`;

      savedExercise = {
        id: exerciseToEdit ? exerciseToEdit.id : `ex-${Date.now()}-${Math.random().toString(36).substr(2, 4)}`,
        ...(selectedTemplateId ? { templateId: selectedTemplateId } : {}),
        name: finalName,
        category: 'cardio',
        exerciseType: 'RUNNING',
        unit: (firstSet.distanceUnit as ExerciseUnit) || 'm',
        plannedSets: sets.length,
        targetRepsRange,
        defaultWeightKg: 0,
        targetRIR: 2,
        targetRPE: 8,
        restSeconds: restSec,
        restBetweenSetsSec: restSec,
        restAfterExerciseSec: restAfterSec,
        targetDistance: firstSet.distance,
        distanceUnit: firstSet.distanceUnit,
        targetPace: firstSet.pace,
        targetHR: firstSet.targetHr,
        tempo: tempo.trim() || undefined,
        techniqueNotes: techniqueNotes.trim() || `Typ biegu: ${runningType}`,
        hyroxRelevance: 'Trening biegowy / cardio.',
        plannedSetsDetails,
      };
    } else {
      const plannedSetsDetails: ExercisePlannedSet[] = sets.map((s, idx) => {
        const parsedReps = parseInt(s.reps, 10);
        const parsedWeight = parseFloat(s.weightKg);
        const parsedRir = parseFloat(s.rir);
        const parsedRpe = parseFloat(s.rpe);

        return {
          setNumber: idx + 1,
          reps: isNaN(parsedReps) ? (s.reps.trim() || 8) : parsedReps,
          weightKg: !isNaN(parsedWeight) ? parsedWeight : 0,
          rir: !isNaN(parsedRir) ? parsedRir : 2,
          rpe: !isNaN(parsedRpe) ? parsedRpe : 8,
        };
      });

      const plannedSetsCount = sets.length;
      const firstSet = plannedSetsDetails[0] || { reps: 8, weightKg: 0, rir: 2, rpe: 8 };
      const defaultWeightKg = firstSet.weightKg;
      const targetRIR = firstSet.rir;
      const targetRPE = firstSet.rpe;

      const repsList = plannedSetsDetails.map((s) => s.reps);
      const minReps = Math.min(...repsList.map((r) => (typeof r === 'number' ? r : parseInt(String(r), 10) || 8)));
      const maxReps = Math.max(...repsList.map((r) => (typeof r === 'number' ? r : parseInt(String(r), 10) || 8)));
      const targetRepsRange = minReps === maxReps ? `${minReps}` : `${minReps}-${maxReps}`;

      const parsedDist = targetDistance ? parseFloat(targetDistance.replace(',', '.')) : undefined;
      const parsedHR = targetHR ? parseInt(targetHR, 10) : undefined;

      savedExercise = {
        id: exerciseToEdit ? exerciseToEdit.id : `ex-${Date.now()}-${Math.random().toString(36).substr(2, 4)}`,
        ...(selectedTemplateId ? { templateId: selectedTemplateId } : {}),
        name: finalName,
        category: 'strength',
        muscleGroup: normalizeMuscleGroup(muscleGroup),
        exerciseType,
        unit,
        plannedSets: plannedSetsCount,
        targetRepsRange,
        defaultWeightKg: defaultWeightKg ?? 0,
        targetRIR: targetRIR ?? 2,
        targetRPE: targetRPE ?? 8,
        restSeconds: restSec,
        restBetweenSetsSec: restSec,
        restAfterExerciseSec: restAfterSec,
        tempo: tempo.trim() || undefined,
        techniqueNotes: techniqueNotes.trim(),
        hyroxRelevance: exerciseToEdit?.hyroxRelevance || 'Dostosowane ćwiczenie w planie.',
        plannedSetsDetails,
        ...(enableRunningMetrics && {
          targetDistance: !isNaN(Number(parsedDist)) ? parsedDist : undefined,
          distanceUnit,
          targetPace: targetPace.trim() || undefined,
          targetHR: !isNaN(Number(parsedHR)) ? parsedHR : undefined,
        }),
      };
    }

    onSaveExercise(savedExercise);
  };

  return (
    <div className="fixed inset-0 z-[70] flex items-center justify-center p-2.5 sm:p-4 bg-black/85 backdrop-blur-sm overflow-hidden">
      <div className="bg-neutral-900 border border-neutral-700 rounded-3xl w-full max-w-2xl h-[95dvh] max-h-[95dvh] flex flex-col shadow-2xl relative overflow-hidden animate-in fade-in zoom-in-95 text-left">
        {/* Header */}
        <div className="p-4 sm:p-5 border-b border-neutral-800 flex items-center justify-between gap-3 bg-neutral-950/80 shrink-0">
          <div className="flex items-center gap-2.5 min-w-0">
            <div className="w-10 h-10 rounded-2xl bg-amber-400 text-black flex items-center justify-center font-black shadow-md shadow-amber-400/20 shrink-0">
              {category === 'cardio' ? <Activity className="w-5 h-5" /> : <Dumbbell className="w-5 h-5" />}
            </div>
            <div className="min-w-0">
              <h3 className="text-base font-black text-white font-heading truncate">
                {isEditing ? `Edytuj: ${exerciseToEdit.name}` : category === 'cardio' ? 'Dodaj Trening Biegowy' : 'Dodaj Nowe Ćwiczenie'}
              </h3>
              <p className="text-[11px] text-neutral-400 truncate">
                {category === 'cardio'
                  ? 'Konfiguracja odcinków biegowych, tempa, HR i przerw'
                  : 'Konfiguracja serii, ciężaru, RIR, RPE i partii mięśniowej'}
              </p>
            </div>
          </div>

          <div className="flex items-center gap-1.5 shrink-0">
            {isEditing && onDeleteExercise && (
              <button
                type="button"
                onClick={() => {
                  if (window.confirm(`Czy na pewno usunąć ćwiczenie "${exerciseToEdit.name}"?`)) {
                    onDeleteExercise(exerciseToEdit.id);
                    onClose();
                  }
                }}
                className="p-2 rounded-xl bg-neutral-900 hover:bg-neutral-800 text-neutral-400 hover:text-red-400 border border-neutral-800 transition-colors cursor-pointer"
                title="Usuń ćwiczenie"
              >
                <Trash2 className="w-4 h-4" />
              </button>
            )}
            <button
              type="button"
              onClick={onClose}
              className="p-2 rounded-xl bg-neutral-900 hover:bg-neutral-800 text-neutral-400 hover:text-white border border-neutral-800 transition-colors cursor-pointer"
              aria-label="Zamknij"
            >
              <X className="w-5 h-5" />
            </button>
          </div>
        </div>

        {/* Scrollable Form Body */}
        <form onSubmit={handleSubmit} className="flex-1 min-h-0 overflow-y-auto p-4 sm:p-5 pb-24 space-y-5 text-xs overscroll-contain">
          {/* Top Category Tabs: "Siła" vs "Cardio/Bieg" */}
          <div className="flex rounded-2xl bg-neutral-950 p-1 border border-neutral-800 shrink-0">
            <button
              type="button"
              onClick={() => handleSwitchCategory('strength')}
              className={`flex-1 py-2.5 px-4 rounded-xl text-xs font-bold transition-all flex items-center justify-center gap-2 cursor-pointer ${
                category === 'strength'
                  ? 'bg-amber-400 text-black shadow-md font-black'
                  : 'text-neutral-400 hover:text-white'
              }`}
            >
              <Dumbbell className="w-4 h-4" />
              <span>Siła</span>
            </button>
            <button
              type="button"
              onClick={() => handleSwitchCategory('cardio')}
              className={`flex-1 py-2.5 px-4 rounded-xl text-xs font-bold transition-all flex items-center justify-center gap-2 cursor-pointer ${
                category === 'cardio'
                  ? 'bg-amber-400 text-black shadow-md font-black'
                  : 'text-neutral-400 hover:text-white'
              }`}
            >
              <Activity className="w-4 h-4" />
              <span>Cardio / Bieg</span>
            </button>
          </div>

          {/* Quick Catalog Search / Accordion */}
          <div className="space-y-2">
            <div className="flex items-center justify-between gap-2">
              <label className="text-[11px] uppercase font-bold text-neutral-300">
                Wyszukaj z bazy ({category === 'cardio' ? 'biegi i cardio' : 'siłowe + własne'}):
              </label>
              <button
                type="button"
                onClick={() => setShowCatalog(!showCatalog)}
                className="text-[11px] text-amber-400 font-bold hover:underline cursor-pointer shrink-0"
              >
                {showCatalog ? 'Ukryj bazę' : `Rozwiń katalog (${categoryCatalogItems.length})`}
              </button>
            </div>

            {showCatalog && (
              <div className="p-3 bg-neutral-950 rounded-2xl border border-neutral-800 space-y-2.5 animate-in fade-in">
                <div className="relative">
                  <Search className="w-3.5 h-3.5 text-neutral-500 absolute left-3 top-2.5" />
                  <input
                    type="text"
                    placeholder={
                      category === 'cardio'
                        ? 'Szukaj po nazwie np. Easy Run, Intervals, Tempo Run...'
                        : 'Szukaj po nazwie lub partii np. Przysiad, Wyciskanie, Wiosłowanie...'
                    }
                    value={catalogSearch}
                    onChange={(e) => setCatalogSearch(e.target.value)}
                    className="w-full bg-white text-gray-900 border border-gray-300 dark:bg-gray-800 dark:text-gray-100 dark:border-gray-700 rounded-xl pl-8 pr-8 py-2 text-xs placeholder:text-gray-400 dark:placeholder:text-neutral-500 focus:outline-none focus:ring-1 focus:ring-amber-500 focus:border-amber-500 dark:focus:border-amber-400 dark:focus:ring-amber-400"
                  />
                  {catalogSearch && (
                    <button
                      type="button"
                      onClick={() => setCatalogSearch('')}
                      className="absolute right-2.5 top-2 text-neutral-400 hover:text-white p-0.5 cursor-pointer"
                      aria-label="Wyczyść wyszukiwanie"
                    >
                      <X className="w-3.5 h-3.5" />
                    </button>
                  )}
                </div>

                {/* Muscle Group Filter Chips for Strength */}
                {category === 'strength' && (
                  <div className="flex items-center gap-1.5 overflow-x-auto pb-1 scrollbar-none">
                    <button
                      type="button"
                      onClick={() => setCatalogMuscleFilter('ALL')}
                      className={`px-2.5 py-1 rounded-lg text-[10px] font-bold whitespace-nowrap shrink-0 transition-colors cursor-pointer ${
                        catalogMuscleFilter === 'ALL'
                          ? 'bg-amber-400 text-black font-black'
                          : 'bg-neutral-900 text-neutral-300 border border-neutral-800 hover:border-neutral-700'
                      }`}
                    >
                      Wszystkie ({categoryCatalogItems.length})
                    </button>
                    {PROFESSIONAL_MUSCLE_GROUPS.map((mg) => {
                      const isActive = catalogMuscleFilter === mg;
                      return (
                        <button
                          key={mg}
                          type="button"
                          onClick={() => setCatalogMuscleFilter(mg)}
                          className={`px-2.5 py-1 rounded-lg text-[10px] font-bold whitespace-nowrap shrink-0 transition-colors cursor-pointer ${
                            isActive
                              ? 'bg-amber-400 text-black font-black'
                              : 'bg-neutral-900 text-neutral-300 border border-neutral-800 hover:border-neutral-700'
                          }`}
                        >
                          {mg}
                        </button>
                      );
                    })}
                  </div>
                )}

                <div className="max-h-56 overflow-y-auto space-y-1.5 pr-1 scrollbar-thin">
                  {filteredCatalog.length > 0 ? (
                    filteredCatalog.map((item) => (
                      <button
                        key={item.id}
                        type="button"
                        onClick={() => handleSelectCatalogItem(item)}
                        className="w-full text-left p-2 rounded-xl bg-neutral-900/60 hover:bg-neutral-800 border border-neutral-800/80 hover:border-amber-400/50 transition-all flex items-center justify-between gap-2 group cursor-pointer"
                      >
                        <div className="min-w-0 flex-1">
                          <div className="flex items-center gap-1.5 min-w-0">
                            <span className="font-bold text-white text-xs group-hover:text-amber-400 truncate">
                              {item.name}
                            </span>
                            {item.isCustom && (
                              <span className="px-1.5 py-0.5 rounded text-[9px] font-black uppercase tracking-wider bg-emerald-500/15 text-emerald-300 border border-emerald-500/30 shrink-0">
                                Własne
                              </span>
                            )}
                          </div>
                          <div className="text-[10px] text-neutral-400 truncate">
                            {item.category === 'cardio'
                              ? item.isCustom
                                ? 'Cardio / Bieg • Własna baza użytkownika'
                                : `Bieg • ${item.distance || 800}${item.distanceUnit || 'm'} • Tempo: ${item.pace || '4:20'}`
                              : item.isCustom
                              ? `${item.muscleGroup || 'Ogólne'} • Własna baza użytkownika`
                              : `${item.muscleGroup} • ${item.defaultSets} serie x ${item.defaultReps} • ${item.defaultWeight}kg`}
                          </div>
                        </div>
                        <span className="px-2 py-1 rounded bg-amber-400/10 text-amber-400 text-[10px] font-black shrink-0">
                          Wybierz
                        </span>
                      </button>
                    ))
                  ) : (
                    <div className="py-4 px-3 text-center text-[11px] text-neutral-400">
                      Brak pasujących ćwiczeń w bazie. Możesz wpisać własną nazwę poniżej — zostanie automatycznie zapisana w Twojej bazie.
                    </div>
                  )}
                </div>
              </div>
            )}
          </div>

          {/* Conditional Name and Classification */}
          {category === 'strength' ? (
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div className="space-y-1">
                <label className="text-[11px] uppercase font-bold text-neutral-300 block">
                  Nazwa Ćwiczenia:
                </label>
                <input
                  type="text"
                  required
                  placeholder="np. Wyciskanie sztangi leżąc"
                  value={name}
                  onChange={(e) => {
                    setName(e.target.value);
                    setSelectedTemplateId(undefined);
                  }}
                  className="w-full bg-white text-gray-900 border border-gray-300 dark:bg-gray-800 dark:text-gray-100 dark:border-gray-700 rounded-xl px-3 py-2 font-bold text-xs focus:outline-none focus:ring-1 focus:ring-amber-500 focus:border-amber-500 dark:focus:border-amber-400 dark:focus:ring-amber-400"
                />
              </div>

              <div className="space-y-1">
                <label className="text-[11px] uppercase font-bold text-neutral-300 block">
                  Partia Mięśniowa:
                </label>
                <select
                  value={muscleGroup}
                  onChange={(e) => setMuscleGroup(e.target.value as MuscleGroup)}
                  className="w-full bg-white text-gray-900 border border-gray-300 dark:bg-gray-800 dark:text-gray-100 dark:border-gray-700 rounded-xl px-2.5 py-2 text-xs focus:outline-none focus:ring-1 focus:ring-amber-500 focus:border-amber-500 dark:focus:border-amber-400 dark:focus:ring-amber-400 cursor-pointer"
                >
                  {PROFESSIONAL_MUSCLE_GROUPS.map((mg) => (
                    <option key={mg} value={mg}>
                      {mg}
                    </option>
                  ))}
                </select>
              </div>
            </div>
          ) : (
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div className="space-y-1">
                <label className="text-[11px] uppercase font-bold text-neutral-300 block">
                  Typ biegu (wymagany):
                </label>
                <select
                  value={runningType}
                  onChange={(e) => handleRunningTypeSelect(e.target.value as RunningType)}
                  className="w-full bg-white text-gray-900 border border-gray-300 dark:bg-gray-800 dark:text-gray-100 dark:border-gray-700 rounded-xl px-2.5 py-2 text-xs font-bold focus:outline-none focus:ring-1 focus:ring-amber-500 focus:border-amber-500 dark:focus:border-amber-400 dark:focus:ring-amber-400 cursor-pointer"
                >
                  {RUNNING_TYPES.map((rt) => (
                    <option key={rt} value={rt}>
                      {rt}
                    </option>
                  ))}
                </select>
              </div>

              <div className="space-y-1">
                <label className="text-[11px] uppercase font-bold text-neutral-300 block">
                  Nazwa / Oznaczenie biegu:
                </label>
                <input
                  type="text"
                  required
                  placeholder="np. Easy Run, Interwały 6x800m"
                  value={name}
                  onChange={(e) => {
                    setName(e.target.value);
                    setSelectedTemplateId(undefined);
                  }}
                  className="w-full bg-white text-gray-900 border border-gray-300 dark:bg-gray-800 dark:text-gray-100 dark:border-gray-700 rounded-xl px-3 py-2 font-bold text-xs focus:outline-none focus:ring-1 focus:ring-amber-500 focus:border-amber-500 dark:focus:border-amber-400 dark:focus:ring-amber-400"
                />
              </div>
            </div>
          )}

          {/* STRUKTURA SERII: KONDYCYJNIE DLA SIŁY I CARDIO */}
          {category === 'strength' ? (
            <div className="p-3.5 sm:p-4 rounded-2xl bg-neutral-950 border border-neutral-800 space-y-3">
              <div className="flex items-center justify-between pb-2 border-b border-neutral-900">
                <span className="text-xs font-black uppercase text-amber-400 tracking-wider font-heading">
                  Zaplanowane Serie ({sets.length})
                </span>
                <span className="text-[11px] text-neutral-400">
                  Wartości powtórzeń, ciężaru, RIR i RPE dla każdej serii
                </span>
              </div>

              {/* Table of Sets */}
              <div className="space-y-2">
                {/* Header row */}
                <div className="grid grid-cols-12 gap-1.5 text-[10px] uppercase font-bold text-neutral-400 px-1">
                  <div className="col-span-2">Seria</div>
                  <div className="col-span-3">Powtórzenia</div>
                  <div className="col-span-3">Ciężar ({unit})</div>
                  <div className="col-span-2">RIR</div>
                  <div className="col-span-1">RPE</div>
                  <div className="col-span-1 text-right"></div>
                </div>

                {/* Rows */}
                {sets.map((set, idx) => (
                  <div
                    key={idx}
                    className="grid grid-cols-12 gap-1.5 items-center p-1.5 rounded-xl bg-neutral-900 border border-neutral-800"
                  >
                    {/* Set Index */}
                    <div className="col-span-2 font-black text-amber-400 text-xs px-1">
                      #{set.setNumber}
                    </div>

                    {/* Reps input */}
                    <div className="col-span-3">
                      <input
                        type="text"
                        inputMode="numeric"
                        pattern="[0-9]*"
                        placeholder="8"
                        value={set.reps}
                        onChange={(e) => handleUpdateSet(idx, 'reps', e.target.value)}
                        onBlur={() => {
                          if (set.reps.trim() === '') {
                            handleUpdateSet(idx, 'reps', '8');
                          }
                        }}
                        className="w-full bg-white text-gray-900 border border-gray-300 dark:bg-gray-800 dark:text-gray-100 dark:border-gray-700 rounded-lg px-2 py-1.5 text-center font-bold text-xs font-mono-numbers focus:outline-none focus:ring-1 focus:ring-amber-500 focus:border-amber-500 dark:focus:border-amber-400 dark:focus:ring-amber-400"
                      />
                    </div>

                    {/* Weight input */}
                    <div className="col-span-3">
                      <input
                        type="text"
                        inputMode="decimal"
                        pattern="[0-9.,]*"
                        placeholder="0"
                        value={set.weightKg}
                        onChange={(e) => handleUpdateSet(idx, 'weightKg', e.target.value)}
                        onBlur={() => {
                          if (set.weightKg.trim() === '') {
                            handleUpdateSet(idx, 'weightKg', '0');
                          }
                        }}
                        className="w-full bg-white text-gray-900 border border-gray-300 dark:bg-gray-800 dark:text-gray-100 dark:border-gray-700 rounded-lg px-2 py-1.5 text-center font-bold text-xs font-mono-numbers focus:outline-none focus:ring-1 focus:ring-amber-500 focus:border-amber-500 dark:focus:border-amber-400 dark:focus:ring-amber-400"
                      />
                    </div>

                    {/* RIR input */}
                    <div className="col-span-2">
                      <input
                        type="text"
                        inputMode="numeric"
                        pattern="[0-9]*"
                        placeholder="2"
                        value={set.rir}
                        onChange={(e) => handleUpdateSet(idx, 'rir', e.target.value)}
                        onBlur={() => {
                          if (set.rir.trim() === '') {
                            handleUpdateSet(idx, 'rir', '2');
                          }
                        }}
                        className="w-full bg-white text-gray-900 border border-gray-300 dark:bg-gray-800 dark:text-gray-100 dark:border-gray-700 rounded-lg px-1.5 py-1.5 text-center font-bold text-xs font-mono-numbers focus:outline-none focus:ring-1 focus:ring-amber-500 focus:border-amber-500 dark:focus:border-amber-400 dark:focus:ring-amber-400"
                      />
                    </div>

                    {/* RPE input */}
                    <div className="col-span-1">
                      <input
                        type="text"
                        inputMode="decimal"
                        pattern="[0-9.,]*"
                        placeholder="8"
                        value={set.rpe}
                        onChange={(e) => handleUpdateSet(idx, 'rpe', e.target.value)}
                        onBlur={() => {
                          if (set.rpe.trim() === '') {
                            handleUpdateSet(idx, 'rpe', '8');
                          }
                        }}
                        className="w-full bg-white text-gray-900 border border-gray-300 dark:bg-gray-800 dark:text-gray-100 dark:border-gray-700 rounded-lg px-1 py-1.5 text-center font-bold text-xs font-mono-numbers focus:outline-none focus:ring-1 focus:ring-amber-500 focus:border-amber-500 dark:focus:border-amber-400 dark:focus:ring-amber-400"
                      />
                    </div>

                    {/* Delete row */}
                    <div className="col-span-1 text-right">
                      <button
                        type="button"
                        onClick={() => handleRemoveSet(idx)}
                        disabled={sets.length <= 1}
                        className="p-1 rounded text-neutral-500 hover:text-red-400 disabled:opacity-20 cursor-pointer disabled:cursor-not-allowed"
                        title="Usuń serię"
                      >
                        <Trash2 className="w-3.5 h-3.5 mx-auto" />
                      </button>
                    </div>
                  </div>
                ))}
              </div>

              {/* "+ Dodaj serię" Button */}
              <div className="pt-1">
                <button
                  type="button"
                  onClick={handleAddSet}
                  className="w-full py-2.5 px-3 rounded-xl bg-neutral-900 hover:bg-neutral-800 text-amber-300 border border-dashed border-amber-400/40 hover:border-amber-400 text-xs font-bold transition-all flex items-center justify-center gap-2 cursor-pointer shadow-sm active:scale-[0.99]"
                >
                  <Plus className="w-4 h-4 text-amber-400" />
                  <span>+ Dodaj serię (kopiuj z poprzedniej)</span>
                </button>
              </div>
            </div>
          ) : (
            /* CARDIO / BIEG: Kolumny Dystans (input + select m/km), Tempo docelowe, Prędkość (km/h), Docelowe HR (bpm) */
            <div className="p-3.5 sm:p-4 rounded-2xl bg-neutral-950 border border-neutral-800 space-y-3">
              <div className="flex items-center justify-between pb-2 border-b border-neutral-900 flex-wrap gap-1">
                <span className="text-xs font-black uppercase text-amber-400 tracking-wider font-heading">
                  Zaplanowane Odcinki / Serie Biegowe ({sets.length})
                </span>
                <span className="text-[11px] text-neutral-400">
                  Dystans, tempo, prędkość (km/h) i HR
                </span>
              </div>

              <div className="w-full overflow-x-auto">
                <div className="space-y-2 min-w-[540px]">
                  {/* Header row */}
                  <div className="grid grid-cols-12 gap-1.5 text-[10px] uppercase font-bold text-neutral-400 px-1">
                    <div className="col-span-1">Seria</div>
                    <div className="col-span-4">Dystans</div>
                    <div className="col-span-2 text-center">Tempo docelowe</div>
                    <div className="col-span-2 text-center">Prędkość (km/h)</div>
                    <div className="col-span-2 text-center">Docelowe HR</div>
                    <div className="col-span-1 text-right"></div>
                  </div>

                  {sets.map((set, idx) => (
                    <div
                      key={idx}
                      className="grid grid-cols-12 gap-1.5 items-center p-1.5 rounded-xl bg-neutral-900 border border-neutral-800"
                    >
                      <div className="col-span-1 font-black text-amber-400 text-xs px-1">
                        #{set.setNumber}
                      </div>

                      {/* Dystans: numeric input + select m/km */}
                      <div className="col-span-4 flex items-center gap-1">
                        <input
                          type="text"
                          inputMode="decimal"
                          pattern="[0-9]*[.,]?[0-9]*"
                          value={set.distance}
                          onChange={(e) => handleUpdateSet(idx, 'distance', e.target.value)}
                          className="w-24 min-w-[80px] bg-white text-gray-900 border border-gray-300 dark:bg-gray-800 dark:text-gray-100 dark:border-gray-700 rounded-lg px-2 py-1.5 text-center font-bold text-xs font-mono-numbers focus:outline-none focus:ring-1 focus:ring-amber-500 focus:border-amber-500 dark:focus:border-amber-400 dark:focus:ring-amber-400 appearance-none [&::-webkit-inner-spin-button]:appearance-none [&::-webkit-outer-spin-button]:appearance-none"
                          placeholder="np. 800"
                        />
                        <select
                          value={set.distanceUnit}
                          onChange={(e) => handleUpdateSet(idx, 'distanceUnit', e.target.value)}
                          className="bg-white text-gray-900 border border-gray-300 dark:bg-gray-800 dark:text-gray-100 dark:border-gray-700 rounded-lg px-1.5 py-1.5 text-xs font-bold cursor-pointer focus:outline-none focus:ring-1 focus:ring-amber-500 focus:border-amber-500 dark:focus:border-amber-400 dark:focus:ring-amber-400 shrink-0"
                        >
                          <option value="m">m</option>
                          <option value="km">km</option>
                        </select>
                      </div>

                      {/* Tempo docelowe: text input (np. 4:20) */}
                      <div className="col-span-2">
                        <input
                          type="text"
                          value={set.pace}
                          onChange={(e) => handleUpdateSet(idx, 'pace', e.target.value)}
                          placeholder="np. 4:20"
                          className="w-full bg-white text-gray-900 border border-gray-300 dark:bg-gray-800 dark:text-gray-100 dark:border-gray-700 rounded-lg px-1.5 py-1.5 text-center font-bold text-xs font-mono-numbers focus:outline-none focus:ring-1 focus:ring-amber-500 focus:border-amber-500 dark:focus:border-amber-400 dark:focus:ring-amber-400 placeholder:text-gray-400 dark:placeholder:text-neutral-500"
                        />
                      </div>

                      {/* Prędkość (km/h): numeric input with bidirectional sync */}
                      <div className="col-span-2">
                        <div className="relative flex items-center">
                          <input
                            type="text"
                            inputMode="decimal"
                            pattern="[0-9]*[.,]?[0-9]*"
                            value={set.speed}
                            onChange={(e) => handleUpdateSet(idx, 'speed', e.target.value)}
                            placeholder="13.8"
                            className="w-full bg-white text-gray-900 border border-gray-300 dark:bg-gray-800 dark:text-gray-100 dark:border-gray-700 rounded-lg pl-1.5 pr-8 py-1.5 text-center font-bold text-xs font-mono-numbers focus:outline-none focus:ring-1 focus:ring-amber-500 focus:border-amber-500 dark:focus:border-amber-400 dark:focus:ring-amber-400 placeholder:text-gray-400 dark:placeholder:text-neutral-500 appearance-none [&::-webkit-inner-spin-button]:appearance-none [&::-webkit-outer-spin-button]:appearance-none"
                          />
                          <span className="pointer-events-none absolute right-1 text-[8px] font-sans font-bold text-neutral-400">
                            km/h
                          </span>
                        </div>
                      </div>

                      {/* Docelowe HR: numeric input */}
                      <div className="col-span-2">
                        <input
                          type="text"
                          inputMode="decimal"
                          pattern="[0-9]*"
                          value={set.targetHr}
                          onChange={(e) => handleUpdateSet(idx, 'targetHr', e.target.value)}
                          placeholder="bpm"
                          className="w-full bg-white text-gray-900 border border-gray-300 dark:bg-gray-800 dark:text-gray-100 dark:border-gray-700 rounded-lg px-1.5 py-1.5 text-center font-bold text-xs font-mono-numbers focus:outline-none focus:ring-1 focus:ring-amber-500 focus:border-amber-500 dark:focus:border-amber-400 dark:focus:ring-amber-400 placeholder:text-gray-400 dark:placeholder:text-neutral-500"
                        />
                      </div>

                      {/* Delete row */}
                      <div className="col-span-1 text-right">
                        <button
                          type="button"
                          onClick={() => handleRemoveSet(idx)}
                          disabled={sets.length <= 1}
                          className="p-1 rounded text-neutral-500 hover:text-red-400 disabled:opacity-20 cursor-pointer disabled:cursor-not-allowed"
                          title="Usuń odcinek"
                        >
                          <Trash2 className="w-3.5 h-3.5 mx-auto" />
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              </div>

              {/* "+ Dodaj odcinek / serię" Button */}
              <div className="pt-1">
                <button
                  type="button"
                  onClick={handleAddSet}
                  className="w-full py-2.5 px-3 rounded-xl bg-neutral-900 hover:bg-neutral-800 text-amber-300 border border-dashed border-amber-400/40 hover:border-amber-400 text-xs font-bold transition-all flex items-center justify-center gap-2 cursor-pointer shadow-sm active:scale-[0.99]"
                >
                  <Plus className="w-4 h-4 text-amber-400" />
                  <span>+ Dodaj odcinek (kopiuj z poprzedniego)</span>
                </button>
              </div>
            </div>
          )}

          {/* Przerwy i parametry uzupełniające */}
          <div className="p-3.5 rounded-2xl bg-neutral-950 border border-neutral-800 space-y-3">
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
              {category === 'strength' && (
                <>
                  <div>
                    <label className="text-[10px] text-neutral-400 uppercase font-semibold block mb-0.5">
                      Typ ćwiczenia:
                    </label>
                    <select
                      value={exerciseType}
                      onChange={(e) => setExerciseType(e.target.value as ExerciseType)}
                      className="w-full bg-white text-gray-900 border border-gray-300 dark:bg-gray-800 dark:text-gray-100 dark:border-gray-700 rounded-lg px-2 py-1.5 text-xs focus:outline-none focus:ring-1 focus:ring-amber-500 focus:border-amber-500 dark:focus:border-amber-400 dark:focus:ring-amber-400 cursor-pointer"
                    >
                      <option value="STRENGTH">Siłowe (FBW)</option>
                      <option value="HYROX_STATION">Stacja Hyrox</option>
                      <option value="INTERVAL_CARDIO">Interwał / Kardio</option>
                      <option value="MOBILITY">Mobility</option>
                    </select>
                  </div>

                  <div>
                    <label className="text-[10px] text-neutral-400 uppercase font-semibold block mb-0.5">
                      Jednostka ciężaru:
                    </label>
                    <select
                      value={unit}
                      onChange={(e) => setUnit(e.target.value as ExerciseUnit)}
                      className="w-full bg-white text-gray-900 border border-gray-300 dark:bg-gray-800 dark:text-gray-100 dark:border-gray-700 rounded-lg px-2 py-1.5 text-xs focus:outline-none focus:ring-1 focus:ring-amber-500 focus:border-amber-500 dark:focus:border-amber-400 dark:focus:ring-amber-400 cursor-pointer"
                    >
                      <option value="kg">kg (kilogramy)</option>
                      <option value="lb">lb (funty)</option>
                      <option value="m">m (metry)</option>
                      <option value="km">km (kilometry)</option>
                    </select>
                  </div>
                </>
              )}

              <div>
                <label className="text-[10px] text-neutral-400 uppercase font-semibold block mb-0.5">
                  Przerwa między seriami:
                </label>
                <div className="flex items-center gap-1">
                  <input
                    type="text"
                    inputMode="decimal"
                    pattern="[0-9]*[.,]?[0-9]*"
                    value={restBetweenSetsSec}
                    onChange={(e) => {
                      const val = e.target.value.replace(',', '.');
                      if (val === '' || /^[0-9]*$/.test(val)) setRestBetweenSetsSec(val);
                    }}
                    className="w-full bg-white text-gray-900 border border-gray-300 dark:bg-gray-800 dark:text-gray-100 dark:border-gray-700 rounded-lg px-2 py-1.5 text-xs font-mono-numbers focus:outline-none focus:ring-1 focus:ring-amber-500 focus:border-amber-500 dark:focus:border-amber-400 dark:focus:ring-amber-400"
                  />
                  <span className="text-[10px] text-neutral-400 font-bold">s</span>
                </div>
              </div>

              <div>
                <label className="text-[10px] text-neutral-400 uppercase font-semibold block mb-0.5">
                  Przerwa po ćwiczeniu:
                </label>
                <div className="flex items-center gap-1">
                  <input
                    type="text"
                    inputMode="decimal"
                    pattern="[0-9]*[.,]?[0-9]*"
                    value={restAfterExerciseSec}
                    onChange={(e) => {
                      const val = e.target.value.replace(',', '.');
                      if (val === '' || /^[0-9]*$/.test(val)) setRestAfterExerciseSec(val);
                    }}
                    className="w-full bg-white text-gray-900 border border-gray-300 dark:bg-gray-800 dark:text-gray-100 dark:border-gray-700 rounded-lg px-2 py-1.5 text-xs font-mono-numbers focus:outline-none focus:ring-1 focus:ring-amber-500 focus:border-amber-500 dark:focus:border-amber-400 dark:focus:ring-amber-400"
                  />
                  <span className="text-[10px] text-neutral-400 font-bold">s</span>
                </div>
              </div>
            </div>

            {/* Tempo i Wskazówki */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 pt-1">
              <div>
                <label className="text-[10px] text-neutral-400 uppercase font-semibold block mb-0.5">
                  Tempo / Rytm (np. 3-0-1-0 lub Narastające):
                </label>
                <input
                  type="text"
                  placeholder="np. 3-1-1-0"
                  value={tempo}
                  onChange={(e) => setTempo(e.target.value)}
                  className="w-full bg-white text-gray-900 border border-gray-300 dark:bg-gray-800 dark:text-gray-100 dark:border-gray-700 rounded-lg px-2.5 py-1.5 text-xs font-mono-numbers focus:outline-none focus:ring-1 focus:ring-amber-500 focus:border-amber-500 dark:focus:border-amber-400 dark:focus:ring-amber-400 placeholder:text-gray-400 dark:placeholder:text-neutral-500"
                />
              </div>

              <div>
                <label className="text-[10px] text-neutral-400 uppercase font-semibold block mb-0.5">
                  Wskazówka techniczna / taktyka:
                </label>
                <input
                  type="text"
                  placeholder={
                    category === 'cardio'
                      ? 'np. Stała kadencja 180 spm, strefa tlenowa Z2'
                      : 'np. Retrakcja łopatek, pełny wyprost w biodrze...'
                  }
                  value={techniqueNotes}
                  onChange={(e) => setTechniqueNotes(e.target.value)}
                  className="w-full bg-white text-gray-900 border border-gray-300 dark:bg-gray-800 dark:text-gray-100 dark:border-gray-700 rounded-lg px-2.5 py-1.5 text-xs focus:outline-none focus:ring-1 focus:ring-amber-500 focus:border-amber-500 dark:focus:border-amber-400 dark:focus:ring-amber-400 placeholder:text-gray-400 dark:placeholder:text-neutral-500"
                />
              </div>
            </div>

            {/* Opcjonalne dodatkowe parametry biegowe dla ćwiczeń siłowych / hybrydowych */}
            {category === 'strength' && (
              <div className="pt-2 border-t border-neutral-800/80">
                <label className="flex items-center gap-2 cursor-pointer select-none">
                  <input
                    type="checkbox"
                    checked={enableRunningMetrics}
                    onChange={(e) => setEnableRunningMetrics(e.target.checked)}
                    className="w-4 h-4 rounded text-amber-400 bg-white dark:bg-gray-800 border-gray-300 dark:border-gray-700 focus:ring-0 cursor-pointer"
                  />
                  <span className="text-xs font-bold text-neutral-200">
                    Włącz dodatkowe parametry biegowe (Dystans, Tempo, HR)
                  </span>
                </label>

                {enableRunningMetrics && (
                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5 mt-2.5 p-2.5 rounded-xl bg-neutral-900 border border-neutral-800 animate-in fade-in">
                    <div>
                      <label className="text-[10px] text-neutral-400 block mb-0.5">Dystans:</label>
                      <div className="flex items-center gap-1">
                        <input
                          type="text"
                          inputMode="decimal"
                          pattern="[0-9]*[.,]?[0-9]*"
                          value={targetDistance}
                          onChange={(e) => {
                            const val = e.target.value.replace(',', '.');
                            if (val === '' || /^[0-9]*\.?[0-9]*$/.test(val)) setTargetDistance(val);
                          }}
                          className="w-24 min-w-[80px] bg-white text-gray-900 border border-gray-300 dark:bg-gray-800 dark:text-gray-100 dark:border-gray-700 rounded-lg px-2 py-1 text-xs font-mono-numbers focus:outline-none focus:ring-1 focus:ring-amber-500 focus:border-amber-500 dark:focus:border-amber-400 dark:focus:ring-amber-400 appearance-none [&::-webkit-inner-spin-button]:appearance-none [&::-webkit-outer-spin-button]:appearance-none"
                          placeholder="np. 800"
                        />
                        <select
                          value={distanceUnit}
                          onChange={(e) => setDistanceUnit(e.target.value as 'km' | 'm')}
                          className="bg-white text-gray-900 border border-gray-300 dark:bg-gray-800 dark:text-gray-100 dark:border-gray-700 rounded-lg px-1.5 py-1 text-xs cursor-pointer focus:outline-none focus:ring-1 focus:ring-amber-500 focus:border-amber-500 dark:focus:border-amber-400 dark:focus:ring-amber-400 shrink-0"
                        >
                          <option value="m">m</option>
                          <option value="km">km</option>
                        </select>
                      </div>
                    </div>

                    <div>
                      <label className="text-[10px] text-neutral-400 block mb-0.5">Tempo docelowe:</label>
                      <input
                        type="text"
                        value={targetPace}
                        onChange={(e) => setTargetPace(e.target.value)}
                        className="w-full bg-white text-gray-900 border border-gray-300 dark:bg-gray-800 dark:text-gray-100 dark:border-gray-700 rounded-lg px-2 py-1 text-xs font-mono-numbers focus:outline-none focus:ring-1 focus:ring-amber-500 focus:border-amber-500 dark:focus:border-amber-400 dark:focus:ring-amber-400 placeholder:text-gray-400 dark:placeholder:text-neutral-500"
                        placeholder="np. 4:15 min/km"
                      />
                    </div>

                    <div>
                      <label className="text-[10px] text-neutral-400 block mb-0.5">Docelowe HR (bpm):</label>
                      <input
                        type="text"
                        inputMode="decimal"
                        pattern="[0-9]*[.,]?[0-9]*"
                        value={targetHR}
                        onChange={(e) => {
                          const val = e.target.value.replace(',', '.');
                          if (val === '' || /^[0-9]*$/.test(val)) setTargetHR(val);
                        }}
                        className="w-full bg-white text-gray-900 border border-gray-300 dark:bg-gray-800 dark:text-gray-100 dark:border-gray-700 rounded-lg px-2 py-1 text-xs font-mono-numbers focus:outline-none focus:ring-1 focus:ring-amber-500 focus:border-amber-500 dark:focus:border-amber-400 dark:focus:ring-amber-400 placeholder:text-gray-400 dark:placeholder:text-neutral-500"
                        placeholder="np. 165"
                      />
                    </div>
                  </div>
                )}
              </div>
            )}
          </div>

          {/* Form Action Buttons at bottom of scrollable content */}
          <div className="mt-8 pt-4 border-t border-neutral-800 flex items-center justify-end gap-2.5">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2.5 rounded-xl bg-neutral-800 hover:bg-neutral-700 text-neutral-300 text-xs font-bold transition-colors cursor-pointer"
            >
              Anuluj
            </button>
            <button
              type="submit"
              className="px-5 py-2.5 rounded-xl bg-amber-400 hover:bg-amber-300 text-black text-xs font-black uppercase tracking-wider transition-all shadow-md shadow-amber-400/20 cursor-pointer flex items-center gap-1.5"
            >
              <Check className="w-4 h-4 stroke-[3]" />
              <span>{isEditing ? 'Zapisz Zmiany' : 'Wstaw do Planu'}</span>
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};

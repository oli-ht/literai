export type ActivityKind =
  | 'phonics-match'
  | 'phonics-draw'
  | 'buddy'
  | 'reading'
  | 'story'
  | 'analyzer';

export interface Activity {
  id: string;
  kind: ActivityKind;
  title: string;
  detail: string;
  score?: number;
  at: string;
}

export interface ProgressState {
  activities: Activity[];
  totals: Record<ActivityKind, number>;
}

const STORAGE_KEY = 'literai-progress-v1';

const emptyTotals = (): Record<ActivityKind, number> => ({
  'phonics-match': 0,
  'phonics-draw': 0,
  buddy: 0,
  reading: 0,
  story: 0,
  analyzer: 0,
});

const emptyState = (): ProgressState => ({
  activities: [],
  totals: emptyTotals(),
});

export function loadProgress(): ProgressState {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return emptyState();
    const parsed = JSON.parse(raw) as ProgressState;
    return {
      activities: Array.isArray(parsed.activities) ? parsed.activities : [],
      totals: { ...emptyTotals(), ...(parsed.totals || {}) },
    };
  } catch {
    return emptyState();
  }
}

export function recordActivity(entry: Omit<Activity, 'id' | 'at'>): ProgressState {
  const current = loadProgress();
  const activity: Activity = {
    ...entry,
    id: `${Date.now()}-${Math.random().toString(36).slice(2, 8)}`,
    at: new Date().toISOString(),
  };
  const next: ProgressState = {
    activities: [activity, ...current.activities].slice(0, 40),
    totals: {
      ...current.totals,
      [entry.kind]: (current.totals[entry.kind] || 0) + 1,
    },
  };
  localStorage.setItem(STORAGE_KEY, JSON.stringify(next));
  window.dispatchEvent(new Event('literai-progress'));
  return next;
}

export function clearProgress(): ProgressState {
  const next = emptyState();
  localStorage.setItem(STORAGE_KEY, JSON.stringify(next));
  window.dispatchEvent(new Event('literai-progress'));
  return next;
}

export const KIND_LABELS: Record<ActivityKind, string> = {
  'phonics-match': 'Word Match',
  'phonics-draw': 'Word Drawing',
  buddy: 'Talking Buddy',
  reading: 'Reading practice',
  story: 'Story prompts',
  analyzer: 'Reading level',
};

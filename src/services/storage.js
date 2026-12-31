/**
 * LocalStorage persistence layer for "The Unwritten".
 * Keeps unfinished drafts auto-saved across refreshes/closures,
 * assigns sequential unique archive numbers (No. 001, 002, ...),
 * preserves each sheet's paper style & ink color, and persists preferences.
 */

const DRAFT_KEY = 'the_unwritten_active_draft_v1';
const ARCHIVE_KEY = 'the_unwritten_archive_v1';
const SETTINGS_KEY = 'the_unwritten_settings_v2';
const SEEDED_KEY = 'the_unwritten_seeded_v1';

export const DEFAULT_SETTINGS = {
  muted: false,
  paperStyle: 'ivory',
  inkColor: 'black',
  ambient: 'silent', // 'silent' | 'rain' | 'clock' | 'fireplace'
  useWaxSeal: true,
  confirmBeforeFinish: true,
};

const SEEDED_LETTERS = [
  {
    id: 'seed-1949-station',
    number: 2,
    paperStyle: 'parchment',
    inkColor: 'blue',
    content:
      'November 2, 1949\n\nThe late train departs at eleven-forty.\nKeep the spare key beneath the green tin, and do not\nwait up for the fog to lift from the river road.\n\nI will write again from the coast—\nno corrections, only the truth as it fell.',
    createdAt: new Date('1949-11-02T20:42:00').toISOString(),
    completedAt: new Date('1949-11-02T20:48:00').toISOString(),
    wordCount: 45,
    charCount: 235,
    rotation: 1.8,
    sealed: true,
    isSeed: true,
  },
  {
    id: 'seed-1947-mercer',
    number: 1,
    paperStyle: 'weathered',
    inkColor: 'black',
    content:
      'October 14, 1947\n\nRain has been tapping at the north window since four.\nThe radiator hums its usual impatient tune, and the\nlamp leaves a warm circle across the walnut.\n\nIf you write a thing without looking back, you\ndiscover what you actually meant before caution\narrived to tidy it away.\n\n— Left under the brass paperweight.',
    createdAt: new Date('1947-10-14T22:15:00').toISOString(),
    completedAt: new Date('1947-10-14T22:24:00').toISOString(),
    wordCount: 53,
    charCount: 304,
    rotation: -2.2,
    sealed: true,
    isSeed: true,
  },
];

function safeParse(raw, fallback) {
  try {
    return raw ? JSON.parse(raw) : fallback;
  } catch {
    return fallback;
  }
}

export function countWords(text) {
  const trimmed = (text || '').trim();
  if (!trimmed) return 0;
  return trimmed.split(/\s+/).length;
}

function normalizeArchiveNumbers(list) {
  if (!Array.isArray(list)) return [];
  const total = list.length;
  return list.map((item, idx) => ({
    ...item,
    number: item.number || total - idx,
    paperStyle: item.paperStyle || 'parchment',
    inkColor: item.inkColor || 'black',
  }));
}

export function loadDraft() {
  try {
    const draft = safeParse(localStorage.getItem(DRAFT_KEY), null);
    if (draft && typeof draft.content === 'string') {
      return {
        ...draft,
        paperStyle: draft.paperStyle || 'ivory',
        inkColor: draft.inkColor || 'black',
      };
    }
  } catch {
    // Ignore storage errors
  }
  return null;
}

export function saveDraft(draft) {
  try {
    if (!draft) {
      localStorage.removeItem(DRAFT_KEY);
      return;
    }
    localStorage.setItem(DRAFT_KEY, JSON.stringify(draft));
  } catch {
    // Ignore quota errors
  }
}

export function clearDraft() {
  try {
    localStorage.removeItem(DRAFT_KEY);
  } catch {
    // Ignore
  }
}

export function loadArchive() {
  try {
    const wasSeeded = localStorage.getItem(SEEDED_KEY) === 'true';
    const existing = safeParse(localStorage.getItem(ARCHIVE_KEY), null);

    if (Array.isArray(existing)) {
      return normalizeArchiveNumbers(existing);
    }

    if (!wasSeeded) {
      localStorage.setItem(SEEDED_KEY, 'true');
      localStorage.setItem(ARCHIVE_KEY, JSON.stringify(SEEDED_LETTERS));
      return SEEDED_LETTERS;
    }
  } catch {
    return SEEDED_LETTERS;
  }
  return [];
}

export function saveArchive(papers) {
  try {
    localStorage.setItem(ARCHIVE_KEY, JSON.stringify(papers));
    localStorage.setItem(SEEDED_KEY, 'true');
  } catch {
    // Ignore quota errors
  }
}

export function archivePaper(draft, { sealed = true } = {}) {
  const content = (draft?.content || '').trimEnd();
  if (!content.trim()) return loadArchive();

  const existing = loadArchive();
  const maxNum = existing.reduce((max, item) => Math.max(max, Number(item.number) || 0), 0);

  const entry = {
    id: draft?.id || `letter-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
    number: maxNum + 1,
    paperStyle: draft?.paperStyle || 'ivory',
    inkColor: draft?.inkColor || 'black',
    content,
    createdAt: draft?.createdAt || new Date().toISOString(),
    completedAt: new Date().toISOString(),
    wordCount: countWords(content),
    charCount: content.length,
    rotation: Number(((Math.random() - 0.5) * 6).toFixed(2)),
    sealed,
    isSeed: false,
  };

  const next = [entry, ...existing];
  saveArchive(next);
  clearDraft();
  return next;
}

export function deleteArchivedPaper(id) {
  const existing = loadArchive();
  const next = existing.filter((item) => item.id !== id);
  saveArchive(next);
  return next;
}

export function loadSettings() {
  const stored = safeParse(localStorage.getItem(SETTINGS_KEY), null);
  return {
    ...DEFAULT_SETTINGS,
    ...(stored && typeof stored === 'object' ? stored : {}),
  };
}

export function saveSettings(settings) {
  try {
    localStorage.setItem(SETTINGS_KEY, JSON.stringify(settings));
  } catch {
    // Ignore
  }
}

export function getPaperExcerpt(content, maxLen = 110) {
  const compact = (content || '').replace(/\s+/g, ' ').trim();
  if (compact.length <= maxLen) return compact;
  return `${compact.slice(0, maxLen).trim()}…`;
}

export { formatArchiveNumber, formatVintageDateOnly as formatVintageDate, formatVintageDateTime } from '../utils/paperUtils';

import React, { useCallback, useEffect, useRef, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { DeskEnvironment } from './components/DeskEnvironment';
import { FreshPaperStack, ArchivePaperStack } from './components/PaperStack';
import { VintageTypewriter } from './components/VintageTypewriter';
import { WritingView } from './components/WritingView';
import { FoldingTransition } from './components/FoldingTransition';
import { ArchiveDrawer } from './components/ArchiveDrawer';
import { SettingsDrawer } from './components/SettingsDrawer';
import { DeskHeader, PermanentInkToast } from './components/DeskControls';
import {
  archivePaper,
  countWords,
  deleteArchivedPaper,
  loadArchive,
  loadDraft,
  loadSettings,
  saveDraft,
  saveSettings,
} from './services/storage';
import { appendPermanentChar, MAX_COLS, MAX_LINES } from './utils/paperUtils';
import { soundEngine } from './services/soundEngine';

const BELL_OFFSET = 8;

function createNewDraft(paperStyle = 'ivory', inkColor = 'black') {
  return {
    id: `draft-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
    content: '',
    paperStyle,
    inkColor,
    createdAt: new Date().toISOString(),
    updatedAt: new Date().toISOString(),
  };
}

export default function App() {
  const [draft, setDraft] = useState(() => loadDraft());
  const [archive, setArchive] = useState(() => loadArchive());
  const [settings, setSettings] = useState(() => {
    const loaded = loadSettings();
    soundEngine.setMuted(Boolean(loaded.muted));
    soundEngine.setAmbient(loaded.ambient || 'silent');
    return loaded;
  });

  // View state: 'desk' | 'loading' | 'writing' | 'folding' | 'archive'
  const [view, setView] = useState('desk');
  const [settingsOpen, setSettingsOpen] = useState(false);
  const [showFinishConfirm, setShowFinishConfirm] = useState(false);
  const [isEjecting, setIsEjecting] = useState(false);
  const [foldingSnapshot, setFoldingSnapshot] = useState(null);
  const [savedAt, setSavedAt] = useState(() => loadDraft()?.updatedAt || null);

  // Mechanical tactile state
  const [strikeTick, setStrikeTick] = useState(0);
  const [carriageReturnActive, setCarriageReturnActive] = useState(false);
  const [marginWarning, setMarginWarning] = useState(false);
  const [lockedShake, setLockedShake] = useState(false);
  const [toastMsg, setToastMsg] = useState('');

  const returnTimerRef = useRef(null);
  const shakeTimerRef = useRef(null);
  const toastTimerRef = useRef(null);
  const bellRangForLineRef = useRef(-1);

  const nextArchiveNumber =
    archive.reduce((max, item) => Math.max(max, Number(item.number) || 0), 0) + 1;

  const persistSettings = useCallback((updater) => {
    setSettings((prev) => {
      const next = typeof updater === 'function' ? updater(prev) : { ...prev, ...updater };
      saveSettings(next);
      return next;
    });
  }, []);

  const showLockedFeedback = useCallback((msg = 'Ink is permanent — no backspace') => {
    soundEngine.playLocked();
    setLockedShake(true);
    setToastMsg(msg);
    clearTimeout(shakeTimerRef.current);
    clearTimeout(toastTimerRef.current);
    shakeTimerRef.current = setTimeout(() => setLockedShake(false), 260);
    toastTimerRef.current = setTimeout(() => setToastMsg(''), 1750);
  }, []);

  const commitDraft = useCallback(
    (updater) => {
      setDraft((prev) => {
        const base = prev || createNewDraft(settings.paperStyle, settings.inkColor);
        const next = updater(base);
        const stamped = { ...next, updatedAt: new Date().toISOString() };
        saveDraft(stamped);
        setSavedAt(stamped.updatedAt);
        return stamped;
      });
    },
    [settings.paperStyle, settings.inkColor]
  );

  const handleTriggerReturn = useCallback(() => {
    if (view !== 'writing' || showFinishConfirm || settingsOpen) return;

    const currentLines = (draft?.content || '').split('\n');
    if (currentLines.length >= MAX_LINES) {
      showLockedFeedback('Bottom of sheet reached — finish this paper');
      return;
    }

    soundEngine.playCarriageReturn();
    setCarriageReturnActive(true);
    setMarginWarning(false);
    bellRangForLineRef.current = -1;
    clearTimeout(returnTimerRef.current);
    returnTimerRef.current = setTimeout(() => setCarriageReturnActive(false), 260);
    commitDraft((curr) => ({ ...curr, content: `${curr.content}\n` }));
  }, [view, showFinishConfirm, settingsOpen, draft, commitDraft, showLockedFeedback]);

  const handleCharacterInput = useCallback(
    (key, isModifierCombo = false) => {
      if (view !== 'writing' || isEjecting || showFinishConfirm || settingsOpen) return;

      if (isModifierCombo) {
        const lower = key.toLowerCase();
        if (['z', 'y', 'x', 'v', 'a'].includes(lower)) {
          showLockedFeedback('No undo, cut, or paste — type forward');
        }
        return;
      }

      if (key === 'Backspace' || key === 'Delete') {
        showLockedFeedback('No backspace — every word stays');
        return;
      }

      if (
        ['ArrowLeft', 'ArrowRight', 'ArrowUp', 'ArrowDown', 'Home', 'End', 'PageUp', 'PageDown'].includes(key)
      ) {
        showLockedFeedback('The ribbon moves only forward');
        return;
      }

      if (key === 'Escape') {
        setView('desk');
        return;
      }

      if (key === 'Enter') {
        handleTriggerReturn();
        return;
      }

      if (key === 'Tab') {
        soundEngine.playSpace();
        commitDraft((curr) => {
          let nextText = curr.content;
          for (let i = 0; i < 4; i += 1) {
            const res = appendPermanentChar(nextText, ' ', MAX_COLS, MAX_LINES);
            if (res.atPageLimit) break;
            nextText = res.content;
          }
          return { ...curr, content: nextText };
        });
        return;
      }

      if (key.length !== 1) return;

      // Predict whether we can fit another character on this physical sheet
      const check = appendPermanentChar(draft?.content || '', key, MAX_COLS, MAX_LINES);
      if (check.atPageLimit) {
        showLockedFeedback('End of sheet — finish this paper to continue');
        return;
      }

      if (key === ' ') {
        soundEngine.playSpace();
      } else {
        soundEngine.playKey();
      }

      setStrikeTick((t) => t + 1);

      if (check.wrapped) {
        soundEngine.playCarriageReturn();
        setCarriageReturnActive(true);
        setMarginWarning(false);
        bellRangForLineRef.current = -1;
        clearTimeout(returnTimerRef.current);
        returnTimerRef.current = setTimeout(() => setCarriageReturnActive(false), 260);
      } else {
        const lines = check.content.split('\n');
        const lineIndex = lines.length - 1;
        const lineLen = lines[lineIndex].length;
        if (lineLen >= MAX_COLS - BELL_OFFSET) {
          setMarginWarning(true);
          if (bellRangForLineRef.current !== lineIndex) {
            bellRangForLineRef.current = lineIndex;
            soundEngine.playBell();
          }
        } else {
          setMarginWarning(false);
        }
      }

      commitDraft((curr) => {
        const res = appendPermanentChar(curr.content, key, MAX_COLS, MAX_LINES);
        return { ...curr, content: res.content };
      });
    },
    [view, isEjecting, showFinishConfirm, settingsOpen, draft, commitDraft, handleTriggerReturn, showLockedFeedback]
  );

  // Global physical keyboard capture during writing mode
  useEffect(() => {
    if (view !== 'writing') return undefined;

    const onKeyDown = (e) => {
      if (showFinishConfirm) {
        if (e.key === 'Escape') setShowFinishConfirm(false);
        return;
      }
      if (settingsOpen) {
        if (e.key === 'Escape') setSettingsOpen(false);
        return;
      }

      const mod = e.metaKey || e.ctrlKey;
      if (
        e.key === 'Backspace' ||
        e.key === 'Delete' ||
        e.key === ' ' ||
        e.key === 'Tab' ||
        e.key.startsWith('Arrow') ||
        (mod && ['z', 'y', 'x', 'v', 'a'].includes(e.key.toLowerCase()))
      ) {
        e.preventDefault();
      }
      if (e.altKey) return;
      handleCharacterInput(e.key, mod);
    };

    const onPaste = (e) => {
      e.preventDefault();
      showLockedFeedback('No paste — every word must be struck by hand');
    };

    window.addEventListener('keydown', onKeyDown);
    window.addEventListener('paste', onPaste);
    return () => {
      window.removeEventListener('keydown', onKeyDown);
      window.removeEventListener('paste', onPaste);
    };
  }, [view, showFinishConfirm, settingsOpen, handleCharacterInput, showLockedFeedback]);

  useEffect(() => {
    return () => {
      clearTimeout(returnTimerRef.current);
      clearTimeout(shakeTimerRef.current);
      clearTimeout(toastTimerRef.current);
    };
  }, []);

  const handleToggleMute = () => {
    soundEngine.init();
    persistSettings((prev) => {
      const nextMuted = !prev.muted;
      soundEngine.setMuted(nextMuted);
      return { ...prev, muted: nextMuted };
    });
  };

  const handleChangePaperStyle = (styleId) => {
    soundEngine.init();
    persistSettings({ paperStyle: styleId });
    if (draft) {
      commitDraft((curr) => ({ ...curr, paperStyle: styleId }));
    }
  };

  const handleChangeInkColor = (inkId) => {
    soundEngine.init();
    persistSettings({ inkColor: inkId });
    if (draft) {
      commitDraft((curr) => ({ ...curr, inkColor: inkId }));
    }
  };

  const handleChangeAmbient = (mode) => {
    soundEngine.init();
    soundEngine.setAmbient(mode, { autoInit: true });
    persistSettings({ ambient: mode });
  };

  const handleToggleSetting = (key) => {
    soundEngine.init();
    persistSettings((prev) => ({ ...prev, [key]: !prev[key] }));
  };

  const handlePullFreshSheet = () => {
    soundEngine.init();
    if (settings.ambient !== 'silent' && !settings.muted) {
      soundEngine.setAmbient(settings.ambient, { autoInit: true });
    }
    soundEngine.playPaperFeed();

    if (draft) {
      setView('writing');
      return;
    }

    const fresh = createNewDraft(settings.paperStyle, settings.inkColor);
    setDraft(fresh);
    saveDraft(fresh);
    setSavedAt(fresh.updatedAt);
    setMarginWarning(false);
    bellRangForLineRef.current = -1;
    setView('loading');

    setTimeout(() => {
      setView('writing');
    }, 520);
  };

  const handleResumeDraft = () => {
    soundEngine.init();
    if (settings.ambient !== 'silent' && !settings.muted) {
      soundEngine.setAmbient(settings.ambient, { autoInit: true });
    }
    soundEngine.playPaperFeed();
    setView('writing');
  };

  const beginFoldSequence = useCallback(() => {
    if (!draft || !draft.content.trim()) return;
    setShowFinishConfirm(false);
    soundEngine.playPaperFeed();
    setIsEjecting(true);
    setFoldingSnapshot({ ...draft, number: nextArchiveNumber });

    setTimeout(() => {
      soundEngine.playPaperFold();
      setIsEjecting(false);
      setView('folding');
    }, 480);
  }, [draft, nextArchiveNumber]);

  const handleRequestFinish = () => {
    if (!draft || !draft.content.trim()) return;
    if (settings.confirmBeforeFinish) {
      setShowFinishConfirm(true);
    } else {
      beginFoldSequence();
    }
  };

  const handleFoldingComplete = useCallback(() => {
    if (foldingSnapshot) {
      const nextArchive = archivePaper(foldingSnapshot, { sealed: settings.useWaxSeal });
      setArchive(nextArchive);
      setDraft(null);
      setSavedAt(null);
      setFoldingSnapshot(null);
      setMarginWarning(false);
      bellRangForLineRef.current = -1;
    }
    setView('desk');
  }, [foldingSnapshot, settings.useWaxSeal]);

  const handleOpenArchive = () => {
    soundEngine.init();
    soundEngine.playPaperUnfold();
    setView('archive');
  };

  const handleDeletePaper = (id) => {
    const next = deleteArchivedPaper(id);
    setArchive(next);
  };

  const activePaperStyle = draft?.paperStyle || settings.paperStyle || 'ivory';
  const activeInkColor = draft?.inkColor || settings.inkColor || 'black';
  const hasSheetOnDesk = Boolean(draft) && view !== 'folding';
  const wordCount = countWords(draft?.content || '');

  return (
    <div className="desk-stage">
      {/* Ambient 1940s walnut wood desk, warm light, dust motes & props */}
      <DeskEnvironment />

      {/* Top header visible on desk home */}
      {(view === 'desk' || view === 'loading') && (
        <DeskHeader
          muted={Boolean(settings.muted)}
          onToggleMute={handleToggleMute}
          onOpenSettings={() => setSettingsOpen(true)}
          view={view}
          hasDraft={Boolean(draft)}
          onResumeDraft={handleResumeDraft}
        />
      )}

      {/* Permanent-ink lockout stamp toast */}
      <PermanentInkToast message={toastMsg} />

      {/* Home Writing Desk view */}
      <main className="desk-main" aria-hidden={view === 'writing'}>
        <FreshPaperStack
          onPullSheet={handlePullFreshSheet}
          disabled={view !== 'desk'}
          hasActiveDraft={Boolean(draft)}
          paperStyleId={activePaperStyle}
        />

        <VintageTypewriter
          hasSheetLoaded={hasSheetOnDesk}
          isPullingIn={view === 'loading'}
          content={draft?.content || ''}
          createdAt={draft?.createdAt}
          paperStyleId={activePaperStyle}
          inkColorId={activeInkColor}
          onResumeClick={handleResumeDraft}
        />

        <ArchivePaperStack
          papers={archive}
          onOpenArchive={handleOpenArchive}
          disabled={view !== 'desk'}
        />
      </main>

      {/* Whispering desk hint when idle */}
      <AnimatePresence>
        {view === 'desk' && (
          <div key="hint-wrap" className="desk-hint-wrap">
            <motion.div
              key="hint"
              className="desk-hint"
              initial={{ opacity: 0, y: 12 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: 8 }}
              transition={{ delay: 0.4, duration: 0.5 }}
            >
              {draft
                ? 'An unfinished sheet waits in the carriage — click it to resume.'
                : 'Click a fresh sheet on the left to begin. No backspace. Every word stays.'}
            </motion.div>
          </div>
        )}
      </AnimatePresence>

      {/* Full-Screen Intimate Close-Up Writing View */}
      <AnimatePresence>
        {view === 'writing' && draft && (
          <WritingView
            draft={draft}
            nextNumber={nextArchiveNumber}
            wordCount={wordCount}
            savedAt={savedAt}
            isEjecting={isEjecting}
            activeLineWarning={marginWarning}
            strikeTick={strikeTick}
            carriageReturnActive={carriageReturnActive}
            lockedShake={lockedShake}
            muted={Boolean(settings.muted)}
            showFinishConfirm={showFinishConfirm}
            onToggleMute={handleToggleMute}
            onOpenSettings={() => setSettingsOpen(true)}
            onBackToDesk={() => setView('desk')}
            onRequestFinish={handleRequestFinish}
            onCancelFinish={() => setShowFinishConfirm(false)}
            onConfirmFinish={beginFoldSequence}
            onReturnLeverClick={handleTriggerReturn}
          />
        )}
      </AnimatePresence>

      {/* Physical 3D paper-folding + wax seal stamp transition */}
      {view === 'folding' && foldingSnapshot && (
        <FoldingTransition
          content={foldingSnapshot.content}
          createdAt={foldingSnapshot.createdAt}
          paperStyle={foldingSnapshot.paperStyle}
          inkColor={foldingSnapshot.inkColor}
          nextNumber={foldingSnapshot.number}
          useWaxSeal={Boolean(settings.useWaxSeal)}
          onComplete={handleFoldingComplete}
        />
      )}

      {/* Read-only archive folio with PDF export */}
      <AnimatePresence>
        {view === 'archive' && (
          <ArchiveDrawer
            papers={archive}
            onClose={() => setView('desk')}
            onDeletePaper={handleDeletePaper}
          />
        )}
      </AnimatePresence>

      {/* Paper Style, Ink Colour & Ambient Atmosphere Preferences */}
      <AnimatePresence>
        {settingsOpen && (
          <SettingsDrawer
            settings={settings}
            activePaperStyle={activePaperStyle}
            activeInkColor={activeInkColor}
            onChangePaperStyle={handleChangePaperStyle}
            onChangeInkColor={handleChangeInkColor}
            onChangeAmbient={handleChangeAmbient}
            onToggleSetting={handleToggleSetting}
            onClose={() => setSettingsOpen(false)}
          />
        )}
      </AnimatePresence>
    </div>
  );
}

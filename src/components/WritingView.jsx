import React, { useMemo } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import {
  ArrowLeft,
  Check,
  SlidersHorizontal,
  Volume2,
  VolumeX,
} from 'lucide-react';
import {
  MAX_COLS,
  MAX_LINES,
  buildPaperSurfaceStyle,
  formatArchiveNumber,
  formatVintageDateTime,
  getInkColor,
  getPaperStyle,
} from '../utils/paperUtils';

const CHAR_STEP_PX = 2.6;

/**
 * Deterministic subtle ribbon-ink impression variance per character.
 */
function charInkStyle(lineIdx, charIdx, ch, inkShadow) {
  const hash = ((lineIdx + 1) * 73856093) ^ ((charIdx + 1) * 19349663) ^ ch.charCodeAt(0);
  const yShift = (((Math.abs(hash) % 9) - 4) * 0.08).toFixed(2);
  const opacity = (0.86 + ((Math.abs(hash >> 3) % 13) / 100)).toFixed(2);
  return {
    transform: `translateY(${yShift}px)`,
    opacity,
    textShadow: `0 0 0.45px ${inkShadow}`,
  };
}

/**
 * Full-screen intimate writing view:
 * Shows the full sheet occupying the screen with ONLY the top working edge of the
 * typewriter (platen roller, paper bail bar, typebar strike bay, margin bell,
 * return lever, and a tiny warm focused typing lamp) positioned beneath the paper.
 */
export function WritingView({
  draft,
  nextNumber,
  wordCount,
  savedAt,
  isEjecting,
  activeLineWarning,
  strikeTick,
  carriageReturnActive,
  lockedShake,
  muted,
  showFinishConfirm,
  onToggleMute,
  onOpenSettings,
  onBackToDesk,
  onRequestFinish,
  onCancelFinish,
  onConfirmFinish,
  onReturnLeverClick,
}) {
  const content = draft?.content || '';
  const paperStyleId = draft?.paperStyle || 'ivory';
  const inkColorId = draft?.inkColor || 'black';

  const paperTheme = getPaperStyle(paperStyleId);
  const inkTheme = getInkColor(inkColorId);
  const paperSurface = useMemo(() => buildPaperSurfaceStyle(paperStyleId), [paperStyleId]);

  const lines = useMemo(() => content.split('\n'), [content]);
  const currentLine = lines[lines.length - 1] || '';
  const currentCol = Math.min(currentLine.length, MAX_COLS);
  const lineCount = lines.length;
  const nearPageBottom = lineCount >= MAX_LINES - 3;

  // Platen carriage glides horizontally slightly with each character
  const carriageOffsetX = (MAX_COLS / 2 - currentCol) * CHAR_STEP_PX;

  // Light spotlight coordinates gently track the typed column along the active line
  const spotlightLeftPct = 14 + (currentCol / MAX_COLS) * 72;

  // Ribbon spool subtle rotation
  const spoolRotation = content.length * 14;
  const rulerTicks = useMemo(() => Array.from({ length: 61 }, (_, i) => i), []);

  // Scroll the sheet smoothly upward once content exceeds visible page window
  const lineHeightPx = 28;
  const visibleBeforeScroll = 14;
  const extraLines = Math.max(0, lineCount - visibleBeforeScroll);
  const scrollOffsetPx = extraLines * lineHeightPx;

  return (
    <motion.section
      id="fullscreen-writing-view"
      className={`ws-overlay ${lockedShake ? 'tw-machine--locked-shake' : ''}`}
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      transition={{ duration: 0.42, ease: [0.22, 0.61, 0.36, 1] }}
      onContextMenu={(e) => e.preventDefault()}
      aria-label="Full-screen typewriter writing view"
    >
      {/* Atmospheric warm desk vignette surrounding the sheet */}
      <div className="ws-vignette" aria-hidden="true" />

      {/* Main full-screen paper + close-up platen assembly */}
      <div className="ws-desk-frame">
        {/* Sheet Window — holds the crisp full-width writing sheet */}
        <div className="ws-paper-viewport">
          <motion.div
            id="active-typewriter-paper"
            className="ws-paper-sheet"
            style={{
              ...paperSurface,
              color: inkTheme.hex,
            }}
            initial={{ y: 120, opacity: 0.25, scale: 0.94 }}
            animate={
              isEjecting
                ? { y: -620, opacity: 0, scale: 0.95 }
                : { y: 0, opacity: 1, scale: 1 }
            }
            transition={
              isEjecting
                ? { duration: 0.56, ease: [0.32, 0, 0.67, 0] }
                : { duration: 0.58, ease: [0.22, 0.74, 0.26, 1] }
            }
          >
            {/* Subtle warm reading-light cone tracking the typing line */}
            <div
              className="ws-typing-light-beam"
              style={{
                background: `radial-gradient(ellipse 38% 120px at ${spotlightLeftPct}% 88%, rgba(255, 224, 152, 0.34) 0%, rgba(255, 204, 118, 0.12) 48%, transparent 78%)`,
              }}
              aria-hidden="true"
            />

            {/* Right margin indicator rule */}
            <div
              className={`ws-margin-rule ${activeLineWarning ? 'ws-margin-rule--warn' : ''}`}
              aria-hidden="true"
            />

            {/* Paper content container scrolling smoothly behind the platen */}
            <div
              className="ws-paper-scroll"
              style={{
                transform: `translateY(-${scrollOffsetPx}px)`,
              }}
            >
              <header className="ws-paper-header">
                <div className="ws-paper-header__left">
                  <span className="ws-paper-num">{formatArchiveNumber(nextNumber)}</span>
                  <span className="ws-paper-dot">·</span>
                  <span>{formatVintageDateTime(draft?.createdAt)}</span>
                </div>
                <div className="ws-paper-header__right">
                  <span>{paperTheme.label}</span>
                  <span className="ws-paper-dot">·</span>
                  <span style={{ color: inkTheme.hex, opacity: 0.75 }}>{inkTheme.label}</span>
                </div>
              </header>

              <div className="ws-paper-body" aria-live="polite">
                {lines.map((line, lineIdx) => {
                  const isLastLine = lineIdx === lines.length - 1;
                  return (
                    <div
                      key={lineIdx}
                      className={`ws-paper-line ${isLastLine ? 'ws-paper-line--active' : ''}`}
                    >
                      {Array.from(line).map((ch, charIdx) => (
                        <span
                          key={charIdx}
                          className="ws-char"
                          style={charInkStyle(lineIdx, charIdx, ch, inkTheme.shadow)}
                        >
                          {ch}
                        </span>
                      ))}
                      {isLastLine && !isEjecting && (
                        <span
                          className="ws-caret"
                          style={{
                            backgroundColor: inkTheme.caret,
                            boxShadow: `0 0 8px ${inkTheme.caret}`,
                          }}
                          aria-hidden="true"
                        />
                      )}
                    </div>
                  );
                })}
                {content.length === 0 && (
                  <p className="ws-placeholder-whisper" aria-hidden="true">
                    Begin typing. No backspace, no delete, no undo—every word stays.
                  </p>
                )}
              </div>
            </div>

            {/* Bottom shadow cast onto the paper where it feeds behind the platen */}
            <div className="ws-paper-entry-shadow" aria-hidden="true" />
          </motion.div>
        </div>

        {/* Close-up Top Working Edge of the Typewriter (NO keyboard—only platen & strike rail) */}
        <div className="ws-machine-edge">
          <motion.div
            className="ws-carriage"
            animate={{ x: carriageOffsetX }}
            transition={
              carriageReturnActive
                ? { type: 'spring', stiffness: 250, damping: 24, mass: 0.75 }
                : { duration: 0.06, ease: 'linear' }
            }
          >
            {/* Chrome carriage return lever */}
            <button
              type="button"
              className={`ws-return-lever ${carriageReturnActive ? 'ws-return-lever--pulled' : ''}`}
              onClick={onReturnLeverClick}
              title="Carriage Return (Enter)"
              aria-label="Pull carriage return lever"
            />

            {/* Chrome paper bail bar with rubber pinch rollers */}
            <div className="ws-paper-bail" aria-hidden="true">
              <div className="ws-bail-roller" />
              <div className="ws-bail-roller" />
            </div>

            {/* Cylindrical rubber platen roller & knobs */}
            <div className="ws-platen">
              <div className="ws-knob ws-knob--left" aria-hidden="true" />
              <div className="ws-knob ws-knob--right" aria-hidden="true" />
              <div className="ws-ruler" aria-hidden="true">
                {rulerTicks.map((tick) => (
                  <span
                    key={tick}
                    className={`ws-ruler-tick ${tick % 10 === 0 ? 'ws-ruler-tick--tall' : tick % 5 === 0 ? 'ws-ruler-tick--mid' : ''}`}
                  />
                ))}
              </div>
            </div>
          </motion.div>

          {/* Compact upper enamel collar housing strike guide, ribbon, spools & small typing lamp */}
          <div className="ws-collar">
            <div
              className="ws-spool"
              style={{ transform: `rotate(${spoolRotation}deg)` }}
              aria-hidden="true"
            >
              <div className="ws-spool__hub" />
            </div>

            <div className="ws-strike-center" aria-hidden="true">
              {/* Small warm brass reading/typing lamp aimed directly up onto the active line */}
              <div className="ws-typing-lamp">
                <div className="ws-typing-lamp__glow" />
                <div className="ws-typing-lamp__bulb" />
              </div>

              <div className="ws-typeguide-fork">
                <div
                  key={strikeTick}
                  className={`ws-typebar-arm ${strikeTick > 0 ? 'ws-typebar-arm--strike' : ''}`}
                />
                <div
                  className="ws-ribbon"
                  style={{
                    borderTopColor:
                      inkColorId === 'red'
                        ? 'rgba(155, 52, 42, 0.85)'
                        : inkColorId === 'blue'
                          ? 'rgba(42, 74, 122, 0.85)'
                          : 'rgba(122, 45, 36, 0.5)',
                  }}
                />
              </div>

              <span className="ws-collar-brand">The Unwritten · Permanent Ink</span>
            </div>

            <div className="ws-collar-right">
              <div
                className={`ws-margin-bell ${activeLineWarning ? 'ws-margin-bell--ring' : ''}`}
                title="Margin bell"
                aria-hidden="true"
              />
              <div
                className="ws-spool"
                style={{ transform: `rotate(${-spoolRotation}deg)` }}
                aria-hidden="true"
              >
                <div className="ws-spool__hub" />
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Discreet minimal bottom brass strip */}
      <div className="ws-footer-wrap">
        <motion.div
          id="writing-control-bar"
          className="ws-footer-bar"
          initial={{ opacity: 0, y: 18 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.16, duration: 0.3 }}
        >
          <button
            id="desk-view-btn"
            type="button"
            className="brass-button brass-button--ghost"
            onClick={onBackToDesk}
          >
            <ArrowLeft size={14} />
            <span>Desk</span>
          </button>

          <div className="ws-footer-divider" aria-hidden="true" />

          <div className="ws-footer-meta">
            <span
              className={`writing-bar__dot ${savedAt ? 'writing-bar__dot--saved' : ''}`}
              title="Auto-saved automatically"
            />
            <span>
              {wordCount} {wordCount === 1 ? 'word' : 'words'}
            </span>
            <span className="ws-meta-sep">·</span>
            <span className={nearPageBottom ? 'ws-line-warn' : ''}>
              Line {lineCount}/{MAX_LINES}
            </span>
            <span className="ws-meta-sep">·</span>
            <span className="ws-saved-label">{savedAt ? 'Saved' : 'Ready'}</span>
          </div>

          <div className="ws-footer-divider" aria-hidden="true" />

          <button
            id="ws-settings-btn"
            type="button"
            className="desk-icon-btn"
            onClick={onOpenSettings}
            aria-label="Paper, ink and atmosphere settings"
          >
            <SlidersHorizontal size={14} />
            <span>Style</span>
          </button>

          <button
            id="sound-toggle-btn"
            type="button"
            className={`desk-icon-btn ${muted ? 'desk-icon-btn--muted' : ''}`}
            onClick={onToggleMute}
            aria-label={muted ? 'Unmute sounds' : 'Mute sounds'}
          >
            {muted ? <VolumeX size={14} /> : <Volume2 size={14} />}
          </button>

          <button
            id="finish-and-fold-btn"
            type="button"
            className="brass-button brass-button--primary"
            disabled={!content.trim()}
            onClick={onRequestFinish}
          >
            <Check size={14} />
            <span>Finish this paper</span>
          </button>
        </motion.div>
      </div>

      {/* Vintage confirmation slip before sealing & folding */}
      <AnimatePresence>
        {showFinishConfirm && (
          <motion.div
            id="finish-confirm-overlay"
            className="confirm-backdrop"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
          >
            <motion.div
              className="confirm-slip"
              initial={{ opacity: 0, y: 14, scale: 0.96, rotate: -0.6 }}
              animate={{ opacity: 1, y: 0, scale: 1, rotate: -0.6 }}
              exit={{ opacity: 0, y: 10, scale: 0.97 }}
              role="dialog"
              aria-modal="true"
              aria-labelledby="confirm-finish-title"
            >
              <span className="confirm-slip__stamp">{formatArchiveNumber(nextNumber)}</span>
              <h3 id="confirm-finish-title" className="confirm-slip__title">
                Seal &amp; finish this paper?
              </h3>
              <p className="confirm-slip__body">
                Once folded and placed into the archive, this sheet becomes permanently
                read-only. You can still read or export it as a PDF anytime.
              </p>
              <div className="confirm-slip__actions">
                <button
                  id="cancel-finish-btn"
                  type="button"
                  className="brass-button brass-button--ghost"
                  style={{ color: '#3b2b1a', borderColor: 'rgba(92, 66, 36, 0.35)', background: 'rgba(255,250,238,0.65)' }}
                  onClick={onCancelFinish}
                >
                  Keep Writing
                </button>
                <button
                  id="confirm-finish-btn"
                  type="button"
                  className="brass-button brass-button--primary"
                  onClick={onConfirmFinish}
                >
                  Yes, Fold &amp; Seal
                </button>
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </motion.section>
  );
}

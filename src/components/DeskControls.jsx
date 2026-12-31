import React from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { SlidersHorizontal, Volume2, VolumeX } from 'lucide-react';

/**
 * Discreet brass desk header using Cormorant Garamond + official tagline
 * ("Some words deserve to stay."), Lucide icons, and preferences trigger.
 */
export function DeskHeader({
  muted,
  onToggleMute,
  onOpenSettings,
  view,
  hasDraft,
  onResumeDraft,
}) {
  return (
    <header className="desk-header">
      <div className="desk-brand">
        <h1 className="desk-brand__title">The Unwritten</h1>
        <span className="desk-brand__subtitle">Some words deserve to stay.</span>
      </div>

      <div className="desk-header__actions">
        {view === 'desk' && hasDraft && (
          <button
            id="resume-draft-btn"
            type="button"
            className="desk-icon-btn"
            onClick={onResumeDraft}
          >
            Resume Sheet
          </button>
        )}

        <button
          id="settings-btn"
          type="button"
          className="desk-icon-btn"
          onClick={onOpenSettings}
          aria-label="Open desk preferences"
        >
          <SlidersHorizontal size={14} />
          <span>Style</span>
        </button>

        <button
          id="sound-toggle-btn"
          type="button"
          className={`desk-icon-btn ${muted ? 'desk-icon-btn--muted' : ''}`}
          onClick={onToggleMute}
          aria-label={muted ? 'Unmute mechanical sounds' : 'Mute mechanical sounds'}
        >
          {muted ? <VolumeX size={14} /> : <Volume2 size={14} />}
          <span>{muted ? 'Muted' : 'Sound'}</span>
        </button>
      </div>
    </header>
  );
}

export function PermanentInkToast({ message }) {
  return (
    <AnimatePresence>
      {message && (
        <div key="toast-wrap" className="permanent-toast-wrap">
          <motion.div
            key="toast"
            id="permanent-ink-toast"
            className="permanent-toast"
            initial={{ opacity: 0, y: -10, rotate: -1 }}
            animate={{ opacity: 1, y: 0, rotate: -1 }}
            exit={{ opacity: 0, y: -8 }}
            transition={{ duration: 0.2 }}
            role="alert"
          >
            {message}
          </motion.div>
        </div>
      )}
    </AnimatePresence>
  );
}

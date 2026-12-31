import React from 'react';
import { motion } from 'framer-motion';
import { CloudRain, Clock, Flame, VolumeX, X } from 'lucide-react';
import { INK_COLORS, PAPER_STYLES } from '../utils/paperUtils';

const AMBIENT_OPTIONS = [
  { id: 'silent', label: 'Silent', icon: VolumeX },
  { id: 'rain', label: 'Rain', icon: CloudRain },
  { id: 'clock', label: 'Clock', icon: Clock },
  { id: 'fireplace', label: 'Fireplace', icon: Flame },
];

/**
 * Discreet antique-brass desk settings drawer for choosing:
 *  - Paper style (ivory, aged parchment, lightly lined, weathered)
 *  - Ink colour (classic black, vintage dark blue, muted red)
 *  - Ambient writing atmosphere (silent, rain, ticking clock, fireplace)
 *  - Wax seal stamp animation & finish confirmation toggles
 */
export function SettingsDrawer({
  settings,
  activePaperStyle,
  activeInkColor,
  onChangePaperStyle,
  onChangeInkColor,
  onChangeAmbient,
  onToggleSetting,
  onClose,
}) {
  return (
    <motion.div
      id="settings-overlay"
      className="settings-backdrop"
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      onClick={onClose}
    >
      <motion.aside
        id="settings-drawer"
        className="settings-panel"
        initial={{ x: 340, opacity: 0.4 }}
        animate={{ x: 0, opacity: 1 }}
        exit={{ x: 340, opacity: 0 }}
        transition={{ duration: 0.3, ease: [0.22, 0.72, 0.24, 1] }}
        onClick={(e) => e.stopPropagation()}
        role="dialog"
        aria-modal="true"
        aria-label="Desk Preferences"
      >
        <div className="settings-panel__header">
          <div>
            <h2 className="settings-panel__title">Desk Preferences</h2>
            <p className="settings-panel__sub">Paper, ribbon ink &amp; room atmosphere</p>
          </div>
          <button
            id="close-settings-btn"
            type="button"
            className="desk-icon-btn"
            onClick={onClose}
            aria-label="Close preferences"
          >
            <X size={15} />
          </button>
        </div>

        {/* Paper Style */}
        <section className="settings-section">
          <h3 className="settings-section__label">Paper Style</h3>
          <div className="settings-swatches">
            {Object.values(PAPER_STYLES).map((style) => {
              const active = activePaperStyle === style.id;
              return (
                <button
                  key={style.id}
                  id={`paper-style-${style.id}`}
                  type="button"
                  className={`settings-paper-card ${active ? 'settings-paper-card--active' : ''}`}
                  onClick={() => onChangePaperStyle(style.id)}
                >
                  <span
                    className="settings-paper-preview"
                    style={{
                      backgroundColor: style.bgColor,
                      backgroundImage:
                        style.overlay && style.overlay !== 'none'
                          ? `${style.overlay}, url(${style.image})`
                          : `url(${style.image})`,
                      backgroundSize: style.id === 'lined' ? '100% 8px, cover' : 'cover',
                    }}
                  />
                  <span className="settings-paper-name">{style.label}</span>
                </button>
              );
            })}
          </div>
        </section>

        {/* Ink Colour */}
        <section className="settings-section">
          <h3 className="settings-section__label">Ribbon Ink Colour</h3>
          <div className="settings-ink-row">
            {Object.values(INK_COLORS).map((ink) => {
              const active = activeInkColor === ink.id;
              return (
                <button
                  key={ink.id}
                  id={`ink-color-${ink.id}`}
                  type="button"
                  className={`settings-ink-btn ${active ? 'settings-ink-btn--active' : ''}`}
                  onClick={() => onChangeInkColor(ink.id)}
                >
                  <span
                    className="settings-ink-dot"
                    style={{ backgroundColor: ink.hex }}
                  />
                  <span>{ink.label}</span>
                </button>
              );
            })}
          </div>
        </section>

        {/* Ambient Atmosphere */}
        <section className="settings-section">
          <h3 className="settings-section__label">Room Atmosphere</h3>
          <div className="settings-ambient-grid">
            {AMBIENT_OPTIONS.map((opt) => {
              const Icon = opt.icon;
              const active = settings.ambient === opt.id;
              return (
                <button
                  key={opt.id}
                  id={`ambient-${opt.id}`}
                  type="button"
                  className={`settings-ambient-btn ${active ? 'settings-ambient-btn--active' : ''}`}
                  onClick={() => onChangeAmbient(opt.id)}
                >
                  <Icon size={15} />
                  <span>{opt.label}</span>
                </button>
              );
            })}
          </div>
        </section>

        {/* Finishing Ritual */}
        <section className="settings-section">
          <h3 className="settings-section__label">Finishing Ritual</h3>
          <label className="settings-toggle-row">
            <span>Wax seal stamp animation</span>
            <input
              type="checkbox"
              checked={Boolean(settings.useWaxSeal)}
              onChange={() => onToggleSetting('useWaxSeal')}
            />
          </label>
          <label className="settings-toggle-row">
            <span>Confirm before folding sheet</span>
            <input
              type="checkbox"
              checked={Boolean(settings.confirmBeforeFinish)}
              onChange={() => onToggleSetting('confirmBeforeFinish')}
            />
          </label>
        </section>
      </motion.aside>
    </motion.div>
  );
}

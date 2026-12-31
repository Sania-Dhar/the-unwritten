import React, { useMemo } from 'react';
import { motion } from 'framer-motion';
import { buildPaperSurfaceStyle, formatVintageDateOnly, getInkColor } from '../utils/paperUtils';

const KEYBOARD_ROWS = [
  ['1', '2', '3', '4', '5', '6', '7', '8', '9', '0', '-', 'LOCK'],
  ['Q', 'W', 'E', 'R', 'T', 'Y', 'U', 'I', 'O', 'P'],
  ['A', 'S', 'D', 'F', 'G', 'H', 'J', 'K', 'L', ';', "'"],
  ['Z', 'X', 'C', 'V', 'B', 'N', 'M', ',', '.', '/', 'RETURN'],
];

/**
 * Centerpiece 1940s matte-black mechanical typewriter shown on the Home Desk screen.
 * When a user clicks the fresh stack (or clicks the resting draft peeking out of
 * the carriage), the experience transitions smoothly into the full-screen
 * close-up WritingView.
 */
export function VintageTypewriter({
  hasSheetLoaded,
  isPullingIn,
  content,
  createdAt,
  paperStyleId = 'ivory',
  inkColorId = 'black',
  onResumeClick,
}) {
  const lines = useMemo(() => (content || '').split('\n'), [content]);
  const rulerTicks = useMemo(() => Array.from({ length: 45 }, (_, i) => i), []);
  const paperSurface = useMemo(() => buildPaperSurfaceStyle(paperStyleId), [paperStyleId]);
  const inkTheme = getInkColor(inkColorId);

  return (
    <div className="typewriter-stage">
      <div className="typewriter-machine">
        {/* Moving Carriage Assembly */}
        <div className="tw-carriage-rail">
          <div className="tw-carriage">
            <div className="tw-paper-window">
              {(hasSheetLoaded || isPullingIn) && (
                <motion.div
                  id="desk-resting-paper"
                  className="tw-paper-sheet tw-paper-sheet--desk-hint"
                  style={{ ...paperSurface, color: inkTheme.hex }}
                  initial={
                    isPullingIn
                      ? { x: -240, y: 120, rotate: -14, opacity: 0.9, scale: 0.68 }
                      : { y: 40, opacity: 1 }
                  }
                  animate={{ x: 0, y: 54, rotate: 0, opacity: 1, scale: 1 }}
                  transition={{ duration: 0.56, ease: [0.22, 0.72, 0.28, 1] }}
                  onClick={() => onResumeClick?.()}
                  title="Click to continue writing in full screen"
                >
                  <div className="tw-paper-header">
                    <span>{formatVintageDateOnly(createdAt) || 'New Sheet'}</span>
                    <span>Draft resting — click to resume</span>
                  </div>
                  <div className="tw-paper-lines" style={{ color: inkTheme.hex }}>
                    {lines.slice(0, 6).map((line, i) => (
                      <div key={i} className="tw-paper-line">
                        {line}
                      </div>
                    ))}
                  </div>
                  <div className="tw-paper-entry-shadow" aria-hidden="true" />
                </motion.div>
              )}
            </div>

            <div className="tw-return-lever" aria-hidden="true" />
            <div className="tw-paper-bail" aria-hidden="true">
              <div className="tw-bail-roller" />
              <div className="tw-bail-roller" />
            </div>

            <div className="tw-platen">
              <div className="tw-knob tw-knob--left" aria-hidden="true" />
              <div className="tw-knob tw-knob--right" aria-hidden="true" />
              <div className="tw-ruler" aria-hidden="true">
                {rulerTicks.map((tick) => (
                  <span
                    key={tick}
                    className={`tw-ruler-tick ${tick % 5 === 0 ? 'tw-ruler-tick--tall' : ''}`}
                  />
                ))}
              </div>
            </div>
          </div>
        </div>

        {/* Full matte-black enamel body & round vintage keys */}
        <div className="tw-chassis">
          <div className="tw-chassis-top">
            <div className="tw-spool" aria-hidden="true">
              <div className="tw-spool__center" />
            </div>
            <div className="tw-strike-bay" aria-hidden="true">
              <div className="tw-typebar-arm" />
              <div className="tw-ribbon-band" />
            </div>
            <div className="tw-nameplate" aria-hidden="true">
              The Unwritten · 1948
            </div>
            <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
              <div className="tw-margin-bell" aria-hidden="true" />
              <div className="tw-spool" aria-hidden="true">
                <div className="tw-spool__center" />
              </div>
            </div>
          </div>

          <div className="tw-keyboard" aria-hidden="true">
            {KEYBOARD_ROWS.map((row, rowIdx) => (
              <div
                key={rowIdx}
                className="tw-key-row"
                style={{
                  marginLeft: `${rowIdx === 1 ? 8 : rowIdx === 2 ? 18 : rowIdx === 3 ? 28 : 0}px`,
                }}
              >
                {row.map((label) => {
                  const isReturn = label === 'RETURN';
                  const isLocked = label === 'LOCK';
                  return (
                    <span
                      key={label}
                      className={[
                        'tw-key',
                        isReturn ? 'tw-key--return' : '',
                        isLocked ? 'tw-key--locked' : '',
                      ]
                        .filter(Boolean)
                        .join(' ')}
                    >
                      {isLocked ? '×' : isReturn ? 'RET' : label}
                    </span>
                  );
                })}
              </div>
            ))}
            <div className="tw-key-row" style={{ marginTop: 2 }}>
              <span className="tw-key tw-key--space">SPACE</span>
            </div>
          </div>
        </div>

        <div className="tw-chassis-lip" aria-hidden="true" />
      </div>
    </div>
  );
}

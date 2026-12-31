import React, { useEffect, useState } from 'react';
import { motion } from 'framer-motion';
import agedPaperUrl from '../assets/aged-paper.jpg';
import { formatArchiveNumber, formatVintageDateTime } from '../services/storage';
import { buildPaperSurfaceStyle, getInkColor } from '../utils/paperUtils';
import { soundEngine } from '../services/soundEngine';

/**
 * Physical tri-fold letter animation with optional animated wax-seal stamp press:
 * 1) Sheet rises out of the platen over the warm lamp light
 * 2) Bottom third folds upward, then top third folds downward into a packet
 * 3) Optional burgundy wax seal drops and stamps with a soft thud
 * 4) Sealed packet glides rightward onto the Used Paper Stack
 */
export function FoldingTransition({ content, createdAt, paperStyle = 'ivory', inkColor = 'black', nextNumber = 1, useWaxSeal = true, onComplete }) {
  const [phase, setPhase] = useState('rise');

  useEffect(() => {
    const t1 = setTimeout(() => setPhase('foldBottom'), 380);
    const t2 = setTimeout(() => setPhase('foldTop'), 860);
    const t3 = useWaxSeal
      ? setTimeout(() => {
          setPhase('seal');
          soundEngine.playWaxSeal();
        }, 1420)
      : null;
    const sendDelay = useWaxSeal ? 2020 : 1460;
    const endDelay = useWaxSeal ? 2720 : 2160;
    const t4 = setTimeout(() => setPhase('sendRight'), sendDelay);
    const t5 = setTimeout(() => onComplete?.(), endDelay);

    return () => {
      clearTimeout(t1);
      clearTimeout(t2);
      if (t3) clearTimeout(t3);
      clearTimeout(t4);
      clearTimeout(t5);
    };
  }, [useWaxSeal, onComplete]);

  const frontSurface = buildPaperSurfaceStyle(paperStyle);
  const inkTheme = getInkColor(inkColor);

  const lines = (content || '').split('\n');
  const topText = lines.slice(0, 6).join('\n');
  const midText = lines.slice(6, 12).join('\n');
  const botText = lines.slice(12, 18).join('\n');

  const isBottomFolded = ['foldBottom', 'foldTop', 'seal', 'sendRight'].includes(phase);
  const isTopFolded = ['foldTop', 'seal', 'sendRight'].includes(phase);
  const isSealed = ['seal', 'sendRight'].includes(phase);
  const isSending = phase === 'sendRight';

  return (
    <div className="folding-overlay" role="status" aria-label="Folding and sealing finished letter">
      <motion.div
        className="fold-stage"
        initial={{ y: 120, scale: 0.92, opacity: 0.92, rotate: 0 }}
        animate={
          isSending
            ? { x: '34vw', y: '4vh', scale: 0.4, rotate: 10, opacity: 0.08 }
            : { x: 0, y: 0, scale: 1, rotate: 0, opacity: 1 }
        }
        transition={
          isSending
            ? { duration: 0.68, ease: [0.42, 0, 0.2, 1] }
            : { duration: 0.4, ease: [0.22, 0.72, 0.28, 1] }
        }
      >
        {/* Middle stationary panel */}
        <div className="fold-panel fold-panel--middle" style={{ ...frontSurface, color: inkTheme.hex }}>
          <div className="fold-panel__text">{midText}</div>
        </div>

        {/* Bottom third folds upward */}
        <motion.div
          className="fold-panel fold-panel--bottom"
          style={{ ...frontSurface, color: inkTheme.hex }}
          initial={{ rotateX: 0 }}
          animate={{ rotateX: isBottomFolded ? 176 : 0 }}
          transition={{ duration: 0.46, ease: [0.36, 0.12, 0.24, 1] }}
        >
          <div className="fold-panel__text">{botText}</div>
          <div className="fold-panel__back" style={{ backgroundImage: `url(${agedPaperUrl})` }}>
            <span className="fold-sealed-caption">{formatArchiveNumber(nextNumber)}</span>
          </div>
        </motion.div>

        {/* Top third folds downward */}
        <motion.div
          className="fold-panel fold-panel--top"
          style={{ ...frontSurface, color: inkTheme.hex }}
          initial={{ rotateX: 0 }}
          animate={{ rotateX: isTopFolded ? -177 : 0 }}
          transition={{ duration: 0.46, ease: [0.36, 0.12, 0.24, 1] }}
        >
          <div className="fold-panel__date-meta">
            {formatArchiveNumber(nextNumber)} · {formatVintageDateTime(createdAt)}
          </div>
          <div className="fold-panel__text" style={{ paddingTop: 6 }}>
            {topText}
          </div>
          <div
            className="fold-panel__back"
            style={{ backgroundImage: `url(${agedPaperUrl})`, flexDirection: 'column', gap: 10 }}
          >
            {useWaxSeal && (
              <motion.div
                className="fold-wax-stamp"
                initial={{ scale: 2.3, opacity: 0 }}
                animate={isSealed ? { scale: 1, opacity: 1 } : { scale: 2.3, opacity: 0 }}
                transition={{ type: 'spring', stiffness: 420, damping: 22 }}
              >
                <span>U</span>
              </motion.div>
            )}
            <span className="fold-sealed-caption">The Unwritten · {formatArchiveNumber(nextNumber)}</span>
          </div>
        </motion.div>
      </motion.div>
    </div>
  );
}

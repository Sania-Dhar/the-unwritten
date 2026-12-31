import React from 'react';
import { motion } from 'framer-motion';
import { formatArchiveNumber, formatVintageDate, getPaperExcerpt } from '../services/storage';
import { buildPaperSurfaceStyle, getPaperStyle } from '../utils/paperUtils';

/**
 * Physical left stack of fresh sheets matching the selected paper style.
 * Clicking slides the top sheet into the typewriter.
 */
export function FreshPaperStack({ onPullSheet, disabled, hasActiveDraft, paperStyleId = 'ivory' }) {
  const surface = buildPaperSurfaceStyle(paperStyleId);
  const styleMeta = getPaperStyle(paperStyleId);

  const layers = [
    { rot: -3.2, x: -7, y: 9 },
    { rot: 1.8, x: 5, y: 6 },
    { rot: -1.4, x: -3, y: 3 },
    { rot: 0.9, x: 0, y: 0, isTop: true },
  ];

  return (
    <motion.div
      className={`paper-stack-anchor paper-stack-anchor--left ${
        disabled ? 'paper-stack-anchor--dimmed' : ''
      }`}
      initial={{ opacity: 0, x: -36 }}
      animate={{ opacity: disabled ? 0.25 : 1, x: 0 }}
      transition={{ duration: 0.7, ease: [0.22, 0.61, 0.36, 1] }}
    >
      <button
        id="fresh-paper-stack-btn"
        type="button"
        className="paper-stack-btn"
        onClick={onPullSheet}
        disabled={disabled}
        aria-label={
          hasActiveDraft
            ? 'Resume unfinished sheet in typewriter'
            : `Pull a fresh ${styleMeta.label} sheet into the typewriter`
        }
      >
        {layers.map((layer, index) => (
          <div
            key={index}
            className={`stack-sheet stack-sheet--fresh ${layer.isTop ? 'stack-sheet--top' : ''}`}
            style={{
              ...surface,
              transform: `translate(${layer.x}px, ${layer.y}px) rotate(${layer.rot}deg)`,
              zIndex: index + 1,
            }}
          >
            {layer.isTop && (
              <div className="stack-fresh-watermark">
                <span>{styleMeta.label}</span>
                <span className="stack-fresh-watermark__cta">
                  {hasActiveDraft ? 'Draft waiting →' : 'Click to write →'}
                </span>
              </div>
            )}
          </div>
        ))}
      </button>

      <div className="stack-label">
        <span className="stack-label__name">Fresh Sheets</span>
        <span className="stack-label__count">
          {hasActiveDraft ? 'Resume active sheet' : styleMeta.label}
        </span>
      </div>
    </motion.div>
  );
}

/**
 * Physical right stack of folded archived letters.
 * Visually grows in thickness as more papers are completed (up to 10 visible layers).
 */
export function ArchivePaperStack({ papers, onOpenArchive, disabled }) {
  const visibleLayers = papers.slice(0, 10).reverse();

  return (
    <motion.div
      className={`paper-stack-anchor paper-stack-anchor--right ${
        disabled ? 'paper-stack-anchor--dimmed' : ''
      }`}
      initial={{ opacity: 0, x: 36 }}
      animate={{ opacity: disabled ? 0.25 : 1, x: 0 }}
      transition={{ duration: 0.7, ease: [0.22, 0.61, 0.36, 1], delay: 0.08 }}
    >
      <button
        id="archive-paper-stack-btn"
        type="button"
        className="paper-stack-btn paper-stack-btn--archive"
        onClick={onOpenArchive}
        disabled={disabled}
        aria-label={`Open archive containing ${papers.length} written papers`}
      >
        {papers.length === 0 ? (
          <div className="stack-empty-slot">
            <span>Empty Tray</span>
            <span style={{ opacity: 0.7, fontSize: '0.58rem' }}>
              Finished sheets rest here
            </span>
          </div>
        ) : (
          visibleLayers.map((paper, idx) => {
            const isTop = idx === visibleLayers.length - 1;
            const depthOffset = visibleLayers.length - 1 - idx;
            const rot = (paper.rotation || (idx % 2 === 0 ? -2 : 2)) + (isTop ? 0 : idx * 0.45);
            const surface = buildPaperSurfaceStyle(paper.paperStyle || 'parchment');

            return (
              <div
                key={paper.id}
                className={`stack-packet ${isTop ? 'stack-packet--top' : ''}`}
                style={{
                  ...surface,
                  transform: `translate(${depthOffset * 2.2 - 3}px, ${depthOffset * 3.6}px) rotate(${rot}deg)`,
                  zIndex: idx + 1,
                }}
              >
                {isTop && (
                  <>
                    {paper.sealed !== false && (
                      <div className="stack-wax-seal" aria-hidden="true" />
                    )}
                    <div className="stack-packet__content">
                      <span className="stack-packet__stamp">
                        {formatArchiveNumber(paper.number)} · {formatVintageDate(paper.completedAt)}
                      </span>
                      <p className="stack-packet__excerpt">
                        {getPaperExcerpt(paper.content, 60)}
                      </p>
                      <span className="stack-packet__date">
                        {paper.wordCount} words · Click to unfold
                      </span>
                    </div>
                  </>
                )}
              </div>
            );
          })
        )}
      </button>

      <div className="stack-label">
        <span className="stack-label__name">Used Stack</span>
        <span className="stack-label__count">
          {papers.length === 1 ? '1 written paper' : `${papers.length} written papers`}
        </span>
      </div>
    </motion.div>
  );
}

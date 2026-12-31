import React, { useEffect, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { ArrowLeft, ArrowRight, FileDown, Trash2 } from 'lucide-react';
import {
  formatArchiveNumber,
  formatVintageDateTime,
  getPaperExcerpt,
} from '../services/storage';
import {
  buildPaperSurfaceStyle,
  exportPaperToPdf,
  getInkColor,
  getPaperStyle,
} from '../utils/paperUtils';
import { soundEngine } from '../services/soundEngine';

/**
 * Tactile vintage Archive Folio overlay.
 * Displays unique sequential numbers (No. 001), date & time, original paper
 * style and ink colour, 3D unfolding reading view, and vintage PDF export.
 */
export function ArchiveDrawer({ papers, onClose, onDeletePaper }) {
  const [selectedId, setSelectedId] = useState(null);
  const [confirmDeleteId, setConfirmDeleteId] = useState(null);

  const selectedIndex = papers.findIndex((p) => p.id === selectedId);
  const selectedPaper = selectedIndex >= 0 ? papers[selectedIndex] : null;

  useEffect(() => {
    const handleEsc = (e) => {
      if (e.key === 'Escape') {
        if (selectedId) {
          soundEngine.playPaperFold();
          setSelectedId(null);
          setConfirmDeleteId(null);
        } else {
          onClose();
        }
      }
    };
    window.addEventListener('keydown', handleEsc);
    return () => window.removeEventListener('keydown', handleEsc);
  }, [selectedId, onClose]);

  const handleOpenPaper = (id) => {
    soundEngine.playPaperUnfold();
    setSelectedId(id);
    setConfirmDeleteId(null);
  };

  const handleRefold = () => {
    soundEngine.playPaperFold();
    setSelectedId(null);
    setConfirmDeleteId(null);
  };

  const handleStepPaper = (delta) => {
    if (papers.length < 2 || selectedIndex < 0) return;
    const nextIdx = (selectedIndex + delta + papers.length) % papers.length;
    soundEngine.playPaperUnfold();
    setSelectedId(papers[nextIdx].id);
    setConfirmDeleteId(null);
  };

  const handleDeleteClick = (id) => {
    if (confirmDeleteId === id) {
      soundEngine.playPaperFold();
      onDeletePaper(id);
      setSelectedId(null);
      setConfirmDeleteId(null);
    } else {
      setConfirmDeleteId(id);
    }
  };

  return (
    <motion.div
      id="archive-overlay"
      className="archive-backdrop"
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      transition={{ duration: 0.28 }}
      role="dialog"
      aria-modal="true"
      aria-label="Written Papers Archive"
    >
      <div className="archive-topbar">
        <div>
          <h2 className="archive-topbar__title">Written Papers Archive</h2>
          <div className="archive-topbar__meta">
            {papers.length === 0
              ? 'No folded letters yet'
              : `${papers.length} ${papers.length === 1 ? 'paper' : 'papers'} · Read-only permanent ink`}
          </div>
        </div>

        <button
          id="close-archive-btn"
          type="button"
          className="brass-button brass-button--ghost"
          onClick={selectedPaper ? handleRefold : onClose}
        >
          <ArrowLeft size={14} />
          <span>{selectedPaper ? 'Back to Stack' : 'Return to Desk'}</span>
        </button>
      </div>

      <AnimatePresence mode="wait">
        {!selectedPaper ? (
          <motion.div
            key="grid"
            className="archive-grid"
            initial={{ opacity: 0, y: 12 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -12 }}
            transition={{ duration: 0.26 }}
          >
            {papers.length === 0 ? (
              <div className="archive-empty">
                Your archive stack is waiting for its first finished sheet.
              </div>
            ) : (
              papers.map((paper, idx) => {
                const rot = paper.rotation ?? ((idx % 3) - 1) * 1.4;
                const surface = buildPaperSurfaceStyle(paper.paperStyle || 'parchment');
                const ink = getInkColor(paper.inkColor || 'black');

                return (
                  <motion.button
                    key={paper.id}
                    type="button"
                    className="archive-packet-card"
                    style={{
                      ...surface,
                      color: ink.hex,
                      transform: `rotate(${rot}deg)`,
                    }}
                    initial={{ opacity: 0, y: 18, rotate: rot }}
                    animate={{ opacity: 1, y: 0, rotate: rot }}
                    transition={{ delay: Math.min(idx * 0.04, 0.28), duration: 0.34 }}
                    onClick={() => handleOpenPaper(paper.id)}
                  >
                    <div className="archive-packet-card__head">
                      <span className="archive-packet-card__num">
                        {formatArchiveNumber(paper.number)}
                      </span>
                      <span className="archive-packet-card__date">
                        {formatVintageDateTime(paper.completedAt)}
                      </span>
                    </div>
                    <p className="archive-packet-card__excerpt" style={{ color: ink.hex }}>
                      {getPaperExcerpt(paper.content, 92)}
                    </p>
                    <div className="archive-packet-card__footer">
                      <span>{paper.wordCount} words</span>
                      <span>Unfold →</span>
                    </div>
                  </motion.button>
                );
              })
            )}
          </motion.div>
        ) : (
          <motion.div
            key={selectedPaper.id}
            className="archive-reader-wrap"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.2 }}
          >
            <motion.article
              id="unfolded-archive-letter"
              className="archive-letter"
              style={{
                ...buildPaperSurfaceStyle(selectedPaper.paperStyle || 'parchment'),
                color: getInkColor(selectedPaper.inkColor || 'black').hex,
              }}
              initial={{ rotateX: -72, scaleY: 0.38, y: 36, opacity: 0.45 }}
              animate={{ rotateX: 0, scaleY: 1, y: 0, opacity: 1 }}
              exit={{ rotateX: 68, scaleY: 0.42, y: 24, opacity: 0 }}
              transition={{ duration: 0.52, ease: [0.22, 0.72, 0.24, 1] }}
            >
              <div className="archive-letter__crease" style={{ top: '33%' }} aria-hidden="true" />
              <div className="archive-letter__crease" style={{ top: '66%' }} aria-hidden="true" />

              <header className="archive-letter__header">
                <div>
                  <div className="archive-letter__num">
                    {formatArchiveNumber(selectedPaper.number)}
                  </div>
                  <div className="archive-letter__date">
                    Written {formatVintageDateTime(selectedPaper.createdAt || selectedPaper.completedAt)}
                  </div>
                  <div className="archive-letter__submeta">
                    Sealed {formatVintageDateTime(selectedPaper.completedAt)} ·{' '}
                    {getPaperStyle(selectedPaper.paperStyle).label} ·{' '}
                    {getInkColor(selectedPaper.inkColor).label}
                  </div>
                </div>

                <span className="archive-letter__stamp">Archived · Read Only</span>
              </header>

              <div
                className="archive-letter__body"
                style={{ color: getInkColor(selectedPaper.inkColor || 'black').hex }}
              >
                {selectedPaper.content}
              </div>

              <footer className="archive-letter__footer">
                <span>
                  {selectedPaper.wordCount} words · {selectedPaper.charCount} characters
                </span>
                <span>Some words deserve to stay.</span>
              </footer>
            </motion.article>

            <div className="archive-reader-actions">
              {papers.length > 1 && (
                <button
                  type="button"
                  className="brass-button brass-button--ghost"
                  onClick={() => handleStepPaper(-1)}
                >
                  <ArrowLeft size={14} />
                  <span>Previous</span>
                </button>
              )}

              <button
                id="export-pdf-btn"
                type="button"
                className="brass-button brass-button--ghost"
                onClick={() => exportPaperToPdf(selectedPaper)}
              >
                <FileDown size={14} />
                <span>Export PDF</span>
              </button>

              <button
                id="refold-letter-btn"
                type="button"
                className="brass-button brass-button--primary"
                onClick={handleRefold}
              >
                Refold &amp; Close
              </button>

              {papers.length > 1 && (
                <button
                  type="button"
                  className="brass-button brass-button--ghost"
                  onClick={() => handleStepPaper(1)}
                >
                  <span>Next</span>
                  <ArrowRight size={14} />
                </button>
              )}

              <button
                type="button"
                className="brass-button brass-button--ghost"
                style={{
                  borderColor:
                    confirmDeleteId === selectedPaper.id
                      ? 'rgba(182, 72, 58, 0.85)'
                      : 'rgba(231, 201, 133, 0.16)',
                  color:
                    confirmDeleteId === selectedPaper.id
                      ? '#f3b2a7'
                      : 'rgba(245, 238, 219, 0.56)',
                }}
                onClick={() => handleDeleteClick(selectedPaper.id)}
              >
                <Trash2 size={14} />
                <span>
                  {confirmDeleteId === selectedPaper.id ? 'Confirm Discard' : 'Discard'}
                </span>
              </button>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </motion.div>
  );
}

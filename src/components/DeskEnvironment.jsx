import React, { useMemo } from 'react';
import walnutDeskUrl from '../assets/walnut-desk.jpg';

/**
 * Ambient 1940s walnut writing desk environment with warm banker's lamp light,
 * drifting dust motes, stitched leather blotter, fountain pen, ink bottle,
 * ticking pocket clock, brass paperclip tray, and coffee cup on a coaster.
 */
export function DeskEnvironment() {
  const dustMotes = useMemo(() => {
    return Array.from({ length: 18 }, (_, i) => {
      const seed = (i + 1) * 9301 + 49297;
      const r1 = ((seed * 17) % 1000) / 1000;
      const r2 = ((seed * 31) % 1000) / 1000;
      const r3 = ((seed * 47) % 1000) / 1000;
      return {
        id: i,
        left: `${18 + r1 * 64}%`,
        top: `${8 + r2 * 62}%`,
        size: 1.8 + r3 * 2.8,
        duration: 11 + r1 * 12,
        delay: -(r2 * 14),
        dx: `${(r3 - 0.5) * 60}px`,
        dy: `${-34 - r2 * 38}px`,
        opacity: 0.16 + r3 * 0.28,
      };
    });
  }, []);

  return (
    <>
      <div
        className="desk-surface"
        style={{ backgroundImage: `url(${walnutDeskUrl})` }}
        aria-hidden="true"
      />

      <div className="desk-lamp-light" aria-hidden="true" />
      <div className="desk-lamp-rim" aria-hidden="true" />
      <div className="desk-prop--corner-frame" aria-hidden="true" />

      <div className="dust-layer" aria-hidden="true">
        {dustMotes.map((mote) => (
          <span
            key={mote.id}
            className="dust-mote"
            style={{
              left: mote.left,
              top: mote.top,
              width: `${mote.size}px`,
              height: `${mote.size}px`,
              animationDuration: `${mote.duration}s`,
              animationDelay: `${mote.delay}s`,
              '--mote-dx': mote.dx,
              '--mote-dy': mote.dy,
              '--mote-opacity': mote.opacity,
            }}
          />
        ))}
      </div>

      <div className="desk-blotter" aria-hidden="true" />

      {/* Top-left vintage fountain pen */}
      <svg className="desk-prop desk-prop--pen" viewBox="0 0 180 40" fill="none" aria-hidden="true">
        <defs>
          <linearGradient id="penBody" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="#3c342b" />
            <stop offset="40%" stopColor="#14110e" />
            <stop offset="100%" stopColor="#080706" />
          </linearGradient>
          <linearGradient id="penGold" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="#f0d797" />
            <stop offset="50%" stopColor="#b0863e" />
            <stop offset="100%" stopColor="#654719" />
          </linearGradient>
        </defs>
        <rect x="44" y="13" width="116" height="12" rx="6" fill="url(#penBody)" />
        <rect x="96" y="12.5" width="7" height="13" fill="url(#penGold)" />
        <rect x="136" y="12.5" width="3" height="13" fill="url(#penGold)" />
        <path d="M132 12 L106 10 Q103 10 105 13 L132 14 Z" fill="url(#penGold)" />
        <path d="M44 15 L14 19 L44 23 Z" fill="url(#penGold)" />
        <line x1="15" y1="19" x2="34" y2="19" stroke="#3a2a14" strokeWidth="0.9" />
        <circle cx="34" cy="19" r="1.1" fill="#3a2a14" />
      </svg>

      {/* Subtle glass ink bottle next to fountain pen */}
      <svg className="desk-prop desk-prop--inkwell" viewBox="0 0 72 72" fill="none" aria-hidden="true">
        <defs>
          <radialGradient id="inkGlass" cx="38%" cy="34%" r="64%">
            <stop offset="0%" stopColor="#4f4842" />
            <stop offset="55%" stopColor="#1b1817" />
            <stop offset="100%" stopColor="#0a0808" />
          </radialGradient>
        </defs>
        <rect x="11" y="11" width="50" height="50" rx="10" fill="url(#inkGlass)" stroke="rgba(231,201,133,0.28)" strokeWidth="1.2" />
        <circle cx="36" cy="36" r="16" fill="#0d1320" stroke="#7c5e2c" strokeWidth="2.5" />
        <circle cx="36" cy="36" r="10" fill="#1b1713" stroke="rgba(231,201,133,0.4)" strokeWidth="1" />
        <circle cx="31" cy="31" r="2.2" fill="rgba(255,235,190,0.28)" />
      </svg>

      {/* Ticking brass pocket clock on upper-center-left */}
      <svg className="desk-prop desk-prop--clock" viewBox="0 0 88 94" fill="none" aria-hidden="true">
        <rect x="38" y="2" width="12" height="10" rx="3" fill="#a8803c" />
        <circle cx="44" cy="49" r="36" fill="url(#penGold)" />
        <circle cx="44" cy="49" r="31" fill="#efe4cc" stroke="#5a411f" strokeWidth="1.5" />
        {[0, 30, 60, 90, 120, 150, 180, 210, 240, 270, 300, 330].map((deg) => (
          <line
            key={deg}
            x1="44"
            y1={deg % 90 === 0 ? 22 : 24}
            x2="44"
            y2="27"
            stroke="#2c2216"
            strokeWidth={deg % 90 === 0 ? 2 : 1}
            transform={`rotate(${deg} 44 49)`}
          />
        ))}
        <line x1="44" y1="49" x2="44" y2="33" stroke="#1e1710" strokeWidth="2.4" strokeLinecap="round" transform="rotate(-55 44 49)" />
        <line x1="44" y1="49" x2="44" y2="27" stroke="#2c2216" strokeWidth="1.5" strokeLinecap="round" transform="rotate(62 44 49)" />
        <line
          className="clock-second-hand"
          x1="44"
          y1="54"
          x2="44"
          y2="25"
          stroke="#7b2a22"
          strokeWidth="0.9"
          strokeLinecap="round"
        />
        <circle cx="44" cy="49" r="2.2" fill="#7b2a22" />
      </svg>

      {/* Top-right leather coaster & ceramic coffee cup */}
      <svg className="desk-prop desk-prop--coaster" viewBox="0 0 120 120" fill="none" aria-hidden="true">
        <defs>
          <radialGradient id="coasterGrad" cx="40%" cy="35%" r="65%">
            <stop offset="0%" stopColor="#5a3820" />
            <stop offset="72%" stopColor="#352012" />
            <stop offset="100%" stopColor="#1e1108" />
          </radialGradient>
          <radialGradient id="cupCoffee" cx="42%" cy="38%" r="62%">
            <stop offset="0%" stopColor="#3f2413" />
            <stop offset="70%" stopColor="#1d0f07" />
            <stop offset="100%" stopColor="#0f0703" />
          </radialGradient>
        </defs>
        <circle cx="60" cy="60" r="54" fill="url(#coasterGrad)" stroke="rgba(231,201,133,0.22)" strokeWidth="1" />
        <circle cx="60" cy="60" r="48" stroke="rgba(231,201,133,0.16)" strokeWidth="0.8" strokeDasharray="3 3" />
        <path d="M92 52 C107 52, 107 68, 92 68" stroke="#dfd3ba" strokeWidth="6" strokeLinecap="round" fill="none" />
        <circle cx="60" cy="60" r="34" fill="#e6dcc6" stroke="#b5a484" strokeWidth="2" />
        <circle cx="60" cy="60" r="28" fill="url(#cupCoffee)" />
        <path d="M44 47 A 18 18 0 0 1 66 42" stroke="rgba(255,222,162,0.28)" strokeWidth="2" strokeLinecap="round" />
      </svg>

      {/* Brass paperclip tray */}
      <svg className="desk-prop desk-prop--clips" viewBox="0 0 130 82" fill="none" aria-hidden="true">
        <defs>
          <linearGradient id="trayRim" x1="0" y1="0" x2="1" y2="1">
            <stop offset="0%" stopColor="#c59c50" />
            <stop offset="50%" stopColor="#7c5b25" />
            <stop offset="100%" stopColor="#463110" />
          </linearGradient>
        </defs>
        <rect x="6" y="10" width="118" height="62" rx="14" fill="url(#trayRim)" />
        <rect x="13" y="17" width="104" height="48" rx="9" fill="#23160c" stroke="rgba(231,201,133,0.25)" strokeWidth="0.8" />
        <rect x="28" y="30" width="32" height="10" rx="5" transform="rotate(-14 28 30)" stroke="#d7b56d" strokeWidth="2" />
        <rect x="56" y="42" width="30" height="9" rx="4.5" transform="rotate(18 56 42)" stroke="#b59049" strokeWidth="2" />
        <rect x="74" y="25" width="26" height="9" rx="4.5" transform="rotate(-8 74 25)" stroke="#dfc07b" strokeWidth="1.8" />
      </svg>
    </>
  );
}

import React from 'react';
import { AbsoluteFill, interpolate, useCurrentFrame, useVideoConfig } from 'remotion';
import type { TransitionItem } from '../types/plan';

interface TransitionEffectProps {
  transitions: TransitionItem[];
}

export const TransitionEffect: React.FC<TransitionEffectProps> = ({ transitions }) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const nowSec = frame / fps;

  const active = transitions.find(
    (t) => nowSec >= t.atSec - t.durationSec * 0.5 && nowSec <= t.atSec + t.durationSec * 0.5
  );

  if (!active || active.type === 'hard_cut') {
    return null;
  }

  const start = active.atSec - active.durationSec * 0.5;
  const end = active.atSec + active.durationSec * 0.5;
  const progress = interpolate(nowSec, [start, active.atSec, end], [0, 1, 0], {
    extrapolateLeft: 'clamp',
    extrapolateRight: 'clamp',
  });

  if (active.type === 'flash_white') {
    return (
      <AbsoluteFill
        style={{
          pointerEvents: 'none',
          backgroundColor: '#FFFFFF',
          opacity: progress * 0.72,
        }}
      />
    );
  }

  if (active.type === 'dim_focus') {
    return (
      <AbsoluteFill
        style={{
          pointerEvents: 'none',
          backgroundColor: '#000000',
          opacity: progress * 0.55,
        }}
      />
    );
  }

  if (active.type === 'zoom_pulse') {
    return (
      <AbsoluteFill
        style={{
          pointerEvents: 'none',
          border: `${Math.round(progress * 14)}px solid rgba(255, 224, 51, ${progress * 0.55})`,
          boxShadow: `inset 0 0 ${Math.round(progress * 110)}px rgba(255, 255, 255, ${progress * 0.4})`,
        }}
      />
    );
  }

  if (active.type === 'wipe_slide') {
    const xPct = interpolate(nowSec, [start, end], [-100, 100], {
      extrapolateLeft: 'clamp',
      extrapolateRight: 'clamp',
    });
    return (
      <AbsoluteFill style={{ pointerEvents: 'none', overflow: 'hidden' }}>
        <div
          style={{
            position: 'absolute',
            inset: 0,
            transform: `translateX(${xPct}%) skewX(-12deg)`,
            background: 'linear-gradient(90deg, transparent, rgba(255,255,255,0.65), transparent)',
          }}
        />
      </AbsoluteFill>
    );
  }

  return null;
};

import React from 'react';
import { AbsoluteFill, Easing, interpolate, useCurrentFrame, useVideoConfig } from 'remotion';
import type { CameraMotionItem } from '../types/plan';

interface CameraMotionProps {
  motions: CameraMotionItem[];
  children: React.ReactNode;
}

export const CameraMotion: React.FC<CameraMotionProps> = ({ motions, children }) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const nowSec = frame / fps;

  let scale = 1;
  let translateX = 0;
  let translateY = 0;
  let originX = 50;
  let originY = 42; // Bias slightly upward toward speaker's eyes/face

  const active = motions.find((m) => nowSec >= m.startSec && nowSec <= m.endSec);

  if (active) {
    const duration = Math.max(0.05, active.endSec - active.startSec);
    const progress = Math.min(1, Math.max(0, (nowSec - active.startSec) / duration));
    originX = active.originX ?? 50;
    originY = active.originY ?? 42;

    switch (active.type) {
      case 'punch_in': {
        scale = active.scaleTo;
        break;
      }
      case 'zoom_in':
      case 'zoom_out': {
        scale = interpolate(progress, [0, 1], [active.scaleFrom, active.scaleTo], {
          easing: Easing.out(Easing.cubic),
        });
        break;
      }
      case 'subtle_drift': {
        scale = interpolate(progress, [0, 1], [active.scaleFrom, active.scaleTo]);
        translateX = Math.sin(progress * Math.PI) * 10;
        break;
      }
      case 'micro_shake': {
        scale = active.scaleTo;
        const decay = 1 - progress;
        translateX = Math.sin(frame * 2.2) * 8 * decay;
        translateY = Math.cos(frame * 2.7) * 6 * decay;
        break;
      }
    }
  }

  return (
    <AbsoluteFill
      style={{
        transform: `translate3d(${translateX}px, ${translateY}px, 0) scale(${scale})`,
        transformOrigin: `${originX}% ${originY}%`,
      }}
    >
      {children}
    </AbsoluteFill>
  );
};

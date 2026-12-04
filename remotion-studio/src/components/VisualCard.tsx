import React from 'react';
import { AbsoluteFill, Img, interpolate, spring, staticFile, useCurrentFrame, useVideoConfig } from 'remotion';
import type { PlanStyle, VisualCardItem } from '../types/plan';

interface VisualCardProps {
  cards: VisualCardItem[];
  styleSpec: PlanStyle;
}

export const VisualCard: React.FC<VisualCardProps> = ({ cards, styleSpec }) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const nowSec = frame / fps;

  const active = cards.find((c) => nowSec >= c.startSec && nowSec <= c.endSec);
  if (!active) {
    return null;
  }

  const startFrame = Math.round(active.startSec * fps);
  const endFrame = Math.round(active.endSec * fps);
  const localFrame = Math.max(0, frame - startFrame);
  const framesLeft = Math.max(0, endFrame - frame);

  const enter = spring({
    frame: localFrame,
    fps,
    config: { damping: 17, stiffness: 200, mass: 0.75 },
  });
  const exitOpacity = interpolate(framesLeft, [0, 6], [0, 1], {
    extrapolateLeft: 'clamp',
    extrapolateRight: 'clamp',
  });

  const { palette, typography, safeZone } = styleSpec;
  const cardTitleSize = typography.cardTitleSizePx ?? 44;

  return (
    <AbsoluteFill style={{ pointerEvents: 'none' }}>
      {active.dimBackdrop ? (
        <AbsoluteFill
          style={{
            backgroundColor: `rgba(6, 8, 14, ${0.38 * Math.min(enter, exitOpacity)})`,
          }}
        />
      ) : null}

      <div
        style={{
          position: 'absolute',
          top: `${safeZone.topPct + 2}%`,
          left: `${safeZone.leftPct + 1}%`,
          right: `${safeZone.rightPct + 1}%`,
          opacity: Math.min(enter, exitOpacity),
          transform: `translateY(${(1 - enter) * -36}px) scale(${0.94 + 0.06 * enter})`,
        }}
      >
        <div
          style={{
            backgroundColor: palette.surfaceDark,
            border: `2px solid ${palette.accent}`,
            borderRadius: 24,
            padding: '26px 30px',
            boxShadow: '0 20px 50px rgba(0, 0, 0, 0.55)',
            backdropFilter: 'blur(12px)',
            fontFamily: typography.fontFamily,
          }}
        >
          <div
            style={{
              fontSize: cardTitleSize,
              fontWeight: 900,
              color: palette.textMain,
              marginBottom: active.metric || active.bullets?.length ? 14 : 0,
            }}
          >
            {active.title}
          </div>

          {active.metric ? (
            <div
              style={{
                fontSize: Math.round(cardTitleSize * 2.1),
                fontWeight: 900,
                color: palette.accent,
                lineHeight: 1.05,
                letterSpacing: '-0.02em',
              }}
            >
              {active.metric}
            </div>
          ) : null}

          {active.bullets && active.bullets.length > 0 ? (
            <div style={{ display: 'flex', flexDirection: 'column', gap: 12, marginTop: 10 }}>
              {active.bullets.map((b, idx) => (
                <div
                  key={idx}
                  style={{
                    display: 'flex',
                    alignItems: 'center',
                    gap: 14,
                    fontSize: Math.round(cardTitleSize * 0.78),
                    fontWeight: 700,
                    color: palette.textMain,
                  }}
                >
                  <span
                    style={{
                      width: 34,
                      height: 34,
                      borderRadius: 10,
                      backgroundColor: palette.accent,
                      color: palette.stroke,
                      display: 'inline-flex',
                      alignItems: 'center',
                      justifyContent: 'center',
                      fontWeight: 900,
                      fontSize: Math.round(cardTitleSize * 0.58),
                      flexShrink: 0,
                    }}
                  >
                    {idx + 1}
                  </span>
                  <span>{b}</span>
                </div>
              ))}
            </div>
          ) : null}

          {active.imageSrc ? (
            <div style={{ marginTop: 16, borderRadius: 14, overflow: 'hidden' }}>
              <Img
                src={staticFile(active.imageSrc)}
                style={{ width: '100%', maxHeight: 360, objectFit: 'cover' }}
              />
            </div>
          ) : null}
        </div>
      </div>
    </AbsoluteFill>
  );
};

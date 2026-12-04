import React from 'react';
import { AbsoluteFill, interpolate, spring, useCurrentFrame, useVideoConfig } from 'remotion';
import type { CalloutItem, PlanStyle } from '../types/plan';

interface CalloutOverlayProps {
  callouts: CalloutItem[];
  styleSpec: PlanStyle;
}

const PLACEMENT_TOP: Record<CalloutItem['placement'], string> = {
  top: '11%',
  upper_third: '20%',
  center: '48%',
  lower_third: '66%',
  side_left: '26%',
  side_right: '26%',
};

export const CalloutOverlay: React.FC<CalloutOverlayProps> = ({ callouts, styleSpec }) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const nowSec = frame / fps;

  const activeItems = callouts.filter((c) => nowSec >= c.startSec && nowSec <= c.endSec);
  if (!activeItems.length) {
    return null;
  }

  const { palette, typography, safeZone } = styleSpec;

  return (
    <AbsoluteFill style={{ pointerEvents: 'none' }}>
      {activeItems.map((item) => {
        const startFrame = Math.round(item.startSec * fps);
        const endFrame = Math.round(item.endSec * fps);
        const localFrame = Math.max(0, frame - startFrame);
        const framesLeft = Math.max(0, endFrame - frame);

        const enter = spring({
          frame: localFrame,
          fps,
          config:
            item.entryAnimation === 'slam_in'
              ? { damping: 12, stiffness: 320, mass: 0.7 }
              : { damping: 16, stiffness: 220, mass: 0.8 },
        });
        const exitOpacity = interpolate(framesLeft, [0, 5], [0, 1], {
          extrapolateLeft: 'clamp',
          extrapolateRight: 'clamp',
        });

        let transform = 'none';
        if (item.entryAnimation === 'spring_pop') {
          transform = `scale(${0.65 + 0.35 * enter})`;
        } else if (item.entryAnimation === 'slam_in') {
          transform = `scale(${1.45 - 0.45 * enter})`;
        } else if (item.entryAnimation === 'slide_left') {
          transform = `translateX(${(1 - enter) * -90}px)`;
        } else if (item.entryAnimation === 'fade_up') {
          transform = `translateY(${(1 - enter) * 32}px)`;
        }

        const accent = item.accentColor ?? palette.accent;
        const alignSelf =
          item.placement === 'side_left' || item.style === 'step_counter'
            ? 'flex-start'
            : item.placement === 'side_right'
              ? 'flex-end'
              : 'center';

        const displayText =
          item.entryAnimation === 'typewriter'
            ? item.text.slice(0, Math.max(1, Math.floor((localFrame / Math.max(1, fps * 0.45)) * item.text.length)))
            : item.text;

        const isCentered = alignSelf === 'center';
        const symmetricEdgePct = Math.max(safeZone.leftPct, safeZone.rightPct);

        return (
          <div
            key={item.id}
            style={{
              position: 'absolute',
              top: PLACEMENT_TOP[item.placement] ?? '18%',
              left: `${isCentered ? symmetricEdgePct : safeZone.leftPct}%`,
              right: `${isCentered ? symmetricEdgePct : safeZone.rightPct}%`,
              display: 'flex',
              flexDirection: 'column',
              alignItems: alignSelf,
              opacity: Math.min(enter, exitOpacity),
              transform,
            }}
          >
            {item.style === 'step_counter' ? (
              <div
                style={{
                  display: 'inline-flex',
                  alignItems: 'center',
                  gap: 14,
                  backgroundColor: palette.surfaceDark,
                  borderLeft: `8px solid ${accent}`,
                  padding: '14px 26px',
                  borderRadius: 14,
                  boxShadow: '0 12px 32px rgba(0,0,0,0.45)',
                }}
              >
                {item.badge ? (
                  <span
                    style={{
                      backgroundColor: accent,
                      color: palette.stroke,
                      fontWeight: 900,
                      fontSize: Math.round(typography.calloutSizePx * 0.52),
                      padding: '4px 14px',
                      borderRadius: 8,
                      fontFamily: typography.displayFontFamily ?? typography.fontFamily,
                    }}
                  >
                    {item.badge}
                  </span>
                ) : null}
                <span
                  style={{
                    color: palette.textMain,
                    fontWeight: 900,
                    fontSize: Math.round(typography.calloutSizePx * 0.62),
                    fontFamily: typography.displayFontFamily ?? typography.fontFamily,
                  }}
                >
                  {displayText}
                </span>
              </div>
            ) : (
              <div
                style={{
                  textAlign: alignSelf === 'center' ? 'center' : 'left',
                  padding: item.style === 'hook_banner' || item.style === 'quote_card' ? '18px 34px' : '8px 18px',
                  borderRadius: 20,
                  backgroundColor:
                    item.style === 'hook_banner' || item.style === 'quote_card'
                      ? palette.surfaceDark
                      : item.style === 'badge_pill'
                        ? accent
                        : 'transparent',
                  border:
                    item.style === 'hook_banner' || item.style === 'quote_card'
                      ? `3px solid ${accent}`
                      : 'none',
                  boxShadow:
                    item.style === 'impact_center' ? 'none' : '0 14px 36px rgba(0, 0, 0, 0.45)',
                }}
              >
                {item.badge ? (
                  <div
                    style={{
                      color: accent,
                      fontSize: Math.round(typography.calloutSizePx * 0.42),
                      fontWeight: 800,
                      letterSpacing: '0.08em',
                      marginBottom: 6,
                      fontFamily: typography.fontFamily,
                    }}
                  >
                    {item.badge}
                  </div>
                ) : null}
                <div
                  style={{
                    fontFamily: typography.displayFontFamily ?? typography.fontFamily,
                    fontSize: typography.calloutSizePx,
                    fontWeight: 900,
                    lineHeight: 1.18,
                    color: item.style === 'badge_pill' ? palette.stroke : accent,
                    WebkitTextStroke:
                      item.style === 'impact_center'
                        ? `${(typography.strokeWidthPx ?? 6) + 2}px ${palette.stroke}`
                        : '0px transparent',
                    paintOrder: 'stroke fill',
                    textShadow: typography.shadowCss ?? '0 8px 24px rgba(0,0,0,0.75)',
                  }}
                >
                  {displayText}
                </div>
                {item.subtext ? (
                  <div
                    style={{
                      marginTop: 8,
                      fontFamily: typography.fontFamily,
                      fontSize: Math.round(typography.calloutSizePx * 0.46),
                      fontWeight: 700,
                      color: palette.textMain,
                    }}
                  >
                    {item.subtext}
                  </div>
                ) : null}
              </div>
            )}
          </div>
        );
      })}
    </AbsoluteFill>
  );
};

import React from 'react';
import { AbsoluteFill, spring, useCurrentFrame, useVideoConfig } from 'remotion';
import type { PlanStyle, SubtitleItem } from '../types/plan';

interface SubtitleTrackProps {
  subtitles: SubtitleItem[];
  styleSpec: PlanStyle;
}

function splitHighlightedText(text: string, highlights: string[] = []): Array<{ text: string; hit: boolean }> {
  if (!highlights.length) {
    return [{ text, hit: false }];
  }
  const escaped = highlights
    .filter(Boolean)
    .sort((a, b) => b.length - a.length)
    .map((h) => h.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'));
  if (!escaped.length) {
    return [{ text, hit: false }];
  }
  const regex = new RegExp(`(${escaped.join('|')})`, 'g');
  return text
    .split(regex)
    .filter((part) => part.length > 0)
    .map((part) => ({
      text: part,
      hit: highlights.includes(part),
    }));
}

export const SubtitleTrack: React.FC<SubtitleTrackProps> = ({ subtitles, styleSpec }) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const nowSec = frame / fps;

  const active = subtitles.find((s) => nowSec >= s.startSec && nowSec <= s.endSec);
  if (!active) {
    return null;
  }

  const localFrame = Math.max(0, frame - Math.round(active.startSec * fps));
  const pop = spring({
    frame: localFrame,
    fps,
    config: { damping: 16, stiffness: 260, mass: 0.6 },
  });

  const { palette, typography, subtitlePreset, safeZone } = styleSpec;
  const isSerifBar = subtitlePreset.visualStyle === 'serif_glass_bar';
  const strokeW = isSerifBar ? 0 : (typography.strokeWidthPx ?? 5);
  const animType = subtitlePreset.animation;

  let transform = 'none';
  let opacity = 1;
  if (animType === 'pop') {
    const s = 0.86 + 0.14 * pop;
    transform = `scale(${s})`;
    opacity = Math.min(1, localFrame / 3);
  } else if (animType === 'fade_up') {
    transform = `translateY(${(1 - pop) * 18}px)`;
    opacity = pop;
  } else if (animType === 'slide') {
    transform = `translateX(${(1 - pop) * -28}px)`;
    opacity = pop;
  }

  const parts = splitHighlightedText(active.text, active.highlightWords);

  const useBottomAnchor = typeof subtitlePreset.bottomAnchorPct === 'number';
  const maxWidthPx = subtitlePreset.maxWidthPx ?? 680;

  return (
    <AbsoluteFill
      style={{
        pointerEvents: 'none',
        justifyContent: 'flex-start',
        alignItems: 'center',
      }}
    >
      <div
        style={{
          position: 'absolute',
          ...(useBottomAnchor
            ? { bottom: `${subtitlePreset.bottomAnchorPct}%` }
            : { top: `${subtitlePreset.positionY_Pct}%` }),
          left: `${safeZone.leftPct}%`,
          right: `${safeZone.rightPct}%`,
          display: 'flex',
          justifyContent: 'center',
          transform: `${useBottomAnchor ? '' : 'translateY(-50%) '}${transform}`.trim() || 'none',
          opacity,
        }}
      >
        <div
          style={{
            maxWidth: maxWidthPx,
            textAlign: 'center',
            lineHeight: isSerifBar ? 1.38 : 1.32,
            whiteSpace: 'pre-wrap',
            wordBreak: 'keep-all',
            fontFamily: typography.fontFamily,
            fontSize: typography.subtitleSizePx,
            fontWeight: subtitlePreset.fontWeight ?? (isSerifBar ? 500 : 900),
            letterSpacing: isSerifBar ? '0.08em' : '0.02em',
            padding: isSerifBar
              ? '8px 20px'
              : subtitlePreset.backgroundPill
                ? '12px 26px'
                : '4px 12px',
            borderRadius: isSerifBar ? 4 : subtitlePreset.backgroundPill ? 18 : 0,
            backgroundColor:
              isSerifBar || subtitlePreset.backgroundPill ? palette.surfaceDark : 'transparent',
            textShadow: typography.shadowCss ?? '0 5px 18px rgba(0, 0, 0, 0.7)',
            WebkitTextStroke: strokeW > 0 ? `${strokeW}px ${palette.stroke}` : '0px transparent',
            paintOrder: 'stroke fill',
          }}
        >
          {parts.map((part, idx) => {
            if (!part.hit) {
              return (
                <span key={idx} style={{ color: palette.textMain }}>
                  {part.text}
                </span>
              );
            }
            if (subtitlePreset.keywordHighlightMode === 'bg_pill') {
              return (
                <span
                  key={idx}
                  style={{
                    color: palette.stroke,
                    backgroundColor: palette.accent,
                    padding: '2px 10px',
                    borderRadius: 10,
                    margin: '0 4px',
                    WebkitTextStroke: '0px transparent',
                    display: 'inline-block',
                  }}
                >
                  {part.text}
                </span>
              );
            }
            return (
              <span
                key={idx}
                style={{
                  color: palette.accent,
                  fontSize: Math.round(typography.subtitleSizePx * 1.12),
                  display: 'inline-block',
                  margin: '0 2px',
                }}
              >
                {part.text}
              </span>
            );
          })}
        </div>
      </div>
    </AbsoluteFill>
  );
};

import React from 'react';
import { AbsoluteFill, spring, useCurrentFrame, useVideoConfig } from 'remotion';
import type { PlanStyle, SubtitleItem } from '../types/plan';
import { DEFAULT_SUBTITLE_SHADOW_CSS, JINLING_FONT_FAMILY } from '../utils/fonts';

interface SubtitleTrackProps {
  subtitles: SubtitleItem[];
  styleSpec: PlanStyle;
  hidden?: boolean;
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

export const SubtitleTrack: React.FC<SubtitleTrackProps> = ({ subtitles, styleSpec, hidden = false }) => {
  const frame = useCurrentFrame();
  const { fps, width } = useVideoConfig();
  const nowSec = frame / fps;

  if (hidden) {
    return null;
  }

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
  const isWarmSerif = subtitlePreset.visualStyle === 'serif_outline_warm';
  const isMorandiInk = subtitlePreset.visualStyle === 'morandi_clean_ink';
  const isMatchaPill = subtitlePreset.visualStyle === 'matcha_pill_lime';
  const strokeW =
    isSerifBar || isMorandiInk || isMatchaPill
      ? 0
      : isWarmSerif
        ? (typography.strokeWidthPx ?? 2)
        : (typography.strokeWidthPx ?? 5);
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
  // 严格以画布中轴（X = 50%）视觉居中：同时受小红书全面屏左右各 96px 防裁线（宽 <= 888px）与安全区对称约束
  const xhsSafeMaxWidth = Math.max(360, width - 192);
  const symmetricSafeMaxWidth = Math.max(
    360,
    Math.round(width * (1 - (2 * Math.max(safeZone.leftPct, safeZone.rightPct)) / 100))
  );
  const finalMaxWidthPx = Math.min(maxWidthPx, symmetricSafeMaxWidth, xhsSafeMaxWidth);

  const fontFamilyWithJinling = typography.fontFamily?.includes(JINLING_FONT_FAMILY)
    ? typography.fontFamily
    : `'${JINLING_FONT_FAMILY}', ${typography.fontFamily || "'STZhongsong', 'Songti SC', serif"}`;
  const subtitleShadow = isMorandiInk
    ? '0 3px 10px rgba(18, 28, 36, 0.30), 0 1px 3px rgba(255, 255, 255, 0.45)'
    : isWarmSerif
      ? '0 4px 12px rgba(0, 0, 0, 0.86), 0 8px 22px rgba(10, 8, 6, 0.62), 0 1px 3px rgba(0, 0, 0, 0.92)'
      : (typography.shadowCss || DEFAULT_SUBTITLE_SHADOW_CSS);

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
          left: 0,
          right: 0,
          display: 'flex',
          justifyContent: 'center',
          transform: `${useBottomAnchor ? '' : 'translateY(-50%) '}${transform}`.trim() || 'none',
          opacity,
        }}
      >
        <div
          style={{
            maxWidth: finalMaxWidthPx,
            textAlign: 'center',
            lineHeight: isSerifBar ? 1.38 : isWarmSerif ? 1.36 : isMorandiInk ? 1.34 : 1.34,
            whiteSpace: 'pre-wrap',
            wordBreak: 'keep-all',
            fontFamily: fontFamilyWithJinling,
            fontSize: typography.subtitleSizePx,
            fontWeight: 400,
            letterSpacing: isSerifBar ? '0.07em' : isWarmSerif ? '0.045em' : isMorandiInk ? '0.04em' : '0.03em',
            padding: isMatchaPill
              ? '10px 26px'
              : isSerifBar
                ? '8px 20px'
                : !isWarmSerif && !isMorandiInk && subtitlePreset.backgroundPill
                  ? '12px 26px'
                  : '4px 12px',
            borderRadius: isMatchaPill
              ? 16
              : isSerifBar
                ? 4
                : !isWarmSerif && !isMorandiInk && subtitlePreset.backgroundPill
                  ? 18
                  : 0,
            backgroundColor: isMatchaPill
              ? 'rgba(16, 40, 28, 0.92)'
              : !isWarmSerif && !isMorandiInk && (isSerifBar || subtitlePreset.backgroundPill)
                ? palette.surfaceDark
                : 'transparent',
            border: isMatchaPill ? '1.5px solid rgba(189, 233, 78, 0.18)' : 'none',
            boxShadow: isMatchaPill ? '0 10px 26px rgba(8, 22, 15, 0.34)' : 'none',
            textShadow: subtitleShadow,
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
                  color: isMatchaPill ? '#BDE94E' : palette.accent,
                  fontSize: Math.round(
                    typography.subtitleSizePx * (isMatchaPill ? 1.0 : isWarmSerif ? 1.05 : 1.12)
                  ),
                  display: 'inline-block',
                  margin: isMatchaPill ? '0 1px' : '0 2px',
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

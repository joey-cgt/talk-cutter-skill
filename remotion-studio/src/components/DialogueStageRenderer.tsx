import React from 'react';
import {
  AbsoluteFill,
  OffthreadVideo,
  interpolate,
  spring,
  staticFile,
  useCurrentFrame,
  useVideoConfig,
} from 'remotion';
import type { DialogueAvatarPreset, DialogueStageItem } from '../types/plan';

interface DialogueStageRendererProps {
  stages: DialogueStageItem[];
  videoSrc: string;
  faceFocusY?: number;
}

const FONT_SERIF = "'STZhongsong', 'Songti SC', 'Noto Serif CJK SC', 'STSong', 'SimSun', serif";
const TEXT_STROKE_SHADOW =
  '0 3px 14px rgba(28, 20, 14, 0.62), 0 0 2px rgba(42, 35, 30, 0.92)';

const DEFAULT_HIDE_SUBTITLE_KINDS = new Set<DialogueStageItem['kind']>([
  'chapter_typewriter',
  'dialogue_compare_stage',
  'serif_quote_callout',
  'verdict_equation',
]);

/** 判断当前时刻是否应隐藏底部小号主字幕（防止与章节卡/对话泡/胸前大金句重复） */
export function shouldHideMainSubtitleForDialogue(
  stages: DialogueStageItem[] | undefined,
  nowSec: number
): boolean {
  if (!stages || stages.length === 0) return false;
  return stages.some((st) => {
    if (nowSec < st.startSec || nowSec >= st.endSec) return false;
    if (typeof st.hideMainSubtitle === 'boolean') return st.hideMainSubtitle;
    return DEFAULT_HIDE_SUBTITLE_KINDS.has(st.kind);
  });
}

function splitHighlightedText(
  text: string,
  highlights: string[] = []
): Array<{ text: string; hit: boolean }> {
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

/** 将中文对话文案按行宽拆成稳定视觉行，以便红线划除精准穿过每一行中轴 */
function wrapDialogueLines(text: string, maxUnitsPerLine = 13.5): string[] {
  const lines: string[] = [];
  for (const para of text.split('\n')) {
    let cur = '';
    let units = 0;
    for (const ch of Array.from(para)) {
      const w = /[0-9A-Za-z.,!?;:()'"\s-]/.test(ch) ? 0.56 : 1.0;
      if (cur.length > 0 && units + w > maxUnitsPerLine) {
        lines.push(cur);
        cur = ch;
        units = w;
      } else {
        cur += ch;
        units += w;
      }
    }
    if (cur.length > 0) lines.push(cur);
  }
  return lines.length ? lines : [''];
}

/** 计算打字机在当前时刻已显示的字符数及是否正在打字 */
function getTypewriterSlice(
  text: string,
  nowSec: number,
  startSec: number,
  durationSec: number
): { visibleText: string; isTyping: boolean; done: boolean } {
  const chars = Array.from(text);
  if (nowSec < startSec) {
    return { visibleText: '', isTyping: false, done: false };
  }
  const dur = Math.max(0.25, durationSec);
  const progress = Math.min(1, Math.max(0, (nowSec - startSec) / dur));
  const count = Math.min(chars.length, Math.max(1, Math.ceil(progress * chars.length)));
  return {
    visibleText: chars.slice(0, count).join(''),
    isTyping: count < chars.length,
    done: count >= chars.length,
  };
}

/** 内置 4 套暖调知性手绘风极简人物头像 SVG（免外部素材依赖） */
const DialogueAvatarSvg: React.FC<{ preset?: DialogueAvatarPreset; size?: number }> = ({
  preset = 'female_warm',
  size = 108,
}) => {
  const configs: Record<
    DialogueAvatarPreset,
    {
      bg: string;
      ring: string;
      hair: string;
      shirt: string;
      skin: string;
      hairStyle: 'bun' | 'bob' | 'short' | 'long';
    }
  > = {
    female_warm: {
      bg: '#F4EAE0',
      ring: '#EFE4C6',
      hair: '#5A4032',
      shirt: '#D8A48F',
      skin: '#F7DFC9',
      hairStyle: 'bun',
    },
    female_bob: {
      bg: '#EFE7DD',
      ring: '#EFE4C6',
      hair: '#3E332C',
      shirt: '#C8A98E',
      skin: '#F5DBC4',
      hairStyle: 'bob',
    },
    male_colleague: {
      bg: '#EAE5DC',
      ring: '#EFE4C6',
      hair: '#3B3532',
      shirt: '#7D8B91',
      skin: '#F1D4BA',
      hairStyle: 'short',
    },
    host_reply: {
      bg: '#F7EFE4',
      ring: '#F6E7B8',
      hair: '#423229',
      shirt: '#B87B83',
      skin: '#F8E1CD',
      hairStyle: 'long',
    },
  };
  const c = configs[preset] ?? configs.female_warm;
  const clipId = `avatar-clip-${preset}`;

  return (
    <div
      style={{
        width: size,
        height: size,
        borderRadius: '50%',
        flexShrink: 0,
        boxShadow: '0 8px 22px rgba(24, 18, 13, 0.34)',
        border: `3.5px solid ${c.ring}`,
        backgroundColor: c.bg,
        overflow: 'hidden',
      }}
    >
      <svg width={size} height={size} viewBox="0 0 120 120">
        <defs>
          <clipPath id={clipId}>
            <circle cx="60" cy="60" r="58" />
          </clipPath>
        </defs>
        <g clipPath={`url(#${clipId})`}>
          <rect width="120" height="120" fill={c.bg} />
          {/* 柔和暖光晕 */}
          <circle cx="60" cy="48" r="46" fill="rgba(255,255,255,0.42)" />

          {/* 后发层 */}
          {c.hairStyle === 'bun' ? (
            <>
              <circle cx="84" cy="28" r="14" fill={c.hair} />
              <ellipse cx="60" cy="52" rx="30" ry="30" fill={c.hair} />
            </>
          ) : c.hairStyle === 'bob' ? (
            <path d="M27 64 C25 28 38 18 60 18 C82 18 95 28 93 64 L90 88 L30 88 Z" fill={c.hair} />
          ) : c.hairStyle === 'long' ? (
            <path d="M25 60 C24 24 38 16 60 16 C82 16 96 24 95 60 L96 112 L24 112 Z" fill={c.hair} />
          ) : (
            <path d="M32 48 C32 24 44 18 60 18 C76 18 88 24 88 48 Z" fill={c.hair} />
          )}

          {/* 肩膀与上衣 */}
          <path d="M20 122 C24 94 38 86 60 86 C82 86 96 94 100 122 Z" fill={c.shirt} />
          <path d="M48 86 L60 100 L72 86" fill="rgba(255,255,255,0.38)" />

          {/* 脖颈与脸庞 */}
          <rect x="52" y="72" width="16" height="18" rx="7" fill={c.skin} />
          <ellipse cx="60" cy="54" rx="22" ry="25" fill={c.skin} />

          {/* 前刘海 */}
          {c.hairStyle === 'short' ? (
            <path d="M36 46 C38 26 50 22 62 22 C76 22 84 30 84 44 C76 35 66 33 54 35 C46 37 40 41 36 46 Z" fill={c.hair} />
          ) : (
            <path d="M36 48 C38 27 49 22 60 22 C73 22 83 30 84 48 C75 37 66 34 57 35 C49 36 42 41 36 48 Z" fill={c.hair} />
          )}

          {/* 温柔眉眼与微笑 */}
          <path d="M46 53 Q50 49.5 54 53" stroke="#47362D" strokeWidth="2.4" fill="none" strokeLinecap="round" />
          <path d="M66 53 Q70 49.5 74 53" stroke="#47362D" strokeWidth="2.4" fill="none" strokeLinecap="round" />
          <circle cx="46" cy="60" r="3.6" fill="rgba(232, 146, 134, 0.38)" />
          <circle cx="74" cy="60" r="3.6" fill="rgba(232, 146, 134, 0.38)" />
          <path d="M53 64 Q60 69.5 67 64" stroke="#B6695D" strokeWidth="2.3" fill="none" strokeLinecap="round" />
        </g>
      </svg>
    </div>
  );
};

/** 暖调模糊舞台背景（复用 muted OffthreadVideo 保持全局嘴型与画面同频） */
const BlurredWarmBackdrop: React.FC<{ videoSrc: string }> = ({ videoSrc }) => {
  return (
    <AbsoluteFill style={{ overflow: 'hidden' }}>
      {videoSrc ? (
        <OffthreadVideo
          src={staticFile(videoSrc)}
          muted
          style={{
            width: '100%',
            height: '100%',
            objectFit: 'cover',
            filter: 'blur(26px) saturate(0.84) brightness(0.92)',
            transform: 'scale(1.12)',
          }}
        />
      ) : (
        <AbsoluteFill style={{ background: 'linear-gradient(180deg, #5D4D42 0%, #7C6A5B 100%)' }} />
      )}
      <AbsoluteFill
        style={{
          background:
            'linear-gradient(180deg, rgba(58, 46, 38, 0.30) 0%, rgba(72, 58, 48, 0.24) 55%, rgba(52, 42, 34, 0.34) 100%)',
        }}
      />
    </AbsoluteFill>
  );
};

/** 左上角常驻圆形博主画中画 + 底部手绘奶油笔触装饰（top_left_brush_pip） */
const TopLeftBrushPip: React.FC<{
  videoSrc: string;
  faceFocusY: number;
  enterProgress: number;
}> = ({ videoSrc, faceFocusY, enterProgress }) => {
  const diameter = 208;
  return (
    <div
      style={{
        position: 'absolute',
        left: '7.4%',
        top: '9.6%',
        width: diameter,
        height: diameter,
        transform: `scale(${0.86 + 0.14 * enterProgress})`,
        opacity: enterProgress,
      }}
    >
      {/* 圆形真人窗 */}
      <div
        style={{
          width: diameter,
          height: diameter,
          borderRadius: '50%',
          overflow: 'hidden',
          border: '4px solid rgba(248, 241, 222, 0.94)',
          boxShadow: '0 14px 36px rgba(24, 17, 12, 0.38)',
          backgroundColor: '#2B231E',
        }}
      >
        {videoSrc ? (
          <OffthreadVideo
            src={staticFile(videoSrc)}
            muted
            style={{
              width: '100%',
              height: '100%',
              objectFit: 'cover',
              objectPosition: `50% ${faceFocusY}%`,
              transform: 'scale(1.48)',
              transformOrigin: `50% ${faceFocusY}%`,
            }}
          />
        ) : null}
      </div>

      {/* 底部手绘香槟奶油笔触托底 */}
      <svg
        width={diameter + 32}
        height={42}
        viewBox="0 0 240 42"
        style={{
          position: 'absolute',
          left: -16,
          bottom: -14,
          pointerEvents: 'none',
          filter: 'drop-shadow(0 4px 10px rgba(34, 24, 16, 0.28))',
        }}
      >
        <path
          d="M28 24 C74 33, 152 34, 212 18 C184 27, 108 30, 44 20 Z"
          fill="#F6EED8"
          opacity="0.94"
        />
        <path
          d="M52 29 C104 36, 164 33, 198 24"
          stroke="#FFFDF6"
          strokeWidth="4.5"
          strokeLinecap="round"
          fill="none"
          opacity="0.88"
        />
      </svg>
    </div>
  );
};

/** 发光细线 + 星芒光点装饰条（用于打字机章节卡上下分割线） */
const GlowingStarDivider: React.FC<{ progress: number; flareOffsetPct?: number }> = ({
  progress,
  flareOffsetPct = 76,
}) => {
  const widthPct = Math.min(1, Math.max(0, progress)) * 100;
  return (
    <div
      style={{
        position: 'relative',
        width: 720,
        height: 22,
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
      }}
    >
      <div
        style={{
          width: `${widthPct}%`,
          height: 2,
          background:
            'linear-gradient(90deg, rgba(255,248,232,0) 0%, rgba(255,248,232,0.86) 24%, rgba(255,252,244,0.96) 50%, rgba(255,248,232,0.86) 76%, rgba(255,248,232,0) 100%)',
          boxShadow: '0 0 12px rgba(248, 236, 200, 0.72)',
        }}
      />
      {/* 主星芒光点 */}
      <div
        style={{
          position: 'absolute',
          left: `${flareOffsetPct}%`,
          top: '50%',
          width: 14,
          height: 14,
          transform: `translate(-50%, -50%) scale(${progress})`,
          borderRadius: '50%',
          background:
            'radial-gradient(circle, rgba(255,255,255,1) 0%, rgba(243,232,184,0.85) 38%, rgba(243,232,184,0) 75%)',
          boxShadow: '0 0 18px 4px rgba(255, 246, 214, 0.78)',
        }}
      />
      {/* 次星芒光点 */}
      <div
        style={{
          position: 'absolute',
          left: `${100 - flareOffsetPct + 8}%`,
          top: '50%',
          width: 9,
          height: 9,
          transform: `translate(-50%, -50%) scale(${progress})`,
          borderRadius: '50%',
          background:
            'radial-gradient(circle, rgba(255,255,255,0.95) 0%, rgba(243,232,184,0.65) 45%, rgba(243,232,184,0) 80%)',
        }}
      />
    </div>
  );
};

/** 立体珊瑚橙渐变运算符 SVG（用于 verdict_equation：≠ / = / →） */
const VerdictOperatorSvg: React.FC<{ operator: '≠' | '=' | '→' }> = ({ operator }) => {
  return (
    <svg
      width={88}
      height={88}
      viewBox="0 0 96 96"
      style={{
        flexShrink: 0,
        filter: 'drop-shadow(0 6px 14px rgba(42, 20, 10, 0.48))',
      }}
    >
      <defs>
        <linearGradient id="warmAmberBar" x1="0%" y1="0%" x2="100%" y2="0%">
          <stop offset="0%" stopColor="#FDE068" />
          <stop offset="100%" stopColor="#F59E0B" />
        </linearGradient>
        <linearGradient id="warmCoralSlash" x1="0%" y1="0%" x2="100%" y2="100%">
          <stop offset="0%" stopColor="#FF7A45" />
          <stop offset="100%" stopColor="#E64626" />
        </linearGradient>
      </defs>
      {operator === '→' ? (
        <>
          <line
            x1="14"
            y1="48"
            x2="74"
            y2="48"
            stroke="url(#warmAmberBar)"
            strokeWidth="12"
            strokeLinecap="round"
          />
          <path
            d="M54 24 L80 48 L54 72"
            stroke="url(#warmCoralSlash)"
            strokeWidth="12"
            strokeLinecap="round"
            strokeLinejoin="round"
            fill="none"
          />
        </>
      ) : (
        <>
          <rect x="14" y="30" width="68" height="13" rx="6.5" fill="url(#warmAmberBar)" />
          <rect x="14" y="55" width="68" height="13" rx="6.5" fill="url(#warmAmberBar)" />
          {operator === '≠' ? (
            <line
              x1="67"
              y1="14"
              x2="29"
              y2="82"
              stroke="url(#warmCoralSlash)"
              strokeWidth="13"
              strokeLinecap="round"
            />
          ) : null}
        </>
      )}
    </svg>
  );
};

/** 对话气泡（带左/右尖角、磨砂暖棕底、奶油金描边、支持普通红线逐行划除与高情商鎏金聚焦） */
const DialogueBubbleCard: React.FC<{
  side: 'left' | 'right';
  text: string;
  isTyping: boolean;
  showCursor: boolean;
  variant: 'prompt' | 'ordinary' | 'better';
  strikeProgress?: number; // 0 -> 1，用于普通回答下沉后逐行红线划除
  maxWidth?: number;
}> = ({
  side,
  text,
  isTyping,
  showCursor,
  variant,
  strikeProgress = 0,
  maxWidth = 656,
}) => {
  const isBetter = variant === 'better';
  const isStruck = variant === 'ordinary' && strikeProgress > 0.01;
  const bg = isBetter
    ? 'rgba(72, 54, 40, 0.84)'
    : isStruck
      ? 'rgba(110, 98, 88, 0.62)'
      : 'rgba(86, 70, 58, 0.72)';
  const borderColor = isBetter ? '#F6E7B8' : isStruck ? 'rgba(240, 230, 200, 0.74)' : '#EFE4C6';
  const borderWidth = isBetter ? 5 : 4;
  const boxShadow = isBetter
    ? '0 14px 36px rgba(24, 16, 10, 0.42), 0 0 28px rgba(243, 232, 184, 0.28)'
    : '0 10px 26px rgba(24, 16, 10, 0.28)';

  const lines = isStruck ? wrapDialogueLines(text, 15.2) : null;

  return (
    <div style={{ position: 'relative', maxWidth, minWidth: 260 }}>
      {/* 气泡尖角 */}
      {side === 'left' ? (
        <div
          style={{
            position: 'absolute',
            left: -13,
            top: 32,
            width: 22,
            height: 22,
            backgroundColor: bg,
            borderLeft: `${borderWidth}px solid ${borderColor}`,
            borderBottom: `${borderWidth}px solid ${borderColor}`,
            transform: 'rotate(45deg)',
            borderBottomLeftRadius: 4,
            zIndex: 1,
          }}
        />
      ) : (
        <div
          style={{
            position: 'absolute',
            right: -13,
            top: 32,
            width: 22,
            height: 22,
            backgroundColor: bg,
            borderRight: `${borderWidth}px solid ${borderColor}`,
            borderTop: `${borderWidth}px solid ${borderColor}`,
            transform: 'rotate(45deg)',
            borderTopRightRadius: 4,
            zIndex: 1,
          }}
        />
      )}

      {/* 气泡主体 */}
      <div
        style={{
          position: 'relative',
          zIndex: 2,
          padding: isBetter ? '24px 30px' : '20px 26px',
          borderRadius: 20,
          backgroundColor: bg,
          border: `${borderWidth}px solid ${borderColor}`,
          boxShadow,
          color: isStruck ? 'rgba(255, 252, 246, 0.86)' : '#FFFFFF',
          fontFamily: FONT_SERIF,
          fontSize: isBetter ? 40 : 38,
          fontWeight: 700,
          lineHeight: 1.44,
          letterSpacing: '0.03em',
          textShadow: '0 2px 8px rgba(24, 16, 10, 0.45)',
          wordBreak: 'break-all',
        }}
      >
        {lines ? (
          <div style={{ display: 'flex', flexDirection: 'column', gap: 2 }}>
            {lines.map((line, i) => {
              const segStart = i / Math.max(1, lines.length);
              const segEnd = (i + 1) / Math.max(1, lines.length);
              const lineProg = interpolate(strikeProgress, [segStart, segEnd], [0, 1], {
                extrapolateLeft: 'clamp',
                extrapolateRight: 'clamp',
              });
              return (
                <div
                  key={`${line}-${i}`}
                  style={{
                    position: 'relative',
                    display: 'inline-block',
                    alignSelf: 'flex-start',
                  }}
                >
                  <span>{line}</span>
                  {/* 逐行鲜红划除线（精准贯穿文字中轴） */}
                  <div
                    style={{
                      position: 'absolute',
                      left: -4,
                      top: '51%',
                      height: 5,
                      width: `calc(${lineProg * 100}% + 8px)`,
                      backgroundColor: '#E53935',
                      borderRadius: 3,
                      boxShadow: '0 1px 6px rgba(229, 57, 53, 0.55)',
                      transform: 'translateY(-50%)',
                    }}
                  />
                </div>
              );
            })}
          </div>
        ) : (
          <span>
            {text}
            {isTyping && showCursor ? (
              <span
                style={{
                  display: 'inline-block',
                  width: 3,
                  height: '0.92em',
                  marginLeft: 4,
                  backgroundColor: '#FFFDF5',
                  verticalAlign: '-0.12em',
                  boxShadow: '0 0 8px rgba(255, 250, 232, 0.85)',
                }}
              />
            ) : null}
          </span>
        )}
      </div>
    </div>
  );
};

/**
 * 暖调知性对话流（warm-dialogue-serif · 参考视频7）专属舞台层。
 * 支持 7 类签名舞台元素，严守 9:16 抖音/小红书双平台安全区（顶>=11%, 底>=25%, 右<=880px 文本安全）。
 */
export const DialogueStageRenderer: React.FC<DialogueStageRendererProps> = ({
  stages,
  videoSrc,
  faceFocusY = 19,
}) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const nowSec = frame / fps;

  const activeStages = stages.filter((s) => nowSec >= s.startSec && nowSec < s.endSec);
  if (!activeStages.length) return null;

  // 确保 topic_corner_header 始终渲染在模糊舞台层之上（100% 复刻参考视频7）
  const orderedStages = [
    ...activeStages.filter((s) => s.kind !== 'topic_corner_header'),
    ...activeStages.filter((s) => s.kind === 'topic_corner_header'),
  ];

  const cursorBlink = Math.floor(frame / Math.max(1, Math.round(fps * 0.28))) % 2 === 0;

  return (
    <AbsoluteFill style={{ pointerEvents: 'none' }}>
      {orderedStages.map((st) => {
        const localFrame = Math.max(0, frame - Math.round(st.startSec * fps));
        const framesLeft = Math.max(0, Math.round(st.endSec * fps) - frame);
        const enterFade = interpolate(localFrame, [0, 7], [0, 1], {
          extrapolateLeft: 'clamp',
          extrapolateRight: 'clamp',
        });
        const exitFade = interpolate(framesLeft, [0, 7], [0, 1], {
          extrapolateLeft: 'clamp',
          extrapolateRight: 'clamp',
        });
        const opacity = Math.min(enterFade, exitFade);

        // 1. 右上双行常驻主题栏（位于顶部呼吸区 top: 7.4%，醒目大方不压人物头顶，无左上个人水印）
        if (st.kind === 'topic_corner_header') {
          return (
            <div
              key={st.id}
              style={{
                position: 'absolute',
                top: '7.4%',
                right: '6.8%',
                textAlign: 'right',
                opacity,
                fontFamily: FONT_SERIF,
                lineHeight: 1.28,
                letterSpacing: '0.05em',
                textShadow: TEXT_STROKE_SHADOW,
              }}
            >
              {st.topLine ? (
                <div
                  style={{
                    fontSize: 46,
                    fontWeight: 700,
                    color: '#FFFFFF',
                    WebkitTextStroke: '1.8px rgba(42, 35, 30, 0.86)',
                    paintOrder: 'stroke fill',
                  }}
                >
                  {st.topLine}
                </div>
              ) : null}
              {st.bottomLine ? (
                <div
                  style={{
                    fontSize: 50,
                    fontWeight: 700,
                    color: '#F3E8B8',
                    WebkitTextStroke: '1.8px rgba(42, 35, 30, 0.88)',
                    paintOrder: 'stroke fill',
                  }}
                >
                  {st.bottomLine}
                </div>
              ) : null}
            </div>
          );
        }

        // 2. 开场胸前垂直白→半透明渐变大宋体（悬浮于 bottom: 25% 主字幕正上方，零重叠）
        if (st.kind === 'opening_hero_serif') {
          const pop = spring({
            frame: localFrame,
            fps,
            config: { damping: 18, stiffness: 180, mass: 0.8 },
          });
          return (
            <div
              key={st.id}
              style={{
                position: 'absolute',
                bottom: '33.2%',
                left: 0,
                right: 0,
                display: 'flex',
                justifyContent: 'center',
                opacity,
                transform: `translateY(${(1 - pop) * 26}px) scale(${0.92 + 0.08 * pop})`,
              }}
            >
              <div
                style={{
                  fontFamily: FONT_SERIF,
                  fontSize: 132,
                  fontWeight: 700,
                  letterSpacing: '0.08em',
                  lineHeight: 1.08,
                  background:
                    'linear-gradient(180deg, #FFFFFF 0%, rgba(255,255,255,0.92) 55%, rgba(255,255,255,0.18) 100%)',
                  WebkitBackgroundClip: 'text',
                  WebkitTextFillColor: 'transparent',
                  filter: 'drop-shadow(0 8px 24px rgba(32, 22, 16, 0.42))',
                }}
              >
                {st.heroText}
              </div>
            </div>
          );
        }

        // 3. 人物头部左右两侧香槟金景深夹框大字（零遮脸，杂志级景深感）
        if (st.kind === 'flank_backdrop_serif') {
          const pop = spring({
            frame: localFrame,
            fps,
            config: { damping: 18, stiffness: 170, mass: 0.85 },
          });
          const charStyle: React.CSSProperties = {
            fontFamily: FONT_SERIF,
            fontSize: 182,
            fontWeight: 700,
            lineHeight: 1,
            background:
              'linear-gradient(180deg, #FFFDF5 0%, #F3E8B8 58%, rgba(243, 232, 184, 0.12) 100%)',
            WebkitBackgroundClip: 'text',
            WebkitTextFillColor: 'transparent',
            filter: 'drop-shadow(0 10px 26px rgba(36, 26, 18, 0.36))',
          };
          return (
            <AbsoluteFill key={st.id} style={{ opacity }}>
              {st.leftChar ? (
                <div
                  style={{
                    position: 'absolute',
                    top: '23.2%',
                    left: '4.4%',
                    transform: `translateX(${(1 - pop) * -28}px)`,
                    ...charStyle,
                  }}
                >
                  {st.leftChar}
                </div>
              ) : null}
              {st.rightChar ? (
                <div
                  style={{
                    position: 'absolute',
                    top: '23.2%',
                    right: '4.4%',
                    transform: `translateX(${(1 - pop) * 28}px)`,
                    ...charStyle,
                  }}
                >
                  {st.rightChar}
                </div>
              ) : null}
            </AbsoluteFill>
          );
        }

        // 4. 发光细线打字机章节卡（模糊底 + 左上圆框博主 + 银白大序号 + 双发光星芒细线 + 打字机双行标题）
        if (st.kind === 'chapter_typewriter') {
          const stagePop = spring({
            frame: localFrame,
            fps,
            config: { damping: 18, stiffness: 190, mass: 0.8 },
          });
          const dividerProg = interpolate(localFrame, [4, 18], [0, 1], {
            extrapolateLeft: 'clamp',
            extrapolateRight: 'clamp',
          });

          const fullTitle = [st.line1 ?? '', st.line2 ?? ''].filter(Boolean).join('\n');
          const stageDur = Math.max(1.2, st.endSec - st.startSec);
          const typeDur = Math.min(1.85, Math.max(0.85, stageDur * 0.56));
          const typed = getTypewriterSlice(fullTitle, nowSec, st.startSec + 0.16, typeDur);
          const typedLines = typed.visibleText.split('\n');
          const highlights = st.titleHighlights ?? [];

          return (
            <AbsoluteFill key={st.id} style={{ opacity }}>
              <BlurredWarmBackdrop videoSrc={videoSrc} />
              <TopLeftBrushPip
                videoSrc={videoSrc}
                faceFocusY={faceFocusY}
                enterProgress={stagePop}
              />

              {/* 中央章节排布容器（严守安全区 Y: 31% ~ 62%） */}
              <div
                style={{
                  position: 'absolute',
                  top: '31.5%',
                  left: 0,
                  right: 0,
                  display: 'flex',
                  flexDirection: 'column',
                  alignItems: 'center',
                  transform: `translateY(${(1 - stagePop) * 18}px)`,
                }}
              >
                {/* 金属银白渐变衬线大序号 */}
                {st.chapterNum ? (
                  <div
                    style={{
                      fontFamily: "'Georgia', 'Times New Roman', serif",
                      fontSize: 136,
                      fontWeight: 700,
                      letterSpacing: '0.06em',
                      lineHeight: 1.05,
                      marginBottom: 18,
                      background:
                        'linear-gradient(180deg, #FFFFFF 0%, #F1ECE4 58%, #CFC7BC 100%)',
                      WebkitBackgroundClip: 'text',
                      WebkitTextFillColor: 'transparent',
                      filter: 'drop-shadow(0 8px 22px rgba(28, 20, 14, 0.45))',
                    }}
                  >
                    {st.chapterNum}
                  </div>
                ) : null}

                {/* 上发光星芒细线 */}
                <GlowingStarDivider progress={dividerProg} flareOffsetPct={78} />

                {/* 打字机双行标题 */}
                <div
                  style={{
                    minHeight: 176,
                    width: 680,
                    padding: '22px 16px',
                    display: 'flex',
                    flexDirection: 'column',
                    justifyContent: 'center',
                    alignItems: 'center',
                    fontFamily: FONT_SERIF,
                    fontSize: 64,
                    fontWeight: 700,
                    lineHeight: 1.38,
                    letterSpacing: '0.06em',
                    textAlign: 'center',
                    textShadow: '0 4px 18px rgba(24, 17, 12, 0.56)',
                  }}
                >
                  {typedLines.map((ln, idx) => {
                    const isLastLine = idx === typedLines.length - 1;
                    const baseColor = idx === 1 && highlights.length === 0 ? '#F3E8B8' : '#FFFFFF';
                    const segs = splitHighlightedText(ln, highlights);
                    return (
                      <div key={idx} style={{ minHeight: 84 }}>
                        {segs.map((seg, sIdx) => (
                          <span
                            key={sIdx}
                            style={{
                              color: seg.hit ? '#F3E8B8' : baseColor,
                              WebkitTextStroke: '1.6px rgba(42, 35, 30, 0.72)',
                              paintOrder: 'stroke fill',
                            }}
                          >
                            {seg.text}
                          </span>
                        ))}
                        {isLastLine && cursorBlink ? (
                          <span
                            style={{
                              display: 'inline-block',
                              width: 4,
                              height: '0.88em',
                              marginLeft: 6,
                              backgroundColor: '#FFFDF7',
                              verticalAlign: '-0.12em',
                              boxShadow: '0 0 12px rgba(255, 248, 224, 0.9)',
                            }}
                          />
                        ) : null}
                      </div>
                    );
                  })}
                </div>

                {/* 下发光星芒细线 */}
                <GlowingStarDivider progress={dividerProg} flareOffsetPct={28} />
              </div>
            </AbsoluteFill>
          );
        }

        // 5. 情景对话对比舞台（核心王牌：提问泡 -> 普通回答红线划掉下沉 -> 高情商回答鎏金展开）
        if (st.kind === 'dialogue_compare_stage') {
          const stagePop = spring({
            frame: localFrame,
            fps,
            config: { damping: 18, stiffness: 190, mass: 0.8 },
          });

          const promptAt = st.promptAtSec ?? st.startSec + 0.15;
          const promptDur = st.promptDurationSec ?? 1.4;
          const ordinaryAt = st.ordinaryAtSec ?? st.startSec + 2.2;
          const ordinaryDur = st.ordinaryDurationSec ?? 1.4;
          const betterAt = st.betterAtSec ?? st.startSec + 5.2;
          const betterDur = st.betterDurationSec ?? 2.2;

          const promptTyped = getTypewriterSlice(st.promptText ?? '', nowSec, promptAt, promptDur);
          const ordinaryTyped = getTypewriterSlice(
            st.ordinaryText ?? '',
            nowSec,
            ordinaryAt,
            ordinaryDur
          );
          const betterTyped = getTypewriterSlice(st.betterText ?? '', nowSec, betterAt, betterDur);

          const promptEnter =
            nowSec >= promptAt
              ? spring({
                  frame: Math.max(0, frame - Math.round(promptAt * fps)),
                  fps,
                  config: { damping: 17, stiffness: 210, mass: 0.75 },
                })
              : 0;
          const ordinaryEnter =
            nowSec >= ordinaryAt
              ? spring({
                  frame: Math.max(0, frame - Math.round(ordinaryAt * fps)),
                  fps,
                  config: { damping: 17, stiffness: 210, mass: 0.75 },
                })
              : 0;
          const betterEnter =
            nowSec >= betterAt
              ? spring({
                  frame: Math.max(0, frame - Math.round(betterAt * fps)),
                  fps,
                  config: { damping: 16, stiffness: 190, mass: 0.8 },
                })
              : 0;

          // 普通回答下沉距离：根据高情商回答的预计行数动态留白，彻底杜绝任何重叠
          const betterLineCount = Math.max(
            1,
            wrapDialogueLines(st.betterText ?? '', 14.8).length
          );
          const estimatedBetterHeight = betterLineCount * 58 + 56;
          const demoteShiftPx = betterEnter * (estimatedBetterHeight + 34);

          // 红线划除在 betterAt 之后 0.15s ~ 0.80s 顺滑从左到右划过每一行
          const strikeProgress = interpolate(nowSec, [betterAt + 0.12, betterAt + 0.78], [0, 1], {
            extrapolateLeft: 'clamp',
            extrapolateRight: 'clamp',
          });

          // 中间过场提示语（如「普通人可能只会说」/「高情商的场面话会说」）
          const showBetterCap =
            Boolean(st.betterCaption) &&
            nowSec >= (st.betterCaptionAtSec ?? betterAt - 1.3) &&
            nowSec < betterAt + 0.05;
          const showOrdinaryCap =
            Boolean(st.ordinaryCaption) &&
            nowSec >= (st.ordinaryCaptionAtSec ?? ordinaryAt - 1.1) &&
            nowSec < (st.betterCaptionAtSec ?? betterAt - 1.3) &&
            !showBetterCap;
          const activeCaption = showBetterCap
            ? st.betterCaption
            : showOrdinaryCap
              ? st.ordinaryCaption
              : null;

          return (
            <AbsoluteFill key={st.id} style={{ opacity }}>
              <BlurredWarmBackdrop videoSrc={videoSrc} />
              <TopLeftBrushPip
                videoSrc={videoSrc}
                faceFocusY={faceFocusY}
                enterProgress={stagePop}
              />

              {/* 对话泡泡安全舞台区（顶部 468px 起，左 56px ~ 右 92px，气泡文字右缘 <= 856px 严守抖音右侧安全区，底部严格在 bottom: 25% 之上） */}
              <div
                style={{
                  position: 'absolute',
                  top: 468,
                  left: 56,
                  right: 92,
                  bottom: 460,
                }}
              >
                {/* Row 1: 左侧提问泡 */}
                {st.promptText && nowSec >= promptAt ? (
                  <div
                    style={{
                      display: 'flex',
                      alignItems: 'flex-start',
                      gap: 24,
                      opacity: promptEnter,
                      transform: `translateY(${(1 - promptEnter) * 18}px)`,
                    }}
                  >
                    <DialogueAvatarSvg preset={st.promptAvatar ?? 'female_warm'} size={104} />
                    <DialogueBubbleCard
                      side="left"
                      text={promptTyped.visibleText}
                      isTyping={promptTyped.isTyping}
                      showCursor={cursorBlink}
                      variant="prompt"
                      maxWidth={708}
                    />
                  </div>
                ) : null}

                {/* Row 2A: 高情商鎏金回答泡（betterAt 时在中间焦点位展开） */}
                {st.betterText && nowSec >= betterAt ? (
                  <div
                    style={{
                      position: 'absolute',
                      top: 204,
                      left: 0,
                      right: 0,
                      display: 'flex',
                      justifyContent: 'flex-end',
                      alignItems: 'flex-start',
                      gap: 24,
                      opacity: betterEnter,
                      transform: `translateY(${(1 - betterEnter) * 20}px) scale(${0.95 + 0.05 * betterEnter})`,
                      zIndex: 3,
                    }}
                  >
                    <DialogueBubbleCard
                      side="right"
                      text={betterTyped.visibleText}
                      isTyping={betterTyped.isTyping}
                      showCursor={cursorBlink}
                      variant="better"
                      maxWidth={724}
                    />
                    <DialogueAvatarSvg preset={st.replyAvatar ?? 'host_reply'} size={104} />
                  </div>
                ) : null}

                {/* Row 2B: 普通回答泡（先居中出现，betterAt 后平滑下沉、降暗并被红线逐行划除） */}
                {st.ordinaryText && nowSec >= ordinaryAt ? (
                  <div
                    style={{
                      position: 'absolute',
                      top: 204,
                      left: 0,
                      right: 0,
                      display: 'flex',
                      justifyContent: 'flex-end',
                      alignItems: 'flex-start',
                      gap: 24,
                      opacity: ordinaryEnter * (1 - 0.2 * betterEnter),
                      transform: `translateY(${(1 - ordinaryEnter) * 18 + demoteShiftPx}px) scale(${1 - 0.04 * betterEnter})`,
                      transformOrigin: 'right top',
                      zIndex: 2,
                    }}
                  >
                    <DialogueBubbleCard
                      side="right"
                      text={ordinaryTyped.visibleText}
                      isTyping={ordinaryTyped.isTyping && nowSec < betterAt}
                      showCursor={cursorBlink}
                      variant="ordinary"
                      strikeProgress={strikeProgress}
                      maxWidth={708}
                    />
                    <DialogueAvatarSvg preset={st.replyAvatar ?? 'host_reply'} size={104} />
                  </div>
                ) : null}

                {/* 过场引导提示语（例如「普通人可能只会说」 / 「高情商的场面话会说」） */}
                {activeCaption ? (
                  <div
                    style={{
                      position: 'absolute',
                      top: 428,
                      left: 0,
                      right: 0,
                      textAlign: 'center',
                      fontFamily: FONT_SERIF,
                      fontSize: 40,
                      fontWeight: 700,
                      letterSpacing: '0.06em',
                      color: showBetterCap ? '#F3E8B8' : '#FFFFFF',
                      WebkitTextStroke: '1.8px rgba(42, 35, 30, 0.85)',
                      paintOrder: 'stroke fill',
                      textShadow: TEXT_STROKE_SHADOW,
                    }}
                  >
                    {activeCaption}
                  </div>
                ) : null}
              </div>
            </AbsoluteFill>
          );
        }

        // 6. 实拍胸前大宋体金句 / 错落双行高光金句（显示时默认隐藏重复主字幕）
        if (st.kind === 'serif_quote_callout') {
          const lines = st.quoteLines ?? [];
          const isHero = st.quoteSizeMode === 'hero' || lines.length === 1;
          const pop = spring({
            frame: localFrame,
            fps,
            config: { damping: 17, stiffness: 210, mass: 0.72 },
          });

          return (
            <div
              key={st.id}
              style={{
                position: 'absolute',
                bottom: isHero ? '28.5%' : '26.2%',
                left: 0,
                right: 0,
                display: 'flex',
                flexDirection: 'column',
                alignItems: 'center',
                gap: 10,
                opacity,
                fontFamily: FONT_SERIF,
              }}
            >
              {lines.map((ln, idx) => {
                const lnAppear = ln.appearAtSec ?? st.startSec;
                if (nowSec < lnAppear) return null;
                const lnFrame = Math.max(0, frame - Math.round(lnAppear * fps));
                const lnPop = spring({
                  frame: lnFrame,
                  fps,
                  config: { damping: 16, stiffness: 220, mass: 0.7 },
                });
                const staggerX =
                  !isHero && lines.length >= 2 ? (idx % 2 === 0 ? -24 : 34) : 0;
                const segs = splitHighlightedText(ln.text, ln.highlights);

                return (
                  <div
                    key={`${ln.text}-${idx}`}
                    style={{
                      maxWidth: 740,
                      textAlign: 'center',
                      fontSize: isHero ? 106 : 64,
                      fontWeight: 700,
                      lineHeight: 1.24,
                      letterSpacing: '0.06em',
                      opacity: lnPop,
                      transform: `translate(${staggerX}px, ${(1 - (idx === 0 ? pop : lnPop)) * 18}px)`,
                      textShadow: '0 4px 18px rgba(28, 20, 14, 0.72)',
                    }}
                  >
                    {segs.map((seg, sIdx) => (
                      <span
                        key={sIdx}
                        style={{
                          color: isHero
                            ? '#F3E8B8'
                            : seg.hit
                              ? '#F3E8B8'
                              : '#FFFFFF',
                          WebkitTextStroke: isHero
                            ? '2.5px rgba(42, 35, 30, 0.88)'
                            : '2.2px rgba(42, 35, 30, 0.88)',
                          paintOrder: 'stroke fill',
                        }}
                      >
                        {seg.text}
                      </span>
                    ))}
                  </div>
                );
              })}
            </div>
          );
        }

        // 7. 概念纠偏不等式（如 口无遮拦 ≠ 真诚，立体珊瑚橙运算符弹跳盖章）
        if (st.kind === 'verdict_equation') {
          const textPop = spring({
            frame: localFrame,
            fps,
            config: { damping: 17, stiffness: 200, mass: 0.75 },
          });
          const opPop = spring({
            frame: Math.max(0, localFrame - 4),
            fps,
            config: { damping: 12, stiffness: 260, mass: 0.65 },
          });

          return (
            <div
              key={st.id}
              style={{
                position: 'absolute',
                bottom: '26.8%',
                left: 0,
                right: 0,
                display: 'flex',
                justifyContent: 'center',
                alignItems: 'center',
                gap: 20,
                opacity,
                transform: `translateY(${(1 - textPop) * 18}px)`,
              }}
            >
              <div
                style={{
                  fontFamily: FONT_SERIF,
                  fontSize: 66,
                  fontWeight: 700,
                  letterSpacing: '0.05em',
                  color: '#FFFFFF',
                  WebkitTextStroke: '2.2px rgba(42, 35, 30, 0.90)',
                  paintOrder: 'stroke fill',
                  textShadow: '0 4px 18px rgba(26, 18, 12, 0.74)',
                }}
              >
                {st.leftTerm}
              </div>

              <div
                style={{
                  transform: `scale(${0.4 + 0.6 * opPop})`,
                  opacity: opPop,
                  display: 'flex',
                  alignItems: 'center',
                }}
              >
                <VerdictOperatorSvg operator={st.operator ?? '≠'} />
              </div>

              <div
                style={{
                  fontFamily: FONT_SERIF,
                  fontSize: 66,
                  fontWeight: 700,
                  letterSpacing: '0.05em',
                  color: '#F3E8B8',
                  WebkitTextStroke: '2.2px rgba(42, 35, 30, 0.90)',
                  paintOrder: 'stroke fill',
                  textShadow: '0 4px 18px rgba(26, 18, 12, 0.74)',
                }}
              >
                {st.rightTerm}
              </div>
            </div>
          );
        }

        return null;
      })}
    </AbsoluteFill>
  );
};

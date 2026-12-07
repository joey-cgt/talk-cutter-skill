import React from 'react';
import {
  AbsoluteFill,
  Easing,
  Img,
  interpolate,
  spring,
  staticFile,
  useCurrentFrame,
  useVideoConfig,
} from 'remotion';
import type { FreezeIntroThemePreset, PortraitFreezeIntro } from '../types/plan';

interface FreezeThemeStyle {
  windowBg: string;
  titleGradient: string;
  accentBorder: string;
  accentText: string;
  vignetteGradient: string;
  backGlow: string;
  badgeBg: string;
  cardBackdrop?: string;
}

const FREEZE_THEMES: Record<FreezeIntroThemePreset, FreezeThemeStyle> = {
  sapphire_gold: {
    windowBg: '#050C1B',
    titleGradient: 'linear-gradient(180deg, #FFF7DC 0%, #F2D796 58%, #CFA454 100%)',
    accentBorder: '#F1D693',
    accentText: '#F7E3AC',
    vignetteGradient:
      'linear-gradient(90deg, rgba(6, 18, 42, 0.22) 0%, rgba(6, 18, 42, 0.56) 44%, rgba(4, 13, 30, 0.84) 70%, rgba(4, 11, 26, 0.90) 100%)',
    backGlow:
      'radial-gradient(circle, rgba(244, 214, 146, 0.26) 0%, rgba(45, 118, 224, 0.14) 48%, rgba(6, 18, 42, 0) 76%)',
    badgeBg: 'linear-gradient(135deg, rgba(246, 226, 174, 0.22) 0%, rgba(212, 167, 82, 0.14) 100%)',
    cardBackdrop: 'rgba(6, 18, 42, 0.72)',
  },
  obsidian_gold: {
    windowBg: '#09090A',
    titleGradient: 'linear-gradient(180deg, #FFF5DB 0%, #EAC272 56%, #B88433 100%)',
    accentBorder: '#EBC67B',
    accentText: '#F6DCA2',
    vignetteGradient:
      'linear-gradient(90deg, rgba(12, 10, 8, 0.22) 0%, rgba(16, 13, 10, 0.60) 44%, rgba(10, 8, 6, 0.86) 72%, rgba(8, 7, 6, 0.92) 100%)',
    backGlow:
      'radial-gradient(circle, rgba(236, 192, 112, 0.26) 0%, rgba(180, 128, 52, 0.12) 48%, rgba(10, 8, 6, 0) 76%)',
    badgeBg: 'linear-gradient(135deg, rgba(245, 218, 154, 0.22) 0%, rgba(200, 144, 56, 0.14) 100%)',
    cardBackdrop: 'rgba(14, 12, 10, 0.74)',
  },
  champagne_ivory: {
    windowBg: '#17110D',
    titleGradient: 'linear-gradient(180deg, #FFF9EE 0%, #F4D8AE 58%, #CFA26B 100%)',
    accentBorder: '#F2D3A4',
    accentText: '#FCEAD0',
    vignetteGradient:
      'linear-gradient(90deg, rgba(26, 18, 13, 0.22) 0%, rgba(32, 23, 17, 0.58) 44%, rgba(22, 16, 12, 0.85) 72%, rgba(18, 13, 9, 0.90) 100%)',
    backGlow:
      'radial-gradient(circle, rgba(248, 224, 188, 0.26) 0%, rgba(196, 146, 98, 0.14) 48%, rgba(22, 16, 12, 0) 76%)',
    badgeBg: 'linear-gradient(135deg, rgba(250, 230, 196, 0.22) 0%, rgba(212, 161, 102, 0.14) 100%)',
    cardBackdrop: 'rgba(28, 20, 15, 0.72)',
  },
  emerald_slate: {
    windowBg: '#061210',
    titleGradient: 'linear-gradient(180deg, #FAFDF0 0%, #DDE8BC 58%, #A9BE86 100%)',
    accentBorder: '#D3E2B2',
    accentText: '#EAF2D4',
    vignetteGradient:
      'linear-gradient(90deg, rgba(7, 22, 20, 0.22) 0%, rgba(10, 30, 27, 0.58) 44%, rgba(6, 18, 16, 0.85) 72%, rgba(5, 14, 13, 0.90) 100%)',
    backGlow:
      'radial-gradient(circle, rgba(220, 236, 192, 0.24) 0%, rgba(44, 148, 128, 0.16) 48%, rgba(7, 22, 20, 0) 76%)',
    badgeBg: 'linear-gradient(135deg, rgba(232, 241, 207, 0.22) 0%, rgba(175, 197, 142, 0.14) 100%)',
    cardBackdrop: 'rgba(8, 24, 21, 0.72)',
  },
  titanium_ice: {
    windowBg: '#0B1018',
    titleGradient: 'linear-gradient(180deg, #F5FBFF 0%, #BCE0FC 58%, #7DB6E6 100%)',
    accentBorder: '#A9D6F8',
    accentText: '#DCEFFF',
    vignetteGradient:
      'linear-gradient(90deg, rgba(13, 19, 29, 0.22) 0%, rgba(18, 29, 46, 0.58) 44%, rgba(10, 16, 26, 0.85) 72%, rgba(8, 12, 20, 0.90) 100%)',
    backGlow:
      'radial-gradient(circle, rgba(188, 224, 255, 0.26) 0%, rgba(92, 168, 236, 0.16) 48%, rgba(13, 19, 29, 0) 76%)',
    badgeBg: 'linear-gradient(135deg, rgba(221, 240, 255, 0.22) 0%, rgba(139, 191, 232, 0.14) 100%)',
    cardBackdrop: 'rgba(13, 22, 36, 0.74)',
  },
  warm_editorial: {
    windowBg: '#191412',
    titleGradient: 'linear-gradient(180deg, #FFFBF0 0%, #F5E2B6 58%, #D8B06C 100%)',
    accentBorder: '#F3DC9E',
    accentText: '#FAF0D0',
    vignetteGradient:
      'linear-gradient(90deg, rgba(24, 19, 16, 0.18) 0%, rgba(26, 20, 17, 0.54) 46%, rgba(18, 14, 12, 0.82) 74%, rgba(14, 11, 9, 0.88) 100%)',
    backGlow:
      'radial-gradient(circle, rgba(246, 228, 184, 0.28) 0%, rgba(212, 166, 108, 0.14) 48%, rgba(24, 19, 16, 0) 76%)',
    badgeBg: 'linear-gradient(135deg, rgba(248, 232, 192, 0.22) 0%, rgba(210, 164, 98, 0.15) 100%)',
    cardBackdrop: 'rgba(24, 18, 15, 0.70)',
  },
};

const FONT_SERIF = "'STZhongsong', 'Songti SC', 'Noto Serif CJK SC', 'STSong', serif";
const FONT_SANS = "'Microsoft YaHei', 'PingFang SC', 'Noto Sans SC', sans-serif";

export interface FreezeTiming {
  startFrame: number;
  durationFrames: number;
  endFrame: number;
  config: PortraitFreezeIntro;
}

export function getPortraitFreezeTiming(
  freezeIntro: PortraitFreezeIntro | undefined,
  fps: number
): FreezeTiming | null {
  if (!freezeIntro || freezeIntro.durationSec <= 0) {
    return null;
  }
  const startFrame =
    typeof freezeIntro.freezeFrame === 'number'
      ? Math.max(0, Math.round(freezeIntro.freezeFrame))
      : Math.max(0, Math.round(freezeIntro.freezeAtSec * fps));
  const durationFrames = Math.max(1, Math.round(freezeIntro.durationSec * fps));
  return {
    startFrame,
    durationFrames,
    endFrame: startFrame + durationFrames,
    config: freezeIntro,
  };
}

export function isInPortraitFreeze(
  freezeTiming: FreezeTiming | null,
  frame: number
): boolean {
  return Boolean(freezeTiming && frame >= freezeTiming.startFrame && frame < freezeTiming.endFrame);
}

interface PortraitFreezeIntroLayerProps {
  freezeTiming: FreezeTiming;
  /** window: 嵌入横屏宽银幕视窗内；fullscreen_portrait: 9:16 竖屏全屏安全区构图 */
  mode: 'window' | 'fullscreen_portrait';
  /** 默认主题（可被 freezeIntro.themePreset 覆盖） */
  defaultThemePreset?: FreezeIntroThemePreset;
}

/**
 * 跨模板通用「真定格人物抠图白描边出场介绍动画」：
 * - 支持横屏宽银幕视窗（window）与 9:16 竖屏全屏（fullscreen_portrait，严守抖音/小红书安全区）
 * - 第 0 帧与原画严丝合缝零跳变，快门瞬闪后背景柔焦暗化、白描边人物平滑左移、右侧头衔与资历阶梯绽放，尾声丝滑归位无缝续播
 */
export const PortraitFreezeIntroLayer: React.FC<PortraitFreezeIntroLayerProps> = ({
  freezeTiming,
  mode,
  defaultThemePreset = 'sapphire_gold',
}) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();

  if (!isInPortraitFreeze(freezeTiming, frame)) {
    return null;
  }

  const fi = freezeTiming.config;
  const theme = FREEZE_THEMES[fi.themePreset ?? defaultThemePreset] ?? FREEZE_THEMES.sapphire_gold;
  const isPortrait = mode === 'fullscreen_portrait';

  const lf = frame - freezeTiming.startFrame;
  const dur = freezeTiming.durationFrames;
  const exitStart = Math.max(24, dur - 12);

  const enterSpring = spring({
    frame: lf,
    fps,
    config: { damping: 16, stiffness: 155, mass: 0.85 },
  });
  const exitProgress = interpolate(lf, [exitStart, dur - 1], [1, 0], {
    extrapolateLeft: 'clamp',
    extrapolateRight: 'clamp',
    easing: Easing.inOut(Easing.cubic),
  });
  const active = Math.min(enterSpring, exitProgress);

  const shiftLeftPct = fi.shiftLeftPct ?? (isPortrait ? -24 : -30);
  const targetScale = fi.portraitScale ?? (isPortrait ? 0.96 : 0.99);
  const txPct = shiftLeftPct * active;
  const pScale = 1 + (targetScale - 1) * active;
  const bgBlur = (isPortrait ? 16 : 13) * active;
  const bgBright = 1 - (isPortrait ? 0.54 : 0.56) * active;

  const shutterFlash = interpolate(lf, [0, 2, 6], [0, 0.52, 0], {
    extrapolateLeft: 'clamp',
    extrapolateRight: 'clamp',
  });

  const textExit = interpolate(lf, [exitStart - 2, dur - 4], [1, 0], {
    extrapolateLeft: 'clamp',
    extrapolateRight: 'clamp',
  });

  const namePop = spring({
    frame: Math.max(0, lf - 8),
    fps,
    config: { damping: 17, stiffness: 190, mass: 0.72 },
  });
  const badgePop = spring({
    frame: Math.max(0, lf - (14 + fi.credentials.length * 4 + 4)),
    fps,
    config: { damping: 15, stiffness: 200, mass: 0.7 },
  });

  return (
    <AbsoluteFill style={{ overflow: 'hidden', backgroundColor: theme.windowBg }}>
      {/* 1. 定格高清原画背景（平滑柔焦暗化） */}
      <Img
        src={staticFile(fi.bgSrc)}
        style={{
          width: '100%',
          height: '100%',
          objectFit: 'cover',
          filter: `blur(${bgBlur.toFixed(2)}px) brightness(${bgBright.toFixed(3)})`,
          transform: `scale(${(1 + 0.04 * active).toFixed(4)})`,
        }}
      />

      {/* 2. 右侧深邃阅读渐变暗角 + 左侧暖金背光晕 */}
      <AbsoluteFill
        style={{
          opacity: active,
          background: theme.vignetteGradient,
        }}
      />
      <div
        style={{
          position: 'absolute',
          left: isPortrait ? '2%' : '8%',
          top: isPortrait ? '24%' : '12%',
          width: isPortrait ? 460 : 380,
          height: isPortrait ? 640 : 460,
          borderRadius: '50%',
          background: theme.backGlow,
          opacity: active,
          pointerEvents: 'none',
        }}
      />

      {/* 3. 纯白描边抠图人物（第 0 帧与原画严丝合缝，随后优雅滑至左侧） */}
      <Img
        src={staticFile(fi.portraitSrc)}
        style={{
          position: 'absolute',
          inset: 0,
          width: '100%',
          height: '100%',
          objectFit: 'cover',
          transformOrigin: isPortrait ? '50% 80%' : '55% 88%',
          transform: `translateX(${txPct.toFixed(3)}%) scale(${pScale.toFixed(4)})`,
          filter: `drop-shadow(0 14px 28px rgba(2, 8, 22, ${(0.62 * active).toFixed(2)}))`,
        }}
      />

      {/* 4. 右侧人物介绍文字卡（竖屏模式采用安全区玻璃浮卡护字，避开右侧互动栏与上下危险区） */}
      <div
        style={{
          position: 'absolute',
          ...(isPortrait
            ? {
                left: '43%',
                right: '8.5%',
                top: '22%',
                bottom: '28%',
              }
            : {
                left: '47.5%',
                right: '4.5%',
                top: 0,
                bottom: 0,
              }),
          display: 'flex',
          flexDirection: 'column',
          justifyContent: 'center',
          opacity: textExit,
          pointerEvents: 'none',
        }}
      >
        <div
          style={
            isPortrait
              ? {
                  padding: '30px 28px 32px 30px',
                  borderRadius: 20,
                  backgroundColor: theme.cardBackdrop,
                  border: `1.5px solid rgba(244, 220, 156, 0.36)`,
                  boxShadow: '0 20px 48px rgba(0, 0, 0, 0.52)',
                }
              : undefined
          }
        >
          {/* 可选轻眉标 */}
          {fi.eyebrow ? (
            <div
              style={{
                marginBottom: 8,
                fontFamily: FONT_SANS,
                fontSize: isPortrait ? 21 : 20,
                fontWeight: 600,
                letterSpacing: '0.14em',
                color: theme.accentText,
                opacity: 0.86 * namePop,
              }}
            >
              {fi.eyebrow}
            </div>
          ) : null}

          {/* 主姓名 + 流光金线 */}
          <div
            style={{
              display: 'flex',
              alignItems: 'center',
              gap: 14,
              opacity: namePop,
              transform: `translateX(${(1 - namePop) * 32}px)`,
            }}
          >
            <div
              style={{
                fontFamily: FONT_SERIF,
                fontSize: isPortrait ? 58 : 56,
                fontWeight: 700,
                lineHeight: 1.12,
                letterSpacing: '0.06em',
                background: theme.titleGradient,
                WebkitBackgroundClip: 'text',
                WebkitTextFillColor: 'transparent',
                filter: 'drop-shadow(0 4px 16px rgba(2, 8, 22, 0.85))',
                whiteSpace: 'nowrap',
              }}
            >
              {fi.name}
            </div>
            <div
              style={{
                flex: 1,
                height: 2,
                background: `linear-gradient(90deg, ${theme.accentBorder} 0%, rgba(241, 214, 147, 0) 100%)`,
                transformOrigin: 'left center',
                transform: `scaleX(${namePop})`,
              }}
            />
          </div>

          {/* 头衔列表逐行丝滑阶梯进入 */}
          <div
            style={{
              marginTop: isPortrait ? 22 : 18,
              display: 'flex',
              flexDirection: 'column',
              gap: isPortrait ? 14 : 11,
            }}
          >
            {fi.credentials.map((line, idx) => {
              const rowPop = spring({
                frame: Math.max(0, lf - (14 + idx * 4)),
                fps,
                config: { damping: 18, stiffness: 210, mass: 0.68 },
              });
              return (
                <div
                  key={`${line}-${idx}`}
                  style={{
                    display: 'flex',
                    alignItems: 'center',
                    gap: 12,
                    opacity: rowPop,
                    transform: `translateX(${(1 - rowPop) * 28}px)`,
                  }}
                >
                  <span
                    style={{
                      color: theme.accentBorder,
                      fontSize: isPortrait ? 16 : 16,
                      lineHeight: 1,
                      flexShrink: 0,
                    }}
                  >
                    ◆
                  </span>
                  <span
                    style={{
                      fontFamily: FONT_SANS,
                      fontSize: isPortrait ? 28 : 27,
                      fontWeight: 600,
                      color: 'rgba(255, 253, 248, 0.96)',
                      letterSpacing: '0.04em',
                      lineHeight: 1.32,
                      textShadow: '0 2px 10px rgba(2, 8, 22, 0.8)',
                      whiteSpace: isPortrait ? 'normal' : 'nowrap',
                    }}
                  >
                    {line}
                  </span>
                </div>
              );
            })}
          </div>

          {/* 压轴核心资历香槟金徽章 */}
          {fi.highlightCredential ? (
            <div
              style={{
                marginTop: isPortrait ? 24 : 20,
                display: 'inline-block',
                padding: isPortrait ? '11px 22px' : '10px 22px',
                borderRadius: 10,
                background: theme.badgeBg,
                border: `1.5px solid ${theme.accentBorder}`,
                boxShadow: '0 8px 24px rgba(2, 8, 22, 0.52)',
                opacity: badgePop,
                transform: `translateY(${(1 - badgePop) * 14}px) scale(${0.92 + 0.08 * badgePop})`,
              }}
            >
              <span
                style={{
                  fontFamily: FONT_SANS,
                  fontSize: isPortrait ? 27 : 27,
                  fontWeight: 800,
                  color: theme.accentText,
                  letterSpacing: '0.05em',
                  whiteSpace: 'nowrap',
                }}
              >
                ✦ {fi.highlightCredential}
              </span>
            </div>
          ) : null}
        </div>
      </div>

      {/* 5. 极克制快门高光瞬闪 */}
      {shutterFlash > 0.01 ? (
        <AbsoluteFill
          style={{
            backgroundColor: `rgba(255, 250, 238, ${shutterFlash.toFixed(3)})`,
            pointerEvents: 'none',
          }}
        />
      ) : null}
    </AbsoluteFill>
  );
};

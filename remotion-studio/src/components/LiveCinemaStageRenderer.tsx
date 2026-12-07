import React from 'react';
import {
  AbsoluteFill,
  OffthreadVideo,
  Sequence,
  interpolate,
  spring,
  staticFile,
  useCurrentFrame,
  useVideoConfig,
} from 'remotion';
import { CameraMotion } from './CameraMotion';
import {
  PortraitFreezeIntroLayer,
  getPortraitFreezeTiming,
  isInPortraitFreeze,
} from './PortraitFreezeIntroLayer';
import type {
  CameraMotionItem,
  LiveCinemaConfig,
  LiveCinemaStageItem,
  LiveCinemaThemeId,
  PortraitFreezeIntro,
} from '../types/plan';

export function getLiveCinemaFreezeTiming(config: LiveCinemaConfig | undefined, fps: number) {
  return getPortraitFreezeTiming(config?.freezeIntro, fps);
}

export function shouldHideMainSubtitleForLiveCinema(
  config: LiveCinemaConfig | undefined,
  frame: number,
  fps: number
): boolean {
  return isInPortraitFreeze(getPortraitFreezeTiming(config?.freezeIntro, fps), frame);
}

export interface LiveCinemaStageRendererProps {
  config: LiveCinemaConfig;
  stages: LiveCinemaStageItem[];
  videoSrc: string;
  cameraMotions: CameraMotionItem[];
  freezeIntro?: PortraitFreezeIntro;
}

interface LiveCinemaThemeTokens {
  id: LiveCinemaThemeId;
  name: string;
  canvasGradient: string;
  ambientGlow: string;
  eyebrowBorder: string;
  eyebrowBg: string;
  eyebrowText: string;
  eyebrowStar: string;
  titleLine1Color: string;
  titleLine2Gradient: string;
  cardBg: string;
  cardBorder: string;
  cardBarGradient: string;
  stepBadgeGradient: string;
  stepBadgeText: string;
  stepTagColor: string;
  dotActive: string;
  dotActiveGlow: string;
  dotDone: string;
  insightColor: string;
  windowBg: string;
  frameLineGradient: string;
  insetBorder: string;
  accentBorder: string;
  accentText: string;
  overlayBg: string;
  overlaySubText: string;
  countdownRing: string;
  countdownRingGlow: string;
  countdownNumGradient: string;
}

export const LIVE_CINEMA_THEMES: Record<LiveCinemaThemeId, LiveCinemaThemeTokens> = {
  sapphire_gold: {
    id: 'sapphire_gold',
    name: '深宝石蓝 × 香槟烫金',
    canvasGradient: 'linear-gradient(176deg, #050D1E 0%, #0B1F42 34%, #081833 68%, #040A16 100%)',
    ambientGlow:
      'radial-gradient(ellipse 92% 30% at 50% 48%, rgba(26, 98, 212, 0.34) 0%, rgba(10, 32, 74, 0.14) 55%, rgba(5, 13, 30, 0) 82%), radial-gradient(ellipse 78% 26% at 50% 14%, rgba(238, 206, 140, 0.14) 0%, rgba(10, 26, 56, 0) 70%), radial-gradient(ellipse 85% 24% at 50% 72%, rgba(45, 118, 224, 0.18) 0%, rgba(5, 12, 26, 0) 72%)',
    eyebrowBorder: 'rgba(238, 212, 154, 0.48)',
    eyebrowBg: 'rgba(8, 22, 46, 0.62)',
    eyebrowText: '#F1D9A0',
    eyebrowStar: '#E8C57B',
    titleLine1Color: '#FFFFFF',
    titleLine2Gradient: 'linear-gradient(180deg, #FFF7DC 0%, #F2D796 58%, #CFA454 100%)',
    cardBg: 'linear-gradient(135deg, rgba(13, 33, 68, 0.86) 0%, rgba(9, 23, 49, 0.90) 100%)',
    cardBorder: 'rgba(236, 208, 148, 0.42)',
    cardBarGradient: 'linear-gradient(180deg, #FFF2CC 0%, #DFB766 100%)',
    stepBadgeGradient: 'linear-gradient(135deg, #F6E2AE 0%, #D4A752 100%)',
    stepBadgeText: '#08152B',
    stepTagColor: '#F5DEA4',
    dotActive: '#F3D895',
    dotActiveGlow: 'rgba(243, 216, 149, 0.85)',
    dotDone: 'rgba(243, 216, 149, 0.52)',
    insightColor: 'rgba(255, 252, 245, 0.96)',
    windowBg: '#050C1B',
    frameLineGradient:
      'linear-gradient(90deg, rgba(238,210,148,0.08) 0%, rgba(246,225,172,0.88) 50%, rgba(238,210,148,0.08) 100%)',
    insetBorder: 'rgba(240, 214, 152, 0.48)',
    accentBorder: '#F1D693',
    accentText: '#F7E3AC',
    overlayBg: 'rgba(6, 18, 40, 0.76)',
    overlaySubText: 'rgba(255, 255, 255, 0.88)',
    countdownRing: 'rgba(246, 222, 162, 0.85)',
    countdownRingGlow: 'rgba(246, 222, 162, 0.55)',
    countdownNumGradient: 'linear-gradient(180deg, #FFF9E6 0%, #F2D38B 58%, #C69644 100%)',
  },
  obsidian_gold: {
    id: 'obsidian_gold',
    name: '曜石黑金 × 暖光琥珀',
    canvasGradient: 'linear-gradient(176deg, #09090B 0%, #171412 36%, #12100E 70%, #070708 100%)',
    ambientGlow:
      'radial-gradient(ellipse 88% 28% at 50% 48%, rgba(212, 158, 72, 0.20) 0%, rgba(36, 26, 14, 0.12) 55%, rgba(9, 9, 11, 0) 82%), radial-gradient(ellipse 76% 24% at 50% 14%, rgba(245, 208, 138, 0.14) 0%, rgba(18, 14, 10, 0) 70%), radial-gradient(ellipse 84% 22% at 50% 74%, rgba(196, 142, 62, 0.14) 0%, rgba(7, 7, 8, 0) 72%)',
    eyebrowBorder: 'rgba(232, 193, 122, 0.46)',
    eyebrowBg: 'rgba(22, 18, 14, 0.72)',
    eyebrowText: '#F2D294',
    eyebrowStar: '#E2B35C',
    titleLine1Color: '#FAF7F2',
    titleLine2Gradient: 'linear-gradient(180deg, #FFF5DB 0%, #EAC272 56%, #B88433 100%)',
    cardBg: 'linear-gradient(135deg, rgba(28, 23, 18, 0.88) 0%, rgba(18, 15, 13, 0.92) 100%)',
    cardBorder: 'rgba(226, 185, 112, 0.40)',
    cardBarGradient: 'linear-gradient(180deg, #FCEAC0 0%, #CD9640 100%)',
    stepBadgeGradient: 'linear-gradient(135deg, #F5DA9A 0%, #C89038 100%)',
    stepBadgeText: '#14100B',
    stepTagColor: '#F3D494',
    dotActive: '#EFC97D',
    dotActiveGlow: 'rgba(239, 201, 125, 0.80)',
    dotDone: 'rgba(239, 201, 125, 0.48)',
    insightColor: 'rgba(252, 248, 240, 0.96)',
    windowBg: '#09090A',
    frameLineGradient:
      'linear-gradient(90deg, rgba(226,184,110,0.08) 0%, rgba(242,211,148,0.86) 50%, rgba(226,184,110,0.08) 100%)',
    insetBorder: 'rgba(232, 193, 122, 0.46)',
    accentBorder: '#EBC67B',
    accentText: '#F6DCA2',
    overlayBg: 'rgba(16, 13, 11, 0.80)',
    overlaySubText: 'rgba(250, 244, 235, 0.88)',
    countdownRing: 'rgba(242, 205, 132, 0.85)',
    countdownRingGlow: 'rgba(242, 205, 132, 0.50)',
    countdownNumGradient: 'linear-gradient(180deg, #FFF7E2 0%, #EBC16E 58%, #B8832F 100%)',
  },
  champagne_ivory: {
    id: 'champagne_ivory',
    name: '暖咖绒金 × 象牙暖白',
    canvasGradient: 'linear-gradient(176deg, #1E1612 0%, #32241C 36%, #281D17 68%, #16100C 100%)',
    ambientGlow:
      'radial-gradient(ellipse 90% 30% at 50% 48%, rgba(196, 146, 98, 0.24) 0%, rgba(62, 42, 28, 0.14) 55%, rgba(22, 16, 12, 0) 82%), radial-gradient(ellipse 76% 24% at 50% 14%, rgba(248, 224, 188, 0.15) 0%, rgba(30, 22, 18, 0) 70%), radial-gradient(ellipse 84% 22% at 50% 74%, rgba(180, 132, 88, 0.16) 0%, rgba(22, 16, 12, 0) 72%)',
    eyebrowBorder: 'rgba(244, 218, 178, 0.48)',
    eyebrowBg: 'rgba(42, 30, 22, 0.68)',
    eyebrowText: '#F8E3C2',
    eyebrowStar: '#E5BC84',
    titleLine1Color: '#FFFBF5',
    titleLine2Gradient: 'linear-gradient(180deg, #FFF9EE 0%, #F4D8AE 58%, #CFA26B 100%)',
    cardBg: 'linear-gradient(135deg, rgba(52, 37, 28, 0.86) 0%, rgba(36, 26, 20, 0.90) 100%)',
    cardBorder: 'rgba(242, 214, 174, 0.42)',
    cardBarGradient: 'linear-gradient(180deg, #FFF2DC 0%, #D9A970 100%)',
    stepBadgeGradient: 'linear-gradient(135deg, #FAE6C4 0%, #D4A166 100%)',
    stepBadgeText: '#231710',
    stepTagColor: '#F7DFBA',
    dotActive: '#F4D7AA',
    dotActiveGlow: 'rgba(244, 215, 170, 0.82)',
    dotDone: 'rgba(244, 215, 170, 0.48)',
    insightColor: 'rgba(255, 251, 245, 0.96)',
    windowBg: '#17110D',
    frameLineGradient:
      'linear-gradient(90deg, rgba(242,214,174,0.10) 0%, rgba(250,231,200,0.88) 50%, rgba(242,214,174,0.10) 100%)',
    insetBorder: 'rgba(242, 214, 174, 0.48)',
    accentBorder: '#F2D3A4',
    accentText: '#FCEAD0',
    overlayBg: 'rgba(32, 23, 17, 0.78)',
    overlaySubText: 'rgba(255, 248, 238, 0.90)',
    countdownRing: 'rgba(248, 224, 186, 0.85)',
    countdownRingGlow: 'rgba(248, 224, 186, 0.52)',
    countdownNumGradient: 'linear-gradient(180deg, #FFFBF2 0%, #F4D6A8 58%, #C9985F 100%)',
  },
  emerald_slate: {
    id: 'emerald_slate',
    name: '青松黛绿 × 柔雾银金',
    canvasGradient: 'linear-gradient(176deg, #071614 0%, #102B27 36%, #0C221F 68%, #06110F 100%)',
    ambientGlow:
      'radial-gradient(ellipse 92% 30% at 50% 48%, rgba(44, 148, 128, 0.28) 0%, rgba(16, 52, 46, 0.14) 55%, rgba(7, 22, 20, 0) 82%), radial-gradient(ellipse 76% 24% at 50% 14%, rgba(226, 216, 178, 0.14) 0%, rgba(12, 34, 31, 0) 70%), radial-gradient(ellipse 84% 22% at 50% 74%, rgba(56, 152, 134, 0.16) 0%, rgba(6, 17, 15, 0) 72%)',
    eyebrowBorder: 'rgba(214, 224, 194, 0.46)',
    eyebrowBg: 'rgba(11, 32, 28, 0.68)',
    eyebrowText: '#E5EDD0',
    eyebrowStar: '#C9D8A4',
    titleLine1Color: '#F7FBF9',
    titleLine2Gradient: 'linear-gradient(180deg, #FAFDF0 0%, #DDE8BC 58%, #A9BE86 100%)',
    cardBg: 'linear-gradient(135deg, rgba(16, 44, 39, 0.86) 0%, rgba(10, 30, 27, 0.90) 100%)',
    cardBorder: 'rgba(202, 222, 184, 0.40)',
    cardBarGradient: 'linear-gradient(180deg, #F3F8DE 0%, #A9C28D 100%)',
    stepBadgeGradient: 'linear-gradient(135deg, #E8F1CF 0%, #AFC58E 100%)',
    stepBadgeText: '#0B1F1C',
    stepTagColor: '#E1EBC7',
    dotActive: '#DCE8BE',
    dotActiveGlow: 'rgba(220, 232, 190, 0.82)',
    dotDone: 'rgba(220, 232, 190, 0.48)',
    insightColor: 'rgba(246, 252, 249, 0.96)',
    windowBg: '#061210',
    frameLineGradient:
      'linear-gradient(90deg, rgba(202,222,184,0.10) 0%, rgba(228,240,204,0.86) 50%, rgba(202,222,184,0.10) 100%)',
    insetBorder: 'rgba(202, 222, 184, 0.46)',
    accentBorder: '#D3E2B2',
    accentText: '#EAF2D4',
    overlayBg: 'rgba(8, 26, 23, 0.78)',
    overlaySubText: 'rgba(240, 250, 246, 0.88)',
    countdownRing: 'rgba(220, 236, 192, 0.85)',
    countdownRingGlow: 'rgba(220, 236, 192, 0.52)',
    countdownNumGradient: 'linear-gradient(180deg, #FAFEF2 0%, #DAE7BA 58%, #9EB87C 100%)',
  },
  titanium_ice: {
    id: 'titanium_ice',
    name: '冷钛银灰 × 极光冰蓝',
    canvasGradient: 'linear-gradient(176deg, #0D131D 0%, #1A2536 36%, #131C2A 68%, #090E16 100%)',
    ambientGlow:
      'radial-gradient(ellipse 92% 30% at 50% 48%, rgba(92, 168, 236, 0.24) 0%, rgba(28, 46, 72, 0.14) 55%, rgba(13, 19, 29, 0) 82%), radial-gradient(ellipse 76% 24% at 50% 14%, rgba(188, 224, 255, 0.14) 0%, rgba(19, 28, 42, 0) 70%), radial-gradient(ellipse 84% 22% at 50% 74%, rgba(108, 182, 242, 0.16) 0%, rgba(9, 14, 22, 0) 72%)',
    eyebrowBorder: 'rgba(176, 214, 248, 0.46)',
    eyebrowBg: 'rgba(18, 29, 46, 0.68)',
    eyebrowText: '#D6ECFF',
    eyebrowStar: '#99CEFA',
    titleLine1Color: '#FFFFFF',
    titleLine2Gradient: 'linear-gradient(180deg, #F5FBFF 0%, #BCE0FC 58%, #7DB6E6 100%)',
    cardBg: 'linear-gradient(135deg, rgba(26, 39, 58, 0.86) 0%, rgba(17, 26, 40, 0.90) 100%)',
    cardBorder: 'rgba(174, 212, 245, 0.40)',
    cardBarGradient: 'linear-gradient(180deg, #E8F6FF 0%, #86BEEB 100%)',
    stepBadgeGradient: 'linear-gradient(135deg, #DDF0FF 0%, #8BBFE8 100%)',
    stepBadgeText: '#0D1726',
    stepTagColor: '#CFE8FC',
    dotActive: '#BBE0FC',
    dotActiveGlow: 'rgba(187, 224, 252, 0.84)',
    dotDone: 'rgba(187, 224, 252, 0.48)',
    insightColor: 'rgba(246, 251, 255, 0.96)',
    windowBg: '#0B1018',
    frameLineGradient:
      'linear-gradient(90deg, rgba(174,212,245,0.10) 0%, rgba(212,236,255,0.88) 50%, rgba(174,212,245,0.10) 100%)',
    insetBorder: 'rgba(174, 212, 245, 0.46)',
    accentBorder: '#A9D6F8',
    accentText: '#DCEFFF',
    overlayBg: 'rgba(13, 22, 36, 0.78)',
    overlaySubText: 'rgba(238, 246, 255, 0.90)',
    countdownRing: 'rgba(196, 228, 255, 0.86)',
    countdownRingGlow: 'rgba(154, 210, 252, 0.54)',
    countdownNumGradient: 'linear-gradient(180deg, #F8FCFF 0%, #B8DDFC 58%, #76B0E0 100%)',
  },
};

const FONT_SERIF = "'STZhongsong', 'Songti SC', 'Noto Serif CJK SC', 'STSong', serif";
const FONT_SANS = "'Microsoft YaHei', 'PingFang SC', 'Noto Sans SC', sans-serif";

interface CinemaGeometry {
  headerTop: number;
  cardTop: number;
  winTop: number;
  winLeft: number;
  winWidth: number;
  winHeight: number;
  isInsetCard: boolean;
  borderRadius: number;
  overlayScale: number;
}

/**
 * 统一适配 2.39:1 / 16:9 / 3:2 / 4:3 / 1:1 横屏及近方形现场实拍素材：
 * - 严格守护顶部 >= 11.1%（214px）与底部单行字幕区（bottom: 26.2%，字幕顶缘约 Y=1355px）
 * - 有/无导览拆解卡两种模式均自动保持视觉重心平衡
 */
function computeCinemaGeometry(sourceAspectRatio: number | undefined, hasSteps: boolean): CinemaGeometry {
  const aspect =
    typeof sourceAspectRatio === 'number' && Number.isFinite(sourceAspectRatio) && sourceAspectRatio > 0.5
      ? sourceAspectRatio
      : 16 / 9;

  if (hasSteps) {
    if (aspect >= 2.0) {
      // 超宽电影画幅（如 2.39:1）
      const winWidth = 1080;
      const winHeight = Math.max(430, Math.min(540, Math.round(winWidth / aspect)));
      return {
        headerTop: 148,
        cardTop: 424,
        winTop: 626,
        winLeft: 0,
        winWidth,
        winHeight,
        isInsetCard: false,
        borderRadius: 0,
        overlayScale: 0.94,
      };
    }
    if (aspect >= 1.62) {
      // 标准 16:9 横屏满宽宽银幕构图（1080×608，Y=594..1202）
      return {
        headerTop: 148,
        cardTop: 422,
        winTop: 594,
        winLeft: 0,
        winWidth: 1080,
        winHeight: 608,
        isInsetCard: false,
        borderRadius: 0,
        overlayScale: 1.0,
      };
    }
    if (aspect >= 1.24) {
      // 3:2 / 4:3 现场实拍：满宽增高至 <= 716px，距底部字幕留出 >= 47px 呼吸感
      const winWidth = 1080;
      const winHeight = Math.min(716, Math.round(winWidth / aspect));
      return {
        headerTop: 146,
        cardTop: 420,
        winTop: 588,
        winLeft: 0,
        winWidth,
        winHeight,
        isInsetCard: false,
        borderRadius: 0,
        overlayScale: 1.0,
      };
    }
    // 5:4 / 1:1 近方形实拍：居中圆角电影画框
    const clamped = Math.max(0.9, Math.min(1.24, aspect));
    const winHeight = 708;
    const winWidth = Math.min(920, Math.round(winHeight * clamped));
    return {
      headerTop: 146,
      cardTop: 420,
      winTop: 592,
      winLeft: Math.round((1080 - winWidth) / 2),
      winWidth,
      winHeight,
      isInsetCard: true,
      borderRadius: 22,
      overlayScale: Math.max(0.76, winWidth / 1080),
    };
  }

  // 无拆解卡纯享模式（纯净影院装裱：顶部标题自然舒展，宽银幕更居中）
  if (aspect >= 1.62) {
    const winWidth = 1080;
    const winHeight = Math.max(430, Math.min(608, Math.round(winWidth / aspect)));
    return {
      headerTop: 196,
      cardTop: 0,
      winTop: Math.round(540 + (608 - winHeight) * 0.45),
      winLeft: 0,
      winWidth,
      winHeight,
      isInsetCard: false,
      borderRadius: 0,
      overlayScale: 1.0,
    };
  }
  if (aspect >= 1.24) {
    const winWidth = 1080;
    const winHeight = Math.min(760, Math.round(winWidth / aspect));
    return {
      headerTop: 176,
      cardTop: 0,
      winTop: 516,
      winLeft: 0,
      winWidth,
      winHeight,
      isInsetCard: false,
      borderRadius: 0,
      overlayScale: 1.0,
    };
  }
  const clamped = Math.max(0.9, Math.min(1.24, aspect));
  const winHeight = 752;
  const winWidth = Math.min(920, Math.round(winHeight * clamped));
  return {
    headerTop: 176,
    cardTop: 0,
    winTop: 524,
    winLeft: Math.round((1080 - winWidth) / 2),
    winWidth,
    winHeight,
    isInsetCard: true,
    borderRadius: 24,
    overlayScale: Math.max(0.76, winWidth / 1080),
  };
}

/**
 * 通用横屏/非口播/现场实拍 · 影院宽银幕解说装裱舞台（LiveCinemaStageRenderer）
 * 适用于盛典主持、品牌发布会、演讲峰会、圆桌访谈、户外活动、路演与纪实实拍等横屏及近方形素材。
 * - 5 套自适应现场影院色板（蓝金 / 黑金 / 暖咖 / 黛绿 / 钛灰）
 * - 全宽高比自适应零暴裁（2.39:1 / 16:9 / 3:2 / 4:3 / 1:1）
 * - 支持多视角实时导览卡（拆解 / 看点 / 现场 / 观点 / 纯享无卡）
 * - 5 种极克制视窗点睛动效（倒数脉冲 / 侧翼金句 / 要点胶囊 / 人物场景名片 / 核心数据徽标）
 */
export const LiveCinemaStageRenderer: React.FC<LiveCinemaStageRendererProps> = ({
  config,
  stages,
  videoSrc,
  cameraMotions,
  freezeIntro,
}) => {
  const frame = useCurrentFrame();
  const { fps, durationInFrames } = useVideoConfig();
  const nowSec = frame / fps;
  const resolvedFreeze = freezeIntro ?? config.freezeIntro;
  const freezeTiming = getPortraitFreezeTiming(resolvedFreeze, fps);
  const inFreeze = isInPortraitFreeze(freezeTiming, frame);

  const theme = LIVE_CINEMA_THEMES[config.themeId ?? 'sapphire_gold'] ?? LIVE_CINEMA_THEMES.sapphire_gold;
  const steps = config.steps ?? [];
  const hasSteps = steps.length > 0;
  const geom = computeCinemaGeometry(config.sourceAspectRatio, hasSteps);
  const badgePrefix = (config.stepBadgePrefix ?? '拆解').trim();

  const activeStepIdx = hasSteps
    ? steps.findIndex((st) => nowSec >= st.startSec && nowSec < st.endSec)
    : -1;
  const resolvedStepIdx = activeStepIdx >= 0 ? activeStepIdx : steps.length - 1;
  const currentStep = hasSteps ? steps[resolvedStepIdx] : null;
  const stepLocalFrame = currentStep
    ? Math.max(0, frame - Math.round(currentStep.startSec * fps))
    : 0;
  const stepPop = spring({
    frame: stepLocalFrame,
    fps,
    config: { damping: 18, stiffness: 200, mass: 0.78 },
  });

  const activeStages = stages.filter((s) => nowSec >= s.startSec && nowSec < s.endSec);
  const totalStepsFormatted = String(steps.length).padStart(2, '0');
  // 小红书全面屏 9:16 放大裁切防线：左右各留至少 96px 安全边距（核心区宽度 <= 888px）
  const XHS_SAFE_MARGIN_X = 96;
  const sideInset = geom.isInsetCard ? Math.max(24, XHS_SAFE_MARGIN_X - geom.winLeft) : XHS_SAFE_MARGIN_X;
  const maxTitleChars = Math.max(
    (config.titleLine1 ?? '').length,
    (config.titleLine2 ?? '').length
  );
  // 严格控制在 888px 核心宽度内：<=11字 68px，12字 64px，13~14字 58px，>=15字 52px
  const titleFontSize =
    maxTitleChars <= 11 ? 68 : maxTitleChars <= 12 ? 64 : maxTitleChars <= 14 ? 58 : 52;

  return (
    <AbsoluteFill
      style={{
        background: theme.canvasGradient,
        overflow: 'hidden',
      }}
    >
      {/* 极柔和的纯 CSS 现场影院氛围反光（零额外视频解码开销） */}
      <AbsoluteFill
        style={{
          background: theme.ambientGlow,
          pointerEvents: 'none',
        }}
      />

      {/* ==================== 1. 顶部场景眉标 + 双行高定粗宋体主标题（左右各留 96px 防小红书裁切） ==================== */}
      <div
        style={{
          position: 'absolute',
          top: geom.headerTop,
          left: XHS_SAFE_MARGIN_X,
          right: XHS_SAFE_MARGIN_X,
          display: 'flex',
          flexDirection: 'column',
          alignItems: 'center',
          textAlign: 'center',
        }}
      >
        <div
          style={{
            display: 'inline-flex',
            alignItems: 'center',
            gap: 14,
            padding: '8px 26px',
            borderRadius: 999,
            border: `1.4px solid ${theme.eyebrowBorder}`,
            backgroundColor: theme.eyebrowBg,
            fontFamily: FONT_SANS,
            fontSize: 26,
            fontWeight: 600,
            letterSpacing: '0.10em',
            color: theme.eyebrowText,
            boxShadow: '0 6px 20px rgba(0, 0, 0, 0.28)',
            maxWidth: '100%',
          }}
        >
          <span style={{ color: theme.eyebrowStar }}>✦</span>
          <span>{config.eventEyebrow}</span>
          <span style={{ color: theme.eyebrowStar }}>✦</span>
        </div>

        <div
          style={{
            marginTop: 22,
            fontFamily: FONT_SERIF,
            fontSize: titleFontSize,
            fontWeight: 700,
            lineHeight: 1.18,
            letterSpacing: '0.035em',
            color: theme.titleLine1Color,
            textShadow: '0 4px 20px rgba(3, 10, 24, 0.65)',
            whiteSpace: 'nowrap',
          }}
        >
          {config.titleLine1}
        </div>
        {config.titleLine2 ? (
          <div
            style={{
              marginTop: 8,
              fontFamily: FONT_SERIF,
              fontSize: titleFontSize,
              fontWeight: 700,
              lineHeight: 1.18,
              letterSpacing: '0.035em',
              background: theme.titleLine2Gradient,
              WebkitBackgroundClip: 'text',
              WebkitTextFillColor: 'transparent',
              filter: 'drop-shadow(0 4px 16px rgba(4, 10, 22, 0.68))',
              whiteSpace: 'nowrap',
            }}
          >
            {config.titleLine2}
          </div>
        ) : null}
      </div>

      {/* ==================== 2. 实时上帝视角拆解 / 现场导览批注卡（左右各留 96px，宽 888px 防小红书裁切） ==================== */}
      {currentStep ? (
        <div
          style={{
            position: 'absolute',
            top: geom.cardTop,
            left: XHS_SAFE_MARGIN_X,
            right: XHS_SAFE_MARGIN_X,
            height: 136,
            borderRadius: 18,
            background: theme.cardBg,
            border: `1.5px solid ${theme.cardBorder}`,
            boxShadow:
              '0 14px 36px rgba(2, 8, 20, 0.46), inset 0 1px 0 rgba(255, 244, 214, 0.16)',
            padding: '15px 24px 15px 28px',
            display: 'flex',
            flexDirection: 'column',
            justifyContent: 'center',
            gap: 10,
            overflow: 'hidden',
            transform: `translateY(${(1 - stepPop) * 10}px)`,
            opacity: 0.45 + 0.55 * stepPop,
          }}
        >
          {/* 左侧金属竖条 */}
          <div
            style={{
              position: 'absolute',
              left: 0,
              top: 16,
              bottom: 16,
              width: 6,
              borderRadius: '0 4px 4px 0',
              background: theme.cardBarGradient,
            }}
          />

          {/* 卡片顶行：步骤金标 + 流光进度点 */}
          <div
            style={{
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'space-between',
            }}
          >
            <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
              <span
                style={{
                  background: theme.stepBadgeGradient,
                  color: theme.stepBadgeText,
                  fontFamily: FONT_SANS,
                  fontSize: 21,
                  fontWeight: 900,
                  padding: '3px 12px',
                  borderRadius: 6,
                  letterSpacing: '0.05em',
                }}
              >
                {badgePrefix ? `${badgePrefix} ` : ''}
                {currentStep.stepNum} / {totalStepsFormatted}
              </span>
              <span
                style={{
                  fontFamily: FONT_SANS,
                  fontSize: 26,
                  fontWeight: 800,
                  color: theme.stepTagColor,
                  letterSpacing: '0.04em',
                }}
              >
                {currentStep.tag}
              </span>
            </div>

            <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
              {steps.map((st, idx) => {
                const isActive = idx === resolvedStepIdx;
                const isDone = idx < resolvedStepIdx;
                return (
                  <div
                    key={`${st.stepNum}-${idx}`}
                    style={{
                      width: isActive ? 28 : 10,
                      height: 10,
                      borderRadius: 99,
                      backgroundColor: isActive
                        ? theme.dotActive
                        : isDone
                          ? theme.dotDone
                          : 'rgba(255, 255, 255, 0.20)',
                      boxShadow: isActive ? `0 0 12px ${theme.dotActiveGlow}` : 'none',
                    }}
                  />
                );
              })}
            </div>
          </div>

          {/* 卡片底行：拆解/导览正文（888px 安全宽内单行清晰不折行） */}
          <div
            style={{
              fontFamily: FONT_SANS,
              fontSize: 25,
              fontWeight: 600,
              color: theme.insightColor,
              letterSpacing: '0.02em',
              lineHeight: 1.34,
            }}
          >
            {currentStep.insight}
          </div>
        </div>
      ) : null}

      {/* ==================== 3. 中部自适应宽银幕现场实拍视窗（零暴裁原画 + 可选真定格人物介绍动画） ==================== */}
      <div
        style={{
          position: 'absolute',
          top: geom.winTop,
          left: geom.winLeft,
          width: geom.winWidth,
          height: geom.winHeight,
          borderRadius: geom.borderRadius,
          border: geom.isInsetCard ? `2px solid ${theme.insetBorder}` : 'none',
          overflow: 'hidden',
          backgroundColor: theme.windowBg,
          boxShadow: '0 22px 54px rgba(0, 0, 0, 0.52), 0 -12px 34px rgba(0, 0, 0, 0.34)',
        }}
      >
        <CameraMotion motions={inFreeze ? [] : cameraMotions}>
          {videoSrc ? (
            freezeTiming ? (
              <>
                {freezeTiming.startFrame > 0 ? (
                  <Sequence from={0} durationInFrames={freezeTiming.startFrame}>
                    <OffthreadVideo
                      src={staticFile(videoSrc)}
                      muted
                      style={{ width: '100%', height: '100%', objectFit: 'cover' }}
                    />
                  </Sequence>
                ) : null}
                {durationInFrames > freezeTiming.endFrame ? (
                  <Sequence
                    from={freezeTiming.endFrame}
                    durationInFrames={durationInFrames - freezeTiming.endFrame}
                  >
                    <OffthreadVideo
                      src={staticFile(videoSrc)}
                      startFrom={freezeTiming.startFrame}
                      muted
                      style={{ width: '100%', height: '100%', objectFit: 'cover' }}
                    />
                  </Sequence>
                ) : null}
              </>
            ) : (
              <OffthreadVideo
                src={staticFile(videoSrc)}
                muted
                style={{ width: '100%', height: '100%', objectFit: 'cover' }}
              />
            )
          ) : null}
        </CameraMotion>

        {/* 真定格人物抠图白描边介绍动画层（复用跨模板通用的 PortraitFreezeIntroLayer） */}
        {inFreeze && freezeTiming ? (
          <PortraitFreezeIntroLayer
            freezeTiming={freezeTiming}
            mode="window"
            defaultThemePreset={config.themeId ?? 'sapphire_gold'}
          />
        ) : null}

        {/* 视窗内 5 种克制点睛动效（仅落在人物两侧空旷区或角标安全位，绝不遮挡人物面部） */}
        {activeStages.map((st) => {
          // A. 互动倒数 / 节奏脉冲环（如 3 · 2 · 1）
          if (st.kind === 'countdown_pulse') {
            const beat = (st.countdownBeats ?? []).find(
              (b) => nowSec >= b.atSec && nowSec < b.endSec
            );
            if (!beat) return null;
            const bf = Math.max(0, frame - Math.round(beat.atSec * fps));
            const bDur = Math.max(1, Math.round((beat.endSec - beat.atSec) * fps));
            const pop = spring({
              frame: bf,
              fps,
              config: { damping: 14, stiffness: 220, mass: 0.7 },
            });
            const ringScale = interpolate(bf, [0, bDur], [0.7, 1.85], {
              extrapolateLeft: 'clamp',
              extrapolateRight: 'clamp',
            });
            const ringOpacity = interpolate(bf, [0, bDur], [0.78, 0], {
              extrapolateLeft: 'clamp',
              extrapolateRight: 'clamp',
            });
            const isLeft = st.countdownSide === 'left';

            return (
              <div
                key={st.id}
                style={{
                  position: 'absolute',
                  ...(isLeft
                    ? { left: Math.round(118 * geom.overlayScale) }
                    : { right: Math.round(118 * geom.overlayScale) }),
                  top: '50%',
                  transform: 'translateY(-50%)',
                  width: Math.round(180 * geom.overlayScale),
                  height: Math.round(180 * geom.overlayScale),
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  pointerEvents: 'none',
                }}
              >
                <div
                  style={{
                    position: 'absolute',
                    inset: 18,
                    borderRadius: '50%',
                    border: `3px solid ${theme.countdownRing}`,
                    transform: `scale(${ringScale})`,
                    opacity: ringOpacity,
                    boxShadow: `0 0 26px ${theme.countdownRingGlow}`,
                  }}
                />
                <div
                  style={{
                    fontFamily: "'Georgia', 'Times New Roman', serif",
                    fontSize: Math.round(146 * geom.overlayScale),
                    fontWeight: 700,
                    lineHeight: 1,
                    background: theme.countdownNumGradient,
                    WebkitBackgroundClip: 'text',
                    WebkitTextFillColor: 'transparent',
                    filter: 'drop-shadow(0 8px 24px rgba(5, 12, 28, 0.72))',
                    transform: `scale(${0.65 + 0.35 * pop})`,
                    opacity: pop,
                  }}
                >
                  {beat.label}
                </div>
              </div>
            );
          }

          // B. 情绪高潮 / 观点金句侧翼轻卡片（兼容 gold_quote_whisper 与 quote_whisper）
          if (st.kind === 'gold_quote_whisper' || st.kind === 'quote_whisper') {
            const lf = Math.max(0, frame - Math.round(st.startSec * fps));
            const leftF = Math.max(0, Math.round(st.endSec * fps) - frame);
            const fade = Math.min(
              interpolate(lf, [0, 10], [0, 1], { extrapolateLeft: 'clamp', extrapolateRight: 'clamp' }),
              interpolate(leftF, [0, 10], [0, 1], { extrapolateLeft: 'clamp', extrapolateRight: 'clamp' })
            );
            const isLeft = (st.whisperSide ?? 'left') === 'left';
            return (
              <div
                key={st.id}
                style={{
                  position: 'absolute',
                  ...(isLeft ? { left: sideInset } : { right: sideInset }),
                  bottom: 44,
                  opacity: fade,
                  transform: `translateY(${(1 - fade) * 14}px)`,
                  padding: '12px 20px',
                  borderRadius: 12,
                  backgroundColor: theme.overlayBg,
                  borderLeft: isLeft ? `4px solid ${theme.accentBorder}` : 'none',
                  borderRight: !isLeft ? `4px solid ${theme.accentBorder}` : 'none',
                  boxShadow: '0 10px 28px rgba(0, 0, 0, 0.42)',
                }}
              >
                <div
                  style={{
                    fontFamily: FONT_SERIF,
                    fontSize: Math.round(31 * geom.overlayScale),
                    fontWeight: 700,
                    color: theme.accentText,
                    letterSpacing: '0.04em',
                  }}
                >
                  {st.whisperMain}
                </div>
                {st.whisperSub ? (
                  <div
                    style={{
                      marginTop: 4,
                      fontFamily: FONT_SANS,
                      fontSize: Math.round(20 * geom.overlayScale),
                      color: theme.overlaySubText,
                      letterSpacing: '0.04em',
                    }}
                  >
                    {st.whisperSub}
                  </div>
                ) : null}
              </div>
            );
          }

          // C. 左右空旷背景悬浮要点胶囊（亦可用于优雅遮盖机位角落水印）
          if (st.kind === 'key_pillar_tags') {
            return (
              <AbsoluteFill key={st.id} style={{ pointerEvents: 'none' }}>
                {(st.pillarTags ?? []).map((tag, idx) => {
                  if (nowSec < tag.appearAtSec) return null;
                  const tf = Math.max(0, frame - Math.round(tag.appearAtSec * fps));
                  const tPop = spring({
                    frame: tf,
                    fps,
                    config: { damping: 16, stiffness: 200 },
                  });
                  return (
                    <div
                      key={`${tag.text}-${idx}`}
                      style={{
                        position: 'absolute',
                        top: `${tag.topPct}%`,
                        ...(tag.side === 'left'
                          ? { left: sideInset }
                          : { right: sideInset }),
                        padding: '10px 20px',
                        borderRadius: 10,
                        backgroundColor: theme.overlayBg,
                        border: `1.5px solid ${theme.cardBorder}`,
                        color: theme.accentText,
                        fontFamily: FONT_SANS,
                        fontSize: Math.round(28 * geom.overlayScale),
                        fontWeight: 700,
                        letterSpacing: '0.05em',
                        boxShadow: '0 8px 22px rgba(0, 0, 0, 0.42)',
                        opacity: tPop,
                        transform: `translateX(${(1 - tPop) * (tag.side === 'left' ? -22 : 22)}px)`,
                      }}
                    >
                      ✦ {tag.text}
                    </div>
                  );
                })}
              </AbsoluteFill>
            );
          }

          // D. 现场嘉宾名片 / 地点场景角标（Lower-Third）
          if (st.kind === 'speaker_lower_third') {
            const lf = Math.max(0, frame - Math.round(st.startSec * fps));
            const leftF = Math.max(0, Math.round(st.endSec * fps) - frame);
            const enter = spring({
              frame: lf,
              fps,
              config: { damping: 18, stiffness: 210, mass: 0.72 },
            });
            const exitFade = interpolate(leftF, [0, 10], [0, 1], {
              extrapolateLeft: 'clamp',
              extrapolateRight: 'clamp',
            });
            const isLeft = (st.lowerThirdSide ?? 'left') === 'left';
            return (
              <div
                key={st.id}
                style={{
                  position: 'absolute',
                  ...(isLeft ? { left: sideInset } : { right: sideInset }),
                  bottom: 34,
                  opacity: Math.min(enter, exitFade),
                  transform: `translateX(${(1 - enter) * (isLeft ? -26 : 26)}px)`,
                  display: 'flex',
                  flexDirection: isLeft ? 'row' : 'row-reverse',
                  alignItems: 'center',
                  gap: 14,
                  padding: '12px 22px',
                  borderRadius: 10,
                  backgroundColor: theme.overlayBg,
                  border: `1.2px solid ${theme.cardBorder}`,
                  boxShadow: '0 10px 26px rgba(0, 0, 0, 0.45)',
                }}
              >
                <div
                  style={{
                    width: 4,
                    height: st.speakerRole ? 46 : 30,
                    borderRadius: 4,
                    background: theme.cardBarGradient,
                  }}
                />
                <div style={{ textAlign: isLeft ? 'left' : 'right' }}>
                  <div
                    style={{
                      fontFamily: FONT_SERIF,
                      fontSize: Math.round(28 * geom.overlayScale),
                      fontWeight: 700,
                      color: theme.accentText,
                      letterSpacing: '0.05em',
                      lineHeight: 1.2,
                    }}
                  >
                    {st.speakerName}
                  </div>
                  {st.speakerRole ? (
                    <div
                      style={{
                        marginTop: 4,
                        fontFamily: FONT_SANS,
                        fontSize: Math.round(19 * geom.overlayScale),
                        fontWeight: 500,
                        color: theme.overlaySubText,
                        letterSpacing: '0.04em',
                      }}
                    >
                      {st.speakerRole}
                    </div>
                  ) : null}
                </div>
              </div>
            );
          }

          // E. 现场核心数据 / 关键事实轻标牌
          if (st.kind === 'stat_callout') {
            const lf = Math.max(0, frame - Math.round(st.startSec * fps));
            const leftF = Math.max(0, Math.round(st.endSec * fps) - frame);
            const pop = spring({
              frame: lf,
              fps,
              config: { damping: 16, stiffness: 210, mass: 0.72 },
            });
            const exitFade = interpolate(leftF, [0, 10], [0, 1], {
              extrapolateLeft: 'clamp',
              extrapolateRight: 'clamp',
            });
            const isLeft = (st.statSide ?? 'right') === 'left';
            return (
              <div
                key={st.id}
                style={{
                  position: 'absolute',
                  ...(isLeft ? { left: sideInset } : { right: sideInset }),
                  top: `${st.statTopPct ?? 18}%`,
                  opacity: Math.min(pop, exitFade),
                  transform: `scale(${0.86 + 0.14 * pop})`,
                  padding: '14px 24px',
                  borderRadius: 14,
                  backgroundColor: theme.overlayBg,
                  border: `1.5px solid ${theme.cardBorder}`,
                  boxShadow: '0 12px 30px rgba(0, 0, 0, 0.45)',
                  textAlign: 'center',
                  minWidth: Math.round(180 * geom.overlayScale),
                }}
              >
                <div
                  style={{
                    fontFamily: "'Georgia', 'Times New Roman', serif",
                    fontSize: Math.round(52 * geom.overlayScale),
                    fontWeight: 700,
                    lineHeight: 1.05,
                    background: theme.titleLine2Gradient,
                    WebkitBackgroundClip: 'text',
                    WebkitTextFillColor: 'transparent',
                  }}
                >
                  {st.statValue}
                </div>
                {st.statLabel ? (
                  <div
                    style={{
                      marginTop: 6,
                      fontFamily: FONT_SANS,
                      fontSize: Math.round(20 * geom.overlayScale),
                      fontWeight: 600,
                      color: theme.overlaySubText,
                      letterSpacing: '0.05em',
                    }}
                  >
                    {st.statLabel}
                  </div>
                ) : null}
              </div>
            );
          }

          return null;
        })}

        {/* 满宽模式下的上下极细金属电影画框收边 */}
        {!geom.isInsetCard ? (
          <>
            <div
              style={{
                position: 'absolute',
                top: 0,
                left: 0,
                right: 0,
                height: 2,
                background: theme.frameLineGradient,
              }}
            />
            <div
              style={{
                position: 'absolute',
                bottom: 0,
                left: 0,
                right: 0,
                height: 2,
                background: theme.frameLineGradient,
              }}
            />
          </>
        ) : null}
      </div>
    </AbsoluteFill>
  );
};

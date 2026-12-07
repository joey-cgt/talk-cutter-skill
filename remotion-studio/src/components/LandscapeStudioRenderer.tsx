import React from 'react';
import {
  AbsoluteFill,
  Img,
  OffthreadVideo,
  Sequence,
  interpolate,
  spring,
  staticFile,
  useCurrentFrame,
  useVideoConfig,
} from 'remotion';
import { CameraMotion } from './CameraMotion';
import type {
  CameraMotionItem,
  LandscapeConfig,
  LandscapeMemoCard,
  LandscapeStageItem,
  MorandiPaletteId,
} from '../types/plan';

interface MorandiPaletteTokens {
  id: MorandiPaletteId;
  name: string;
  canvasGradient: string;
  headerBadgeBg: string;
  headerBadgeText: string;
  headerTitleColor: string;
  headerSubColor: string;
  accentPillBg: string;
  accentPillText: string;
  accentStrong: string;
  subtitleColor: string;
  cardBg: string;
  cardBorder: string;
  englishCaptionColor: string;
}

export const MORANDI_PALETTES: Record<MorandiPaletteId, MorandiPaletteTokens> = {
  slate_blush: {
    id: 'slate_blush',
    name: '莫兰迪灰蓝 × 暖杏粉',
    canvasGradient: 'linear-gradient(170deg, #728B9A 0%, #B8B7B9 46%, #FCE5D7 100%)',
    headerBadgeBg: '#FCE5D7',
    headerBadgeText: '#283944',
    headerTitleColor: '#FFFFFF',
    headerSubColor: 'rgba(255, 250, 246, 0.90)',
    accentPillBg: '#E6A98F',
    accentPillText: '#232F38',
    accentStrong: '#5B7686',
    subtitleColor: '#23323C',
    cardBg: 'rgba(255, 251, 248, 0.70)',
    cardBorder: 'rgba(92, 114, 128, 0.44)',
    englishCaptionColor: '#6F564B',
  },
  mist_blue_mint: {
    id: 'mist_blue_mint',
    name: '雾霾淡蓝 × 薄荷冰绿',
    canvasGradient: 'linear-gradient(170deg, #9FB6D9 0%, #BDD4DF 48%, #D9F0E3 100%)',
    headerBadgeBg: '#F1FBF6',
    headerBadgeText: '#263B54',
    headerTitleColor: '#FFFFFF',
    headerSubColor: 'rgba(248, 252, 255, 0.92)',
    accentPillBg: '#7FA9C9',
    accentPillText: '#FFFFFF',
    accentStrong: '#5278A3',
    subtitleColor: '#1F3245',
    cardBg: 'rgba(252, 255, 254, 0.74)',
    cardBorder: 'rgba(92, 124, 158, 0.42)',
    englishCaptionColor: '#4E6E8B',
  },
  sage_cream: {
    id: 'sage_cream',
    name: '青灰松绿 × 奶油米黄',
    canvasGradient: 'linear-gradient(170deg, #729A93 0%, #B8CEBD 46%, #FBFEE5 100%)',
    headerBadgeBg: '#FBFEE5',
    headerBadgeText: '#233C38',
    headerTitleColor: '#FFFFFF',
    headerSubColor: 'rgba(252, 255, 246, 0.92)',
    accentPillBg: '#668F88',
    accentPillText: '#FFFFFF',
    accentStrong: '#4B756E',
    subtitleColor: '#203632',
    cardBg: 'rgba(254, 255, 248, 0.74)',
    cardBorder: 'rgba(84, 124, 117, 0.44)',
    englishCaptionColor: '#4F6E65',
  },
};

const FONT_SANS = "'Microsoft YaHei', 'PingFang SC', 'Noto Sans SC', sans-serif";
const FONT_SERIF = "'STZhongsong', 'Songti SC', 'Noto Serif CJK SC', 'STSong', serif";
const FONT_SCRIPT = "'Georgia', 'Times New Roman', serif";

const DEFAULT_HIDE_SUBTITLE_KINDS = new Set<LandscapeStageItem['kind']>([
  'thought_bubbles_stage',
  'memo_checklist_stage',
  'chapter_blur_banner',
]);

/** 判断当前横屏演播室舞台是否应自动隐藏底部主字幕（防重复/防挤占） */
export function shouldHideMainSubtitleForLandscape(
  stages: LandscapeStageItem[] | undefined,
  nowSec: number
): boolean {
  if (!stages || stages.length === 0) return false;
  return stages.some((st) => {
    if (nowSec < st.startSec || nowSec >= st.endSec) return false;
    if (typeof st.hideMainSubtitle === 'boolean') return st.hideMainSubtitle;
    return DEFAULT_HIDE_SUBTITLE_KINDS.has(st.kind);
  });
}

/** 圆形实时博主画中画（复用 muted OffthreadVideo 保持全局嘴型同频） */
const CircularSpeakerPip: React.FC<{
  videoSrc: string;
  diameter: number;
  faceFocusY: number;
  zoom?: number;
  ringColor?: string;
}> = ({ videoSrc, diameter, faceFocusY, zoom = 1.05, ringColor = 'rgba(255,255,255,0.92)' }) => {
  return (
    <div
      style={{
        width: diameter,
        height: diameter,
        borderRadius: '50%',
        overflow: 'hidden',
        flexShrink: 0,
        border: `4px solid ${ringColor}`,
        boxShadow: '0 12px 30px rgba(24, 34, 42, 0.24)',
        backgroundColor: '#2A343B',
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
            transform: `scale(${zoom})`,
            transformOrigin: `50% ${faceFocusY}%`,
          }}
        />
      ) : null}
    </div>
  );
};

/** 手绘纠结思考云 SVG（用于 thought_bubbles_stage 圆形博主头顶） */
const ScribbleThoughtCloud: React.FC<{ accentColor: string; wobbleDeg: number }> = ({
  accentColor,
  wobbleDeg,
}) => (
  <svg
    width={76}
    height={72}
    viewBox="0 0 80 76"
    style={{
      transform: `rotate(${wobbleDeg}deg)`,
      filter: 'drop-shadow(0 4px 10px rgba(28, 38, 46, 0.18))',
    }}
  >
    <circle cx="38" cy="30" r="24" fill="rgba(255,255,255,0.92)" stroke={accentColor} strokeWidth="2.4" />
    <circle cx="48" cy="59" r="5" fill="rgba(255,255,255,0.92)" stroke={accentColor} strokeWidth="1.8" />
    <circle cx="54" cy="68" r="3" fill="rgba(255,255,255,0.92)" stroke={accentColor} strokeWidth="1.5" />
    <path
      d="M28 28 C25 18, 46 16, 48 27 C50 37, 29 41, 26 31 C24 22, 41 20, 44 30 C46 36, 33 38, 32 30 C31 25, 39 24, 40 29"
      fill="none"
      stroke="#38444C"
      strokeWidth="2.2"
      strokeLinecap="round"
    />
  </svg>
);

/** 极简莫兰迪矢量卡片图标（用于 memo_checklist_stage，免外部 3D 贴纸依赖） */
const MemoCardIcon: React.FC<{
  icon?: LandscapeMemoCard['icon'];
  accentStrong: string;
  pillBg: string;
}> = ({ icon = 'spark', accentStrong, pillBg }) => {
  return (
    <div
      style={{
        width: 82,
        height: 82,
        borderRadius: 20,
        backgroundColor: pillBg,
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        flexShrink: 0,
        boxShadow: '0 8px 20px rgba(26, 38, 46, 0.14)',
      }}
    >
      <svg width={44} height={44} viewBox="0 0 48 48" fill="none">
        {icon === 'record' ? (
          <>
            <rect x="10" y="6" width="22" height="36" rx="5" stroke={accentStrong} strokeWidth="3.2" fill="#FFFFFF" />
            <circle cx="21" cy="24" r="6" fill="#E05A47" />
            <circle cx="37" cy="14" r="4" fill="#E05A47" opacity="0.85" />
          </>
        ) : icon === 'review' ? (
          <>
            <circle cx="21" cy="21" r="11" stroke={accentStrong} strokeWidth="3.2" fill="#FFFFFF" />
            <line x1="29.5" y1="29.5" x2="40" y2="40" stroke={accentStrong} strokeWidth="4" strokeLinecap="round" />
            <path d="M18 17 L26 21 L18 25 Z" fill={accentStrong} />
          </>
        ) : icon === 'focus' ? (
          <>
            <circle cx="24" cy="24" r="15" stroke={accentStrong} strokeWidth="3" fill="#FFFFFF" />
            <circle cx="24" cy="24" r="8.5" stroke={accentStrong} strokeWidth="2.6" />
            <circle cx="24" cy="24" r="3.5" fill="#E05A47" />
          </>
        ) : icon === 'repeat' ? (
          <>
            <path
              d="M36 20 A13 13 0 1 0 34 32"
              stroke={accentStrong}
              strokeWidth="3.5"
              strokeLinecap="round"
            />
            <path
              d="M30 19 L37 21 L35 13"
              stroke={accentStrong}
              strokeWidth="3.5"
              strokeLinecap="round"
              strokeLinejoin="round"
            />
          </>
        ) : icon === 'chat' ? (
          <>
            <rect x="7" y="9" width="26" height="20" rx="8" fill="#FFFFFF" stroke={accentStrong} strokeWidth="3" />
            <rect x="17" y="21" width="24" height="17" rx="7" fill={accentStrong} />
            <circle cx="24" cy="29.5" r="2" fill="#FFFFFF" />
            <circle cx="30" cy="29.5" r="2" fill="#FFFFFF" />
            <circle cx="36" cy="29.5" r="2" fill="#FFFFFF" />
          </>
        ) : icon === 'script' ? (
          <>
            <rect x="10" y="7" width="28" height="34" rx="5" fill="#FFFFFF" stroke={accentStrong} strokeWidth="3" />
            <line x1="16" y1="16" x2="32" y2="16" stroke={accentStrong} strokeWidth="3" strokeLinecap="round" />
            <line x1="16" y1="24" x2="32" y2="24" stroke={accentStrong} strokeWidth="3" strokeLinecap="round" />
            <line x1="16" y1="32" x2="26" y2="32" stroke={accentStrong} strokeWidth="3" strokeLinecap="round" />
          </>
        ) : (
          <path
            d="M24 6 L28.5 19.5 L42 24 L28.5 28.5 L24 42 L19.5 28.5 L6 24 L19.5 19.5 Z"
            fill={accentStrong}
          />
        )}
      </svg>
    </div>
  );
};

/** 摄像机 REC 取景框 HUD（用于 inframe_kinetic_hook / viewfinder_rec） */
const CameraViewfinderHud: React.FC<{ frame: number; fps: number }> = ({ frame, fps }) => {
  const recBlink = Math.floor(frame / Math.max(1, Math.round(fps * 0.45))) % 2 === 0;
  const bar1 = 16 + Math.round((Math.sin(frame * 0.45) + 1) * 14);
  const bar2 = 14 + Math.round((Math.cos(frame * 0.62) + 1) * 18);
  const bar3 = 12 + Math.round((Math.sin(frame * 0.8 + 1.2) + 1) * 15);
  const cornerStyle = (top: boolean, left: boolean): React.CSSProperties => ({
    position: 'absolute',
    ...(top ? { top: 22 } : { bottom: 22 }),
    ...(left ? { left: 26 } : { right: 26 }),
    width: 34,
    height: 34,
    borderTop: top ? '4px solid rgba(255,255,255,0.88)' : 'none',
    borderBottom: !top ? '4px solid rgba(255,255,255,0.88)' : 'none',
    borderLeft: left ? '4px solid rgba(255,255,255,0.88)' : 'none',
    borderRight: !left ? '4px solid rgba(255,255,255,0.88)' : 'none',
  });

  return (
    <AbsoluteFill style={{ pointerEvents: 'none' }}>
      <div style={cornerStyle(true, true)} />
      <div style={cornerStyle(true, false)} />
      <div style={cornerStyle(false, true)} />
      <div style={cornerStyle(false, false)} />

      {/* 左上角电池 */}
      <div
        style={{
          position: 'absolute',
          top: 30,
          left: 74,
          display: 'flex',
          alignItems: 'center',
          gap: 3,
        }}
      >
        <div
          style={{
            width: 42,
            height: 20,
            border: '2.5px solid rgba(255,255,255,0.9)',
            borderRadius: 4,
            padding: 2,
            display: 'flex',
            gap: 2,
          }}
        >
          <div style={{ flex: 1, backgroundColor: '#52D17A', borderRadius: 1 }} />
          <div style={{ flex: 1, backgroundColor: '#52D17A', borderRadius: 1 }} />
          <div style={{ flex: 1, backgroundColor: '#52D17A', borderRadius: 1 }} />
        </div>
        <div style={{ width: 4, height: 10, backgroundColor: 'rgba(255,255,255,0.9)', borderRadius: 1 }} />
      </div>

      {/* 右上角 REC 闪烁指示 */}
      <div
        style={{
          position: 'absolute',
          top: 26,
          right: 76,
          display: 'flex',
          alignItems: 'center',
          gap: 10,
          fontFamily: FONT_SANS,
          fontSize: 28,
          fontWeight: 800,
          letterSpacing: '0.08em',
          color: '#FFFFFF',
          textShadow: '0 2px 8px rgba(0,0,0,0.45)',
        }}
      >
        <div
          style={{
            width: 18,
            height: 18,
            borderRadius: '50%',
            backgroundColor: '#EF4444',
            opacity: recBlink ? 1 : 0.25,
            boxShadow: '0 0 12px rgba(239, 68, 68, 0.85)',
          }}
        />
        <span>REC</span>
      </div>

      {/* 左下角 4K 30FPS */}
      <div
        style={{
          position: 'absolute',
          bottom: 28,
          left: 74,
          fontFamily: FONT_SANS,
          fontSize: 22,
          fontWeight: 700,
          color: 'rgba(255,255,255,0.85)',
          letterSpacing: '0.06em',
          textShadow: '0 2px 6px rgba(0,0,0,0.5)',
        }}
      >
        4K · 30FPS
      </div>

      {/* 右下角动态收音电平条 */}
      <div
        style={{
          position: 'absolute',
          bottom: 28,
          right: 76,
          display: 'flex',
          alignItems: 'flex-end',
          gap: 6,
          height: 52,
        }}
      >
        {[bar1, bar2, bar3].map((h, i) => (
          <div
            key={i}
            style={{
              width: 10,
              height: h,
              borderRadius: 3,
              background: 'linear-gradient(180deg, #FACC15 0%, #4ADE80 100%)',
              boxShadow: '0 2px 8px rgba(0,0,0,0.35)',
            }}
          />
        ))}
      </div>
    </AbsoluteFill>
  );
};

/** 渲染单个 B-roll 视频或图片（带平滑微推 Ken Burns） */
const MediaSlotFill: React.FC<{
  src?: string;
  mediaType?: 'video' | 'image';
  fallbackVideoSrc: string;
  startSec: number;
  endSec: number;
  trimStartSec?: number;
  blurPx?: number;
}> = ({ src, mediaType = 'video', fallbackVideoSrc, startSec, endSec, trimStartSec = 0, blurPx = 0 }) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const startFrame = Math.round(startSec * fps);
  const endFrame = Math.round(endSec * fps);
  const durFrames = Math.max(1, endFrame - startFrame);
  const localFrame = Math.max(0, frame - startFrame);
  const kbScale = interpolate(localFrame, [0, durFrames], [1.0, 1.05], {
    extrapolateLeft: 'clamp',
    extrapolateRight: 'clamp',
  });

  if (!src) {
    return fallbackVideoSrc ? (
      <OffthreadVideo
        src={staticFile(fallbackVideoSrc)}
        muted
        style={{
          width: '100%',
          height: '100%',
          objectFit: 'cover',
          filter: blurPx > 0 ? `blur(${blurPx}px)` : undefined,
          transform: `scale(${blurPx > 0 ? 1.08 : 1.0})`,
        }}
      />
    ) : null;
  }

  if (mediaType === 'image') {
    return (
      <Img
        src={staticFile(src)}
        style={{
          width: '100%',
          height: '100%',
          objectFit: 'cover',
          transform: `scale(${kbScale})`,
          filter: blurPx > 0 ? `blur(${blurPx}px)` : undefined,
        }}
      />
    );
  }

  const trimFrames = Math.max(0, Math.round(trimStartSec * fps));
  return (
    <Sequence from={startFrame} durationInFrames={durFrames} layout="none">
      <OffthreadVideo
        src={staticFile(src)}
        muted
        startFrom={trimFrames}
        style={{
          width: '100%',
          height: '100%',
          objectFit: 'cover',
          transform: `scale(${blurPx > 0 ? 1.08 : kbScale})`,
          filter: blurPx > 0 ? `blur(${blurPx}px)` : undefined,
        }}
      />
    </Sequence>
  );
};

/**
 * 根据原片宽高比（16:9 / 3:2 / 4:3 / 5:4 / 1:1）统一计算三段式演播室几何参数：
 * - 16:9 (>=1.65)：满宽 1080×608 零裁切
 * - 4:3 / 3:2 (1.25~1.65)：满宽 1080×最高752 极微裁切或居中留白，顶部标题自然上移防挤压
 * - 近 1:1 (<1.25)：居中圆角高定画框（最高 756px，按原生比例定宽，彻底避免强裁 40% 画面）
 * 所有比例均严格保证底边 <= 1262px（稳居 bottom:26.2% 字幕与 25% 平台安全区之上）。
 */
function computeStudioGeometry(rawRatio?: number): {
  winWidth: number;
  winHeight: number;
  winTop: number;
  winRadius: number;
  isInsetCard: boolean;
  headerTopPct: number;
  brollBadgeTop: number;
  brollPipTop: number;
  memoWinWidth: number;
  memoWinHeight: number;
  pipZoom: number;
} {
  const ratio = Math.min(2.2, Math.max(0.85, rawRatio ?? 16 / 9));
  if (ratio >= 1.62) {
    const winHeight = Math.round(1080 / ratio);
    const winTop = Math.round(640 + (608 - winHeight) / 2);
    return {
      winWidth: 1080,
      winHeight,
      winTop,
      winRadius: 0,
      isInsetCard: false,
      headerTopPct: 13.2,
      brollBadgeTop: winTop - 114,
      brollPipTop: winTop - 224,
      memoWinWidth: 688,
      memoWinHeight: Math.round(688 / ratio),
      pipZoom: 1.06,
    };
  }
  if (ratio >= 1.24) {
    // 4:3 / 3:2：保持视觉大气的同时严格控制底边 <= 1262px
    const winHeight = Math.min(752, Math.round(1080 / ratio));
    const winTop = 1262 - winHeight; // 例如 4:3 -> height=752, top=510
    const memoH = 390;
    return {
      winWidth: 1080,
      winHeight,
      winTop,
      winRadius: 0,
      isInsetCard: false,
      headerTopPct: 11.4,
      brollBadgeTop: Math.max(250, winTop - 108),
      brollPipTop: Math.max(220, winTop - 206),
      memoWinWidth: Math.min(688, Math.round(memoH * ratio)),
      memoWinHeight: memoH,
      pipZoom: 1.18,
    };
  }
  // 5:4 / 1:1 及近方形：居中圆角画框，零暴裁
  const winHeight = 752;
  const winWidth = Math.min(980, Math.max(660, Math.round(winHeight * ratio)));
  const winTop = 510;
  const memoH = 392;
  return {
    winWidth,
    winHeight,
    winTop,
    winRadius: 28,
    isInsetCard: true,
    headerTopPct: 11.4,
    brollBadgeTop: 398,
    brollPipTop: 300,
    memoWinWidth: Math.max(360, Math.round(memoH * ratio)),
    memoWinHeight: memoH,
    pipZoom: 1.26,
  };
}

interface LandscapeStudioRendererProps {
  config: LandscapeConfig;
  stages: LandscapeStageItem[];
  videoSrc: string;
  cameraMotions: CameraMotionItem[];
  faceFocusY?: number;
}

/**
 * 莫兰迪高级灰·横屏竖装演播室（landscape-morandi-studio · 参考视频8）核心舞台引擎。
 * - 自动加载 3 套用户定制莫兰迪高级灰渐变配色（slate_blush / mist_blue_mint / sage_cream）
 * - 原生 16:9（1080×608）零裁切装裱进 1080×1920 竖屏画布，严守 9:16 顶 >=11% / 底 >=25% 安全区
 */
export const LandscapeStudioRenderer: React.FC<LandscapeStudioRendererProps> = ({
  config,
  stages,
  videoSrc,
  cameraMotions,
  faceFocusY = 26,
}) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const nowSec = frame / fps;

  const pal = MORANDI_PALETTES[config.paletteId] ?? MORANDI_PALETTES.slate_blush;
  const geom = computeStudioGeometry(config.sourceAspectRatio);
  const activeStages = stages.filter((s) => nowSec >= s.startSec && nowSec < s.endSec);

  const activeHeader = activeStages.find((s) => s.kind === 'header_banner');
  const activeBroll = activeStages.find((s) => s.kind === 'broll_stage');
  const activeThoughts = activeStages.find((s) => s.kind === 'thought_bubbles_stage');
  const activeMemo = activeStages.find((s) => s.kind === 'memo_checklist_stage');
  const activeDual = activeStages.find((s) => s.kind === 'dual_window_compare');
  const activeChapter = activeStages.find((s) => s.kind === 'chapter_blur_banner');
  const activeBlurQuote = activeStages.find((s) => s.kind === 'inframe_blur_quote');
  const activeHooks = activeStages.filter((s) => s.kind === 'inframe_kinetic_hook');

  const isFullTakeover = Boolean(activeThoughts || activeMemo || activeDual);

  const badgeText = activeHeader?.badgeText ?? config.defaultBadgeText;
  const titleText = activeHeader?.titleText ?? config.defaultTitleText;
  const subline = activeHeader?.subline ?? config.defaultSubline;

  return (
    <AbsoluteFill style={{ background: pal.canvasGradient, overflow: 'hidden' }}>
      {/* 极柔和丝绸光晕叠加，提升高级灰层次质感 */}
      <AbsoluteFill
        style={{
          background:
            'radial-gradient(circle at 22% 16%, rgba(255,255,255,0.20) 0%, rgba(255,255,255,0) 48%), radial-gradient(circle at 82% 84%, rgba(255,255,255,0.22) 0%, rgba(255,255,255,0) 52%)',
          pointerEvents: 'none',
        }}
      />

      {/* ==================== 模式 A：标准三段式横屏竖装（含 B-roll / 章节柔焦 / 视窗内动效） ==================== */}
      {!isFullTakeover ? (
        <>
          {/* 1. 顶部主题区（常规显示双行标题；B-roll 阶段自动切换为「左语境标签 + 右圆框博主」） */}
          {activeBroll ? (
            <>
              {activeBroll.leftBadge ? (
                <div
                  style={{
                    position: 'absolute',
                    left: 56,
                    top: geom.brollBadgeTop,
                    backgroundColor: pal.headerBadgeBg,
                    color: pal.headerBadgeText,
                    fontFamily: FONT_SANS,
                    fontSize: 40,
                    fontWeight: 900,
                    padding: '12px 30px',
                    borderRadius: 14,
                    boxShadow: '0 10px 26px rgba(24, 34, 42, 0.16)',
                    letterSpacing: '0.04em',
                  }}
                >
                  {activeBroll.leftBadge}
                </div>
              ) : null}
              <div style={{ position: 'absolute', right: 68, top: geom.brollPipTop }}>
                <CircularSpeakerPip
                  videoSrc={videoSrc}
                  diameter={188}
                  faceFocusY={faceFocusY}
                  zoom={geom.pipZoom}
                />
              </div>
            </>
          ) : (
            <div
              style={{
                position: 'absolute',
                top: `${geom.headerTopPct}%`,
                left: 56,
                right: 56,
                display: 'flex',
                flexDirection: 'column',
                alignItems: 'center',
                textAlign: 'center',
              }}
            >
              {badgeText ? (
                <div
                  style={{
                    backgroundColor: pal.headerBadgeBg,
                    color: pal.headerBadgeText,
                    fontFamily: FONT_SANS,
                    fontSize: 44,
                    fontWeight: 900,
                    padding: '8px 36px',
                    borderRadius: 12,
                    letterSpacing: '0.06em',
                    boxShadow: '0 8px 24px rgba(22, 34, 42, 0.16)',
                  }}
                >
                  {badgeText}
                </div>
              ) : null}
              {titleText ? (
                <div
                  style={{
                    marginTop: 18,
                    fontFamily: FONT_SANS,
                    fontSize: 56,
                    fontWeight: 900,
                    color: pal.headerTitleColor,
                    letterSpacing: '0.05em',
                    lineHeight: 1.2,
                    textShadow: '0 4px 18px rgba(22, 34, 42, 0.28)',
                  }}
                >
                  {titleText}
                </div>
              ) : null}
              {subline ? (
                <div
                  style={{
                    marginTop: 12,
                    fontFamily: FONT_SANS,
                    fontSize: 26,
                    fontWeight: 600,
                    color: pal.headerSubColor,
                    letterSpacing: '0.12em',
                  }}
                >
                  — {subline} —
                </div>
              ) : null}
            </div>
          )}

          {/* 2. 中部自适应比例主视窗（16:9 / 4:3 / 1:1 统一处理，零暴裁且底边严格 <= 1262px） */}
          <div
            style={{
              position: 'absolute',
              top: geom.winTop,
              left: '50%',
              transform: 'translateX(-50%)',
              width: geom.winWidth,
              height: geom.winHeight,
              borderRadius: geom.winRadius,
              border: geom.isInsetCard ? '4px solid rgba(255, 255, 255, 0.78)' : 'none',
              overflow: 'hidden',
              backgroundColor: '#1B2328',
              boxShadow: '0 20px 48px rgba(24, 34, 42, 0.24), 0 -10px 30px rgba(24, 34, 42, 0.12)',
            }}
          >
            {/* 视窗底层画面：B-roll 或主口播 */}
            {activeBroll ? (
              <>
                <MediaSlotFill
                  src={activeBroll.brollSrc}
                  mediaType={activeBroll.brollMediaType}
                  fallbackVideoSrc={videoSrc}
                  startSec={activeBroll.startSec}
                  endSec={activeBroll.endSec}
                  trimStartSec={activeBroll.brollTrimStartSec}
                  blurPx={
                    activeBroll.centerOverlayQuote &&
                    nowSec >= (activeBroll.centerOverlayAtSec ?? activeBroll.startSec + 1.0)
                      ? 7
                      : 0
                  }
                />
                {activeBroll.centerOverlayQuote &&
                nowSec >= (activeBroll.centerOverlayAtSec ?? activeBroll.startSec + 1.0) ? (
                  <AbsoluteFill
                    style={{
                      backgroundColor: 'rgba(20, 28, 34, 0.26)',
                      justifyContent: 'center',
                      alignItems: 'center',
                    }}
                  >
                    <div
                      style={{
                        fontFamily: FONT_SERIF,
                        fontSize: 70,
                        fontWeight: 700,
                        color: '#FFFFFF',
                        letterSpacing: '0.06em',
                        textShadow: '0 6px 24px rgba(14, 22, 28, 0.65)',
                      }}
                    >
                      “{activeBroll.centerOverlayQuote}”
                    </div>
                  </AbsoluteFill>
                ) : null}
              </>
            ) : (
              <CameraMotion motions={cameraMotions}>
                {videoSrc ? (
                  <OffthreadVideo
                    src={staticFile(videoSrc)}
                    muted
                    style={{
                      width: '100%',
                      height: '100%',
                      objectFit: 'cover',
                      objectPosition: `50% ${faceFocusY}%`,
                      filter: activeChapter
                        ? 'blur(14px) brightness(0.9)'
                        : activeBlurQuote
                          ? 'blur(8px) brightness(0.92)'
                          : undefined,
                      transform: activeChapter || activeBlurQuote ? 'scale(1.08)' : undefined,
                    }}
                  />
                ) : null}
              </CameraMotion>
            )}

            {/* 视窗内动效叠加（inframe_kinetic_hook） */}
            {!activeBroll &&
              !activeChapter &&
              activeHooks.map((hk) => {
                const lf = Math.max(0, frame - Math.round(hk.startSec * fps));
                const pop = spring({
                  frame: lf,
                  fps,
                  config: { damping: 16, stiffness: 210, mass: 0.72 },
                });

                if (hk.hookMode === 'viewfinder_rec') {
                  return <CameraViewfinderHud key={hk.id} frame={frame} fps={fps} />;
                }

                if (hk.hookMode === 'flank_keyword') {
                  const showBubble =
                    Boolean(hk.bubbleText) && nowSec >= (hk.bubbleAtSec ?? hk.startSec + 0.8);
                  const bPop = showBubble
                    ? spring({
                        frame: Math.max(
                          0,
                          frame - Math.round((hk.bubbleAtSec ?? hk.startSec + 0.8) * fps)
                        ),
                        fps,
                        config: { damping: 15, stiffness: 220 },
                      })
                    : 0;
                  const flankScale = geom.winWidth / 1080;
                  const flankInset = geom.isInsetCard ? 22 : 72;
                  const charStyle: React.CSSProperties = {
                    fontFamily: FONT_SANS,
                    fontSize: Math.round(196 * flankScale),
                    fontWeight: 900,
                    lineHeight: 1,
                    background:
                      'linear-gradient(180deg, rgba(255,255,255,0.96) 0%, rgba(255,255,255,0.72) 68%, rgba(255,255,255,0.22) 100%)',
                    WebkitBackgroundClip: 'text',
                    WebkitTextFillColor: 'transparent',
                    filter: 'drop-shadow(0 8px 22px rgba(20, 30, 38, 0.36))',
                  };
                  return (
                    <AbsoluteFill key={hk.id} style={{ pointerEvents: 'none' }}>
                      {hk.leftChar ? (
                        <div
                          style={{
                            position: 'absolute',
                            left: flankInset,
                            top: Math.round(geom.winHeight * 0.16),
                            opacity: pop,
                            transform: `translateX(${(1 - pop) * -32}px)`,
                            ...charStyle,
                          }}
                        >
                          {hk.leftChar}
                        </div>
                      ) : null}
                      {hk.rightChar ? (
                        <div
                          style={{
                            position: 'absolute',
                            right: flankInset,
                            top: Math.round(geom.winHeight * 0.16),
                            opacity: pop,
                            transform: `translateX(${(1 - pop) * 32}px)`,
                            ...charStyle,
                          }}
                        >
                          {hk.rightChar}
                        </div>
                      ) : null}
                      {showBubble && hk.bubbleText ? (
                        <div
                          style={{
                            position: 'absolute',
                            right: 78,
                            bottom: 62,
                            backgroundColor: pal.accentPillBg,
                            color: pal.accentPillText,
                            fontFamily: FONT_SANS,
                            fontSize: 34,
                            fontWeight: 900,
                            padding: '14px 28px',
                            borderRadius: '18px 18px 4px 18px',
                            boxShadow: '0 10px 26px rgba(20, 30, 38, 0.28)',
                            opacity: bPop,
                            transform: `scale(${0.86 + 0.14 * bPop})`,
                          }}
                        >
                          {hk.bubbleText}
                        </div>
                      ) : null}
                    </AbsoluteFill>
                  );
                }

                if (hk.hookMode === 'quote_ribbon') {
                  return (
                    <AbsoluteFill key={hk.id} style={{ pointerEvents: 'none' }}>
                      {hk.ribbonLead ? (
                        <div
                          style={{
                            position: 'absolute',
                            left: 68,
                            bottom: 138,
                            fontFamily: FONT_SERIF,
                            fontSize: 82,
                            fontWeight: 700,
                            color: pal.headerBadgeBg,
                            WebkitTextStroke: '2.5px rgba(28, 38, 46, 0.85)',
                            paintOrder: 'stroke fill',
                            textShadow: '0 6px 20px rgba(18, 28, 34, 0.52)',
                            opacity: pop,
                            transform: `translateX(${(1 - pop) * -28}px)`,
                          }}
                        >
                          {hk.ribbonLead}
                        </div>
                      ) : null}
                      {hk.ribbonText ? (
                        <div
                          style={{
                            position: 'absolute',
                            left: '50%',
                            bottom: 44,
                            transform: `translateX(-50%) scale(${0.92 + 0.08 * pop})`,
                            opacity: pop,
                            backgroundColor: pal.accentPillBg,
                            color: pal.accentPillText,
                            fontFamily: FONT_SANS,
                            fontSize: 42,
                            fontWeight: 900,
                            padding: '10px 34px',
                            borderRadius: 12,
                            whiteSpace: 'nowrap',
                            boxShadow: '0 10px 26px rgba(18, 28, 34, 0.34)',
                          }}
                        >
                          “{hk.ribbonText}”
                        </div>
                      ) : null}
                    </AbsoluteFill>
                  );
                }

                if (hk.hookMode === 'floating_tags') {
                  return (
                    <AbsoluteFill key={hk.id} style={{ pointerEvents: 'none' }}>
                      {(hk.floatingTags ?? []).map((tag, idx) => {
                        if (nowSec < tag.appearAtSec) return null;
                        const tf = Math.max(0, frame - Math.round(tag.appearAtSec * fps));
                        const tPop = spring({
                          frame: tf,
                          fps,
                          config: { damping: 15, stiffness: 230 },
                        });
                        return (
                          <div
                            key={`${tag.text}-${idx}`}
                            style={{
                              position: 'absolute',
                              top: `${tag.topPct}%`,
                              ...(tag.side === 'left' ? { left: 48 } : { right: 48 }),
                              backgroundColor: pal.accentPillBg,
                              color: pal.accentPillText,
                              fontFamily: FONT_SANS,
                              fontSize: 32,
                              fontWeight: 800,
                              padding: '12px 26px',
                              borderRadius:
                                tag.side === 'left'
                                  ? '16px 16px 4px 16px'
                                  : '16px 16px 16px 4px',
                              boxShadow: '0 10px 24px rgba(18, 28, 36, 0.28)',
                              opacity: tPop,
                              transform: `scale(${0.8 + 0.2 * tPop})`,
                            }}
                          >
                            {tag.text}
                          </div>
                        );
                      })}
                    </AbsoluteFill>
                  );
                }

                return null;
              })}

            {/* 视窗内章节模糊转场（chapter_blur_banner） */}
            {activeChapter ? (
              <AbsoluteFill
                style={{
                  backgroundColor: 'rgba(26, 36, 44, 0.26)',
                  justifyContent: 'center',
                  alignItems: 'center',
                  padding: '0 64px',
                }}
              >
                {activeChapter.chapterLabel ? (
                  <div
                    style={{
                      position: 'absolute',
                      top: 38,
                      left: 52,
                      fontFamily: FONT_SCRIPT,
                      fontSize: 54,
                      fontWeight: 700,
                      color: 'rgba(255,255,255,0.92)',
                      letterSpacing: '0.04em',
                      textShadow: '0 4px 16px rgba(16, 24, 30, 0.45)',
                    }}
                  >
                    {activeChapter.chapterLabel} /
                  </div>
                ) : null}
                {activeChapter.chapterTitle ? (
                  <div
                    style={{
                      fontFamily: FONT_SERIF,
                      fontSize: 66,
                      fontWeight: 700,
                      color: '#FFFFFF',
                      textAlign: 'center',
                      letterSpacing: '0.05em',
                      WebkitTextStroke: '1.8px rgba(24, 34, 42, 0.68)',
                      paintOrder: 'stroke fill',
                      textShadow: '0 6px 22px rgba(16, 24, 30, 0.56)',
                    }}
                  >
                    {activeChapter.chapterTitle}
                  </div>
                ) : null}
                {activeChapter.chapterSubPill ? (
                  <div
                    style={{
                      marginTop: 22,
                      backgroundColor: 'rgba(30, 42, 50, 0.76)',
                      color: pal.headerBadgeBg,
                      fontFamily: FONT_SANS,
                      fontSize: 34,
                      fontWeight: 700,
                      padding: '10px 30px',
                      borderRadius: 12,
                      letterSpacing: '0.06em',
                    }}
                  >
                    {activeChapter.chapterSubPill}
                  </div>
                ) : null}
                {/* 右下角迷你实时圆框博主 */}
                <div style={{ position: 'absolute', right: 34, bottom: 26 }}>
                  <CircularSpeakerPip
                    videoSrc={videoSrc}
                    diameter={138}
                    faceFocusY={faceFocusY}
                    zoom={geom.pipZoom}
                  />
                </div>
              </AbsoluteFill>
            ) : null}

            {/* 视窗内柔焦金句（inframe_blur_quote） */}
            {activeBlurQuote && !activeChapter ? (
              <AbsoluteFill
                style={{
                  backgroundColor: 'rgba(22, 32, 38, 0.24)',
                  justifyContent: 'center',
                  alignItems: 'center',
                  padding: '0 56px',
                }}
              >
                <div
                  style={{
                    fontFamily: FONT_SERIF,
                    fontSize: 64,
                    fontWeight: 700,
                    color: '#FFFFFF',
                    textAlign: 'center',
                    letterSpacing: '0.05em',
                    WebkitTextStroke: '2px rgba(24, 34, 42, 0.72)',
                    paintOrder: 'stroke fill',
                    textShadow: '0 6px 22px rgba(16, 24, 30, 0.56)',
                  }}
                >
                  “{activeBlurQuote.quoteText}”
                </div>
                {activeBlurQuote.quoteEnglish ? (
                  <div
                    style={{
                      marginTop: 12,
                      fontFamily: FONT_SCRIPT,
                      fontStyle: 'italic',
                      fontSize: 30,
                      color: pal.headerBadgeBg,
                      textShadow: '0 3px 12px rgba(16, 24, 30, 0.65)',
                    }}
                  >
                    {activeBlurQuote.quoteEnglish}
                  </div>
                ) : null}
              </AbsoluteFill>
            ) : null}
          </div>
        </>
      ) : null}

      {/* ==================== 模式 B：全画布内心独白左右交错圆框（thought_bubbles_stage） ==================== */}
      {activeThoughts ? (
        <div
          style={{
            position: 'absolute',
            top: 256,
            left: 72,
            right: 72,
            bottom: 490,
            display: 'flex',
            flexDirection: 'column',
            justifyContent: 'space-around',
          }}
        >
          {(activeThoughts.thoughtRows ?? []).map((row, idx) => {
            if (nowSec < row.appearAtSec) return <div key={idx} style={{ height: 220 }} />;
            const rf = Math.max(0, frame - Math.round(row.appearAtSec * fps));
            const rPop = spring({
              frame: rf,
              fps,
              config: { damping: 16, stiffness: 200, mass: 0.75 },
            });
            const wobble = Math.sin(frame * 0.28 + idx) * 5;
            const isLeft = row.side === 'left';

            return (
              <div
                key={`${row.quote}-${idx}`}
                style={{
                  display: 'flex',
                  flexDirection: isLeft ? 'row' : 'row-reverse',
                  alignItems: 'center',
                  gap: 34,
                  opacity: rPop,
                  transform: `translateX(${(1 - rPop) * (isLeft ? -36 : 36)}px)`,
                }}
              >
                <div style={{ position: 'relative' }}>
                  <div
                    style={{
                      position: 'absolute',
                      top: -46,
                      ...(isLeft ? { left: -12 } : { right: -12 }),
                      zIndex: 3,
                    }}
                  >
                    <ScribbleThoughtCloud accentColor={pal.accentStrong} wobbleDeg={wobble} />
                  </div>
                  <CircularSpeakerPip
                    videoSrc={videoSrc}
                    diameter={206}
                    faceFocusY={faceFocusY}
                    zoom={geom.pipZoom}
                  />
                </div>
                <div
                  style={{
                    flex: 1,
                    textAlign: isLeft ? 'left' : 'right',
                  }}
                >
                  <div
                    style={{
                      fontFamily: FONT_SERIF,
                      fontSize: 50,
                      fontWeight: 700,
                      color: '#FFFFFF',
                      lineHeight: 1.32,
                      letterSpacing: '0.04em',
                      WebkitTextStroke: '1.8px rgba(34, 46, 54, 0.74)',
                      paintOrder: 'stroke fill',
                      textShadow: '0 6px 20px rgba(24, 34, 42, 0.24)',
                    }}
                  >
                    “{row.quote}”
                  </div>
                  {row.englishSub ? (
                    <div
                      style={{
                        marginTop: 10,
                        fontFamily: FONT_SCRIPT,
                        fontStyle: 'italic',
                        fontSize: 24,
                        color: pal.englishCaptionColor,
                      }}
                    >
                      {row.englishSub}
                    </div>
                  ) : null}
                </div>
              </div>
            );
          })}
        </div>
      ) : null}

      {/* ==================== 模式 C：全画布磨砂虚线备忘清单 + 底部圆角 16:9 浮窗（memo_checklist_stage） ==================== */}
      {activeMemo ? (
        <>
          <div
            style={{
              position: 'absolute',
              top: 228,
              left: 72,
              right: 72,
              display: 'flex',
              flexDirection: 'column',
              gap: (activeMemo.memoCards?.length ?? 0) >= 4 ? 22 : 34,
            }}
          >
            {(activeMemo.memoCards ?? []).map((card, idx) => {
              if (nowSec < card.appearAtSec) return null;
              const cf = Math.max(0, frame - Math.round(card.appearAtSec * fps));
              const cPop = spring({
                frame: cf,
                fps,
                config: { damping: 16, stiffness: 210, mass: 0.72 },
              });
              const compact = (activeMemo.memoCards?.length ?? 0) >= 4;
              return (
                <div
                  key={`${card.title}-${idx}`}
                  style={{
                    backgroundColor: pal.cardBg,
                    border: `2.5px dashed ${pal.cardBorder}`,
                    borderRadius: 22,
                    padding: compact ? '20px 30px' : '30px 34px',
                    display: 'flex',
                    alignItems: 'center',
                    gap: 28,
                    boxShadow: '0 12px 30px rgba(24, 36, 44, 0.12)',
                    opacity: cPop,
                    transform: `translateY(${(1 - cPop) * 22}px)`,
                  }}
                >
                  <MemoCardIcon
                    icon={card.icon}
                    accentStrong={pal.accentStrong}
                    pillBg={pal.headerBadgeBg}
                  />
                  <div style={{ flex: 1 }}>
                    <div
                      style={{
                        fontFamily: FONT_SERIF,
                        fontSize: compact ? 44 : 50,
                        fontWeight: 700,
                        color: pal.subtitleColor,
                        letterSpacing: '0.04em',
                        lineHeight: 1.24,
                      }}
                    >
                      “{card.title}”
                    </div>
                    {card.englishSub ? (
                      <div
                        style={{
                          marginTop: 6,
                          fontFamily: FONT_SCRIPT,
                          fontStyle: 'italic',
                          fontSize: 22,
                          color: pal.englishCaptionColor,
                        }}
                      >
                        {card.englishSub}
                      </div>
                    ) : null}
                  </div>
                </div>
              );
            })}
          </div>

          {/* 底部圆角自适应比例实时浮窗（严格位于 bottom: 25% 安全区之上：bottom: 486px） */}
          <div
            style={{
              position: 'absolute',
              bottom: 486,
              left: '50%',
              transform: 'translateX(-50%)',
              width: geom.memoWinWidth,
              height: geom.memoWinHeight,
              borderRadius: 24,
              overflow: 'hidden',
              border: '4px solid rgba(255, 255, 255, 0.78)',
              boxShadow: '0 20px 48px rgba(24, 34, 42, 0.24)',
              backgroundColor: '#1B2328',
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
                }}
              />
            ) : null}
          </div>
        </>
      ) : null}

      {/* ==================== 模式 D：上下双虚线对比视窗 + 居中圆框博主（dual_window_compare） ==================== */}
      {activeDual ? (
        <div
          style={{
            position: 'absolute',
            top: 232,
            left: 0,
            right: 0,
            display: 'flex',
            flexDirection: 'column',
            alignItems: 'center',
            gap: 34,
          }}
        >
          {[
            {
              label: activeDual.topWindowLabel,
              src: activeDual.topWindowSrc,
              mediaType: activeDual.topWindowMediaType,
            },
            {
              label: activeDual.bottomWindowLabel,
              src: activeDual.bottomWindowSrc,
              mediaType: activeDual.bottomWindowMediaType,
            },
          ].map((win, idx) => (
            <div key={idx} style={{ position: 'relative', width: 760, height: 382 }}>
              <div
                style={{
                  width: '100%',
                  height: '100%',
                  borderRadius: 22,
                  overflow: 'hidden',
                  border: '4px dashed rgba(255, 255, 255, 0.85)',
                  boxShadow: '0 16px 38px rgba(24, 34, 42, 0.22)',
                  backgroundColor: '#1E282E',
                }}
              >
                <MediaSlotFill
                  src={win.src}
                  mediaType={win.mediaType}
                  fallbackVideoSrc={videoSrc}
                  startSec={activeDual.startSec}
                  endSec={activeDual.endSec}
                />
              </div>
              {win.label ? (
                <div
                  style={{
                    position: 'absolute',
                    top: -18,
                    left: -16,
                    backgroundColor: pal.accentPillBg,
                    color: pal.accentPillText,
                    fontFamily: FONT_SANS,
                    fontSize: 34,
                    fontWeight: 900,
                    padding: '8px 26px',
                    borderRadius: 12,
                    boxShadow: '0 8px 20px rgba(22, 34, 42, 0.22)',
                  }}
                >
                  {win.label}
                </div>
              ) : null}
            </div>
          ))}

          {/* 居中圆形实时博主 PIP（位于第二视窗之下、底部 bottom:26.2% 字幕之上，零重叠） */}
          <div style={{ marginTop: 2 }}>
            <CircularSpeakerPip
              videoSrc={videoSrc}
              diameter={184}
              faceFocusY={faceFocusY}
              zoom={geom.pipZoom}
            />
          </div>
        </div>
      ) : null}
    </AbsoluteFill>
  );
};

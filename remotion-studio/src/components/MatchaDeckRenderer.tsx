import React from 'react';
import {
  AbsoluteFill,
  Img,
  OffthreadVideo,
  interpolate,
  spring,
  staticFile,
  useCurrentFrame,
  useVideoConfig,
} from 'remotion';
import type { MatchaDeckConfig, MatchaStageItem } from '../types/plan';

interface MatchaDeckRendererProps {
  config?: MatchaDeckConfig;
  stages: MatchaStageItem[];
  videoSrc: string;
  faceFocusY?: number;
}

const FONT_SANS = "'Microsoft YaHei', 'PingFang SC', 'Noto Sans SC', sans-serif";
const INK_DARK = '#123122';
const LIME = '#BDE94E';
const RED_SOFT = '#C24A4A';

/** 伴随全片播放进度从 2 叶生长至 7 叶的森系小嫩芽进度微标 */
const SproutProgressMeter: React.FC<{ progress: number; scale?: number }> = ({ progress, scale = 1 }) => {
  const p = Math.min(1, Math.max(0, progress));
  const stemHeight = 28 + p * 36;
  const leafPairs = p < 0.28 ? 1 : p < 0.62 ? 2 : 3;
  const showCrown = p >= 0.85;

  return (
    <svg
      width={Math.round(58 * scale)}
      height={Math.round(78 * scale)}
      viewBox="0 0 58 78"
      style={{ overflow: 'visible', filter: 'drop-shadow(0 3px 6px rgba(16,40,28,0.16))' }}
    >
      {/* 土壤阴影椭圆 */}
      <ellipse cx="29" cy="72" rx="12" ry="3.2" fill="rgba(18, 49, 34, 0.34)" />
      {/* 茎干 */}
      <line
        x1="29"
        y1="71"
        x2="29"
        y2={71 - stemHeight}
        stroke="#7EC850"
        strokeWidth="3.6"
        strokeLinecap="round"
      />
      {/* 第 1 对嫩叶（始终存在） */}
      <path d="M 29 58 C 18 56, 12 49, 13 43 C 20 43, 26 49, 29 58 Z" fill="#9BE15D" />
      <path d="M 29 58 C 40 56, 46 49, 45 43 C 38 43, 32 49, 29 58 Z" fill="#8CD84E" />
      {/* 第 2 对嫩叶 */}
      {leafPairs >= 2 ? (
        <>
          <path d="M 29 44 C 17 42, 11 35, 13 29 C 20 29, 26 35, 29 44 Z" fill="#A6E668" />
          <path d="M 29 44 C 41 42, 47 35, 45 29 C 38 29, 32 35, 29 44 Z" fill="#97DF58" />
        </>
      ) : null}
      {/* 第 3 对嫩叶 */}
      {leafPairs >= 3 ? (
        <>
          <path d="M 29 31 C 18 29, 13 23, 15 17 C 21 17, 26 23, 29 31 Z" fill="#B5EE72" />
          <path d="M 29 31 C 40 29, 45 23, 43 17 C 37 17, 32 23, 29 31 Z" fill="#A8E865" />
        </>
      ) : null}
      {/* 顶芽（片尾 85%+ 点亮） */}
      {showCrown ? (
        <path d="M 29 18 C 23 11, 25 3, 29 1 C 33 3, 35 11, 29 18 Z" fill="#CEF75E" />
      ) : null}
    </svg>
  );
};

/** 浅抹茶网格纸 / 深森绿网格黑板双主题底板 */
const MatchaGridBackdrop: React.FC<{ theme: 'light_matcha' | 'dark_forest'; opacity: number }> = ({
  theme,
  opacity,
}) => {
  const isDark = theme === 'dark_forest';
  const gridColor = isDark ? 'rgba(189, 233, 78, 0.055)' : 'rgba(18, 49, 34, 0.055)';
  return (
    <AbsoluteFill
      style={{
        opacity,
        background: isDark
          ? 'radial-gradient(circle at 38% 34%, #1A4235 0%, #123127 52%, #0B211A 100%)'
          : 'radial-gradient(circle at 36% 30%, #F1F2E3 0%, #E9ECDB 58%, #DFE6D0 100%)',
        backgroundImage: isDark
          ? `linear-gradient(${gridColor} 1px, transparent 1px), linear-gradient(90deg, ${gridColor} 1px, transparent 1px), radial-gradient(circle at 38% 34%, #1A4235 0%, #123127 52%, #0B211A 100%)`
          : `linear-gradient(${gridColor} 1px, transparent 1px), linear-gradient(90deg, ${gridColor} 1px, transparent 1px), radial-gradient(circle at 36% 30%, #F1F2E3 0%, #E9ECDB 58%, #DFE6D0 100%)`,
        backgroundSize: '36px 36px, 36px 36px, 100% 100%',
      }}
    />
  );
};

/** 圆形人物画中画 + 伴生生长小嫩芽（支持居中/靠右自适应布局、完整包含头部不切头顶） */
const CornerCirclePipWithSprout: React.FC<{
  videoSrc: string;
  faceFocusY: number;
  progress: number;
  showSprout: boolean;
  isPortrait: boolean;
  align: 'center' | 'right';
  diameter: number;
  bottomPct: number;
  zoom: number;
  enter: number;
  opacity: number;
}> = ({ videoSrc, faceFocusY, progress, showSprout, isPortrait, align, diameter, bottomPct, zoom, enter, opacity }) => {
  const isCentered = align === 'center';
  return (
    <div
      style={{
        position: 'absolute',
        ...(isCentered
          ? {
              left: '50%',
              transform: `translateX(-50%) scale(${0.92 + 0.08 * enter})`,
              transformOrigin: 'center bottom',
            }
          : {
              right: isPortrait ? 112 : 48,
              transform: `scale(${0.90 + 0.10 * enter})`,
              transformOrigin: 'bottom right',
            }),
        bottom: `${bottomPct}%`,
        display: 'flex',
        alignItems: 'flex-end',
        justifyContent: 'center',
        opacity,
        pointerEvents: 'none',
      }}
    >
      {/* 居中模式下把小嫩芽以绝对定位贴在圆框左侧，保证圆框视觉严格居中于画布中轴 */}
      {showSprout ? (
        <div
          style={
            isCentered
              ? { position: 'absolute', right: diameter + 22, bottom: 16 }
              : { marginRight: isPortrait ? 20 : 18, marginBottom: 8 }
          }
        >
          <SproutProgressMeter progress={progress} scale={isPortrait ? 1.25 : 1.0} />
        </div>
      ) : null}
      <div
        style={{
          width: diameter,
          height: diameter,
          borderRadius: '50%',
          overflow: 'hidden',
          border: '5px solid rgba(255, 255, 255, 0.95)',
          boxShadow: '0 18px 46px rgba(10, 28, 18, 0.34)',
          backgroundColor: '#12261C',
          flexShrink: 0,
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
    </div>
  );
};

/**
 * 森系抹茶·动态科普画报流（matcha-motion-deck）渲染器
 * 原生自适应 4:3 / 16:9 横屏与 9:16 竖屏（竖屏全面守住小红书左右 96px 安全区与底部 25% 字幕区）。
 */
export const MatchaDeckRenderer: React.FC<MatchaDeckRendererProps> = ({
  config,
  stages,
  videoSrc,
  faceFocusY = 26,
}) => {
  const frame = useCurrentFrame();
  const { fps, width, height, durationInFrames } = useVideoConfig();
  const nowSec = frame / fps;
  const isPortrait = height > width;
  const progress = durationInFrames > 0 ? frame / durationInFrames : 0;
  const showSprout = config?.showSproutProgress ?? true;
  const pipFocusY = config?.faceFocusY ?? faceFocusY;

  const activeIdx = stages.findIndex((s) => nowSec >= s.startSec && nowSec < s.endSec);
  const bottomMask = config?.maskBurnedInSubtitle ? (
    <AbsoluteFill
      style={{
        pointerEvents: 'none',
        background:
          'linear-gradient(180deg, rgba(0,0,0,0) 64.0%, rgba(0,0,0,0.96) 68.0%, #000000 69.8%, #000000 100%)',
      }}
    />
  ) : null;
  if (activeIdx < 0) return bottomMask;
  const active = stages[activeIdx];

  // 判断前后是否紧邻其他画报舞台（非实拍浮贴）：若紧邻，则背景底板与圆框全程保持 opacity=1，杜绝切场闪回原视频！
  const isDeckStage = (s?: MatchaStageItem) => Boolean(s && s.kind !== 'live_sticky_tags');
  const prevStage = activeIdx > 0 ? stages[activeIdx - 1] : undefined;
  const nextStage = activeIdx < stages.length - 1 ? stages[activeIdx + 1] : undefined;
  const seamlessFromPrev =
    isDeckStage(active) && isDeckStage(prevStage) && active.startSec - prevStage!.endSec <= 0.18;
  const seamlessToNext =
    isDeckStage(active) && isDeckStage(nextStage) && nextStage!.startSec - active.endSec <= 0.18;

  const startFrame = Math.round(active.startSec * fps);
  const endFrame = Math.round(active.endSec * fps);
  const localFrame = Math.max(0, frame - startFrame);
  const framesLeft = Math.max(0, endFrame - frame);
  const enter = spring({ frame: localFrame, fps, config: { damping: 17, stiffness: 205 } });
  const exit = interpolate(framesLeft, [0, 5], [0, 1], { extrapolateLeft: 'clamp', extrapolateRight: 'clamp' });
  const opacity = Math.min(enter, exit);
  // 画报底板与圆框不透明度：仅在「实拍 ↔ 画报」边界淡入淡出，相邻画报切换全程 1.0 零透底
  const backdropOpacity = Math.min(seamlessFromPrev ? 1 : enter, seamlessToNext ? 1 : exit);
  const pipEnter = seamlessFromPrev ? 1 : enter;
  const contentOpacity = Math.min(enter, seamlessToNext ? 1 : exit);

  // =========================================================================
  // 1. 实拍浮贴与状态胶囊（live_sticky_tags）— 叠加于全屏真人实拍之上
  //    竖屏采用高冲击力大号双行胸前排布（文字较旧版放大 ~2x），零遮脸且严守 96px 防裁线
  // =========================================================================
  if (active.kind === 'live_sticky_tags') {
    const isDarkSticky = active.stickyTheme === 'dark';
    const sidePills = active.sidePills ?? [];
    const rejectStack = active.rejectStack ?? [];
    const strikeMyth = active.strikeMyth;

    if (isPortrait) {
      const hasBottomRow = Boolean(active.stickyBottomPill) || sidePills.length > 0;
      return (
        <AbsoluteFill style={{ pointerEvents: 'none', fontFamily: FONT_SANS }}>
          {bottomMask}
          {/* 竖屏居中胸前大号主便利贴 + 下方状态胶囊横排 */}
          {active.stickyTitle ? (
            <div
              style={{
                position: 'absolute',
                top: `${active.liveTopPct ?? (hasBottomRow ? 46.5 : 50.5)}%`,
                left: 100,
                right: 100,
                display: 'flex',
                flexDirection: 'column',
                alignItems: 'center',
                gap: active.liveTopPct && active.liveTopPct >= 50 ? 14 : 20,
              }}
            >
              <div
                style={{
                  maxWidth: 860,
                  opacity,
                  transform: `rotate(-1.8deg) translateY(${(1 - enter) * -20}px) scale(${0.92 + 0.08 * enter})`,
                  backgroundColor: isDarkSticky ? '#132B1E' : '#F6F6EC',
                  color: isDarkSticky ? '#F4F7EB' : INK_DARK,
                  padding: active.liveTopPct && active.liveTopPct >= 50 ? '16px 36px 20px' : '22px 42px 26px',
                  borderRadius: 28,
                  border: isDarkSticky
                    ? '2.5px solid rgba(189, 233, 78, 0.36)'
                    : '2.5px solid rgba(18, 49, 34, 0.14)',
                  boxShadow: '0 22px 48px rgba(10, 28, 18, 0.34)',
                  textAlign: 'center',
                }}
              >
                {active.stickyEyebrow ? (
                  <div
                    style={{
                      fontSize: active.liveTopPct && active.liveTopPct >= 50 ? 30 : 34,
                      fontWeight: 800,
                      opacity: 0.78,
                      marginBottom: 6,
                      letterSpacing: '0.06em',
                    }}
                  >
                    {active.stickyEyebrow}
                  </div>
                ) : null}
                <div
                  style={{
                    position: 'relative',
                    display: 'inline-block',
                    fontSize: active.liveTopPct && active.liveTopPct >= 50 ? 64 : 74,
                    fontWeight: 900,
                    lineHeight: 1.15,
                    whiteSpace: 'pre-line',
                    letterSpacing: '0.02em',
                  }}
                >
                  {active.stickyUnderline ? (
                    <span
                      style={{
                        position: 'absolute',
                        left: -8,
                        right: -8,
                        bottom: 4,
                        height: 24,
                        borderRadius: 12,
                        backgroundColor: isDarkSticky ? 'rgba(189, 233, 78, 0.32)' : 'rgba(189, 233, 78, 0.84)',
                        transform: `scaleX(${enter})`,
                        transformOrigin: 'left center',
                        zIndex: 0,
                      }}
                    />
                  ) : null}
                  <span style={{ position: 'relative', zIndex: 1 }}>{active.stickyTitle}</span>
                </div>
              </div>

              {/* 紧贴下方的大号状态胶囊行（每枚 44~46px，手机端极清晰） */}
              {hasBottomRow ? (
                <div
                  style={{
                    display: 'flex',
                    flexWrap: 'wrap',
                    justifyContent: 'center',
                    alignItems: 'center',
                    gap: 18,
                    maxWidth: 860,
                  }}
                >
                  {active.stickyBottomPill ? (
                    <div
                      style={{
                        opacity,
                        transform: `rotate(-1.2deg) scale(${0.86 + 0.14 * enter})`,
                        backgroundColor: LIME,
                        color: INK_DARK,
                        fontSize: 44,
                        fontWeight: 900,
                        padding: '12px 30px',
                        borderRadius: 999,
                        boxShadow: '0 14px 30px rgba(10, 28, 18, 0.32)',
                        whiteSpace: 'nowrap',
                      }}
                    >
                      {active.stickyBottomPill}
                    </div>
                  ) : null}
                  {sidePills.map((pill, idx) => {
                    const showAt = pill.appearAtSec ?? active.startSec + idx * 0.35;
                    if (nowSec < showAt) return null;
                    const pFrame = Math.max(0, frame - Math.round(showAt * fps));
                    const pPop = spring({ frame: pFrame, fps, config: { damping: 15, stiffness: 240 } });
                    const dark = (pill.tone ?? 'dark') === 'dark';
                    const markSymbol =
                      pill.mark === 'check' ? ' ✓' : pill.mark === 'cross' ? ' ✗' : pill.mark === 'up' ? ' ↑' : '';
                    return (
                      <div
                        key={idx}
                        style={{
                          opacity: Math.min(pPop, exit),
                          transform: `rotate(${idx % 2 === 0 ? 1.5 : -1.5}deg) scale(${0.84 + 0.16 * pPop})`,
                          backgroundColor: dark ? '#132B1E' : '#F6F6EC',
                          color: dark ? '#F4F7EB' : INK_DARK,
                          fontSize: 44,
                          fontWeight: 900,
                          padding: '12px 30px',
                          borderRadius: 999,
                          border: dark
                            ? '2px solid rgba(189, 233, 78, 0.34)'
                            : '2px solid rgba(18, 49, 34, 0.14)',
                          boxShadow: '0 14px 30px rgba(10, 28, 18, 0.32)',
                          whiteSpace: 'nowrap',
                        }}
                      >
                        {pill.text}
                        {markSymbol ? (
                          <span style={{ color: pill.mark === 'cross' ? '#F07171' : LIME }}>{markSymbol}</span>
                        ) : null}
                      </div>
                    );
                  })}
                </div>
              ) : null}
            </div>
          ) : null}

          {/* 竖屏红叉否认三连大卡 */}
          {rejectStack.length > 0 ? (
            <div
              style={{
                position: 'absolute',
                top: '46%',
                left: 100,
                right: 100,
                display: 'flex',
                flexDirection: 'column',
                alignItems: 'center',
                gap: 18,
              }}
            >
              {rejectStack.map((item, idx) => {
                const showAt = item.appearAtSec ?? active.startSec + idx * 0.28;
                const crossAt = item.crossAtSec ?? showAt + 0.55;
                if (nowSec < showAt) return null;
                const pPop = spring({
                  frame: Math.max(0, frame - Math.round(showAt * fps)),
                  fps,
                  config: { damping: 16, stiffness: 230 },
                });
                const cPop =
                  nowSec >= crossAt
                    ? spring({
                        frame: Math.max(0, frame - Math.round(crossAt * fps)),
                        fps,
                        config: { damping: 13, stiffness: 280 },
                      })
                    : 0;
                return (
                  <div
                    key={idx}
                    style={{
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'space-between',
                      minWidth: 420,
                      padding: '18px 34px',
                      borderRadius: 24,
                      backgroundColor: 'rgba(246, 246, 236, 0.95)',
                      color: INK_DARK,
                      fontSize: 54,
                      fontWeight: 900,
                      boxShadow: '0 16px 36px rgba(10, 28, 18, 0.24)',
                      opacity: Math.min(pPop, exit),
                      transform: `rotate(${idx === 1 ? 1.5 : -1.8}deg) translateY(${(1 - pPop) * 20}px)`,
                    }}
                  >
                    <span>{item.text}</span>
                    <span
                      style={{
                        color: RED_SOFT,
                        fontWeight: 900,
                        fontSize: 56,
                        opacity: cPop,
                        transform: `scale(${0.4 + 0.6 * cPop})`,
                      }}
                    >
                      ✕
                    </span>
                  </div>
                );
              })}
            </div>
          ) : null}

          {/* 竖屏超大号居中红线斜划除误区胶囊 */}
          {strikeMyth ? (
            <div
              style={{
                position: 'absolute',
                top: '51%',
                left: 100,
                right: 100,
                display: 'flex',
                justifyContent: 'center',
              }}
            >
              <div
                style={{
                  opacity,
                  transform: `rotate(-2.2deg) scale(${0.88 + 0.12 * enter})`,
                  backgroundColor: '#F6F6EC',
                  color: INK_DARK,
                  fontSize: 72,
                  fontWeight: 900,
                  padding: '22px 46px',
                  borderRadius: 999,
                  border: '2.5px solid rgba(18, 49, 34, 0.14)',
                  boxShadow: '0 22px 48px rgba(10, 28, 18, 0.34)',
                  whiteSpace: 'nowrap',
                }}
              >
                <span style={{ position: 'relative', display: 'inline-block' }}>
                  {strikeMyth.text}
                  {nowSec >= (strikeMyth.strikeAtSec ?? active.startSec + 0.6) ? (
                    <>
                      <span style={{ color: RED_SOFT, marginLeft: 14 }}>✕</span>
                      <span
                        style={{
                          position: 'absolute',
                          left: -16,
                          right: -16,
                          top: '50%',
                          height: 9,
                          borderRadius: 6,
                          backgroundColor: RED_SOFT,
                          transform: `translateY(-50%) rotate(-4deg) scaleX(${spring({
                            frame: Math.max(
                              0,
                              frame - Math.round((strikeMyth.strikeAtSec ?? active.startSec + 0.6) * fps)
                            ),
                            fps,
                            config: { damping: 16, stiffness: 250 },
                          })})`,
                          transformOrigin: 'left center',
                        }}
                      />
                    </>
                  ) : null}
                </span>
              </div>
            </div>
          ) : null}
        </AbsoluteFill>
      );
    }

    return (
      <AbsoluteFill style={{ pointerEvents: 'none', fontFamily: FONT_SANS }}>
        {/* 左上/竖屏胸前倾斜便利贴（竖屏置入胸前安全区，绝不碰脸部发际线） */}
        {active.stickyTitle ? (
          <div
            style={{
              position: 'absolute',
              top: isPortrait ? '48.5%' : '7%',
              left: isPortrait ? 104 : '4%',
              maxWidth: isPortrait ? 450 : 410,
              opacity,
              transform: `rotate(-2.0deg) translateY(${(1 - enter) * -18}px) scale(${0.92 + 0.08 * enter})`,
              backgroundColor: isDarkSticky ? '#132B1E' : '#F6F6EC',
              color: isDarkSticky ? '#F4F7EB' : INK_DARK,
              padding: isPortrait ? '18px 24px' : '22px 28px',
              borderRadius: 22,
              border: isDarkSticky
                ? '1.5px solid rgba(189, 233, 78, 0.25)'
                : '1.5px solid rgba(18, 49, 34, 0.10)',
              boxShadow: '0 18px 40px rgba(10, 28, 18, 0.28)',
            }}
          >
            {active.stickyEyebrow ? (
              <div
                style={{
                  fontSize: isPortrait ? 22 : 20,
                  fontWeight: 700,
                  opacity: 0.72,
                  marginBottom: 6,
                  letterSpacing: '0.04em',
                }}
              >
                {active.stickyEyebrow}
              </div>
            ) : null}
            <div
              style={{
                position: 'relative',
                fontSize: isPortrait ? 40 : 44,
                fontWeight: 900,
                lineHeight: 1.2,
                whiteSpace: 'pre-line',
              }}
            >
              {active.stickyUnderline ? (
                <span
                  style={{
                    position: 'absolute',
                    left: -4,
                    right: -4,
                    bottom: 4,
                    height: 16,
                    borderRadius: 8,
                    backgroundColor: isDarkSticky ? 'rgba(189, 233, 78, 0.28)' : 'rgba(189, 233, 78, 0.78)',
                    transform: `scaleX(${enter})`,
                    transformOrigin: 'left center',
                    zIndex: 0,
                  }}
                />
              ) : null}
              <span style={{ position: 'relative', zIndex: 1 }}>{active.stickyTitle}</span>
            </div>
          </div>
        ) : null}

        {/* 左下方辅助深绿小胶囊 */}
        {active.stickyBottomPill ? (
          <div
            style={{
              position: 'absolute',
              top: isPortrait ? '60.2%' : '46%',
              left: isPortrait ? 104 : '7%',
              opacity,
              transform: `rotate(1.6deg) scale(${0.86 + 0.14 * enter})`,
              backgroundColor: '#132B1E',
              color: '#F4F7EB',
              fontSize: isPortrait ? 28 : 28,
              fontWeight: 800,
              padding: '9px 24px',
              borderRadius: 999,
              border: '1.5px solid rgba(189, 233, 78, 0.26)',
              boxShadow: '0 10px 24px rgba(10, 28, 18, 0.28)',
            }}
          >
            {active.stickyBottomPill}
          </div>
        ) : null}

        {/* 右侧逐条弹出状态胶囊（老套路✗ / AI新形式✓ / 新鲜感↑） */}
        {sidePills.length > 0 ? (
          <div
            style={{
              position: 'absolute',
              top: isPortrait ? '49%' : '12%',
              right: isPortrait ? 104 : '6%',
              display: 'flex',
              flexDirection: 'column',
              alignItems: 'flex-end',
              gap: 16,
            }}
          >
            {sidePills.map((pill, idx) => {
              const showAt = pill.appearAtSec ?? active.startSec + idx * 0.35;
              if (nowSec < showAt) return null;
              const pFrame = Math.max(0, frame - Math.round(showAt * fps));
              const pPop = spring({ frame: pFrame, fps, config: { damping: 15, stiffness: 240 } });
              const dark = (pill.tone ?? 'dark') === 'dark';
              const markSymbol =
                pill.mark === 'check' ? ' ✓' : pill.mark === 'cross' ? ' ✗' : pill.mark === 'up' ? ' ↑' : '';
              return (
                <div
                  key={idx}
                  style={{
                    opacity: Math.min(pPop, exit),
                    transform: `rotate(${idx % 2 === 0 ? -2.4 : 2.1}deg) translateX(${(1 - pPop) * 32}px)`,
                    backgroundColor: dark ? '#163526' : '#F6F6EC',
                    color: dark ? '#F4F7EB' : INK_DARK,
                    fontSize: isPortrait ? 30 : 28,
                    fontWeight: 800,
                    padding: '11px 26px',
                    borderRadius: 999,
                    border: dark ? '1.5px solid rgba(189, 233, 78, 0.25)' : '1.5px solid rgba(18,49,34,0.12)',
                    boxShadow: '0 12px 28px rgba(10, 28, 18, 0.24)',
                    whiteSpace: 'nowrap',
                  }}
                >
                  {pill.text}
                  {markSymbol ? (
                    <span style={{ color: pill.mark === 'cross' ? '#E57373' : LIME }}>{markSymbol}</span>
                  ) : null}
                </div>
              );
            })}
          </div>
        ) : null}

        {/* 左侧红叉否认三连纸卡（如 Vlog ✕ / 测评 ✕ / 图文 ✕） */}
        {rejectStack.length > 0 ? (
          <div
            style={{
              position: 'absolute',
              top: isPortrait ? '13%' : '14%',
              left: isPortrait ? 96 : '5%',
              display: 'flex',
              flexDirection: 'column',
              gap: 18,
            }}
          >
            {rejectStack.map((item, idx) => {
              const showAt = item.appearAtSec ?? active.startSec + idx * 0.28;
              const crossAt = item.crossAtSec ?? showAt + 0.55;
              if (nowSec < showAt) return null;
              const pPop = spring({
                frame: Math.max(0, frame - Math.round(showAt * fps)),
                fps,
                config: { damping: 16, stiffness: 230 },
              });
              const cPop =
                nowSec >= crossAt
                  ? spring({
                      frame: Math.max(0, frame - Math.round(crossAt * fps)),
                      fps,
                      config: { damping: 13, stiffness: 280 },
                    })
                  : 0;
              return (
                <div
                  key={idx}
                  style={{
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'space-between',
                    minWidth: isPortrait ? 240 : 220,
                    padding: '14px 24px',
                    borderRadius: 18,
                    backgroundColor: 'rgba(246, 246, 236, 0.92)',
                    color: INK_DARK,
                    fontSize: isPortrait ? 34 : 32,
                    fontWeight: 800,
                    boxShadow: '0 12px 28px rgba(10, 28, 18, 0.16)',
                    opacity: Math.min(pPop, exit),
                    transform: `rotate(${idx === 1 ? 1.8 : -2.1}deg) translateX(${(1 - pPop) * -28}px)`,
                  }}
                >
                  <span>{item.text}</span>
                  <span
                    style={{
                      color: RED_SOFT,
                      fontWeight: 900,
                      fontSize: 34,
                      opacity: cPop,
                      transform: `scale(${0.4 + 0.6 * cPop})`,
                    }}
                  >
                    ✕
                  </span>
                </div>
              );
            })}
          </div>
        ) : null}

        {/* 误区红线斜划除胶囊（如 ~~装完就爆单 ✕~~） */}
        {strikeMyth ? (
          <div
            style={{
              position: 'absolute',
              top: isPortrait ? '53%' : '12%',
              left: isPortrait ? 104 : '5%',
              opacity,
              transform: `rotate(-2.5deg) scale(${0.88 + 0.12 * enter})`,
              backgroundColor: '#F6F6EC',
              color: INK_DARK,
              fontSize: isPortrait ? 36 : 32,
              fontWeight: 900,
              padding: '14px 30px',
              borderRadius: 999,
              boxShadow: '0 12px 28px rgba(10, 28, 18, 0.26)',
            }}
          >
            <span style={{ position: 'relative', display: 'inline-block' }}>
              {strikeMyth.text}
              {nowSec >= (strikeMyth.strikeAtSec ?? active.startSec + 0.6) ? (
                <>
                  <span style={{ color: RED_SOFT, marginLeft: 8 }}>✕</span>
                  <span
                    style={{
                      position: 'absolute',
                      left: -10,
                      right: -10,
                      top: '50%',
                      height: 5,
                      borderRadius: 4,
                      backgroundColor: RED_SOFT,
                      transform: `translateY(-50%) rotate(-4deg) scaleX(${spring({
                        frame: Math.max(
                          0,
                          frame - Math.round((strikeMyth.strikeAtSec ?? active.startSec + 0.6) * fps)
                        ),
                        fps,
                        config: { damping: 16, stiffness: 250 },
                      })})`,
                      transformOrigin: 'left center',
                    }}
                  />
                </>
              ) : null}
            </span>
          </div>
        ) : null}
      </AbsoluteFill>
    );
  }

  // =========================================================================
  // 以下为全画布动态画报舞台（浅抹茶网格纸 / 深森绿网格黑板 + 右下圆框 PIP & 嫩芽）
  // =========================================================================
  const defaultTheme: 'light_matcha' | 'dark_forest' =
    active.kind === 'stat_counter_board' ||
    active.kind === 'quote_stack_dark' ||
    active.kind === 'price_compare_dark'
      ? 'dark_forest'
      : 'light_matcha';
  const theme = active.theme ?? defaultTheme;

  const stagePadX = isPortrait ? 96 : 84;
  const stageTop = isPortrait ? '11.5%' : '10%';
  const stageWidth = isPortrait ? width - 192 : width - 168;

  // 智能评估圆形人物窗口对齐方式、尺寸与纵向位置（避免大面积留白且绝不切头顶）
  const pipAlign: 'center' | 'right' =
    active.pipAlign ?? config?.pipAlign ?? (isPortrait ? 'center' : 'right');
  const pipDiameter =
    active.pipDiameter ?? config?.pipDiameter ?? (isPortrait ? 380 : 210);
  const pipBottomPct =
    active.pipBottomPct ?? (isPortrait ? 32.5 : 15.5);
  const pipZoom =
    active.pipZoom ?? config?.pipZoom ?? (isPortrait ? 1.06 : 1.16);
  const finalPipFocusY = config?.faceFocusY ?? (isPortrait ? 22 : faceFocusY);

  return (
    <AbsoluteFill style={{ fontFamily: FONT_SANS, pointerEvents: 'none' }}>
      <MatchaGridBackdrop theme={theme} opacity={backdropOpacity} />

      {/* 2. 深森绿滚动数字指标卡（stat_counter_board） */}
      {active.kind === 'stat_counter_board' ? (
        <div
          style={{
            position: 'absolute',
            top: stageTop,
            left: stagePadX,
            width: stageWidth,
            opacity,
          }}
        >
          {active.topMetrics && active.topMetrics.length > 0 ? (
            <div
              style={{
                display: 'flex',
                borderRadius: 24,
                overflow: 'hidden',
                backgroundColor: 'rgba(255,255,255,0.12)',
                border: '1.5px solid rgba(255,255,255,0.16)',
                marginBottom: isPortrait ? 38 : 38,
                transform: `rotate(-1.2deg) translateY(${(1 - enter) * -18}px)`,
                maxWidth: isPortrait ? '96%' : '76%',
                marginLeft: isPortrait ? 'auto' : 0,
                marginRight: isPortrait ? 'auto' : 0,
                boxShadow: '0 20px 44px rgba(0,0,0,0.28)',
              }}
            >
              {active.topMetrics.map((m, idx) => (
                <div
                  key={idx}
                  style={{
                    flex: 1,
                    padding: isPortrait ? '22px 20px' : '24px 28px',
                    backgroundColor: m.active ? '#FAFBF5' : 'rgba(220, 228, 222, 0.56)',
                    color: '#111827',
                  }}
                >
                  <div style={{ fontSize: isPortrait ? 38 : 36, fontWeight: 900 }}>{m.value}</div>
                  <div style={{ fontSize: isPortrait ? 20 : 18, opacity: 0.68, marginTop: 4 }}>{m.label}</div>
                </div>
              ))}
            </div>
          ) : null}

          <div
            style={{
              display: 'flex',
              flexDirection: isPortrait ? 'column' : 'row',
              alignItems: isPortrait ? 'flex-start' : 'center',
              justifyContent: 'space-between',
              gap: 32,
              marginTop: 12,
            }}
          >
            <div>
              {active.metricLabel ? (
                <div style={{ fontSize: isPortrait ? 36 : 32, fontWeight: 700, color: 'rgba(240,245,232,0.82)', marginBottom: 8 }}>
                  {active.metricLabel}
                </div>
              ) : null}
              <div style={{ display: 'flex', alignItems: 'baseline', gap: 10 }}>
                <span
                  style={{
                    fontSize: isPortrait ? 156 : 168,
                    fontWeight: 900,
                    lineHeight: 0.95,
                    color: '#F0F1E3',
                    letterSpacing: '-0.02em',
                    fontVariantNumeric: 'tabular-nums',
                  }}
                >
                  {Math.round(
                    interpolate(localFrame, [0, Math.round(fps * 0.9)], [0, active.metricTarget ?? 100], {
                      extrapolateLeft: 'clamp',
                      extrapolateRight: 'clamp',
                    })
                  )}
                </span>
                {active.metricSuffix ? (
                  <span style={{ fontSize: isPortrait ? 92 : 96, fontWeight: 900, color: LIME }}>
                    {active.metricSuffix}
                  </span>
                ) : null}
              </div>
            </div>

            {active.stampLine1 ? (
              <div
                style={{
                  width: isPortrait ? 210 : 196,
                  height: isPortrait ? 210 : 196,
                  borderRadius: '50%',
                  border: `4px solid ${LIME}`,
                  padding: 8,
                  marginRight: isPortrait ? 0 : '18%',
                  transform: `rotate(-8deg) scale(${0.7 + 0.3 * enter})`,
                  boxShadow: '0 0 32px rgba(189, 233, 78, 0.25)',
                }}
              >
                <div
                  style={{
                    width: '100%',
                    height: '100%',
                    borderRadius: '50%',
                    border: `2px solid ${LIME}`,
                    backgroundColor: 'rgba(13, 37, 30, 0.85)',
                    display: 'flex',
                    flexDirection: 'column',
                    alignItems: 'center',
                    justifyContent: 'center',
                    color: LIME,
                    fontWeight: 900,
                    fontSize: 30,
                    lineHeight: 1.25,
                    textAlign: 'center',
                  }}
                >
                  <div>{active.stampLine1}</div>
                  {active.stampLine2 ? <div>{active.stampLine2}</div> : null}
                </div>
              </div>
            ) : null}
          </div>
        </div>
      ) : null}

      {/* 3. 深森绿暗纹词墙 + 倾斜私信/证言叠卡（quote_stack_dark） */}
      {active.kind === 'quote_stack_dark' ? (
        <>
          {active.watermarkWords && active.watermarkWords.length > 0 ? (
            <AbsoluteFill
              style={{
                overflow: 'hidden',
                opacity: 0.07 * opacity,
                transform: 'rotate(-14deg) scale(1.25)',
                display: 'flex',
                flexDirection: 'column',
                justifyContent: 'space-around',
              }}
            >
              {[0, 1, 2, 3].map((row) => (
                <div
                  key={row}
                  style={{
                    whiteSpace: 'nowrap',
                    fontSize: isPortrait ? 92 : 108,
                    fontWeight: 900,
                    color: '#D8F0A8',
                    letterSpacing: '0.18em',
                  }}
                >
                  {Array.from({ length: 4 })
                    .map(() => active.watermarkWords!.join('  ·  '))
                    .join('  ·  ')}
                </div>
              ))}
            </AbsoluteFill>
          ) : null}

          <div
            style={{
              position: 'absolute',
              top: isPortrait ? '14.5%' : '12%',
              left: stagePadX,
              width: isPortrait ? stageWidth : Math.round(stageWidth * 0.72),
              display: 'flex',
              flexDirection: 'column',
              gap: isPortrait ? 48 : 30,
            }}
          >
            {(active.quotes ?? []).map((q, idx) => {
              const showAt = q.appearAtSec ?? active.startSec + idx * 0.65;
              if (nowSec < showAt) return null;
              const qPop = spring({
                frame: Math.max(0, frame - Math.round(showAt * fps)),
                fps,
                config: { damping: 16, stiffness: 220 },
              });
              const tilt = idx % 2 === 0 ? -1.4 : 1.5;
              const parts = q.highlight && q.text.includes(q.highlight) ? q.text.split(q.highlight) : null;
              return (
                <div
                  key={idx}
                  style={{
                    position: 'relative',
                    backgroundColor: 'rgba(38, 42, 40, 0.94)',
                    border: `2.5px solid ${LIME}`,
                    borderRadius: 22,
                    padding: isPortrait ? '34px 32px 28px' : '24px 30px',
                    color: '#F3F5F2',
                    fontSize: isPortrait ? 36 : 32,
                    fontWeight: 700,
                    lineHeight: 1.5,
                    whiteSpace: 'pre-line',
                    boxShadow: '0 20px 44px rgba(0,0,0,0.42)',
                    opacity: Math.min(qPop, seamlessToNext ? 1 : exit),
                    transform: `rotate(${tilt}deg) translateY(${(1 - qPop) * 28}px) scale(${0.92 + 0.08 * qPop})`,
                  }}
                >
                  {q.badge ? (
                    <div
                      style={{
                        position: 'absolute',
                        top: -18,
                        left: 22,
                        backgroundColor: LIME,
                        color: INK_DARK,
                        fontSize: 22,
                        fontWeight: 900,
                        padding: '4px 16px',
                        borderRadius: 10,
                      }}
                    >
                      {q.badge}
                    </div>
                  ) : null}
                  {parts ? (
                    <>
                      {parts[0]}
                      <span
                        style={{
                          backgroundColor: 'rgba(189, 233, 78, 0.72)',
                          color: '#10281C',
                          padding: '2px 8px',
                          borderRadius: 6,
                          fontWeight: 900,
                        }}
                      >
                        {q.highlight}
                      </span>
                      {parts.slice(1).join(q.highlight)}
                    </>
                  ) : (
                    q.text
                  )}
                </div>
              );
            })}
          </div>
        </>
      ) : null}

      {/* 4. 浅抹茶阶梯编号要点卡（step_checklist_light） */}
      {active.kind === 'step_checklist_light' ? (
        <div
          style={{
            position: 'absolute',
            top: isPortrait ? '11.8%' : '15%',
            left: stagePadX,
            width: isPortrait ? stageWidth : Math.round(stageWidth * 0.74),
            opacity: contentOpacity,
          }}
        >
          {active.headline ? (
            <div
              style={{
                fontSize: isPortrait ? 70 : 84,
                fontWeight: 900,
                color: INK_DARK,
                marginBottom: isPortrait ? 26 : 34,
                paddingLeft: isPortrait ? 8 : 0,
                transform: `rotate(-1.4deg) translateY(${(1 - enter) * -18}px)`,
                transformOrigin: 'left center',
                letterSpacing: '0.02em',
              }}
            >
              {active.headline}
            </div>
          ) : null}
          <div style={{ display: 'flex', flexDirection: 'column', gap: isPortrait ? 18 : 24 }}>
            {(active.steps ?? []).map((st, idx) => {
              const showAt = st.appearAtSec ?? active.startSec + idx * 0.55;
              if (nowSec < showAt) return null;
              const sPop = spring({
                frame: Math.max(0, frame - Math.round(showAt * fps)),
                fps,
                config: { damping: 16, stiffness: 220 },
              });
              return (
                <div
                  key={idx}
                  style={{
                    display: 'inline-flex',
                    alignItems: 'center',
                    gap: 18,
                    width: 'fit-content',
                    maxWidth: '100%',
                    padding: isPortrait ? '16px 28px' : '20px 34px',
                    borderRadius: 22,
                    backgroundColor: '#F3F7E9',
                    border: '1.5px solid rgba(18, 49, 34, 0.08)',
                    boxShadow: '0 14px 34px rgba(18, 49, 34, 0.09)',
                    opacity: Math.min(sPop, seamlessToNext ? 1 : exit),
                    transform: `rotate(${idx % 2 === 0 ? -1.2 : 1.1}deg) translateX(${(1 - sPop) * -32}px)`,
                  }}
                >
                  <span
                    style={{
                      backgroundColor: '#D3EAA4',
                      color: INK_DARK,
                      fontSize: isPortrait ? 28 : 26,
                      fontWeight: 900,
                      padding: '6px 14px',
                      borderRadius: 12,
                      flexShrink: 0,
                    }}
                  >
                    {st.num}
                  </span>
                  <span style={{ fontSize: isPortrait ? 38 : 42, fontWeight: 900, color: INK_DARK }}>
                    {st.text}
                  </span>
                </div>
              );
            })}
          </div>
        </div>
      ) : null}

      {/* 5. 深森绿刻度尺价格对比双卡（price_compare_dark） */}
      {active.kind === 'price_compare_dark' ? (
        <div
          style={{
            position: 'absolute',
            top: isPortrait ? '15%' : '23%',
            left: stagePadX,
            width: stageWidth,
            display: 'flex',
            flexDirection: isPortrait ? 'column' : 'row',
            alignItems: isPortrait ? 'stretch' : 'center',
            gap: isPortrait ? 28 : 0,
            opacity,
          }}
        >
          {/* 左卡：刻度尺大价签 */}
          <div
            style={{
              flex: isPortrait ? undefined : 1.15,
              backgroundColor: 'rgba(34, 68, 55, 0.92)',
              border: '1.5px solid rgba(189, 233, 78, 0.24)',
              borderRadius: 28,
              padding: isPortrait ? '30px 32px' : '32px 38px',
              boxShadow: '0 24px 52px rgba(0,0,0,0.36)',
              transform: `rotate(-2deg) scale(${0.92 + 0.08 * enter})`,
            }}
          >
            {active.priceLabel ? (
              <div style={{ fontSize: 24, fontWeight: 700, color: 'rgba(232,245,220,0.72)', marginBottom: 14 }}>
                {active.priceLabel}
              </div>
            ) : null}
            <div style={{ display: 'flex', alignItems: 'baseline', gap: 12 }}>
              {active.pricePrefix ? (
                <span style={{ fontSize: 42, fontWeight: 800, color: '#E8F2E4' }}>{active.pricePrefix}</span>
              ) : null}
              <span style={{ fontSize: isPortrait ? 116 : 128, fontWeight: 900, color: LIME, lineHeight: 0.95 }}>
                {active.priceValue ?? '20'}
              </span>
              {active.priceUnit ? (
                <span style={{ fontSize: 34, fontWeight: 800, color: '#E8F2E4' }}>{active.priceUnit}</span>
              ) : null}
            </div>
            {/* 底部刻度尺装饰线 */}
            <div
              style={{
                marginTop: 26,
                height: 22,
                borderTop: '1.5px solid rgba(255,255,255,0.22)',
                display: 'flex',
                justifyContent: 'space-between',
                alignItems: 'flex-start',
              }}
            >
              {Array.from({ length: 16 }).map((_, i) => (
                <span
                  key={i}
                  style={{
                    width: 1.5,
                    height: i % 4 === 0 ? 16 : 9,
                    backgroundColor: 'rgba(255,255,255,0.24)',
                  }}
                />
              ))}
            </div>
          </div>

          {/* 右卡：倾斜生活化类比卡 */}
          {active.analogyTitle && nowSec >= (active.analogyAtSec ?? active.startSec + 0.8) ? (
            <div
              style={{
                flex: isPortrait ? undefined : 0.85,
                marginLeft: isPortrait ? 0 : -36,
                marginTop: isPortrait ? 0 : -56,
                backgroundColor: 'rgba(42, 82, 66, 0.96)',
                border: '2px solid rgba(189, 233, 78, 0.36)',
                borderRadius: 28,
                padding: isPortrait ? '28px 32px' : '30px 34px',
                boxShadow: '0 24px 52px rgba(0,0,0,0.42)',
                opacity: spring({
                  frame: Math.max(0, frame - Math.round((active.analogyAtSec ?? active.startSec + 0.8) * fps)),
                  fps,
                  config: { damping: 15, stiffness: 220 },
                }),
                transform: 'rotate(2.4deg)',
              }}
            >
              {active.analogyEyebrow ? (
                <div style={{ fontSize: 22, fontWeight: 700, color: LIME, marginBottom: 8 }}>
                  {active.analogyEyebrow}
                </div>
              ) : null}
              <div style={{ fontSize: isPortrait ? 52 : 54, fontWeight: 900, color: '#FFFFFF', lineHeight: 1.15 }}>
                {active.analogyTitle}
              </div>
              {active.analogySub ? (
                <div style={{ fontSize: 28, fontWeight: 700, color: 'rgba(232,245,220,0.86)', marginTop: 12 }}>
                  {active.analogySub}
                </div>
              ) : null}
            </div>
          ) : null}
        </div>
      ) : null}

      {/* 6. 浅抹茶折线成长时间线（growth_timeline_light） */}
      {active.kind === 'growth_timeline_light' ? (
        <div
          style={{
            position: 'absolute',
            top: isPortrait ? '13%' : '12%',
            left: stagePadX,
            width: stageWidth,
            opacity,
          }}
        >
          {/* 左上起点便利贴 */}
          {active.originTitle ? (
            <div
              style={{
                display: 'inline-block',
                backgroundColor: '#F6F6EC',
                borderRadius: 20,
                padding: '18px 28px',
                boxShadow: '0 14px 32px rgba(18,49,34,0.10)',
                transform: 'rotate(-2deg)',
                marginBottom: isPortrait ? 44 : 40,
              }}
            >
              {active.originTop ? (
                <div style={{ fontSize: 22, fontWeight: 700, color: '#64766B', marginBottom: 4 }}>
                  {active.originTop}
                </div>
              ) : null}
              <div style={{ fontSize: 36, fontWeight: 900, color: INK_DARK }}>{active.originTitle}</div>
            </div>
          ) : null}

          {/* 动画上升折线 + 多色胶囊节点 */}
          <div style={{ position: 'relative', height: isPortrait ? 220 : 210, marginTop: 12 }}>
            <svg width="100%" height="100%" viewBox="0 0 800 200" preserveAspectRatio="none">
              <path
                d="M 24 150 L 280 132 L 540 96 L 760 44"
                fill="none"
                stroke="#4F8A3A"
                strokeWidth="6"
                strokeLinecap="round"
                strokeDasharray="820"
                strokeDashoffset={Math.round(820 * (1 - Math.min(1, localFrame / (fps * 1.1))))}
              />
              <circle cx="24" cy="150" r="9" fill="#ECEDDB" stroke="#4F8A3A" strokeWidth="4" />
            </svg>

            <div
              style={{
                position: 'absolute',
                left: 0,
                right: isPortrait ? 0 : '22%',
                top: '48%',
                display: 'flex',
                justifyContent: 'space-around',
                gap: 14,
              }}
            >
              {(active.milestones ?? []).map((ms, idx) => {
                const showAt = ms.appearAtSec ?? active.startSec + 0.5 + idx * 0.45;
                if (nowSec < showAt) return null;
                const mPop = spring({
                  frame: Math.max(0, frame - Math.round(showAt * fps)),
                  fps,
                  config: { damping: 14, stiffness: 240 },
                });
                const bg =
                  ms.color === 'peach' ? '#F3D2B3' : ms.color === 'sky' ? '#C7E2E4' : '#D9F191';
                return (
                  <div
                    key={idx}
                    style={{
                      backgroundColor: bg,
                      color: INK_DARK,
                      fontSize: isPortrait ? 28 : 30,
                      fontWeight: 900,
                      padding: '12px 24px',
                      borderRadius: 999,
                      border: '2px solid rgba(18,49,34,0.16)',
                      boxShadow: '0 10px 24px rgba(18,49,34,0.12)',
                      opacity: mPop,
                      transform: `translateY(${idx * -14 + (1 - mPop) * 20}px) scale(${0.85 + 0.15 * mPop})`,
                      whiteSpace: 'nowrap',
                    }}
                  >
                    {ms.text}
                  </div>
                );
              })}
            </div>
          </div>

          {/* 成果战报卡 */}
          {active.outcomeTitle && nowSec >= (active.outcomeAtSec ?? active.startSec + 1.8) ? (
            <div
              style={{
                marginTop: isPortrait ? 18 : -40,
                marginLeft: isPortrait ? 'auto' : 'auto',
                marginRight: isPortrait ? 'auto' : 0,
                width: isPortrait ? '92%' : 360,
                backgroundColor: '#133429',
                color: '#F5F7EE',
                borderRadius: 24,
                padding: '22px 28px',
                border: `2px solid ${LIME}`,
                boxShadow: '0 20px 44px rgba(16, 40, 28, 0.24)',
                transform: 'rotate(2deg)',
                opacity: spring({
                  frame: Math.max(0, frame - Math.round((active.outcomeAtSec ?? active.startSec + 1.8) * fps)),
                  fps,
                  config: { damping: 15, stiffness: 220 },
                }),
              }}
            >
              <div style={{ fontSize: 36, fontWeight: 900, color: LIME }}>{active.outcomeTitle}</div>
              {active.outcomeSub ? (
                <div style={{ fontSize: 24, fontWeight: 700, opacity: 0.88, marginTop: 6 }}>{active.outcomeSub}</div>
              ) : null}
            </div>
          ) : null}
        </div>
      ) : null}

      {/* 7. 浅抹茶翻页日历（calendar_flip_light） */}
      {active.kind === 'calendar_flip_light' ? (
        <div
          style={{
            position: 'absolute',
            top: isPortrait ? '12%' : '18%',
            left: stagePadX,
            width: isPortrait ? stageWidth : Math.round(stageWidth * 0.78),
            display: 'flex',
            flexDirection: isPortrait ? 'column' : 'row',
            alignItems: 'center',
            gap: isPortrait ? 24 : 48,
            opacity: contentOpacity,
          }}
        >
          {(() => {
            const days = active.calendarDays ?? ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'];
            const idx = Math.min(days.length - 1, Math.floor(localFrame / Math.max(3, Math.round(fps * 0.16))));
            const isLast = idx === days.length - 1;
            return (
              <div
                style={{
                  width: isPortrait ? 280 : 340,
                  height: isPortrait ? 316 : 410,
                  borderRadius: 30,
                  backgroundColor: isLast ? '#E5F2A3' : '#EDD8A6',
                  boxShadow: '0 14px 0 #C5B488, 0 24px 44px rgba(18, 49, 34, 0.18)',
                  transform: 'rotate(-2.5deg)',
                  display: 'flex',
                  flexDirection: 'column',
                  alignItems: 'center',
                  justifyContent: 'center',
                  position: 'relative',
                }}
              >
                <div
                  style={{
                    position: 'absolute',
                    top: 24,
                    left: 32,
                    right: 32,
                    borderTop: '4px dotted rgba(18,49,34,0.38)',
                  }}
                />
                <div style={{ fontSize: isPortrait ? 92 : 102, fontWeight: 900, color: INK_DARK, letterSpacing: '-0.02em' }}>
                  {days[idx]}
                </div>
              </div>
            );
          })()}

          {active.outputBadge && nowSec >= (active.outputAtSec ?? active.startSec + 0.9) ? (
            <div
              style={{
                backgroundColor: '#F6F6EC',
                color: INK_DARK,
                padding: isPortrait ? '18px 36px' : '24px 40px',
                borderRadius: 24,
                fontSize: isPortrait ? 48 : 56,
                fontWeight: 900,
                boxShadow: '0 18px 38px rgba(18, 49, 34, 0.14)',
                transform: 'rotate(2.2deg)',
                opacity: spring({
                  frame: Math.max(0, frame - Math.round((active.outputAtSec ?? active.startSec + 0.9) * fps)),
                  fps,
                  config: { damping: 14, stiffness: 240 },
                }),
              }}
            >
              {active.outputBadge}
            </div>
          ) : null}
        </div>
      ) : null}

      {/* 8. 浅抹茶思维导图/新视角发散图（mindmap_orbit_light） */}
      {active.kind === 'mindmap_orbit_light' ? (
        <div
          style={{
            position: 'absolute',
            top: isPortrait ? '13%' : '12%',
            left: stagePadX,
            width: isPortrait ? stageWidth : Math.round(stageWidth * 0.78),
            height: isPortrait ? 560 : 540,
            borderRadius: 32,
            background: 'linear-gradient(135deg, #E8F2C6 0%, #D5EBBE 100%)',
            boxShadow: '0 22px 48px rgba(18, 49, 34, 0.12)',
            padding: 34,
            opacity,
            transform: `scale(${0.94 + 0.06 * enter})`,
          }}
        >
          {active.mindmapTitle ? (
            <div style={{ fontSize: 44, fontWeight: 900, color: '#546B5C' }}>{active.mindmapTitle}</div>
          ) : null}
          <svg width="100%" height="84%" viewBox="0 0 700 420" style={{ overflow: 'visible' }}>
            {[
              'M 350 210 Q 250 180 160 80',
              'M 350 210 Q 450 180 530 70',
              'M 350 210 Q 220 260 95 330',
              'M 350 210 Q 470 280 610 290',
            ].map((d, i) => (
              <path
                key={i}
                d={d}
                fill="none"
                stroke="#8EA85A"
                strokeWidth="12"
                strokeLinecap="round"
                strokeDasharray="420"
                strokeDashoffset={Math.round(420 * (1 - enter))}
              />
            ))}
            {[
              { x: 160, y: 80 },
              { x: 530, y: 70 },
              { x: 95, y: 330 },
              { x: 610, y: 290 },
            ].map((pt, i) => (
              <g key={i}>
                <circle cx={pt.x} cy={pt.y} r="28" fill="#E8F38F" stroke="#4D6E48" strokeWidth="4" />
                {active.mindmapNodes?.[i] ? (
                  <text
                    x={pt.x}
                    y={pt.y + 56}
                    textAnchor="middle"
                    fill={INK_DARK}
                    fontSize="24"
                    fontWeight="800"
                    fontFamily={FONT_SANS}
                  >
                    {active.mindmapNodes[i]}
                  </text>
                ) : null}
              </g>
            ))}
            {/* 中心视觉眼睛节点 */}
            <circle cx="350" cy="210" r="48" fill="#E8F38F" stroke="#4D6E48" strokeWidth="4" />
            <path d="M 326 210 Q 350 188 374 210 Q 350 232 326 210 Z" fill="none" stroke={INK_DARK} strokeWidth="4" />
            <circle cx="350" cy="210" r="8" fill={INK_DARK} />
          </svg>
        </div>
      ) : null}

      {/* 9. 浅抹茶 2×2 倾斜机会场景矩阵（card_grid_light） */}
      {active.kind === 'card_grid_light' ? (
        <div
          style={{
            position: 'absolute',
            top: isPortrait ? '15%' : '20%',
            left: stagePadX,
            width: isPortrait ? stageWidth : Math.round(stageWidth * 0.72),
            display: 'grid',
            gridTemplateColumns: '1fr 1fr',
            gap: isPortrait ? 24 : 30,
            opacity,
          }}
        >
          {(active.gridCards ?? []).map((card, idx) => {
            const showAt = card.appearAtSec ?? active.startSec + idx * 0.5;
            if (nowSec < showAt) return <div key={idx} style={{ minHeight: 140 }} />;
            const cPop = spring({
              frame: Math.max(0, frame - Math.round(showAt * fps)),
              fps,
              config: { damping: 15, stiffness: 230 },
            });
            return (
              <div
                key={idx}
                style={{
                  minHeight: isPortrait ? 168 : 164,
                  borderRadius: 24,
                  background: 'linear-gradient(135deg, #EFF5DB 0%, #DFEDD2 100%)',
                  border: '1.5px solid rgba(18, 49, 34, 0.08)',
                  boxShadow: '0 14px 32px rgba(18, 49, 34, 0.10)',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  padding: '20px 22px',
                  fontSize: isPortrait ? 36 : 42,
                  lineHeight: 1.32,
                  whiteSpace: 'pre-line',
                  fontWeight: 900,
                  color: INK_DARK,
                  textAlign: 'center',
                  opacity: Math.min(cPop, seamlessToNext ? 1 : exit),
                  transform: `rotate(${idx % 2 === 0 ? -1.8 : 1.7}deg) scale(${0.86 + 0.14 * cPop})`,
                }}
              >
                {card.text}
              </div>
            );
          })}
        </div>
      ) : null}

      {/* 10. 发光抹茶星芒定论横幅（hero_verdict_banner） */}
      {active.kind === 'hero_verdict_banner' ? (
        <div
          style={{
            position: 'absolute',
            top: isPortrait ? '19%' : '26%',
            left: stagePadX,
            width: isPortrait ? stageWidth : Math.round(stageWidth * 0.74),
            padding: isPortrait ? '38px 34px' : '46px 48px',
            borderRadius: 34,
            background: 'linear-gradient(135deg, #E8F5AF 0%, #D5EE8C 100%)',
            boxShadow: '0 22px 60px rgba(164, 212, 72, 0.42), 0 12px 32px rgba(18, 49, 34, 0.12)',
            display: 'flex',
            flexDirection: 'column',
            alignItems: 'center',
            gap: 12,
            opacity: contentOpacity,
            transform: `scale(${0.88 + 0.12 * enter})`,
          }}
        >
          <div style={{ fontSize: 38, color: '#456D32', lineHeight: 1 }}>✦</div>
          <div
            style={{
              fontSize: isPortrait ? 64 : 74,
              fontWeight: 900,
              color: INK_DARK,
              textAlign: 'center',
              letterSpacing: '0.03em',
            }}
          >
            {active.verdictText ?? ''}
          </div>
        </div>
      ) : null}

      {/* 11. 网格舞台媒体/案例展示框（media_showcase_board） */}
      {active.kind === 'media_showcase_board' ? (
        <div
          style={{
            position: 'absolute',
            top: isPortrait ? '13%' : '11%',
            left: stagePadX,
            width: isPortrait ? stageWidth : Math.round(stageWidth * 0.72),
            opacity,
            transform: `scale(${0.94 + 0.06 * enter})`,
          }}
        >
          <div
            style={{
              position: 'relative',
              borderRadius: 28,
              overflow: 'hidden',
              backgroundColor: theme === 'dark_forest' ? '#193C30' : '#FFFFFF',
              border: '3px solid rgba(255,255,255,0.72)',
              boxShadow: '0 24px 54px rgba(10, 28, 18, 0.24)',
              aspectRatio: '16 / 10',
            }}
          >
            {active.mediaSrc ? (
              <Img
                src={staticFile(active.mediaSrc)}
                style={{ width: '100%', height: '100%', objectFit: 'cover' }}
              />
            ) : null}
            {/* 悬浮标签胶囊 */}
            {active.mediaTags && active.mediaTags.length > 0 ? (
              <div
                style={{
                  position: 'absolute',
                  top: 22,
                  left: 22,
                  display: 'flex',
                  flexDirection: 'column',
                  gap: 10,
                }}
              >
                {active.mediaTags.map((t, idx) => {
                  const showAt = t.appearAtSec ?? active.startSec + idx * 0.35;
                  if (nowSec < showAt) return null;
                  const tPop = spring({
                    frame: Math.max(0, frame - Math.round(showAt * fps)),
                    fps,
                    config: { damping: 15, stiffness: 250 },
                  });
                  const bg = t.tone === 'lime' ? LIME : t.tone === 'red' ? '#A4423C' : 'rgba(18, 44, 34, 0.88)';
                  const fg = t.tone === 'lime' ? INK_DARK : '#FFFFFF';
                  return (
                    <div
                      key={idx}
                      style={{
                        backgroundColor: bg,
                        color: fg,
                        fontSize: 26,
                        fontWeight: 900,
                        padding: '8px 20px',
                        borderRadius: 12,
                        boxShadow: '0 8px 20px rgba(0,0,0,0.28)',
                        opacity: tPop,
                        transform: `rotate(-2deg) scale(${0.84 + 0.16 * tPop})`,
                        width: 'fit-content',
                      }}
                    >
                      {t.text}
                    </div>
                  );
                })}
              </div>
            ) : null}
          </div>
        </div>
      ) : null}

      {/* 12. 森系双主题四字拼音跟读卡（phonetic_word_deck — 适配浅抹茶纸/深森绿黑板） */}
      {active.kind === 'phonetic_word_deck' && active.phoneticWord ? (() => {
        const isDark = theme === 'dark_forest';
        const pw = active.phoneticWord!;
        const rounds = pw.rounds ?? [];
        let activeRoundIdx = -1;
        let activeCharIdx = -1;
        rounds.forEach((rd, rIdx) => {
          if (nowSec >= rd.startSec) activeRoundIdx = rIdx;
          if (nowSec >= rd.startSec && nowSec <= rd.endSec) {
            const prog = (nowSec - rd.startSec) / Math.max(0.1, rd.endSec - rd.startSec);
            activeCharIdx = Math.min(pw.chars.length - 1, Math.max(0, Math.floor(prog * pw.chars.length)));
          }
        });
        return (
          <div
            style={{
              position: 'absolute',
              top: isPortrait ? '12.5%' : '12%',
              left: stagePadX,
              width: isPortrait ? stageWidth : Math.round(stageWidth * 0.78),
              opacity: contentOpacity,
              transform: `translateY(${(1 - enter) * -20}px) scale(${0.95 + 0.05 * enter})`,
              backgroundColor: isDark ? 'rgba(20, 50, 39, 0.88)' : 'rgba(248, 250, 239, 0.94)',
              borderRadius: 34,
              padding: isPortrait ? '26px 26px 28px' : '28px 34px 30px',
              border: isDark
                ? '2px solid rgba(189, 233, 78, 0.28)'
                : '2px solid rgba(18, 49, 34, 0.10)',
              boxShadow: isDark
                ? '0 24px 56px rgba(0, 0, 0, 0.36)'
                : '0 22px 52px rgba(18, 49, 34, 0.12)',
            }}
          >
            {/* 顶栏：左侧词序号胶囊 + 右侧多遍跟读进度点 */}
            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 20 }}>
              {active.phoneticBadge ? (
                <div
                  style={{
                    backgroundColor: isDark ? LIME : INK_DARK,
                    color: isDark ? INK_DARK : '#F4F7EB',
                    fontSize: isPortrait ? 28 : 26,
                    fontWeight: 900,
                    padding: '7px 20px',
                    borderRadius: 12,
                    letterSpacing: '0.03em',
                  }}
                >
                  {active.phoneticBadge}
                </div>
              ) : <div />}

              {rounds.length > 0 ? (
                <div
                  style={{
                    display: 'inline-flex',
                    alignItems: 'center',
                    gap: 10,
                    backgroundColor: isDark ? 'rgba(189, 233, 78, 0.14)' : 'rgba(18, 49, 34, 0.08)',
                    border: isDark
                      ? '1.5px solid rgba(189, 233, 78, 0.36)'
                      : '1.5px solid rgba(18, 49, 34, 0.16)',
                    padding: '6px 16px',
                    borderRadius: 999,
                  }}
                >
                  <span style={{ fontSize: 24, fontWeight: 800, color: isDark ? LIME : INK_DARK }}>
                    跟读 {Math.max(1, activeRoundIdx + 1)} / {rounds.length}
                  </span>
                  <div style={{ display: 'flex', gap: 6 }}>
                    {rounds.map((_, rIdx) => (
                      <span
                        key={rIdx}
                        style={{
                          width: 11,
                          height: 11,
                          borderRadius: '50%',
                          backgroundColor:
                            rIdx <= activeRoundIdx
                              ? isDark
                                ? LIME
                                : '#4E8F36'
                              : isDark
                                ? 'rgba(189,233,78,0.24)'
                                : 'rgba(18,49,34,0.20)',
                        }}
                      />
                    ))}
                  </div>
                </div>
              ) : null}
            </div>

            {/* 四字拼音卡片行 */}
            <div
              style={{
                display: 'grid',
                gridTemplateColumns: `repeat(${pw.chars.length}, 1fr)`,
                gap: isPortrait ? 12 : 16,
              }}
            >
              {pw.chars.map((c, idx) => {
                const tilePop = spring({
                  frame: Math.max(0, localFrame - idx * 2),
                  fps,
                  config: { damping: 16, stiffness: 230 },
                });
                const isReading = idx === activeCharIdx;
                const tone = c.tone ?? 'neutral';
                const accent = isDark
                  ? tone === 'primary'
                    ? LIME
                    : tone === 'secondary'
                      ? '#7EE0C3'
                      : '#DCE8DF'
                  : tone === 'primary'
                    ? '#2F7A2E'
                    : tone === 'secondary'
                      ? '#256F7A'
                      : '#42554A';
                const cardBg = isDark
                  ? isReading
                    ? 'rgba(189, 233, 78, 0.20)'
                    : 'rgba(11, 31, 24, 0.72)'
                  : isReading
                    ? '#EAF7B6'
                    : '#FFFFFF';
                const tagBg = isDark
                  ? tone === 'primary'
                    ? 'rgba(189, 233, 78, 0.22)'
                    : tone === 'secondary'
                      ? 'rgba(126, 224, 195, 0.18)'
                      : 'rgba(255, 255, 255, 0.10)'
                  : tone === 'primary'
                    ? 'rgba(189, 233, 78, 0.42)'
                    : tone === 'secondary'
                      ? 'rgba(199, 226, 228, 0.65)'
                      : 'rgba(18, 49, 34, 0.08)';

                return (
                  <div
                    key={idx}
                    style={{
                      display: 'flex',
                      flexDirection: 'column',
                      alignItems: 'center',
                      justifyContent: 'space-between',
                      padding: '16px 8px 14px',
                      borderRadius: 22,
                      backgroundColor: cardBg,
                      border: isReading
                        ? `3px solid ${isDark ? LIME : '#4A8E34'}`
                        : isDark
                          ? '1.5px solid rgba(189, 233, 78, 0.16)'
                          : '1.5px solid rgba(18, 49, 34, 0.10)',
                      boxShadow: isReading
                        ? isDark
                          ? '0 10px 28px rgba(189, 233, 78, 0.26)'
                          : '0 10px 26px rgba(74, 142, 52, 0.20)'
                        : '0 6px 16px rgba(10, 28, 18, 0.08)',
                      transform: `translateY(${(1 - tilePop) * 16}px) scale(${isReading ? 1.045 : 0.96 + 0.04 * tilePop})`,
                      opacity: tilePop,
                    }}
                  >
                    <div
                      style={{
                        fontFamily: "'Segoe UI', 'Microsoft YaHei', Arial, sans-serif",
                        fontSize: isPortrait ? 32 : 34,
                        fontWeight: 800,
                        color: accent,
                        lineHeight: 1.15,
                      }}
                    >
                      {c.pinyin}
                    </div>
                    <div
                      style={{
                        fontFamily: "'FZCuJinLJW', 'STZhongsong', 'Songti SC', serif",
                        fontSize: isPortrait ? 90 : 94,
                        fontWeight: 400,
                        color: isReading ? (isDark ? LIME : INK_DARK) : isDark ? '#F5F7EE' : INK_DARK,
                        lineHeight: 1.1,
                        margin: '6px 0 10px',
                      }}
                    >
                      {c.char}
                    </div>
                    {c.tag ? (
                      <div
                        style={{
                          fontSize: 21,
                          fontWeight: 800,
                          color: isDark ? accent : INK_DARK,
                          backgroundColor: tagBg,
                          padding: '4px 10px',
                          borderRadius: 999,
                          whiteSpace: 'nowrap',
                        }}
                      >
                        {c.tag}
                      </div>
                    ) : (
                      <div style={{ height: 28 }} />
                    )}
                  </div>
                );
              })}
            </div>

            {pw.tip ? (
              <div
                style={{
                  marginTop: 18,
                  padding: '10px 20px',
                  borderRadius: 14,
                  backgroundColor: isDark ? 'rgba(255,255,255,0.08)' : 'rgba(18, 49, 34, 0.07)',
                  textAlign: 'center',
                  fontSize: isPortrait ? 26 : 28,
                  fontWeight: 800,
                  color: isDark ? '#E8F2E4' : INK_DARK,
                  letterSpacing: '0.02em',
                }}
              >
                {pw.tip}
              </div>
            ) : null}
          </div>
        );
      })() : null}

      {/* 圆形人物画中画 + 随播放进度生长的小嫩芽（根据画幅与画面留白智能居中/靠右，且完整包含头部） */}
      <CornerCirclePipWithSprout
        videoSrc={videoSrc}
        faceFocusY={finalPipFocusY}
        progress={progress}
        showSprout={showSprout}
        isPortrait={isPortrait}
        align={pipAlign}
        diameter={pipDiameter}
        bottomPct={pipBottomPct}
        zoom={pipZoom}
        enter={pipEnter}
        opacity={backdropOpacity}
      />
    </AbsoluteFill>
  );
};

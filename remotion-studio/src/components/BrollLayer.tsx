import React from 'react';
import {
  AbsoluteFill,
  Easing,
  Img,
  OffthreadVideo,
  Sequence,
  interpolate,
  spring,
  staticFile,
  useCurrentFrame,
  useVideoConfig,
} from 'remotion';
import type { BrollClipItem } from '../types/plan';

interface BrollLayerProps {
  clips: BrollClipItem[];
  mainVideoSrc: string;
  faceFocusY?: number;
}

const FONT_SANS = "'Microsoft YaHei', 'PingFang SC', 'Noto Sans SC', sans-serif";

const BrollMediaContent: React.FC<{
  clip: BrollClipItem;
  durationFrames: number;
}> = ({ clip, durationFrames }) => {
  const localFrame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const progress = Math.min(1, Math.max(0, localFrame / Math.max(1, durationFrames)));

  const kb = clip.kenBurns ?? (clip.mediaType === 'image' ? 'zoom_in' : 'none');
  let transform = 'none';
  if (kb === 'zoom_in') {
    const s = interpolate(progress, [0, 1], [1.0, 1.1], { easing: Easing.out(Easing.quad) });
    transform = `scale(${s})`;
  } else if (kb === 'zoom_out') {
    const s = interpolate(progress, [0, 1], [1.1, 1.0], { easing: Easing.out(Easing.quad) });
    transform = `scale(${s})`;
  } else if (kb === 'pan_left') {
    const x = interpolate(progress, [0, 1], [2.5, -2.5]);
    transform = `scale(1.08) translateX(${x}%)`;
  } else if (kb === 'pan_right') {
    const x = interpolate(progress, [0, 1], [-2.5, 2.5]);
    transform = `scale(1.08) translateX(${x}%)`;
  }

  const mediaStyle: React.CSSProperties = {
    width: '100%',
    height: '100%',
    objectFit: 'cover',
    transform,
  };

  if (clip.mediaType === 'image') {
    return <Img src={staticFile(clip.src)} style={mediaStyle} />;
  }

  return (
    <OffthreadVideo
      src={staticFile(clip.src)}
      muted
      startFrom={Math.round((clip.trimStartSec ?? 0) * fps)}
      style={mediaStyle}
    />
  );
};

const SingleBrollClip: React.FC<{
  clip: BrollClipItem;
  durationFrames: number;
  startFrame: number;
  mainVideoSrc: string;
  faceFocusY: number;
}> = ({ clip, durationFrames, startFrame, mainVideoSrc, faceFocusY }) => {
  const localFrame = useCurrentFrame();
  const { fps } = useVideoConfig();

  const trans = clip.transition ?? 'fade';
  const fadeFrames = Math.max(1, Math.round(fps * 0.15));
  let opacity = 1;
  let scaleAnim = 1;

  if (trans === 'fade') {
    const fadeIn = interpolate(localFrame, [0, fadeFrames], [0, 1], { extrapolateRight: 'clamp' });
    const fadeOut = interpolate(durationFrames - localFrame, [0, fadeFrames], [0, 1], {
      extrapolateLeft: 'clamp',
      extrapolateRight: 'clamp',
    });
    opacity = Math.min(fadeIn, fadeOut);
  } else if (trans === 'zoom_pop') {
    const pop = spring({ frame: localFrame, fps, config: { damping: 16, stiffness: 220 } });
    const fadeOut = interpolate(durationFrames - localFrame, [0, fadeFrames], [0, 1], {
      extrapolateLeft: 'clamp',
      extrapolateRight: 'clamp',
    });
    opacity = Math.min(pop, fadeOut);
    scaleAnim = 0.92 + 0.08 * pop;
  }

  const renderBadge = (extraStyle?: React.CSSProperties) =>
    clip.captionBadge ? (
      <div
        style={{
          position: 'absolute',
          top: 18,
          right: 18,
          whiteSpace: 'nowrap',
          backgroundColor: 'rgba(18, 20, 26, 0.72)',
          color: '#FFFFFF',
          fontFamily: FONT_SANS,
          fontSize: 28,
          fontWeight: 800,
          padding: '8px 20px',
          borderRadius: 999,
          backdropFilter: 'blur(8px)',
          letterSpacing: '0.06em',
          border: '1.5px solid rgba(255,255,255,0.35)',
          ...extraStyle,
        }}
      >
        {clip.captionBadge}
      </div>
    ) : null;

  // 1. 全屏覆盖模式（适合竖屏 9:16 B-roll，保留口播人声 + 安全区字幕 + 左上常驻书签）
  if (clip.presentation === 'fullscreen') {
    return (
      <AbsoluteFill style={{ opacity, backgroundColor: '#000000' }}>
        <AbsoluteFill style={{ overflow: 'hidden', transform: `scale(${scaleAnim})` }}>
          <BrollMediaContent clip={clip} durationFrames={durationFrames} />
        </AbsoluteFill>
        {/* 底部轻微暗角保证 9:16 安全区字幕高可读性 */}
        <AbsoluteFill
          style={{
            background:
              'linear-gradient(180deg, rgba(0,0,0,0.22) 0%, rgba(0,0,0,0) 18%, rgba(0,0,0,0) 62%, rgba(0,0,0,0.42) 100%)',
          }}
        />
        {renderBadge({ top: '11.5%', right: '8%' })}
      </AbsoluteFill>
    );
  }

  // 2. 横屏/图片无损圆角插窗 + 模糊底 + 右下圆形人物 PIP（严守 9:16 右侧与底部安全区）
  if (clip.presentation === 'top_card_with_pip') {
    return (
      <AbsoluteFill style={{ opacity }}>
        {/* 底层高斯模糊原口播视频（同步时间轴 startFrom={startFrame}） */}
        <AbsoluteFill style={{ overflow: 'hidden' }}>
          {mainVideoSrc ? (
            <OffthreadVideo
              src={staticFile(mainVideoSrc)}
              muted
              startFrom={startFrame}
              style={{
                width: '100%',
                height: '100%',
                objectFit: 'cover',
                filter: 'blur(26px) brightness(0.9)',
                transform: 'scale(1.12)',
              }}
            />
          ) : null}
          <AbsoluteFill style={{ backgroundColor: 'rgba(18, 20, 26, 0.20)' }} />
        </AbsoluteFill>

        {/* 中上部无损 16:9 圆角 B-roll 视窗 */}
        <div
          style={{
            position: 'absolute',
            top: '13.5%',
            left: '7.5%',
            right: '7.5%',
            aspectRatio: clip.orientation === 'portrait' ? '4 / 5' : '16 / 9',
            maxHeight: 620,
            borderRadius: 36,
            overflow: 'hidden',
            border: '4px solid rgba(255, 255, 255, 0.85)',
            boxShadow: '0 24px 64px rgba(0, 0, 0, 0.42)',
            transform: `scale(${scaleAnim})`,
            backgroundColor: '#111116',
          }}
        >
          <BrollMediaContent clip={clip} durationFrames={durationFrames} />
          {renderBadge()}
        </div>

        {/* 右下圆形人物画中画（右侧留白 >= 17% 避开抖音/小红书点赞栏，底边高于 bottom:25% 双行字幕区） */}
        {mainVideoSrc ? (
          <div
            style={{
              position: 'absolute',
              right: '17%',
              top: '48.2%',
              width: 330,
              height: 330,
              borderRadius: '50%',
            }}
          >
            <div
              style={{
                position: 'absolute',
                inset: -10,
                borderRadius: '50%',
                border: '5px dashed rgba(255, 255, 255, 0.90)',
              }}
            />
            <div
              style={{
                width: '100%',
                height: '100%',
                borderRadius: '50%',
                overflow: 'hidden',
                border: '4px solid rgba(255, 255, 255, 0.92)',
                boxShadow: '0 16px 40px rgba(0, 0, 0, 0.36)',
              }}
            >
              <OffthreadVideo
                src={staticFile(mainVideoSrc)}
                muted
                startFrom={startFrame}
                style={{
                  width: '100%',
                  height: '100%',
                  objectFit: 'cover',
                  objectPosition: `50% ${faceFocusY}%`,
                  transform: 'scale(1.52)',
                  transformOrigin: `50% ${faceFocusY}%`,
                }}
              />
            </div>
          </div>
        ) : null}
      </AbsoluteFill>
    );
  }

  // 3. floating_window：不切走实拍人物，在胸下安全区弹出精致圆角无损插窗
  return (
    <AbsoluteFill style={{ pointerEvents: 'none', opacity }}>
      <div
        style={{
          position: 'absolute',
          top: '43%',
          left: '8.5%',
          right: '18.5%',
          aspectRatio: '16 / 9',
          maxHeight: 450,
          borderRadius: 28,
          overflow: 'hidden',
          border: '4px solid rgba(255, 255, 255, 0.9)',
          boxShadow: '0 22px 54px rgba(0, 0, 0, 0.45)',
          transform: `scale(${scaleAnim})`,
          backgroundColor: '#111116',
        }}
      >
        <BrollMediaContent clip={clip} durationFrames={durationFrames} />
        {renderBadge()}
      </div>
    </AbsoluteFill>
  );
};

export const BrollLayer: React.FC<BrollLayerProps> = ({
  clips,
  mainVideoSrc,
  faceFocusY = 19,
}) => {
  const { fps } = useVideoConfig();
  if (!clips || clips.length === 0) return null;

  return (
    <AbsoluteFill style={{ pointerEvents: 'none' }}>
      {clips.map((clip) => {
        const startFrame = Math.max(0, Math.round(clip.startSec * fps));
        const endFrame = Math.max(startFrame + 1, Math.round(clip.endSec * fps));
        const durationFrames = endFrame - startFrame;
        return (
          <Sequence key={clip.id} from={startFrame} durationInFrames={durationFrames}>
            <SingleBrollClip
              clip={clip}
              durationFrames={durationFrames}
              startFrame={startFrame}
              mainVideoSrc={mainVideoSrc}
              faceFocusY={faceFocusY}
            />
          </Sequence>
        );
      })}
    </AbsoluteFill>
  );
};

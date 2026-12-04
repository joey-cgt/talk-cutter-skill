import React from 'react';
import { AbsoluteFill, Audio, OffthreadVideo, Sequence, staticFile, useVideoConfig } from 'remotion';
import { BrollLayer } from '../components/BrollLayer';
import { CalloutOverlay } from '../components/CalloutOverlay';
import { CameraMotion } from '../components/CameraMotion';
import { CreamStageRenderer } from '../components/CreamStageRenderer';
import { EditorialStageRenderer } from '../components/EditorialStageRenderer';
import { SfxTrack } from '../components/SfxTrack';
import { SubtitleTrack } from '../components/SubtitleTrack';
import { TransitionEffect } from '../components/TransitionEffect';
import { VisualCard } from '../components/VisualCard';
import type { TimelinePlan } from '../types/plan';

export const TalkingHeadComposition: React.FC<{ plan: TimelinePlan }> = ({ plan }) => {
  const { fps, durationInFrames } = useVideoConfig();
  const hasVideo = Boolean(plan.video.src && plan.video.src.trim().length > 0);
  const mediaFrames = plan.video.sourceDurationSec
    ? Math.min(durationInFrames, Math.floor(plan.video.sourceDurationSec * fps))
    : durationInFrames;

  return (
    <AbsoluteFill style={{ backgroundColor: '#000000', overflow: 'hidden' }}>
      {/* 0. 唯一全局主音轨（所有画面视频层均 muted，杜绝重音/切换爆音） */}
      {hasVideo ? (
        <Sequence from={0} durationInFrames={mediaFrames}>
          <Audio src={staticFile(plan.video.src)} />
        </Sequence>
      ) : null}

      {/* 0.5. 多轨自动音效层（支持 start/peak 卡点对齐与防截断平滑淡出） */}
      {plan.sfxCues && plan.sfxCues.length > 0 ? <SfxTrack cues={plan.sfxCues} /> : null}

      {/* 1. 主视频与运镜动效层 */}
      <Sequence from={0} durationInFrames={mediaFrames}>
        <CameraMotion motions={plan.cameraMotions ?? []}>
          {hasVideo ? (
            <OffthreadVideo
              src={staticFile(plan.video.src)}
              muted
              style={{ width: '100%', height: '100%', objectFit: 'cover' }}
            />
          ) : (
            <AbsoluteFill
              style={{
                background: 'radial-gradient(circle at 50% 35%, #23283B 0%, #0B0D14 75%)',
                justifyContent: 'center',
                alignItems: 'center',
                color: '#94A3B8',
                fontFamily: plan.style.typography.fontFamily,
                fontSize: 32,
              }}
            >
              <div>TalkCutter Remotion Preview Canvas</div>
            </AbsoluteFill>
          )}
        </CameraMotion>
      </Sequence>

      {/* 1.5. 自适应 B-roll 素材层（位于主口播之上，且严格位于安全区主字幕与左上常驻进度书签之下） */}
      {plan.brollClips && plan.brollClips.length > 0 ? (
        <BrollLayer
          clips={plan.brollClips}
          mainVideoSrc={plan.video.src}
          faceFocusY={plan.video.faceFocusY ?? 19}
        />
      ) : null}

      {/* 2. 奶油知性模板专属舞台层（黑底痛点圆框 / 奶白板书+圆形PIP / 章节模糊 / 拟物UI / 片尾关注卡） */}
      {plan.creamStages && plan.creamStages.length > 0 ? (
        <CreamStageRenderer
          stages={plan.creamStages}
          videoSrc={plan.video.src}
          faceFocusY={plan.video.faceFocusY ?? 18}
        />
      ) : null}

      {/* 2B. 高定杂志动态排版流专属舞台层（常驻荧光黄书签 / 斜体大序号 / 双肩*标签 / 柔雾竖排数字 / 反义词变形） */}
      {plan.editorialStages && plan.editorialStages.length > 0 ? (
        <EditorialStageRenderer
          stages={plan.editorialStages}
          videoSrc={plan.video.src}
          faceFocusY={plan.video.faceFocusY ?? 19}
        />
      ) : null}

      {/* 3. 通用图文排版卡片层 */}
      <VisualCard cards={plan.visualCards ?? []} styleSpec={plan.style} />

      {/* 4. 通用强调花字 / 标题卡 / 进度胶囊层 */}
      <CalloutOverlay callouts={plan.callouts ?? []} styleSpec={plan.style} />

      {/* 5. 主字幕层（支持 bold_stroke 与 serif_glass_bar） */}
      <SubtitleTrack subtitles={plan.subtitles ?? []} styleSpec={plan.style} />

      {/* 6. 转场脉冲 / 闪白 / 擦除叠加层 */}
      <TransitionEffect transitions={plan.transitions ?? []} />
    </AbsoluteFill>
  );
};

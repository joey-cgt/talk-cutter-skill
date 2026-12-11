import React from 'react';
import { AbsoluteFill, Audio, OffthreadVideo, Sequence, staticFile, useCurrentFrame, useVideoConfig } from 'remotion';
import { BrollLayer } from '../components/BrollLayer';
import { CalloutOverlay } from '../components/CalloutOverlay';
import { CameraMotion } from '../components/CameraMotion';
import { CreamStageRenderer } from '../components/CreamStageRenderer';
import {
  DialogueStageRenderer,
  shouldHideMainSubtitleForDialogue,
} from '../components/DialogueStageRenderer';
import { EditorialStageRenderer } from '../components/EditorialStageRenderer';
import { LiveCinemaStageRenderer } from '../components/LiveCinemaStageRenderer';
import { MatchaDeckRenderer } from '../components/MatchaDeckRenderer';
import {
  LandscapeStudioRenderer,
  shouldHideMainSubtitleForLandscape,
} from '../components/LandscapeStudioRenderer';
import {
  PortraitFreezeIntroLayer,
  getPortraitFreezeTiming,
  isInPortraitFreeze,
} from '../components/PortraitFreezeIntroLayer';
import { SfxTrack } from '../components/SfxTrack';
import { SubtitleTrack } from '../components/SubtitleTrack';
import { TransitionEffect } from '../components/TransitionEffect';
import { VisualCard } from '../components/VisualCard';
import type { TimelinePlan } from '../types/plan';
import { useEnsureProjectFonts } from '../utils/fonts';

export const TalkingHeadComposition: React.FC<{ plan: TimelinePlan }> = ({ plan }) => {
  useEnsureProjectFonts();
  const frame = useCurrentFrame();
  const { fps, durationInFrames } = useVideoConfig();
  const nowSec = frame / fps;
  const hasVideo = Boolean(plan.video.src && plan.video.src.trim().length > 0);
  const mediaFrames = plan.video.sourceDurationSec
    ? Math.min(durationInFrames, Math.floor(plan.video.sourceDurationSec * fps))
    : durationInFrames;
  const isLandscapeStudio = Boolean(plan.landscapeConfig);
  const liveCinemaConfig = plan.liveCinemaConfig ?? plan.galaConfig;
  const liveCinemaStages = plan.liveCinemaStages ?? plan.galaStages ?? [];
  const isLiveCinema = Boolean(liveCinemaConfig);
  const globalFreezeConfig = plan.freezeIntro ?? liveCinemaConfig?.freezeIntro;
  const globalFreeze = getPortraitFreezeTiming(globalFreezeConfig, fps);
  const inGlobalFreeze = isInPortraitFreeze(globalFreeze, frame);
  const useFullscreenFreezeOverlay = Boolean(globalFreeze && !isLiveCinema);
  const inCreamOutro = Boolean(
    plan.creamStages?.some((s) => s.kind === 'outro_follow_cta' && nowSec >= s.startSec && nowSec < s.endSec)
  );
  const hideSubtitles =
    inGlobalFreeze ||
    inCreamOutro ||
    shouldHideMainSubtitleForDialogue(plan.dialogueStages, nowSec) ||
    shouldHideMainSubtitleForLandscape(plan.landscapeStages, nowSec);

  return (
    <AbsoluteFill style={{ backgroundColor: '#000000', overflow: 'hidden' }}>
      {/* 0. 唯一全局主音轨（所有画面视频层均 muted，杜绝重音/切换爆音；支持横竖屏定格插帧双段无缝拼接） */}
      {hasVideo ? (
        globalFreeze ? (
          <>
            {globalFreeze.startFrame > 0 ? (
              <Sequence from={0} durationInFrames={globalFreeze.startFrame}>
                <Audio src={staticFile(plan.video.src)} />
              </Sequence>
            ) : null}
            {mediaFrames > globalFreeze.endFrame ? (
              <Sequence from={globalFreeze.endFrame} durationInFrames={mediaFrames - globalFreeze.endFrame}>
                <Audio src={staticFile(plan.video.src)} startFrom={globalFreeze.startFrame} />
              </Sequence>
            ) : null}
          </>
        ) : (
          <Sequence from={0} durationInFrames={mediaFrames}>
            <Audio src={staticFile(plan.video.src)} />
          </Sequence>
        )
      ) : null}

      {/* 0.5. 多轨自动音效层（支持 start/peak 卡点对齐与防截断平滑淡出） */}
      {plan.sfxCues && plan.sfxCues.length > 0 ? <SfxTrack cues={plan.sfxCues} /> : null}

      {/* 1. 主视频与运镜动效层（现场实拍影院宽银幕 / 横屏竖装演播室 / 9:16 竖屏全屏均支持真定格无缝续播） */}
      {isLiveCinema && liveCinemaConfig ? (
        <Sequence from={0} durationInFrames={mediaFrames}>
          <LiveCinemaStageRenderer
            config={liveCinemaConfig}
            stages={liveCinemaStages}
            videoSrc={plan.video.src}
            cameraMotions={plan.cameraMotions ?? []}
            freezeIntro={globalFreezeConfig}
          />
        </Sequence>
      ) : isLandscapeStudio && plan.landscapeConfig ? (
        <Sequence from={0} durationInFrames={mediaFrames}>
          <LandscapeStudioRenderer
            config={plan.landscapeConfig}
            stages={plan.landscapeStages ?? []}
            videoSrc={plan.video.src}
            cameraMotions={plan.cameraMotions ?? []}
            faceFocusY={plan.video.faceFocusY ?? 26}
          />
        </Sequence>
      ) : globalFreeze && hasVideo ? (
        <>
          {globalFreeze.startFrame > 0 ? (
            <Sequence from={0} durationInFrames={globalFreeze.startFrame}>
              <CameraMotion motions={plan.cameraMotions ?? []}>
                <OffthreadVideo
                  src={staticFile(plan.video.src)}
                  muted
                  style={{ width: '100%', height: '100%', objectFit: 'cover' }}
                />
              </CameraMotion>
            </Sequence>
          ) : null}
          {mediaFrames > globalFreeze.endFrame ? (
            <Sequence from={globalFreeze.endFrame} durationInFrames={mediaFrames - globalFreeze.endFrame}>
              <CameraMotion motions={plan.cameraMotions ?? []}>
                <OffthreadVideo
                  src={staticFile(plan.video.src)}
                  startFrom={globalFreeze.startFrame}
                  muted
                  style={{ width: '100%', height: '100%', objectFit: 'cover' }}
                />
              </CameraMotion>
            </Sequence>
          ) : null}
        </>
      ) : (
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
      )}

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

      {/* 2B-2. 森系抹茶动态科普画报流专属舞台层（浅抹茶网格纸/深森绿黑板双主题 + 实拍浮贴 + 滚动数据/证言叠卡/价格类比/折线时间线/翻页日历/2x2矩阵 + 生长嫩芽PIP） */}
      {plan.matchaStages && plan.matchaStages.length > 0 ? (
        <MatchaDeckRenderer
          config={plan.matchaConfig}
          stages={plan.matchaStages}
          videoSrc={plan.video.src}
          faceFocusY={plan.video.faceFocusY ?? 26}
        />
      ) : null}

      {/* 2C. 暖调知性对话流专属舞台层（右上双行主题 / 开场渐变大宋体 / 两侧景深大字 / 打字机章节卡 / 情景对话对比 / 胸前金句 / 概念不等式） */}
      {plan.dialogueStages && plan.dialogueStages.length > 0 ? (
        <DialogueStageRenderer
          stages={plan.dialogueStages}
          videoSrc={plan.video.src}
          faceFocusY={plan.video.faceFocusY ?? 19}
        />
      ) : null}

      {/* 3. 通用图文排版卡片层 */}
      <VisualCard cards={plan.visualCards ?? []} styleSpec={plan.style} />

      {/* 4. 通用强调花字 / 标题卡 / 进度胶囊层 */}
      <CalloutOverlay callouts={plan.callouts ?? []} styleSpec={plan.style} />

      {/* 5. 主字幕层（支持 bold_stroke、serif_glass_bar 与 serif_outline_warm；大字舞台/定格激活时自动互斥隐藏） */}
      <SubtitleTrack subtitles={plan.subtitles ?? []} styleSpec={plan.style} hidden={hideSubtitles} />

      {/* 5.5. 非 live-cinema 模板（含全部 9:16 竖屏模板与莫兰迪横屏模板）的全局真定格人物白描边介绍动画层 */}
      {useFullscreenFreezeOverlay && globalFreeze && inGlobalFreeze ? (
        <PortraitFreezeIntroLayer
          freezeTiming={globalFreeze}
          mode="fullscreen_portrait"
          defaultThemePreset="warm_editorial"
        />
      ) : null}

      {/* 6. 转场脉冲 / 闪白 / 擦除叠加层 */}
      <TransitionEffect transitions={plan.transitions ?? []} />
    </AbsoluteFill>
  );
};

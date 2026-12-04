import React from 'react';
import { Composition, type CalculateMetadataFunction } from 'remotion';
import { TalkingHeadComposition } from './compositions/TalkingHeadComposition';
import type { TimelinePlan } from './types/plan';

const defaultPlan: TimelinePlan = {
  planVersion: '1.0.0',
  templateId: 'example-knowledge-fast',
  video: {
    src: '',
    width: 1080,
    height: 1920,
    fps: 30,
    durationSec: 6,
  },
  style: {
    safeZone: { topPct: 10, bottomPct: 18, leftPct: 6, rightPct: 12 },
    palette: {
      primary: '#FFFFFF',
      accent: '#FFE033',
      emphasis: '#FF4D4F',
      textMain: '#FFFFFF',
      textMuted: '#CBD5E1',
      stroke: '#0B0D14',
      surfaceDark: 'rgba(14, 16, 24, 0.86)',
      surfaceLight: 'rgba(255, 255, 255, 0.94)',
    },
    typography: {
      fontFamily: "'Microsoft YaHei', 'PingFang SC', 'Noto Sans SC', sans-serif",
      displayFontFamily: "'Microsoft YaHei', 'PingFang SC', 'Noto Sans SC', sans-serif",
      subtitleSizePx: 54,
      calloutSizePx: 74,
      cardTitleSizePx: 44,
      strokeWidthPx: 6,
      shadowCss: '0 6px 20px rgba(0, 0, 0, 0.65)',
    },
    subtitlePreset: {
      positionY_Pct: 78,
      maxCharsPerLine: 14,
      animation: 'pop',
      keywordHighlightMode: 'color_scale',
      backgroundPill: false,
    },
  },
  subtitles: [
    {
      id: 1,
      startSec: 0.2,
      endSec: 2.8,
      text: '上传参考视频，自动沉淀包装模板',
      highlightWords: ['参考视频', '包装模板'],
    },
    {
      id: 2,
      startSec: 3.0,
      endSec: 5.6,
      text: '下次只需指定模板，即可复刻同款风格',
      highlightWords: ['指定模板', '同款风格'],
    },
  ],
  callouts: [
    {
      id: 'c1',
      ruleId: 'rule_hook_opening',
      startSec: 0.3,
      endSec: 2.6,
      badge: 'TALK-CUTTER V3',
      text: 'AI口播风格复刻',
      subtext: 'Remotion + Qwen3-ForcedAligner',
      style: 'hook_banner',
      entryAnimation: 'spring_pop',
      placement: 'upper_third',
    },
  ],
  cameraMotions: [
    {
      id: 'cam1',
      startSec: 0.0,
      endSec: 2.8,
      type: 'zoom_in',
      scaleFrom: 1.0,
      scaleTo: 1.08,
    },
  ],
  visualCards: [
    {
      id: 'card1',
      startSec: 3.1,
      endSec: 5.5,
      layoutType: 'bullet_list_card',
      title: '自动化包装闭环',
      bullets: ['拆解五大视觉特征', '沉淀 When & Why 触发规则', 'Remotion 一键复刻渲染'],
      dimBackdrop: true,
    },
  ],
  transitions: [
    {
      id: 'tr1',
      atSec: 2.9,
      type: 'flash_white',
      durationSec: 0.2,
    },
  ],
};

const calculateMetadata: CalculateMetadataFunction<{ plan: TimelinePlan }> = async ({ props }) => {
  const { video } = props.plan;
  const fps = Math.max(1, Math.round(video.fps || 30));
  const durationInFrames = Math.max(1, Math.ceil((video.durationSec || 6) * fps));
  return {
    fps,
    width: video.width || 1080,
    height: video.height || 1920,
    durationInFrames,
  };
};

export const RemotionRoot: React.FC = () => {
  return (
    <Composition
      id="TalkingHeadVideo"
      component={TalkingHeadComposition}
      durationInFrames={180}
      fps={30}
      width={1080}
      height={1920}
      defaultProps={{ plan: defaultPlan }}
      calculateMetadata={calculateMetadata}
    />
  );
};

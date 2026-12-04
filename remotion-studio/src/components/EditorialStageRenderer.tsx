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
import { ArcText } from './CreamStyleComponents';
import {
  BackdropEditorialText,
  ContrastMorphPair,
  EditorialChapterIntro,
  PersistentChapterBookmark,
  ShoulderSparkTags,
  VerticalNumeralColumn,
} from './EditorialKineticComponents';
import type { EditorialStageItem } from '../types/plan';

interface EditorialStageRendererProps {
  stages: EditorialStageItem[];
  videoSrc: string;
  faceFocusY?: number;
}

const FONT_SERIF = "'Songti SC', 'SimSun', 'STSong', 'Noto Serif SC', Georgia, serif";
const FONT_SANS = "'Microsoft YaHei', 'PingFang SC', 'Noto Sans SC', sans-serif";

/**
 * 渲染高定杂志动态排版流（editorial-kinetic-serif）全套可叠加舞台元素。
 * 支持同时激活多个独立轻量层（例如左上常驻荧光黄书签 + 胸前引号/双肩标签/右侧竖排数字）。
 * 全部严格遵循 9:16 抖音/小红书双平台安全区（顶部>=11%, 底部>=25%, 右侧>=18.5%）。
 */
export const EditorialStageRenderer: React.FC<EditorialStageRendererProps> = ({
  stages,
  videoSrc,
  faceFocusY = 19,
}) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const nowSec = frame / fps;

  const activeStages = stages.filter((s) => nowSec >= s.startSec && nowSec < s.endSec);
  if (!activeStages.length) return null;

  return (
    <AbsoluteFill style={{ pointerEvents: 'none' }}>
      {activeStages.map((st) => {
        const localFrame = Math.max(0, frame - Math.round(st.startSec * fps));
        const framesLeft = Math.max(0, Math.round(st.endSec * fps) - frame);
        const exitFade = interpolate(framesLeft, [0, 5], [0, 1], {
          extrapolateLeft: 'clamp',
          extrapolateRight: 'clamp',
        });

        // 1. 开场痛点模糊实景圆框 + 顶弧黑字白描边 + 手绘蓝冷汗水滴 + 下方鹅黄情绪词
        if (st.kind === 'pain_blur_circle') {
          const enter = spring({ frame: localFrame, fps, config: { damping: 16, stiffness: 210 } });
          const sweatBob = Math.sin(localFrame * 0.45) * 6;
          return (
            <AbsoluteFill key={st.id} style={{ opacity: Math.min(enter, exitFade) }}>
              {/* 柔和冷灰蓝模糊背景（模拟会议室/上台焦虑氛围） */}
              <AbsoluteFill style={{ overflow: 'hidden' }}>
                {videoSrc ? (
                  <OffthreadVideo
                    src={staticFile(videoSrc)}
                    muted
                    style={{
                      width: '100%',
                      height: '100%',
                      objectFit: 'cover',
                      filter: 'blur(28px) saturate(0.45) brightness(1.06)',
                      transform: 'scale(1.14)',
                    }}
                  />
                ) : null}
                <AbsoluteFill style={{ backgroundColor: 'rgba(218, 226, 234, 0.36)' }} />
              </AbsoluteFill>

              {/* 居中圆形人物 + 顶弧白描边黑字 + 右上蓝冷汗水滴 + 下方鹅黄情绪词 */}
              <div
                style={{
                  position: 'absolute',
                  top: '27%',
                  left: '50%',
                  transform: `translateX(-50%) scale(${0.86 + 0.14 * enter})`,
                  display: 'flex',
                  flexDirection: 'column',
                  alignItems: 'center',
                }}
              >
                {/* 顶缘弧形痛点症名 */}
                {st.arcTitle ? (
                  <div style={{ position: 'absolute', top: -102, left: '50%', transform: 'translateX(-50%)' }}>
                    <ArcText
                      text={st.arcTitle}
                      radius={295}
                      startAngleDeg={-136}
                      endAngleDeg={-44}
                      fontSize={68}
                      fill="#18181B"
                      stroke="#FFFFFF"
                      strokeWidth={12}
                      width={680}
                      height={300}
                    />
                  </div>
                ) : null}

                {/* 手绘蓝色冷汗水滴 SVG */}
                <svg
                  width="130"
                  height="130"
                  viewBox="0 0 130 130"
                  style={{
                    position: 'absolute',
                    top: -72,
                    right: -28,
                    transform: `translateY(${sweatBob}px)`,
                  }}
                >
                  {[
                    { cx: 28, cy: 36, rot: 22 },
                    { cx: 60, cy: 48, rot: 36 },
                    { cx: 88, cy: 70, rot: 48 },
                    { cx: 108, cy: 98, rot: 60 },
                  ].map((d, idx) => (
                    <path
                      key={idx}
                      d="M 0 -16 C 9 -4, 11 10, 0 15 C -11 10, -9 -4, 0 -16 Z"
                      transform={`translate(${d.cx}, ${d.cy}) rotate(${d.rot})`}
                      fill="rgba(186, 214, 250, 0.92)"
                      stroke="#334155"
                      strokeWidth="2.5"
                    />
                  ))}
                </svg>

                {/* 居中圆形人物窗 */}
                <div
                  style={{
                    width: 540,
                    height: 540,
                    borderRadius: '50%',
                    overflow: 'hidden',
                    boxShadow: '0 22px 54px rgba(15, 23, 42, 0.24)',
                    border: '6px solid rgba(255,255,255,0.86)',
                    backgroundColor: '#18181B',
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

                {/* 下方鹅黄情绪词 + 焦虑竖线 ||| */}
                {st.bottomEmotion ? (
                  <div
                    style={{
                      marginTop: -22,
                      whiteSpace: 'nowrap',
                      textAlign: 'center',
                      fontFamily: FONT_SERIF,
                      fontWeight: 900,
                      fontSize: 52,
                      color: '#FBE870',
                      WebkitTextStroke: '3px #1C1917',
                      paintOrder: 'stroke fill',
                      textShadow: '0 6px 18px rgba(0,0,0,0.48)',
                      letterSpacing: '0.05em',
                    }}
                  >
                    {st.bottomEmotion}
                  </div>
                ) : null}
              </div>
            </AbsoluteFill>
          );
        }

        // 2. 开场核心量化承诺（樱花粉大宋体置于胸下安全区）
        if (st.kind === 'opening_promise') {
          const enter = spring({ frame: localFrame, fps, config: { damping: 15, stiffness: 210 } });
          return (
            <div
              key={st.id}
              style={{
                position: 'absolute',
                top: '55%',
                left: '8%',
                right: '18%',
                display: 'flex',
                justifyContent: 'center',
                opacity: Math.min(enter, exitFade),
                transform: `scale(${0.86 + 0.14 * enter})`,
              }}
            >
              <div
                style={{
                  fontFamily: FONT_SERIF,
                  fontWeight: 900,
                  fontSize: 108,
                  color: '#F5B8C0',
                  WebkitTextStroke: '3.5px #1C1917',
                  paintOrder: 'stroke fill',
                  textShadow: '0 10px 28px rgba(0, 0, 0, 0.55)',
                  letterSpacing: '0.04em',
                }}
              >
                {st.promiseText ?? ''}
              </div>
            </div>
          );
        }

        // 3. 胸前超大斜体衬线序号 + 宋体章节入场
        if (st.kind === 'chapter_intro') {
          return (
            <EditorialChapterIntro
              key={st.id}
              indexNumber={st.indexNumber ?? '1'}
              title={st.chapterTitle ?? ''}
              startSec={st.startSec}
              endSec={st.endSec}
            />
          );
        }

        // 4. 左上角常驻荧光黄笔刷书签
        if (st.kind === 'bookmark') {
          return (
            <PersistentChapterBookmark
              key={st.id}
              label={st.bookmarkLabel ?? ''}
              startSec={st.startSec}
              endSec={st.endSec}
            />
          );
        }

        // 5. 双肩左右倾斜 *标签
        if (st.kind === 'shoulder_tags') {
          return (
            <ShoulderSparkTags
              key={st.id}
              leftTag={st.leftTag ?? ''}
              rightTag={st.rightTag}
              startSec={st.startSec}
              endSec={st.endSec}
            />
          );
        }

        // 6. 日系杂志风樱花粉光晕引号金句「xxx」（胸下安全区，位于主字幕上方）
        if (st.kind === 'pink_quote') {
          const enter = spring({ frame: localFrame, fps, config: { damping: 16, stiffness: 210 } });
          return (
            <div
              key={st.id}
              style={{
                position: 'absolute',
                top: '57%',
                left: '8%',
                right: '18%',
                display: 'flex',
                justifyContent: 'center',
                opacity: Math.min(enter, exitFade),
                transform: `translateY(${(1 - enter) * 20}px) scale(${0.9 + 0.1 * enter})`,
              }}
            >
              <div
                style={{
                  padding: '8px 28px',
                  borderRadius: 999,
                  background:
                    'linear-gradient(90deg, rgba(245,184,192,0) 0%, rgba(245,184,192,0.34) 50%, rgba(245,184,192,0) 100%)',
                }}
              >
                <span
                  style={{
                    fontFamily: FONT_SERIF,
                    fontWeight: 900,
                    fontSize: 66,
                    color: '#FAD4D8',
                    WebkitTextStroke: '3px #2A1E20',
                    paintOrder: 'stroke fill',
                    textShadow: '0 6px 22px rgba(245, 184, 192, 0.65)',
                    letterSpacing: '0.04em',
                  }}
                >
                  「{st.quoteText ?? ''}」
                </span>
              </div>
            </div>
          );
        }

        // 7. 杂志景深半透明大宋体（顶弧或左右竖排）
        if (st.kind === 'backdrop_serif') {
          return (
            <BackdropEditorialText
              key={st.id}
              mode={st.backdropMode ?? 'side_vertical'}
              text={st.backdropText ?? ''}
              rightText={st.backdropRightText}
              startSec={st.startSec}
              endSec={st.endSec}
            />
          );
        }

        // 8. 右侧柔雾幕布 + 竖排斜体衬线大数字 1/2/3/4
        if (st.kind === 'vertical_numerals') {
          return (
            <VerticalNumeralColumn
              key={st.id}
              items={st.numeralItems ?? []}
              startSec={st.startSec}
              endSec={st.endSec}
            />
          );
        }

        // 9. 反义词语义变形排版（如 快 vs 慢）
        if (st.kind === 'contrast_morph') {
          return (
            <ContrastMorphPair
              key={st.id}
              leftWord={st.leftWord ?? ''}
              rightWord={st.rightWord ?? ''}
              rightAppearAtSec={st.rightAppearAtSec ?? st.startSec + 0.8}
              startSec={st.startSec}
              endSec={st.endSec}
            />
          );
        }

        // 10. 实拍互动反问轻收尾（无黑屏片尾）
        if (st.kind === 'interactive_outro') {
          const enter = spring({ frame: localFrame, fps, config: { damping: 14, stiffness: 230 } });
          return (
            <div
              key={st.id}
              style={{
                position: 'absolute',
                top: '56%',
                left: '8%',
                right: '18%',
                display: 'flex',
                flexDirection: 'column',
                alignItems: 'center',
                gap: 8,
                opacity: enter,
                transform: `scale(${0.82 + 0.18 * enter})`,
              }}
            >
              <div
                style={{
                  fontFamily: FONT_SANS,
                  fontWeight: 900,
                  fontSize: 78,
                  color: '#FFFFFF',
                  WebkitTextStroke: '4px #1C1917',
                  paintOrder: 'stroke fill',
                  textShadow: '0 8px 24px rgba(0,0,0,0.55)',
                }}
              >
                {st.outroMain ?? '从容稳住'}
              </div>
              {st.outroSub ? (
                <div
                  style={{
                    fontFamily: FONT_SANS,
                    fontWeight: 800,
                    fontSize: 42,
                    color: '#F8E378',
                    WebkitTextStroke: '2.5px #1C1917',
                    paintOrder: 'stroke fill',
                  }}
                >
                  {st.outroSub}
                </div>
              ) : null}
            </div>
          );
        }

        return null;
      })}
    </AbsoluteFill>
  );
};

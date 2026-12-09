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
import { ArcText, ChapterBlurCard, DiegeticUiOverlay } from './CreamStyleComponents';
import type { CreamStageItem } from '../types/plan';

interface CreamStageRendererProps {
  stages: CreamStageItem[];
  videoSrc: string;
  faceFocusY?: number;
}

const FONT_DISPLAY = "'Microsoft YaHei', 'PingFang SC', 'Noto Sans SC', sans-serif";

/** 渲染圆形居中人脸的视频窗（复用 muted OffthreadVideo，确保零回声） */
const CircularVideoPip: React.FC<{
  videoSrc: string;
  diameter: number;
  faceFocusY: number;
  zoom?: number;
  dashedRing?: boolean;
}> = ({ videoSrc, diameter, faceFocusY, zoom = 1.48, dashedRing = false }) => {
  return (
    <div
      style={{
        position: 'relative',
        width: diameter,
        height: diameter,
        borderRadius: '50%',
      }}
    >
      {dashedRing ? (
        <div
          style={{
            position: 'absolute',
            inset: -12,
            borderRadius: '50%',
            border: '6px dashed rgba(255, 255, 255, 0.92)',
            boxShadow: '0 8px 26px rgba(0,0,0,0.18)',
          }}
        />
      ) : null}
      <div
        style={{
          width: '100%',
          height: '100%',
          borderRadius: '50%',
          overflow: 'hidden',
          boxShadow: '0 16px 42px rgba(0, 0, 0, 0.34)',
          border: dashedRing ? '4px solid rgba(255,255,255,0.85)' : 'none',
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
              transform: `scale(${zoom})`,
              transformOrigin: `50% ${faceFocusY}%`,
            }}
          />
        ) : null}
      </div>
    </div>
  );
};

export const CreamStageRenderer: React.FC<CreamStageRendererProps> = ({
  stages,
  videoSrc,
  faceFocusY = 18,
}) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const nowSec = frame / fps;

  const active = stages.find((s) => nowSec >= s.startSec && nowSec < s.endSec);
  if (!active) {
    return null;
  }

  const startFrame = Math.round(active.startSec * fps);
  const endFrame = Math.round(active.endSec * fps);
  const localFrame = Math.max(0, frame - startFrame);
  const durationFrames = Math.max(1, endFrame - startFrame);
  const framesLeft = Math.max(0, endFrame - frame);

  // 1. 纯黑底圆形人物痛点聚焦 + 弧形奶黄警示字 + 双圆 Emoji 痛点卡
  if (active.kind === 'pain_circle_dark') {
    const circleEnter = spring({
      frame: localFrame,
      fps,
      config: { damping: 16, stiffness: 200, mass: 0.7 },
    });
    const cards = active.painCards ?? [];
    return (
      <AbsoluteFill style={{ backgroundColor: '#000000' }}>
        {/* 居中大圆人物 + 顶缘左右弧形警示字（严守 9:16 顶部>=11% 与底部 bottom:25% 字幕安全区） */}
        <div
          style={{
            position: 'absolute',
            top: '20.5%',
            left: '50%',
            transform: `translateX(-50%) scale(${0.88 + 0.12 * circleEnter})`,
            opacity: circleEnter,
            display: 'flex',
            flexDirection: 'column',
            alignItems: 'center',
          }}
        >
          {/* 顶部左右双弧形奶黄大字 */}
          <div style={{ position: 'absolute', top: -124, left: '50%', transform: 'translateX(-50%)', pointerEvents: 'none' }}>
            {cards[0] && nowSec >= cards[0].appearAtSec ? (
              <div style={{ position: 'absolute', left: -310, top: 0 }}>
                <ArcText
                  text={cards[0].arcText}
                  radius={282}
                  startAngleDeg={-152}
                  endAngleDeg={-96}
                  fontSize={44}
                  fill="#F6F4C8"
                  stroke="#111111"
                  strokeWidth={3}
                  width={620}
                  height={300}
                />
              </div>
            ) : null}
            {cards[1] && nowSec >= cards[1].appearAtSec ? (
              <div style={{ position: 'absolute', left: -310, top: 0 }}>
                <ArcText
                  text={cards[1].arcText}
                  radius={282}
                  startAngleDeg={-84}
                  endAngleDeg={-28}
                  fontSize={44}
                  fill="#F6F4C8"
                  stroke="#111111"
                  strokeWidth={3}
                  width={620}
                  height={300}
                />
              </div>
            ) : null}
          </div>

          <CircularVideoPip videoSrc={videoSrc} diameter={520} faceFocusY={faceFocusY} zoom={1.45} />
        </div>

        {/* 下方双圆白底 Emoji 痛点卡（底边 Y<=1252px，与 bottom:25% 字幕零重叠） */}
        <div
          style={{
            position: 'absolute',
            top: '53.5%',
            left: 0,
            right: 0,
            display: 'flex',
            justifyContent: 'center',
            gap: 56,
          }}
        >
          {cards.map((card, idx) => {
            if (nowSec < card.appearAtSec) return <div key={idx} style={{ width: 224, height: 224 }} />;
            const cFrame = Math.max(0, frame - Math.round(card.appearAtSec * fps));
            const pop = spring({ frame: cFrame, fps, config: { damping: 14, stiffness: 250 } });
            return (
              <div
                key={idx}
                style={{
                  width: 224,
                  height: 224,
                  borderRadius: '50%',
                  backgroundColor: '#FFFFFF',
                  display: 'flex',
                  flexDirection: 'column',
                  alignItems: 'center',
                  justifyContent: 'center',
                  gap: 8,
                  transform: `scale(${0.55 + 0.45 * pop})`,
                  opacity: pop,
                  boxShadow: '0 14px 34px rgba(255,255,255,0.14)',
                }}
              >
                <div style={{ fontSize: 88, lineHeight: 1 }}>{card.emoji}</div>
                <div
                  style={{
                    fontFamily: FONT_DISPLAY,
                    fontSize: 28,
                    fontWeight: 900,
                    color: '#111111',
                    letterSpacing: '0.02em',
                  }}
                >
                  {card.label}
                </div>
              </div>
            );
          })}
        </div>
      </AbsoluteFill>
    );
  }

  // 2. 干货总纲杂志大字 + 底部并排奶油双胶囊（安全避让顶部人脸区）
  if (active.kind === 'hero_title_bar') {
    const enter = spring({ frame: localFrame, fps, config: { damping: 16, stiffness: 190 } });
    const exit = interpolate(framesLeft, [0, 6], [0, 1], { extrapolateLeft: 'clamp', extrapolateRight: 'clamp' });
    const pills = active.heroSubPills ?? [];
    return (
      <AbsoluteFill style={{ pointerEvents: 'none' }}>
        {/* 柔和上下暗角提升电影质感 */}
        <AbsoluteFill
          style={{
            background:
              'linear-gradient(180deg, rgba(12,12,16,0.34) 0%, rgba(12,12,16,0) 20%, rgba(12,12,16,0) 56%, rgba(12,12,16,0.42) 100%)',
            opacity: Math.min(enter, exit),
          }}
        />
        {active.heroTitle ? (
          <div
            style={{
              position: 'absolute',
              top: '48.5%',
              left: 0,
              right: 0,
              display: 'flex',
              justifyContent: 'center',
              opacity: Math.min(enter, exit),
              transform: `translateY(${(1 - enter) * 24}px) scale(${0.92 + 0.08 * enter})`,
            }}
          >
            <div
              style={{
                padding: '16px 38px',
                borderRadius: 24,
                backgroundColor: 'rgba(20, 18, 18, 0.50)',
                backdropFilter: 'blur(10px)',
                WebkitBackdropFilter: 'blur(10px)',
                border: '2px solid rgba(255, 255, 255, 0.25)',
                boxShadow: '0 18px 44px rgba(0, 0, 0, 0.35)',
              }}
            >
              <div
                style={{
                  fontFamily: FONT_DISPLAY,
                  fontSize: 84,
                  fontWeight: 900,
                  letterSpacing: '0.06em',
                  background: 'linear-gradient(180deg, #FFFFFF 45%, #D6D3D1 100%)',
                  WebkitBackgroundClip: 'text',
                  WebkitTextFillColor: 'transparent',
                  filter: 'drop-shadow(0 6px 14px rgba(0,0,0,0.45))',
                }}
              >
                {active.heroTitle}
              </div>
            </div>
          </div>
        ) : null}

        {pills.length > 0 ? (
          <div
            style={{
              position: 'absolute',
              top: '59.2%',
              left: 0,
              right: 0,
              display: 'flex',
              justifyContent: 'center',
              gap: 28,
            }}
          >
            {pills.map((pill, idx) => {
              if (nowSec < pill.appearAtSec) return null;
              const pFrame = Math.max(0, frame - Math.round(pill.appearAtSec * fps));
              const pPop = spring({ frame: pFrame, fps, config: { damping: 16, stiffness: 240 } });
              return (
                <div
                  key={idx}
                  style={{
                    transform: `scale(${0.78 + 0.22 * pPop})`,
                    opacity: Math.min(pPop, exit),
                    backgroundColor: 'rgba(255, 252, 248, 0.88)',
                    color: '#1E1E1E',
                    fontFamily: FONT_DISPLAY,
                    fontSize: 40,
                    fontWeight: 900,
                    padding: '12px 32px',
                    borderRadius: 18,
                    boxShadow: '0 10px 28px rgba(0, 0, 0, 0.28)',
                    border: '2px solid rgba(235, 186, 192, 0.9)',
                  }}
                >
                  {pill.text}
                </div>
              );
            })}
          </div>
        ) : null}
      </AbsoluteFill>
    );
  }

  // 3. 章节全屏高斯模糊过场条
  if (active.kind === 'chapter_blur') {
    return (
      <ChapterBlurCard
        title={active.chapterTitle ?? ''}
        localFrame={localFrame}
        durationFrames={durationFrames}
      />
    );
  }

  // 4. 高斯模糊背景 + 超大圆角奶白干货板书 + 右下角虚线环圆形人物 PIP
  if (active.kind === 'cream_board_pip') {
    const enter = spring({ frame: localFrame, fps, config: { damping: 18, stiffness: 185 } });
    const exit = interpolate(framesLeft, [0, 6], [0, 1], { extrapolateLeft: 'clamp', extrapolateRight: 'clamp' });
    const opacity = Math.min(enter, exit);
    const bullets = active.bullets ?? [];
    const phoneticWord = active.phoneticWord;
    const recapGrid = active.recapGrid ?? [];

    // 若为拼音跟读卡且配置了多遍跟读时间段，计算当前轮次（1..N）与当前正在领读的字索引（0..len-1）
    let activeRoundIdx = -1;
    let activeCharIdx = -1;
    const rounds = phoneticWord?.rounds ?? [];
    if (phoneticWord && rounds.length > 0) {
      rounds.forEach((rd, rIdx) => {
        if (nowSec >= rd.startSec) {
          activeRoundIdx = rIdx;
        }
        if (nowSec >= rd.startSec && nowSec <= rd.endSec) {
          const progress = (nowSec - rd.startSec) / Math.max(0.1, rd.endSec - rd.startSec);
          activeCharIdx = Math.min(
            phoneticWord.chars.length - 1,
            Math.max(0, Math.floor(progress * phoneticWord.chars.length))
          );
        }
      });
    }

    const pipDiameter = active.pipDiameter ?? (recapGrid.length > 0 ? 286 : phoneticWord ? 344 : 332);
    const pipTopPct = active.pipTopPct ?? (recapGrid.length > 0 ? 53.5 : phoneticWord ? 48.0 : 49.5);

    return (
      <AbsoluteFill>
        {/* 重度高斯模糊底层原视频 */}
        <AbsoluteFill style={{ overflow: 'hidden' }}>
          {videoSrc ? (
            <OffthreadVideo
              src={staticFile(videoSrc)}
              muted
              style={{
                width: '100%',
                height: '100%',
                objectFit: 'cover',
                filter: 'blur(26px) brightness(0.95)',
                transform: 'scale(1.12)',
              }}
            />
          ) : null}
          <AbsoluteFill style={{ backgroundColor: 'rgba(245, 240, 234, 0.16)' }} />
        </AbsoluteFill>

        {/* 上方超大圆角奶白半透明干货白板（严格遵守顶部 >=11% 与小红书左右 96px 防裁线） */}
        <div
          style={{
            position: 'absolute',
            top: '11.2%',
            left: 96,
            right: 96,
            opacity,
            transform: `translateY(${(1 - enter) * -24}px) scale(${0.95 + 0.05 * enter})`,
            backgroundColor: 'rgba(255, 252, 247, 0.90)',
            borderRadius: 44,
            padding: recapGrid.length > 0 ? '24px 30px 26px' : '26px 32px 30px',
            boxShadow: '0 24px 64px rgba(38, 32, 28, 0.18)',
            border: '2px solid rgba(255, 255, 255, 0.85)',
            fontFamily: FONT_DISPLAY,
          }}
        >
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: recapGrid.length > 0 ? 14 : 18 }}>
            {active.headerBadge ? (
              <div
                style={{
                  backgroundColor: 'rgba(56, 52, 49, 0.88)',
                  color: '#FFFDF9',
                  fontSize: 30,
                  fontWeight: 800,
                  padding: '8px 22px',
                  borderRadius: 14,
                  letterSpacing: '0.04em',
                }}
              >
                {active.headerBadge}
              </div>
            ) : <div />}

            {phoneticWord && rounds.length > 0 ? (
              <div
                style={{
                  display: 'inline-flex',
                  alignItems: 'center',
                  gap: 10,
                  backgroundColor: 'rgba(200, 62, 82, 0.12)',
                  border: '1.5px solid rgba(200, 62, 82, 0.35)',
                  padding: '7px 18px',
                  borderRadius: 999,
                }}
              >
                <span style={{ fontSize: 25, fontWeight: 800, color: '#B43348', letterSpacing: '0.04em' }}>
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
                        backgroundColor: rIdx <= activeRoundIdx ? '#C83E52' : 'rgba(200, 62, 82, 0.25)',
                        transform: rIdx === activeRoundIdx ? 'scale(1.18)' : 'scale(1)',
                      }}
                    />
                  ))}
                </div>
              </div>
            ) : active.boardEmoji ? (
              <div style={{ fontSize: 48, lineHeight: 1 }}>{active.boardEmoji}</div>
            ) : null}
          </div>

          {active.boardTitle ? (
            <div
              style={{
                fontSize: 46,
                fontWeight: 900,
                color: '#FFFFFF',
                WebkitTextStroke: '3px #1E1E1E',
                paintOrder: 'stroke fill',
                marginBottom: 16,
              }}
            >
              {active.boardTitle}
            </div>
          ) : null}

          {/* 四字/多字拼音跟读教学卡（超大字 + 带调拼音 + 音位色标 + 逐字领读高亮） */}
          {phoneticWord ? (
            <div>
              <div
                style={{
                  display: 'grid',
                  gridTemplateColumns: `repeat(${phoneticWord.chars.length}, 1fr)`,
                  gap: 14,
                }}
              >
                {phoneticWord.chars.map((c, idx) => {
                  const tilePop = spring({
                    frame: Math.max(0, localFrame - idx * 2),
                    fps,
                    config: { damping: 16, stiffness: 230 },
                  });
                  const isReading = idx === activeCharIdx;
                  const tone = c.tone ?? 'neutral';
                  const accentColor =
                    tone === 'primary' ? '#C83E52' : tone === 'secondary' ? '#2A7B76' : '#3E3834';
                  const tagBg =
                    tone === 'primary'
                      ? 'rgba(200, 62, 82, 0.14)'
                      : tone === 'secondary'
                        ? 'rgba(42, 123, 118, 0.14)'
                        : 'rgba(62, 56, 52, 0.09)';

                  return (
                    <div
                      key={idx}
                      style={{
                        display: 'flex',
                        flexDirection: 'column',
                        alignItems: 'center',
                        justifyContent: 'space-between',
                        padding: '16px 8px 14px',
                        borderRadius: 24,
                        backgroundColor: isReading ? '#FFF7E6' : '#FFFFFF',
                        border: isReading
                          ? `3.5px solid ${accentColor}`
                          : tone !== 'neutral'
                            ? `2px solid ${tone === 'primary' ? 'rgba(200,62,82,0.34)' : 'rgba(42,123,118,0.34)'}`
                            : '2px solid rgba(30,27,24,0.10)',
                        boxShadow: isReading
                          ? '0 12px 26px rgba(200, 62, 82, 0.22)'
                          : '0 8px 20px rgba(38, 32, 28, 0.07)',
                        transform: `translateY(${(1 - tilePop) * 18}px) scale(${isReading ? 1.045 : 0.96 + 0.04 * tilePop})`,
                        opacity: tilePop,
                      }}
                    >
                      <div
                        style={{
                          fontFamily: "'Segoe UI', 'Microsoft YaHei', Arial, sans-serif",
                          fontSize: 34,
                          fontWeight: 800,
                          color: accentColor,
                          letterSpacing: '0.01em',
                          lineHeight: 1.15,
                        }}
                      >
                        {c.pinyin}
                      </div>
                      <div
                        style={{
                          fontFamily: "'FZCuJinLJW', 'STZhongsong', 'Songti SC', serif",
                          fontSize: 94,
                          fontWeight: 400,
                          color: isReading ? accentColor : '#1E1B18',
                          lineHeight: 1.1,
                          margin: '6px 0 10px',
                          textShadow: isReading ? '0 4px 12px rgba(200,62,82,0.18)' : 'none',
                        }}
                      >
                        {c.char}
                      </div>
                      {c.tag ? (
                        <div
                          style={{
                            fontSize: 22,
                            fontWeight: 800,
                            color: accentColor,
                            backgroundColor: tagBg,
                            padding: '4px 12px',
                            borderRadius: 999,
                            whiteSpace: 'nowrap',
                          }}
                        >
                          {c.tag}
                        </div>
                      ) : (
                        <div style={{ height: 30 }} />
                      )}
                    </div>
                  );
                })}
              </div>

              {phoneticWord.tip ? (
                <div
                  style={{
                    marginTop: 18,
                    padding: '11px 22px',
                    borderRadius: 16,
                    backgroundColor: 'rgba(62, 56, 52, 0.07)',
                    textAlign: 'center',
                    fontSize: 28,
                    fontWeight: 800,
                    color: '#443B36',
                    letterSpacing: '0.03em',
                  }}
                >
                  {phoneticWord.tip}
                </div>
              ) : null}
            </div>
          ) : null}

          {/* 每日多词汇总打卡存图卡（高收藏复习笔记） */}
          {recapGrid.length > 0 ? (
            <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
              {recapGrid.map((row, idx) => {
                if (nowSec < row.appearAtSec) return null;
                const rFrame = Math.max(0, frame - Math.round(row.appearAtSec * fps));
                const rPop = spring({ frame: rFrame, fps, config: { damping: 16, stiffness: 240 } });
                return (
                  <div
                    key={idx}
                    style={{
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'space-between',
                      padding: '10px 20px',
                      borderRadius: 18,
                      backgroundColor: '#FFFFFF',
                      border: '1.5px solid rgba(56, 52, 49, 0.10)',
                      boxShadow: '0 4px 14px rgba(38, 32, 28, 0.06)',
                      opacity: rPop,
                      transform: `translateX(${(1 - rPop) * -22}px)`,
                    }}
                  >
                    <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
                      <span
                        style={{
                          fontFamily: 'Georgia, serif',
                          fontStyle: 'italic',
                          fontWeight: 700,
                          fontSize: 30,
                          color: '#C83E52',
                          minWidth: 38,
                        }}
                      >
                        {row.num}
                      </span>
                      <span
                        style={{
                          fontSize: 24,
                          fontWeight: 800,
                          color: '#FFFDF9',
                          backgroundColor: '#57514C',
                          padding: '4px 12px',
                          borderRadius: 10,
                          minWidth: 108,
                          textAlign: 'center',
                        }}
                      >
                        {row.focus}
                      </span>
                      <span
                        style={{
                          fontFamily: "'FZCuJinLJW', 'STZhongsong', 'Songti SC', serif",
                          fontSize: 38,
                          fontWeight: 400,
                          color: '#1E1B18',
                          letterSpacing: '0.06em',
                        }}
                      >
                        {row.word}
                      </span>
                    </div>
                    <span
                      style={{
                        fontFamily: "'Segoe UI', 'Microsoft YaHei', Arial, sans-serif",
                        fontSize: 23,
                        fontWeight: 700,
                        color: '#7A6E67',
                        whiteSpace: 'nowrap',
                      }}
                    >
                      {row.pinyin}
                    </span>
                  </div>
                );
              })}
            </div>
          ) : null}

          {/* 胶囊要点逐条弹出 */}
          {bullets.length > 0 ? (
            <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
              {bullets.map((b, idx) => {
                if (nowSec < b.appearAtSec) return null;
                const bFrame = Math.max(0, frame - Math.round(b.appearAtSec * fps));
                const bPop = spring({ frame: bFrame, fps, config: { damping: 15, stiffness: 240 } });
                return (
                  <div
                    key={idx}
                    style={{
                      transform: `translateX(${(1 - bPop) * -28}px) scale(${0.9 + 0.1 * bPop})`,
                      opacity: bPop,
                      backgroundColor: 'rgba(130, 128, 126, 0.84)',
                      color: '#FFFFFF',
                      fontSize: 40,
                      fontWeight: 800,
                      padding: '9px 24px',
                      borderRadius: 16,
                      width: 'fit-content',
                      boxShadow: '0 6px 18px rgba(0,0,0,0.08)',
                    }}
                  >
                    · {b.text}
                  </div>
                );
              })}
            </div>
          ) : null}

          {/* ❌ / ✅ 对错对比 */}
          {active.doDont ? (
            <div style={{ display: 'flex', flexDirection: 'column', gap: 20, marginTop: 6 }}>
              {nowSec >= active.doDont.wrongAtSec ? (
                <div
                  style={{
                    fontSize: 44,
                    fontWeight: 900,
                    color: '#FFFFFF',
                    WebkitTextStroke: '2.5px #1E1E1E',
                    paintOrder: 'stroke fill',
                    opacity: spring({
                      frame: Math.max(0, frame - Math.round(active.doDont.wrongAtSec * fps)),
                      fps,
                      config: { damping: 16, stiffness: 230 },
                    }),
                  }}
                >
                  <span style={{ color: '#EF4444', WebkitTextStroke: '0px', marginRight: 12 }}>❌</span>
                  {active.doDont.wrong}
                </div>
              ) : null}
              {nowSec >= active.doDont.rightAtSec ? (
                <div
                  style={{
                    fontSize: 44,
                    fontWeight: 900,
                    color: '#FFFFFF',
                    WebkitTextStroke: '2.5px #1E1E1E',
                    paintOrder: 'stroke fill',
                    opacity: spring({
                      frame: Math.max(0, frame - Math.round(active.doDont.rightAtSec * fps)),
                      fps,
                      config: { damping: 16, stiffness: 230 },
                    }),
                  }}
                >
                  <span style={{ color: '#22C55E', WebkitTextStroke: '0px', marginRight: 12 }}>✅</span>
                  {active.doDont.right}
                </div>
              ) : null}
            </div>
          ) : null}

          {/* 底部樱花粉黑边金句口诀 + 红色强调三箭头 */}
          {active.pinkHighlight && nowSec >= (active.pinkHighlightAtSec ?? active.startSec) ? (
            <div
              style={{
                marginTop: recapGrid.length > 0 ? 14 : 16,
                textAlign: 'center',
                opacity: spring({
                  frame: Math.max(
                    0,
                    frame - Math.round((active.pinkHighlightAtSec ?? active.startSec) * fps)
                  ),
                  fps,
                  config: { damping: 15, stiffness: 220 },
                }),
              }}
            >
              {active.showRedArrows ? (
                <div style={{ color: '#E11D48', fontSize: 30, fontWeight: 900, letterSpacing: 10, marginBottom: 2 }}>
                  ↘ ↓ ↙
                </div>
              ) : null}
              <div
                style={{
                  fontSize: recapGrid.length > 0 ? 38 : 44,
                  fontWeight: 900,
                  color: '#EBBAC0',
                  WebkitTextStroke: '2.5px #1E1E1E',
                  paintOrder: 'stroke fill',
                  letterSpacing: '0.04em',
                }}
              >
                {active.pinkHighlight}
              </div>
            </div>
          ) : null}
        </div>

        {/* 右下角虚线环圆形人物画中画（右侧留白 17% 避开抖音点赞栏与小红书96px裁切，底边严格位于 bottom:25% 字幕之上） */}
        <div
          style={{
            position: 'absolute',
            right: '17%',
            top: `${pipTopPct}%`,
            opacity,
            transform: `scale(${0.86 + 0.14 * enter})`,
          }}
        >
          {active.pipArcLabel ? (
            <div style={{ position: 'absolute', top: -82, left: '50%', transform: 'translateX(-50%)', pointerEvents: 'none' }}>
              <ArcText
                text={active.pipArcLabel}
                radius={Math.round(pipDiameter * 0.57)}
                startAngleDeg={-136}
                endAngleDeg={-44}
                fontSize={34}
                fill="#EBBAC0"
                stroke="#1E1E1E"
                strokeWidth={2.5}
                width={400}
                height={196}
              />
            </div>
          ) : null}
          <CircularVideoPip
            videoSrc={videoSrc}
            diameter={pipDiameter}
            faceFocusY={faceFocusY}
            zoom={1.52}
            dashedRing
          />
        </div>
      </AbsoluteFill>
    );
  }

  // 5. 场景拟物 UI / 反面警示 / 暖心弹幕
  if (active.kind === 'diegetic_ui') {
    const variant = active.uiVariant ?? 'audio_meter';
    if (variant === 'audio_meter' || variant === 'camera_rec' || variant === 'spotlight') {
      return <DiegeticUiOverlay kind={variant} />;
    }

    if (variant === 'warning_tilt') {
      const pop = spring({ frame: localFrame, fps, config: { damping: 14, stiffness: 260 } });
      return (
        <AbsoluteFill style={{ pointerEvents: 'none' }}>
          <div
            style={{
              position: 'absolute',
              top: '55.5%',
              left: 0,
              right: 0,
              display: 'flex',
              justifyContent: 'center',
              alignItems: 'center',
              gap: 18,
              opacity: pop,
              transform: `scale(${0.75 + 0.25 * pop}) rotate(-2deg)`,
            }}
          >
            <div
              style={{
                backgroundColor: 'rgba(18, 18, 22, 0.72)',
                border: '3px solid #EBBAC0',
                padding: '14px 32px',
                borderRadius: 20,
                display: 'inline-flex',
                alignItems: 'center',
                gap: 14,
                boxShadow: '0 14px 36px rgba(0,0,0,0.42)',
              }}
            >
              <span style={{ fontSize: 48 }}>⚠️</span>
              <span
                style={{
                  fontFamily: FONT_DISPLAY,
                  fontSize: 48,
                  fontWeight: 900,
                  color: '#EBBAC0',
                  WebkitTextStroke: '2.5px #1E1E1E',
                  paintOrder: 'stroke fill',
                }}
              >
                {active.warningText ?? ''}
              </span>
            </div>
          </div>
        </AbsoluteFill>
      );
    }

    if (variant === 'danmaku_rain') {
      const items = active.danmakuItems ?? [];
      return (
        <AbsoluteFill style={{ pointerEvents: 'none', overflow: 'hidden' }}>
          {items.map((dm, idx) => {
            const elapsed = nowSec - (active.startSec + dm.delaySec);
            if (elapsed < 0) return null;
            const xPct = interpolate(elapsed, [0, 3.2], [105, -75]);
            return (
              <div
                key={idx}
                style={{
                  position: 'absolute',
                  top: `${11.5 + dm.row * 3.2}%`,
                  left: `${xPct}%`,
                  whiteSpace: 'nowrap',
                  fontFamily: FONT_DISPLAY,
                  fontSize: 34,
                  fontWeight: 800,
                  color: dm.color ?? '#FFFBEB',
                  opacity: 0.78,
                  textShadow: '0 3px 10px rgba(0,0,0,0.45)',
                }}
              >
                {dm.text}
              </div>
            );
          })}
        </AbsoluteFill>
      );
    }
  }

  // 6. 片尾纯黑底圆形头像关注 CTA 卡
  if (active.kind === 'outro_follow_cta') {
    const enter = spring({ frame: localFrame, fps, config: { damping: 16, stiffness: 190 } });
    const checked = localFrame > fps * 0.45;
    const badgePop = spring({
      frame: Math.max(0, localFrame - Math.round(fps * 0.45)),
      fps,
      config: { damping: 12, stiffness: 280 },
    });

    return (
      <AbsoluteFill
        style={{
          backgroundColor: '#000000',
          justifyContent: 'center',
          alignItems: 'center',
          opacity: interpolate(localFrame, [0, 5], [0, 1], { extrapolateRight: 'clamp' }),
        }}
      >
        <div
          style={{
            display: 'flex',
            flexDirection: 'column',
            alignItems: 'center',
            gap: 44,
            transform: `scale(${0.84 + 0.16 * enter})`,
          }}
        >
          {/* 居中圆形微笑头像 + 紫微光 + 动态关注角标 */}
          <div style={{ position: 'relative' }}>
            <div
              style={{
                width: 280,
                height: 280,
                borderRadius: '50%',
                overflow: 'hidden',
                border: '6px solid #FFFFFF',
                boxShadow: '0 0 68px rgba(196, 165, 255, 0.45)',
              }}
            >
              {active.avatarSrc ? (
                <Img
                  src={staticFile(active.avatarSrc)}
                  style={{ width: '100%', height: '100%', objectFit: 'cover' }}
                />
              ) : null}
            </div>
            <div
              style={{
                position: 'absolute',
                bottom: -24,
                left: '50%',
                transform: `translateX(-50%) scale(${checked ? 0.85 + 0.25 * badgePop : 1})`,
                width: 78,
                height: 78,
                borderRadius: '50%',
                backgroundColor: checked ? '#EBBAC0' : '#F43F5E',
                border: '5px solid #000000',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                color: '#FFFFFF',
                fontSize: 44,
                fontWeight: 900,
                fontFamily: FONT_DISPLAY,
              }}
            >
              {checked ? '✓' : '+'}
            </div>
          </div>

          <div
            style={{
              marginTop: 18,
              color: '#FFFFFF',
              fontFamily: FONT_DISPLAY,
              fontSize: 50,
              fontWeight: 900,
              letterSpacing: '0.18em',
            }}
          >
            {active.ctaText ?? '记得 关注 收藏 点赞'}
          </div>
        </div>
      </AbsoluteFill>
    );
  }

  return null;
};

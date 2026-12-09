import React from 'react';
import { AbsoluteFill, Easing, interpolate, spring, useCurrentFrame, useVideoConfig } from 'remotion';

/**
 * 奶油知性干货口播流（cream-knowledge-host）专属可复用组件库
 * 沉淀自参考视频拆解：涵盖章节模糊条、超大圆角奶白板书、对错对比白板、
 * 黑底圆框+弧形文字痛点聚焦、场景拟物UI(REC/手机相机/声波音量条/聚光灯/石化裂纹)、片尾关注卡。
 */

export interface ArcTextProps {
  text: string;
  radius: number;
  startAngleDeg?: number;
  endAngleDeg?: number;
  fontSize?: number;
  fill?: string;
  stroke?: string;
  strokeWidth?: number;
  width?: number;
  height?: number;
}

/** 弧形环绕强调文字（如圆形人物上方弧形「僵硬」「不协调」「消除紧张大法」） */
export const ArcText: React.FC<ArcTextProps> = ({
  text,
  radius,
  startAngleDeg = -145,
  endAngleDeg = -35,
  fontSize = 54,
  fill = '#F6F4C8',
  stroke = '#1A1A1A',
  strokeWidth = 3,
  width = 640,
  height = 360,
}) => {
  const cx = width / 2;
  const cy = height * 0.88;
  const toRad = (deg: number) => (deg * Math.PI) / 180;
  const x1 = cx + radius * Math.cos(toRad(startAngleDeg));
  const y1 = cy + radius * Math.sin(toRad(startAngleDeg));
  const x2 = cx + radius * Math.cos(toRad(endAngleDeg));
  const y2 = cy + radius * Math.sin(toRad(endAngleDeg));
  const pathId = `arc-${text.length}-${radius}-${Math.round(startAngleDeg)}`;

  return (
    <svg width={width} height={height} viewBox={`0 0 ${width} ${height}`} style={{ overflow: 'visible' }}>
      <defs>
        <path id={pathId} d={`M ${x1} ${y1} A ${radius} ${radius} 0 0 1 ${x2} ${y2}`} />
      </defs>
      <text
        fill={fill}
        stroke={stroke}
        strokeWidth={strokeWidth}
        paintOrder="stroke fill"
        fontSize={fontSize}
        fontWeight={900}
        letterSpacing="0.06em"
        fontFamily="'Microsoft YaHei', 'PingFang SC', 'Noto Sans SC', sans-serif"
      >
        <textPath href={`#${pathId}`} startOffset="50%" textAnchor="middle">
          {text}
        </textPath>
      </text>
    </svg>
  );
};

export interface ChapterBlurCardProps {
  title: string;
  localFrame: number;
  durationFrames: number;
}

/** 全屏高斯模糊 + 居中灰底白字章节过场条（如「知识二：肢体动作」「知识三：声音和气场」） */
export const ChapterBlurCard: React.FC<ChapterBlurCardProps> = ({ title, localFrame, durationFrames }) => {
  const { fps } = useVideoConfig();
  const enter = spring({
    frame: localFrame,
    fps,
    config: { damping: 18, stiffness: 180, mass: 0.7 },
  });
  const exit = interpolate(durationFrames - localFrame, [0, 6], [0, 1], {
    extrapolateLeft: 'clamp',
    extrapolateRight: 'clamp',
  });
  const opacity = Math.min(enter, exit);
  const scale = interpolate(enter, [0, 1], [0.86, 1.0]);

  return (
    <AbsoluteFill
      style={{
        backdropFilter: `blur(${Math.round(24 * opacity)}px)`,
        WebkitBackdropFilter: `blur(${Math.round(24 * opacity)}px)`,
        backgroundColor: `rgba(245, 240, 234, ${0.18 * opacity})`,
        justifyContent: 'center',
        alignItems: 'center',
        pointerEvents: 'none',
      }}
    >
      <div
        style={{
          opacity,
          transform: `scale(${scale})`,
          backgroundColor: 'rgba(130, 128, 126, 0.52)',
          padding: '22px 46px',
          borderRadius: 14,
          boxShadow: '0 12px 32px rgba(0, 0, 0, 0.16)',
        }}
      >
        <div
          style={{
            color: '#FFFFFF',
            fontSize: 56,
            fontWeight: 900,
            letterSpacing: '0.04em',
            fontFamily: "'Microsoft YaHei', 'PingFang SC', 'Noto Sans SC', sans-serif",
            WebkitTextStroke: '3px #1E1E1E',
            paintOrder: 'stroke fill',
            textShadow: '0 4px 10px rgba(0,0,0,0.28)',
          }}
        >
          {title}
        </div>
      </div>
    </AbsoluteFill>
  );
};

export interface CreamBoardBullet {
  text: string;
  appearAtSec?: number;
}

export interface CreamKnowledgeBoardProps {
  headerBadge?: string;
  title?: string;
  sideNote?: string;
  bullets?: CreamBoardBullet[];
  doDont?: { wrong: string; right: string; emoji?: string };
  pinkHighlight?: string;
  showRedArrows?: boolean;
  startSec: number;
  endSec: number;
}

/** 超大圆角奶白半透明干货白板（支持逐条胶囊要点、❌/✅对错对比、樱花粉金句口诀） */
export const CreamKnowledgeBoard: React.FC<CreamKnowledgeBoardProps> = ({
  headerBadge,
  title,
  sideNote,
  bullets = [],
  doDont,
  pinkHighlight,
  showRedArrows = false,
  startSec,
  endSec,
}) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const nowSec = frame / fps;
  if (nowSec < startSec || nowSec > endSec) return null;

  const localFrame = Math.max(0, frame - Math.round(startSec * fps));
  const framesLeft = Math.max(0, Math.round(endSec * fps) - frame);
  const enter = spring({ frame: localFrame, fps, config: { damping: 18, stiffness: 190 } });
  const exit = interpolate(framesLeft, [0, 6], [0, 1], { extrapolateLeft: 'clamp', extrapolateRight: 'clamp' });
  const opacity = Math.min(enter, exit);

  return (
    <div
      style={{
        position: 'absolute',
        top: '11%',
        left: '9%',
        right: '9%',
        opacity,
        transform: `translateY(${(1 - enter) * -28}px) scale(${0.95 + 0.05 * enter})`,
        backgroundColor: 'rgba(255, 252, 248, 0.80)',
        borderRadius: 64,
        padding: '44px 42px',
        boxShadow: '0 24px 60px rgba(45, 38, 32, 0.14)',
        backdropFilter: 'blur(14px)',
        WebkitBackdropFilter: 'blur(14px)',
        fontFamily: "'Microsoft YaHei', 'PingFang SC', 'Noto Sans SC', sans-serif",
      }}
    >
      {headerBadge ? (
        <div
          style={{
            display: 'inline-block',
            backgroundColor: 'rgba(130, 128, 126, 0.72)',
            color: '#FFFFFF',
            fontSize: 34,
            fontWeight: 700,
            padding: '8px 24px',
            borderRadius: 12,
            marginBottom: 22,
          }}
        >
          {headerBadge}
        </div>
      ) : null}

      {title ? (
        <div
          style={{
            fontSize: 54,
            fontWeight: 900,
            color: '#FFFFFF',
            WebkitTextStroke: '3px #1E1E1E',
            paintOrder: 'stroke fill',
            marginBottom: 24,
          }}
        >
          {title}
        </div>
      ) : null}

      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', gap: 24 }}>
        {bullets.length > 0 ? (
          <div style={{ display: 'flex', flexDirection: 'column', gap: 18 }}>
            {bullets.map((item, idx) => {
              const showTime = item.appearAtSec ?? startSec + idx * 0.45;
              if (nowSec < showTime) return null;
              const bFrame = Math.max(0, frame - Math.round(showTime * fps));
              const bPop = spring({ frame: bFrame, fps, config: { damping: 16, stiffness: 240 } });
              return (
                <div
                  key={idx}
                  style={{
                    transform: `translateX(${(1 - bPop) * -24}px) scale(${0.9 + 0.1 * bPop})`,
                    opacity: bPop,
                    backgroundColor: 'rgba(132, 130, 128, 0.78)',
                    color: '#FFFFFF',
                    fontSize: 44,
                    fontWeight: 800,
                    padding: '12px 26px',
                    borderRadius: 16,
                    WebkitTextStroke: '1.5px rgba(20,20,20,0.55)',
                    paintOrder: 'stroke fill',
                    display: 'inline-block',
                    width: 'fit-content',
                  }}
                >
                  · {item.text}
                </div>
              );
            })}
          </div>
        ) : null}

        {sideNote ? (
          <div style={{ position: 'relative', marginTop: 18, textAlign: 'right' }}>
            {showRedArrows ? (
              <div style={{ color: '#E11D48', fontSize: 38, fontWeight: 900, marginBottom: 4, letterSpacing: 6 }}>
                ↘ ↓ ↙
              </div>
            ) : null}
            <div
              style={{
                fontSize: 44,
                fontWeight: 900,
                color: '#FFFFFF',
                WebkitTextStroke: '2.5px #1E1E1E',
                paintOrder: 'stroke fill',
              }}
            >
              {sideNote}
            </div>
          </div>
        ) : null}
      </div>

      {doDont ? (
        <div style={{ display: 'flex', flexDirection: 'column', gap: 22, marginTop: 12 }}>
          {doDont.emoji ? <div style={{ fontSize: 78, marginBottom: 4 }}>{doDont.emoji}</div> : null}
          <div
            style={{
              fontSize: 46,
              fontWeight: 900,
              color: '#FFFFFF',
              WebkitTextStroke: '2.5px #1E1E1E',
              paintOrder: 'stroke fill',
            }}
          >
            <span style={{ color: '#EF4444', WebkitTextStroke: '0px', marginRight: 10 }}>❌</span>
            {doDont.wrong}
          </div>
          <div
            style={{
              fontSize: 46,
              fontWeight: 900,
              color: '#FFFFFF',
              WebkitTextStroke: '2.5px #1E1E1E',
              paintOrder: 'stroke fill',
            }}
          >
            <span style={{ color: '#22C55E', WebkitTextStroke: '0px', marginRight: 10 }}>✅</span>
            {doDont.right}
          </div>
        </div>
      ) : null}

      {pinkHighlight ? (
        <div
          style={{
            marginTop: 34,
            textAlign: 'center',
            fontSize: 56,
            fontWeight: 900,
            color: '#EBBAC0',
            WebkitTextStroke: '3px #1E1E1E',
            paintOrder: 'stroke fill',
            letterSpacing: '0.04em',
          }}
        >
          {pinkHighlight}
        </div>
      ) : null}
    </div>
  );
};

/** 摄像机 REC 取景框 / 手机相机 UI / 动态音量条 / 局部聚光灯等场景拟物覆盖层 */
export const DiegeticUiOverlay: React.FC<{
  kind: 'camera_rec' | 'audio_meter' | 'spotlight';
  spotlightX?: number;
  spotlightY?: number;
  spotlightRadiusPct?: number;
}> = ({ kind, spotlightX = 50, spotlightY = 74, spotlightRadiusPct = 24 }) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();

  if (kind === 'camera_rec') {
    const blink = Math.floor(frame / (fps * 0.45)) % 2 === 0;
    return (
      <AbsoluteFill style={{ pointerEvents: 'none', padding: 38, justifyContent: 'space-between' }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', color: 'rgba(255,255,255,0.88)', fontFamily: 'monospace', fontSize: 28, fontWeight: 700 }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
            <span style={{ border: '2px solid rgba(255,255,255,0.8)', padding: '2px 10px', borderRadius: 4 }}>REC</span>
            <span
              style={{
                width: 18,
                height: 18,
                borderRadius: '50%',
                backgroundColor: '#EF4444',
                opacity: blink ? 1 : 0.15,
                display: 'inline-block',
              }}
            />
          </div>
          <div style={{ fontSize: 22, opacity: 0.85 }}>RAW 9:16 HD</div>
        </div>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', color: 'rgba(255,255,255,0.82)', fontFamily: 'monospace', fontSize: 24 }}>
          <span>🔋 30 fps</span>
          <span>1/60  ISO 400</span>
        </div>
      </AbsoluteFill>
    );
  }

  if (kind === 'audio_meter') {
    const bars = Array.from({ length: 14 }, (_, i) => {
      const h = 18 + Math.abs(Math.sin(frame * 0.28 + i * 0.75)) * 54;
      return Math.round(h);
    });
    const volPct = Math.round(
      interpolate(Math.sin(frame * 0.16), [-1, 1], [32, 82], { easing: Easing.inOut(Easing.ease) })
    );
    return (
      <AbsoluteFill style={{ pointerEvents: 'none' }}>
        {/* 底部居中跳动声波（位于 bottom:25% 字幕上方安全区） */}
        <div
          style={{
            position: 'absolute',
            bottom: '31.5%',
            left: '50%',
            transform: 'translateX(-50%)',
            display: 'flex',
            alignItems: 'center',
            gap: 10,
            height: 80,
          }}
        >
          {bars.map((h, i) => (
            <div
              key={i}
              style={{
                width: 8,
                height: h,
                borderRadius: 999,
                backgroundColor: 'rgba(255,255,255,0.92)',
                boxShadow: '0 4px 12px rgba(0,0,0,0.35)',
              }}
            />
          ))}
        </div>
        {/* 右侧竖向胶囊音量滑块（守住小红书右侧 96px 防裁线） */}
        <div
          style={{
            position: 'absolute',
            right: 112,
            bottom: '30%',
            width: 78,
            height: 268,
            borderRadius: 39,
            border: '4px solid rgba(255,255,255,0.92)',
            backgroundColor: 'rgba(20,20,24,0.34)',
            overflow: 'hidden',
            display: 'flex',
            alignItems: 'flex-end',
            boxShadow: '0 10px 24px rgba(0,0,0,0.28)',
          }}
        >
          <div
            style={{
              width: '100%',
              height: `${volPct}%`,
              backgroundColor: 'rgba(245,245,248,0.88)',
            }}
          />
        </div>
      </AbsoluteFill>
    );
  }

  // spotlight
  return (
    <AbsoluteFill
      style={{
        pointerEvents: 'none',
        background: `radial-gradient(circle at ${spotlightX}% ${spotlightY}%, rgba(0,0,0,0) ${spotlightRadiusPct}%, rgba(0,0,0,0.78) ${spotlightRadiusPct + 10}%)`,
      }}
    />
  );
};

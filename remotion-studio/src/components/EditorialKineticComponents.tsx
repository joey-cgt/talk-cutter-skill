import React from 'react';
import {
  AbsoluteFill,
  interpolate,
  spring,
  useCurrentFrame,
  useVideoConfig,
} from 'remotion';
import { ArcText } from './CreamStyleComponents';

/**
 * 高定杂志动态排版流（editorial-kinetic-serif）专属可复用组件库：
 *  1. 左上角常驻荧光黄笔刷底纹章节书签（PersistentChapterBookmark）
 *  2. 胸前超大斜体衬线序号 + 宋体章节入场标题（EditorialChapterIntro）
 *  3. 双肩左右倾斜 *标签（ShoulderSparkTags）
 *  4. 竖排/弧形半透明杂志景深大宋体（BackdropEditorialText）
 *  5. 右侧柔雾「斜体序号 + 关键词」逐拍高亮竖列（VerticalNumeralColumn；纯报数特例支持 1/2/3/4）
 *  6. 对比反义词字形变形排版（ContrastMorphPair：如 长/短、大/小）
 *  7. 胸前关键词鹅黄高亮 + 日系杂志引号金句字幕（EditorialKineticCaption）
 */

const FONT_SERIF = "'Songti SC', 'SimSun', 'STSong', 'Noto Serif SC', Georgia, serif";
const FONT_SANS = "'Microsoft YaHei', 'PingFang SC', 'Noto Sans SC', sans-serif";

/** 1. 左上角常驻荧光黄笔刷底纹章节书签（适配 9:16 顶部安全区 Y >= 11%） */
export const PersistentChapterBookmark: React.FC<{
  label: string;
  startSec: number;
  endSec: number;
}> = ({ label, startSec, endSec }) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const nowSec = frame / fps;
  if (nowSec < startSec || nowSec >= endSec) return null;

  const localFrame = Math.max(0, frame - Math.round(startSec * fps));
  const enter = spring({ frame: localFrame, fps, config: { damping: 18, stiffness: 220 } });

  return (
    <div
      style={{
        position: 'absolute',
        top: '11.2%',
        left: '6%',
        opacity: enter,
        transform: `translateX(${(1 - enter) * -36}px)`,
        pointerEvents: 'none',
      }}
    >
      <div style={{ position: 'relative', display: 'inline-block', padding: '0 14px 4px 10px' }}>
        {/* 奶油荧光黄粗笔刷底条 */}
        <div
          style={{
            position: 'absolute',
            left: 0,
            right: -6,
            bottom: 4,
            height: 22,
            borderRadius: 999,
            backgroundColor: '#F8E378',
            boxShadow: '0 4px 14px rgba(248, 227, 120, 0.45)',
            transform: `scaleX(${enter})`,
            transformOrigin: 'left center',
          }}
        />
        <span
          style={{
            position: 'relative',
            fontFamily: FONT_SANS,
            fontStyle: 'italic',
            fontWeight: 900,
            fontSize: 44,
            color: '#FFFFFF',
            WebkitTextStroke: '3px #1C1917',
            paintOrder: 'stroke fill',
            textShadow: '0 4px 12px rgba(0, 0, 0, 0.35)',
            letterSpacing: '0.03em',
          }}
        >
          {label}
        </span>
      </div>
    </div>
  );
};

/** 2. 胸前超大斜体衬线序号 + 优雅宋体章节入场标题（如「1 切西瓜大法」） */
export const EditorialChapterIntro: React.FC<{
  indexNumber: string | number;
  title: string;
  startSec: number;
  endSec: number;
}> = ({ indexNumber, title, startSec, endSec }) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const nowSec = frame / fps;
  if (nowSec < startSec || nowSec >= endSec) return null;

  const localFrame = Math.max(0, frame - Math.round(startSec * fps));
  const framesLeft = Math.max(0, Math.round(endSec * fps) - frame);
  const enter = spring({ frame: localFrame, fps, config: { damping: 16, stiffness: 200 } });
  const exit = interpolate(framesLeft, [0, 6], [0, 1], { extrapolateLeft: 'clamp', extrapolateRight: 'clamp' });

  return (
    <AbsoluteFill style={{ pointerEvents: 'none', justifyContent: 'center', alignItems: 'center' }}>
      <div
        style={{
          position: 'absolute',
          top: '56%',
          left: 0,
          right: 0,
          display: 'flex',
          alignItems: 'baseline',
          justifyContent: 'center',
          gap: 14,
          opacity: Math.min(enter, exit),
          transform: `translateY(${(1 - enter) * 26}px) scale(${0.92 + 0.08 * enter})`,
        }}
      >
        <div
          style={{
            display: 'inline-flex',
            alignItems: 'baseline',
            justifyContent: 'center',
            maxWidth: 720,
            gap: 14,
            padding: '12px 40px',
            borderRadius: 999,
            background:
              'radial-gradient(ellipse at center, rgba(20,18,16,0.52) 0%, rgba(20,18,16,0.22) 55%, rgba(20,18,16,0) 80%)',
          }}
        >
          <span
            style={{
              fontFamily: 'Georgia, "Times New Roman", serif',
              fontStyle: 'italic',
              fontWeight: 400,
              fontSize: 168,
              lineHeight: 0.9,
              color: '#FFFFFF',
              WebkitTextStroke: '3px rgba(28, 25, 23, 0.78)',
              paintOrder: 'stroke fill',
              textShadow: '0 8px 24px rgba(0,0,0,0.68)',
            }}
          >
            {indexNumber}
          </span>
          <span
            style={{
              fontFamily: FONT_SERIF,
              fontWeight: 900,
              fontSize: 80,
              letterSpacing: '0.04em',
              color: '#FFFFFF',
              WebkitTextStroke: '3px rgba(28, 25, 23, 0.82)',
              paintOrder: 'stroke fill',
              textShadow: '0 6px 22px rgba(0,0,0,0.72)',
            }}
          >
            {title}
          </span>
        </div>
      </div>
    </AbsoluteFill>
  );
};

/** 3. 双肩左右倾斜俏皮 *标签（如左 *自信、右 *从容） */
export const ShoulderSparkTags: React.FC<{
  leftTag: string;
  rightTag?: string;
  startSec: number;
  endSec: number;
}> = ({ leftTag, rightTag, startSec, endSec }) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const nowSec = frame / fps;
  if (nowSec < startSec || nowSec >= endSec) return null;

  const localFrame = Math.max(0, frame - Math.round(startSec * fps));
  const enter = spring({ frame: localFrame, fps, config: { damping: 14, stiffness: 240 } });

  const tagStyle: React.CSSProperties = {
    fontFamily: FONT_SANS,
    fontWeight: 900,
    fontSize: 44,
    color: '#FFFFFF',
    WebkitTextStroke: '3px #1C1917',
    paintOrder: 'stroke fill',
    textShadow: '0 4px 12px rgba(0,0,0,0.38)',
  };

  return (
    <AbsoluteFill style={{ pointerEvents: 'none' }}>
      <div
        style={{
          position: 'absolute',
          top: '41%',
          left: '10%',
          opacity: enter,
          transform: `rotate(-12deg) scale(${0.75 + 0.25 * enter})`,
          ...tagStyle,
        }}
      >
        *{leftTag}
      </div>
      {rightTag ? (
        <div
          style={{
            position: 'absolute',
            top: '41%',
            right: '18%',
            opacity: enter,
            transform: `rotate(12deg) scale(${0.75 + 0.25 * enter})`,
            ...tagStyle,
          }}
        >
          *{rightTag}
        </div>
      ) : null}
    </AbsoluteFill>
  );
};

/** 4. 杂志氛围半透明大宋体（支持头顶大弧形如「临危不乱」或左右竖排大字） */
export const BackdropEditorialText: React.FC<{
  mode: 'top_arc' | 'side_vertical';
  text: string;
  rightText?: string;
  startSec: number;
  endSec: number;
}> = ({ mode, text, rightText, startSec, endSec }) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const nowSec = frame / fps;
  if (nowSec < startSec || nowSec >= endSec) return null;

  const localFrame = Math.max(0, frame - Math.round(startSec * fps));
  const enter = spring({ frame: localFrame, fps, config: { damping: 18, stiffness: 150 } });

  if (mode === 'top_arc') {
    return (
      <div
        style={{
          position: 'absolute',
          top: '14%',
          left: '50%',
          transform: `translateX(-50%) scale(${0.92 + 0.08 * enter})`,
          opacity: 0.72 * enter,
          pointerEvents: 'none',
        }}
      >
        <ArcText
          text={text}
          radius={440}
          startAngleDeg={-132}
          endAngleDeg={-48}
          fontSize={122}
          fill="rgba(255, 255, 255, 0.85)"
          stroke="rgba(20, 20, 20, 0.15)"
          strokeWidth={2}
          width={980}
          height={420}
        />
      </div>
    );
  }

  const colStyle: React.CSSProperties = {
    fontFamily: FONT_SERIF,
    fontWeight: 700,
    fontSize: 124,
    lineHeight: 1.06,
    color: 'rgba(255, 255, 255, 0.72)',
    writingMode: 'vertical-rl',
    letterSpacing: '0.08em',
    textShadow: '0 6px 24px rgba(0,0,0,0.22)',
  };

  return (
    <AbsoluteFill style={{ pointerEvents: 'none' }}>
      <div style={{ position: 'absolute', top: '18%', left: '6%', opacity: enter, ...colStyle }}>
        {text}
      </div>
      {rightText ? (
        <div style={{ position: 'absolute', top: '18%', right: '18%', opacity: enter, ...colStyle }}>
          {rightText}
        </div>
      ) : null}
    </AbsoluteFill>
  );
};

/** 5. 右侧柔雾幕布 + 逐拍点亮杂志风「斜体序号 + 关键词」竖列（纯报数时可仅显示数字；排比/分点必带 text 关键词） */
export const VerticalNumeralColumn: React.FC<{
  items: Array<{ label: string; text?: string; appearAtSec: number }>;
  startSec: number;
  endSec: number;
}> = ({ items, startSec, endSec }) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const nowSec = frame / fps;
  if (nowSec < startSec || nowSec >= endSec) return null;

  const hasKeywords = items.some((it) => Boolean(it.text && it.text.trim().length > 0));
  const maxKeywordLen = items.reduce((m, it) => Math.max(m, (it.text || '').trim().length), 0);
  const keywordFontSize = maxKeywordLen >= 4 ? 34 : maxKeywordLen === 3 ? 38 : 42;
  const labelFontSize = maxKeywordLen >= 4 ? 40 : 44;

  // 当前正在讲的最新一项（用于鹅黄高亮点亮）
  let activeIdx = -1;
  items.forEach((it, idx) => {
    if (nowSec >= it.appearAtSec) activeIdx = idx;
  });

  const framesLeft = Math.max(0, Math.round(endSec * fps) - frame);
  const exitFade = interpolate(framesLeft, [0, 5], [0, 1], {
    extrapolateLeft: 'clamp',
    extrapolateRight: 'clamp',
  });

  return (
    <AbsoluteFill style={{ pointerEvents: 'none', opacity: exitFade }}>
      {/* 右侧半透明柔雾渐变幕布（仅轻柔托底右侧竖列，不覆盖人物面部） */}
      <div
        style={{
          position: 'absolute',
          top: 0,
          bottom: 0,
          right: 0,
          width: hasKeywords ? '34%' : '30%',
          background:
            'linear-gradient(90deg, rgba(168,176,170,0) 0%, rgba(168,176,170,0.58) 44%, rgba(168,176,170,0.82) 100%)',
        }}
      />
      {/* 置于画面右上方（Y ≈ 19%~40%），既避开近景人脸，又完全位于抖音/小红书右侧互动栏（Y ≥ 45%）之上 */}
      <div
        style={{
          position: 'absolute',
          top: hasKeywords ? '19%' : '21%',
          right: hasKeywords ? '5.5%' : '12%',
          display: 'flex',
          flexDirection: 'column',
          alignItems: hasKeywords ? 'stretch' : 'center',
          gap: hasKeywords ? 18 : 22,
        }}
      >
        {items.map((it, idx) => {
          if (nowSec < it.appearAtSec) return null;
          const lFrame = Math.max(0, frame - Math.round(it.appearAtSec * fps));
          const pop = spring({ frame: lFrame, fps, config: { damping: 15, stiffness: 230 } });
          const isActive = idx === activeIdx;

          if (!hasKeywords) {
            const fontSize = Math.max(72, 148 - idx * 20);
            return (
              <div
                key={idx}
                style={{
                  fontFamily: 'Georgia, "Times New Roman", serif',
                  fontStyle: 'italic',
                  fontSize,
                  lineHeight: 0.95,
                  color: '#FFFFFF',
                  opacity: pop,
                  transform: `translateY(${(1 - pop) * -24}px)`,
                  textShadow: '0 8px 24px rgba(0,0,0,0.38)',
                }}
              >
                {it.label}
              </div>
            );
          }

          return (
            <div
              key={idx}
              style={{
                display: 'flex',
                alignItems: 'center',
                gap: 12,
                opacity: pop * (isActive ? 1 : 0.78),
                transform: `translateX(${(1 - pop) * 28}px) scale(${isActive ? 1.05 : 0.97})`,
                transformOrigin: 'right center',
                padding: '9px 18px 9px 12px',
                borderRadius: 14,
                backgroundColor: isActive ? 'rgba(28, 25, 23, 0.62)' : 'rgba(28, 25, 23, 0.30)',
                boxShadow: isActive ? '0 10px 26px rgba(0,0,0,0.28)' : 'none',
              }}
            >
              <span
                style={{
                  width: isActive ? 5 : 3,
                  height: Math.round(keywordFontSize * 0.82),
                  borderRadius: 3,
                  backgroundColor: isActive ? '#F8E378' : 'rgba(255,255,255,0.52)',
                  flexShrink: 0,
                }}
              />
              <span
                style={{
                  fontFamily: 'Georgia, "Times New Roman", serif',
                  fontStyle: 'italic',
                  fontWeight: 700,
                  fontSize: labelFontSize,
                  lineHeight: 1,
                  color: isActive ? '#F8E378' : 'rgba(255,255,255,0.88)',
                  textShadow: '0 3px 10px rgba(0,0,0,0.42)',
                }}
              >
                {it.label}
              </span>
              <span
                style={{
                  fontFamily: FONT_SERIF,
                  fontWeight: 900,
                  fontSize: keywordFontSize,
                  lineHeight: 1.1,
                  letterSpacing: '0.06em',
                  whiteSpace: 'nowrap',
                  color: isActive ? '#FFFFFF' : 'rgba(255,255,255,0.92)',
                  WebkitTextStroke: '1.8px rgba(28,25,23,0.72)',
                  paintOrder: 'stroke fill',
                  textShadow: '0 3px 12px rgba(0,0,0,0.45)',
                }}
              >
                {it.text}
              </span>
            </div>
          );
        })}
      </div>
    </AbsoluteFill>
  );
};

/** 6. 反义词语义象形变形排版（如左「长」纵向拉长 vs 右「短」横向压扁 + 左右暗角） */
export const ContrastMorphPair: React.FC<{
  leftWord: string;
  rightWord: string;
  rightAppearAtSec: number;
  startSec: number;
  endSec: number;
}> = ({ leftWord, rightWord, rightAppearAtSec, startSec, endSec }) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const nowSec = frame / fps;
  if (nowSec < startSec || nowSec >= endSec) return null;

  const lEnter = spring({
    frame: Math.max(0, frame - Math.round(startSec * fps)),
    fps,
    config: { damping: 15, stiffness: 240 },
  });
  const rEnter =
    nowSec >= rightAppearAtSec
      ? spring({
          frame: Math.max(0, frame - Math.round(rightAppearAtSec * fps)),
          fps,
          config: { damping: 15, stiffness: 240 },
        })
      : 0;

  return (
    <AbsoluteFill style={{ pointerEvents: 'none' }}>
      {/* 左右两侧暗角聚光 */}
      <AbsoluteFill
        style={{
          background:
            'linear-gradient(90deg, rgba(0,0,0,0.82) 0%, rgba(0,0,0,0) 26%, rgba(0,0,0,0) 74%, rgba(0,0,0,0.82) 100%)',
        }}
      />
      <div
        style={{
          position: 'absolute',
          top: '44%',
          left: '7%',
          fontFamily: FONT_SANS,
          fontWeight: 900,
          fontSize: 120,
          color: '#FFFFFF',
          WebkitTextStroke: '3.5px rgba(28, 25, 23, 0.85)',
          paintOrder: 'stroke fill',
          opacity: lEnter,
          transform: `scaleX(0.75) scaleY(${1.55 * lEnter})`,
          textShadow: '0 8px 24px rgba(0,0,0,0.75)',
        }}
      >
        {leftWord}
      </div>
      {rEnter > 0 ? (
        <div
          style={{
            position: 'absolute',
            top: '46%',
            right: '18%',
            fontFamily: FONT_SANS,
            fontWeight: 900,
            fontSize: 96,
            color: '#FFFFFF',
            WebkitTextStroke: '3.5px rgba(28, 25, 23, 0.85)',
            paintOrder: 'stroke fill',
            opacity: rEnter,
            transform: `scaleX(1.25) scaleY(${0.68 * rEnter})`,
            textShadow: '0 8px 24px rgba(0,0,0,0.75)',
          }}
        >
          {rightWord}
        </div>
      ) : null}
    </AbsoluteFill>
  );
};

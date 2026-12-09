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

/** 1. 左上角常驻荧光黄笔刷底纹章节书签（适配 9:16 顶部安全区 Y >= 11% 与小红书左侧 96px 防裁线） */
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
  const charLen = label.trim().length;
  // 手机端高冲击力大书签：短标题（如「04 转舌」「03 弹舌」）112px，6字（「01 气泡音」）104px，7~8字（「02 嘿哈练习」）94px，更长 82px
  const fontSize = charLen <= 5 ? 112 : charLen <= 6 ? 104 : charLen <= 8 ? 94 : 82;
  const brushHeight = Math.round(fontSize * 0.48);
  const strokeWidth = Math.max(5, Math.round(fontSize * 0.058));

  return (
    <div
      style={{
        position: 'absolute',
        top: '10.6%',
        left: 96,
        maxWidth: 888,
        opacity: enter,
        transform: `translateX(${(1 - enter) * -36}px)`,
        pointerEvents: 'none',
      }}
    >
      <div style={{ position: 'relative', display: 'inline-block', padding: '0 26px 8px 16px' }}>
        {/* 奶油荧光黄粗笔刷底条 */}
        <div
          style={{
            position: 'absolute',
            left: 0,
            right: -8,
            bottom: 8,
            height: brushHeight,
            borderRadius: 999,
            backgroundColor: '#F8E378',
            boxShadow: '0 8px 24px rgba(248, 227, 120, 0.56)',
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
            fontSize,
            lineHeight: 1.12,
            color: '#FFFFFF',
            WebkitTextStroke: `${strokeWidth}px #1C1917`,
            paintOrder: 'stroke fill',
            textShadow: '0 8px 20px rgba(0, 0, 0, 0.48)',
            letterSpacing: '0.025em',
            whiteSpace: 'nowrap',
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
      <div style={{ position: 'absolute', top: '18%', left: 96, opacity: enter, ...colStyle }}>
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
  const count = Math.max(1, items.length);

  // 根据条目数与字数自适应大号杂志排版尺寸，纵跨 Y ≈ 16.5%~67% 视觉气场区
  const isDense = count >= 5;
  const labelFontSize = isDense ? 66 : 86;
  const keywordFontSize =
    maxKeywordLen >= 4 ? (isDense ? 40 : 48) : maxKeywordLen === 3 ? (isDense ? 46 : 56) : isDense ? 54 : 64;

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
      {/* 右侧半透明柔雾渐变幕布（托底整列大字，渐变羽化不压人物面部） */}
      <div
        style={{
          position: 'absolute',
          top: 0,
          bottom: 0,
          right: 0,
          width: hasKeywords ? '36%' : '32%',
          background:
            'linear-gradient(90deg, rgba(152,162,156,0) 0%, rgba(152,162,156,0.52) 40%, rgba(132,142,136,0.82) 100%)',
        }}
      />
      {/* 固定槽位纵跨 Y = 16.5% ~ 67%（高约 970px），逐拍弹出不跳动，横向避开近景人脸 */}
      <div
        style={{
          position: 'absolute',
          top: hasKeywords ? '16.5%' : '18%',
          height: hasKeywords ? '50.5%' : '52%',
          right: 96,
          display: 'flex',
          flexDirection: 'column',
          justifyContent: 'space-between',
          alignItems: hasKeywords ? 'stretch' : 'center',
        }}
      >
        {items.map((it, idx) => {
          const isVisible = nowSec >= it.appearAtSec;
          const lFrame = isVisible ? Math.max(0, frame - Math.round(it.appearAtSec * fps)) : 0;
          const pop = isVisible ? spring({ frame: lFrame, fps, config: { damping: 15, stiffness: 220 } }) : 0;
          const isActive = idx === activeIdx;

          if (!hasKeywords) {
            const fontSize = Math.max(88, 168 - idx * 18);
            return (
              <div
                key={idx}
                style={{
                  fontFamily: 'Georgia, "Times New Roman", serif',
                  fontStyle: 'italic',
                  fontSize,
                  lineHeight: 0.95,
                  color: '#FFFFFF',
                  opacity: isVisible ? pop : 0,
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
                flexDirection: 'row',
                alignItems: 'center',
                gap: 14,
                minWidth: 214,
                opacity: isVisible ? pop * (isActive ? 1 : 0.8) : 0,
                transform: `translateX(${(1 - pop) * 34}px) scale(${isActive ? 1.05 : 0.97})`,
                transformOrigin: 'right center',
                padding: isDense ? '12px 22px 12px 16px' : '16px 26px 16px 18px',
                borderRadius: 20,
                backgroundColor: isActive ? 'rgba(24, 22, 20, 0.62)' : 'rgba(24, 22, 20, 0.28)',
                boxShadow: isActive ? '0 14px 34px rgba(0,0,0,0.32)' : '0 6px 18px rgba(0,0,0,0.14)',
              }}
            >
              <span
                style={{
                  width: isActive ? 7 : 4,
                  alignSelf: 'stretch',
                  minHeight: isDense ? 96 : 120,
                  borderRadius: 4,
                  backgroundColor: isActive ? '#F8E378' : 'rgba(255,255,255,0.55)',
                  flexShrink: 0,
                }}
              />
              <div
                style={{
                  display: 'flex',
                  flexDirection: 'column',
                  alignItems: 'flex-start',
                  gap: 4,
                }}
              >
                <span
                  style={{
                    fontFamily: 'Georgia, "Times New Roman", serif',
                    fontStyle: 'italic',
                    fontWeight: 700,
                    fontSize: labelFontSize,
                    lineHeight: 0.92,
                    color: isActive ? '#F8E378' : 'rgba(255,255,255,0.9)',
                    textShadow: '0 4px 14px rgba(0,0,0,0.45)',
                  }}
                >
                  {it.label}
                </span>
                <span
                  style={{
                    fontFamily: FONT_SERIF,
                    fontWeight: 900,
                    fontSize: keywordFontSize,
                    lineHeight: 1.08,
                    letterSpacing: '0.08em',
                    whiteSpace: 'nowrap',
                    color: isActive ? '#FFFFFF' : 'rgba(255,255,255,0.94)',
                    WebkitTextStroke: '2.5px rgba(24,22,20,0.78)',
                    paintOrder: 'stroke fill',
                    textShadow: '0 4px 16px rgba(0,0,0,0.52)',
                  }}
                >
                  {it.text}
                </span>
              </div>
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
          left: 96,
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

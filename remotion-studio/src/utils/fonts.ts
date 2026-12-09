import { useEffect, useState } from 'react';
import { continueRender, delayRender, staticFile } from 'remotion';

/** 项目内置统一普通字幕字体：方正粗金陵简体（remotion-studio/public/fonts/FZCuJinLJW.TTF） */
export const JINLING_FONT_FAMILY = 'FZCuJinLJW';
export const JINLING_FONT_STACK =
  "'FZCuJinLJW', 'STZhongsong', 'Songti SC', 'Noto Serif CJK SC', serif";

/** 普通字幕默认立体双层阴影（贴字锐影 + 柔和扩散投影） */
export const DEFAULT_SUBTITLE_SHADOW_CSS =
  '0 3px 6px rgba(0, 0, 0, 0.90), 0 6px 18px rgba(0, 0, 0, 0.68), 0 1px 2px rgba(0, 0, 0, 0.95)';

let jinlingLoadPromise: Promise<void> | null = null;

function ensureJinlingFontLoaded(): Promise<void> {
  if (typeof window === 'undefined' || typeof FontFace === 'undefined') {
    return Promise.resolve();
  }
  if (jinlingLoadPromise) {
    return jinlingLoadPromise;
  }

  const fontUrl = staticFile('fonts/FZCuJinLJW.TTF');
  // 注册覆盖 100..900 字重范围，避免 Chromium 对粗金陵体额外合成伪粗体破坏宋刻笔锋
  const face = new FontFace(JINLING_FONT_FAMILY, `url('${fontUrl}') format('truetype')`, {
    style: 'normal',
    weight: '100 900',
  });

  jinlingLoadPromise = face
    .load()
    .then((loaded) => {
      (document.fonts as unknown as { add: (f: FontFace) => void }).add(loaded);
      return document.fonts.ready.then(() => undefined);
    })
    .catch((err) => {
      console.warn('[fonts] Failed to load FZCuJinLJW.TTF, falling back to system serif:', err);
    });

  return jinlingLoadPromise;
}

/**
 * Remotion 渲染前阻塞等待项目内置字体（FZCuJinLJW.TTF）就绪，
 * 确保第 0 帧及并发 headless 渲染绝不回退到系统默认字体。
 */
export function useEnsureProjectFonts(): void {
  const [handle] = useState(() => delayRender('Loading project font FZCuJinLJW'));

  useEffect(() => {
    let cancelled = false;
    ensureJinlingFontLoaded().finally(() => {
      if (!cancelled) {
        continueRender(handle);
      }
    });
    return () => {
      cancelled = true;
    };
  }, [handle]);
}

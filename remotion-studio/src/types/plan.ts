export interface SafeZone {
  topPct: number;
  bottomPct: number;
  leftPct: number;
  rightPct: number;
}

export interface StylePalette {
  primary: string;
  accent: string;
  emphasis: string;
  textMain: string;
  textMuted?: string;
  stroke: string;
  surfaceDark: string;
  surfaceLight?: string;
}

export interface StyleTypography {
  fontFamily: string;
  displayFontFamily?: string;
  subtitleSizePx: number;
  calloutSizePx: number;
  cardTitleSizePx?: number;
  strokeWidthPx?: number;
  shadowCss?: string;
}

export interface SubtitlePreset {
  positionY_Pct: number;
  /** 推荐：双平台安全底边定位（距画布底边百分比，如 25 表示 480px@1920p），单行/双行均向上生长不掉入底部 UI */
  bottomAnchorPct?: number;
  /** 居中字幕最大像素宽度（1080p 下 <= 680px 可确保右侧不碰抖音/小红书点赞收藏栏） */
  maxWidthPx?: number;
  maxCharsPerLine: number;
  maxLines?: number;
  animation: 'pop' | 'karaoke' | 'fade_up' | 'slide' | 'none';
  keywordHighlightMode: 'color_scale' | 'bg_pill' | 'underline' | 'none';
  backgroundPill?: boolean;
  visualStyle?: 'bold_stroke' | 'serif_glass_bar';
  fontWeight?: number;
}

export interface PlanStyle {
  safeZone: SafeZone;
  palette: StylePalette;
  typography: StyleTypography;
  subtitlePreset: SubtitlePreset;
}

export interface WordToken {
  text: string;
  start: number;
  end: number;
}

export interface SubtitleItem {
  id: number;
  startSec: number;
  endSec: number;
  text: string;
  highlightWords?: string[];
  words?: WordToken[];
}

export interface CalloutItem {
  id: string;
  ruleId?: string;
  reason?: string;
  startSec: number;
  endSec: number;
  text: string;
  subtext?: string;
  badge?: string;
  style: 'impact_center' | 'hook_banner' | 'badge_pill' | 'step_counter' | 'quote_card';
  entryAnimation: 'spring_pop' | 'slam_in' | 'slide_left' | 'typewriter' | 'fade_up';
  placement: 'top' | 'upper_third' | 'center' | 'lower_third' | 'side_left' | 'side_right';
  accentColor?: string;
}

export interface CameraMotionItem {
  id: string;
  ruleId?: string;
  startSec: number;
  endSec: number;
  type: 'zoom_in' | 'zoom_out' | 'punch_in' | 'subtle_drift' | 'micro_shake';
  scaleFrom: number;
  scaleTo: number;
  originX?: number;
  originY?: number;
}

export interface VisualCardItem {
  id: string;
  ruleId?: string;
  reason?: string;
  startSec: number;
  endSec: number;
  layoutType:
    | 'top_card_overlay'
    | 'center_stat_card'
    | 'bullet_list_card'
    | 'split_compare'
    | 'broll_with_pip'
    | 'highlight_box';
  title: string;
  metric?: string;
  bullets?: string[];
  imageSrc?: string;
  dimBackdrop?: boolean;
}

export interface TransitionItem {
  id: string;
  ruleId?: string;
  atSec: number;
  type: 'hard_cut' | 'flash_white' | 'zoom_pulse' | 'wipe_slide' | 'glitch_rgb' | 'dim_focus';
  durationSec: number;
}

export interface PainCardItem {
  arcText: string;
  emoji: string;
  label: string;
  appearAtSec: number;
}

export interface CreamStageBullet {
  text: string;
  appearAtSec: number;
}

export interface CreamStageItem {
  id: string;
  ruleId?: string;
  reason?: string;
  startSec: number;
  endSec: number;
  kind:
    | 'pain_circle_dark'
    | 'hero_title_bar'
    | 'chapter_blur'
    | 'cream_board_pip'
    | 'diegetic_ui'
    | 'outro_follow_cta';
  /** pain_circle_dark */
  painCards?: PainCardItem[];
  /** hero_title_bar */
  heroTitle?: string;
  heroSubPills?: Array<{ text: string; appearAtSec: number }>;
  /** chapter_blur */
  chapterTitle?: string;
  /** cream_board_pip */
  headerBadge?: string;
  boardTitle?: string;
  boardEmoji?: string;
  bullets?: CreamStageBullet[];
  doDont?: {
    wrong: string;
    wrongAtSec: number;
    right: string;
    rightAtSec: number;
  };
  pinkHighlight?: string;
  pinkHighlightAtSec?: number;
  showRedArrows?: boolean;
  pipArcLabel?: string;
  /** diegetic_ui */
  uiVariant?: 'camera_rec' | 'audio_meter' | 'spotlight' | 'warning_tilt' | 'danmaku_rain';
  warningText?: string;
  danmakuItems?: Array<{ text: string; color?: string; row: number; delaySec: number }>;
  /** outro_follow_cta */
  avatarSrc?: string;
  ctaText?: string;
}

export interface EditorialStageItem {
  id: string;
  ruleId?: string;
  reason?: string;
  startSec: number;
  endSec: number;
  kind:
    | 'pain_blur_circle'
    | 'opening_promise'
    | 'chapter_intro'
    | 'bookmark'
    | 'shoulder_tags'
    | 'pink_quote'
    | 'backdrop_serif'
    | 'vertical_numerals'
    | 'contrast_morph'
    | 'interactive_outro';
  /** pain_blur_circle */
  arcTitle?: string;
  bottomEmotion?: string;
  /** opening_promise */
  promiseText?: string;
  /** chapter_intro */
  indexNumber?: string | number;
  chapterTitle?: string;
  /** bookmark */
  bookmarkLabel?: string;
  /** shoulder_tags */
  leftTag?: string;
  rightTag?: string;
  /** pink_quote */
  quoteText?: string;
  /** backdrop_serif */
  backdropMode?: 'top_arc' | 'side_vertical';
  backdropText?: string;
  backdropRightText?: string;
  /** vertical_numerals: 除字面报数外，排比/分点必须附带 2~4 字短关键词 text */
  numeralItems?: Array<{ label: string; text?: string; appearAtSec: number }>;
  /** contrast_morph */
  leftWord?: string;
  rightWord?: string;
  rightAppearAtSec?: number;
  /** interactive_outro */
  outroMain?: string;
  outroSub?: string;
}

export interface BrollClipItem {
  id: string;
  assetId?: string;
  sourceAbsPath?: string;
  /** Remotion public/ 相对路径，例如 media/broll/proj/b1.mp4 */
  src: string;
  mediaType: 'video' | 'image';
  orientation?: 'portrait' | 'landscape' | 'square';
  startSec: number;
  endSec: number;
  trimStartSec?: number;
  /** 自适应呈现方式：竖屏可 fullscreen，横屏/图片优先 top_card_with_pip 或 floating_window */
  presentation: 'fullscreen' | 'top_card_with_pip' | 'floating_window';
  kenBurns?: 'zoom_in' | 'zoom_out' | 'pan_left' | 'pan_right' | 'none';
  transition?: 'cut' | 'fade' | 'zoom_pop';
  captionBadge?: string;
  reason?: string;
}

export interface SfxCueItem {
  id: string;
  /** 对应 remotion-studio/public/sfx/sfx-index.json 中的音效 ID */
  sfxId: string;
  /** Remotion public/ 相对路径，例如 sfx/19_quick_whoosh_shua.wav */
  src: string;
  /** 目标卡点时间（秒） */
  atSec: number;
  /** start: 音效起音对齐 atSec；peak: 音效峰值 peakOffsetSec 对齐 atSec（自动前移起播） */
  alignMode?: 'start' | 'peak';
  /** 峰值偏移（秒），与 alignMode='peak' 配合使用 */
  peakOffsetSec?: number;
  /** 线性音量系数（默认 0.38，建议范围 0.25~0.50 以免压过口播人声） */
  volume?: number;
  playbackRate?: number;
  /** 可选最大播放时长（秒），截断末尾自动做 80ms 平滑淡出防爆音 */
  maxDurationSec?: number;
  category?: string;
  /** 绑定的视觉元素或语义节点，例如 editorial:ch1 / transition:t1 */
  bindTo?: string;
  reason?: string;
}

export interface TimelinePlan {
  planVersion: string;
  templateId: string;
  video: {
    src: string;
    width: number;
    height: number;
    fps: number;
    durationSec: number;
    sourceDurationSec?: number;
    faceFocusY?: number;
  };
  style: PlanStyle;
  subtitles: SubtitleItem[];
  callouts?: CalloutItem[];
  cameraMotions?: CameraMotionItem[];
  visualCards?: VisualCardItem[];
  transitions?: TransitionItem[];
  creamStages?: CreamStageItem[];
  editorialStages?: EditorialStageItem[];
  brollClips?: BrollClipItem[];
  sfxCues?: SfxCueItem[];
}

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
  visualStyle?: 'bold_stroke' | 'serif_glass_bar' | 'serif_outline_warm' | 'morandi_clean_ink' | 'matcha_pill_lime';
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

export interface CreamPhoneticChar {
  char: string;
  pinyin: string;
  /** 发音重点分类标签（如「平舌 s」「翘舌 sh」「后鼻 eng」「双唇 b」） */
  tag?: string;
  /** 语义色标：primary=玫瑰红高亮点，secondary=青黛对比点，neutral=常规暖炭 */
  tone?: 'primary' | 'secondary' | 'neutral';
}

export interface CreamPhoneticRound {
  startSec: number;
  endSec: number;
}

export interface CreamPhoneticWord {
  chars: CreamPhoneticChar[];
  /** 可选多遍领读时间窗（如跟读 3 遍），驱动逐字扫光与「跟读 1/3→3/3」进度胶囊 */
  rounds?: CreamPhoneticRound[];
  /** 底部发力/口型要点口诀 */
  tip?: string;
}

export interface CreamRecapRow {
  num: string;
  focus: string;
  word: string;
  pinyin: string;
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
  /** 四字/多字拼音跟读课件卡（带调拼音 + 发音部位色标 + 逐遍跟读高亮） */
  phoneticWord?: CreamPhoneticWord;
  /** 多词汇总打卡存图卡（适合片尾高收藏复盘笔记） */
  recapGrid?: CreamRecapRow[];
  /** 右下圆形人物画中画尺寸与垂直位置微调 */
  pipDiameter?: number;
  pipTopPct?: number;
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

export type DialogueAvatarPreset = 'female_warm' | 'female_bob' | 'male_colleague' | 'host_reply';

export interface DialogueQuoteLine {
  text: string;
  /** 本行中以香槟奶金 #F3E8B8 高亮的关键词（可多个） */
  highlights?: string[];
  appearAtSec?: number;
}

export interface DialogueStageItem {
  id: string;
  ruleId?: string;
  reason?: string;
  startSec: number;
  endSec: number;
  kind:
    | 'topic_corner_header'
    | 'opening_hero_serif'
    | 'flank_backdrop_serif'
    | 'chapter_typewriter'
    | 'dialogue_compare_stage'
    | 'serif_quote_callout'
    | 'verdict_equation';
  /** 是否在激活期间自动隐藏底部小号主字幕，防止大字/对话泡与小字幕重复（默认除 corner/hero/flank 外为 true） */
  hideMainSubtitle?: boolean;
  /** topic_corner_header（右上常驻双行主题） */
  topLine?: string;
  bottomLine?: string;
  /** opening_hero_serif（开场胸前渐变大宋体） */
  heroText?: string;
  /** flank_backdrop_serif（人脸左右两侧香槟金景深大字，2字最佳） */
  leftChar?: string;
  rightChar?: string;
  /** chapter_typewriter（模糊底+左上圆框博主+银白编号+发光细线打字机章节卡） */
  chapterNum?: string;
  line1?: string;
  line2?: string;
  /** 章节标题中以香槟奶金高亮的关键词 */
  titleHighlights?: string[];
  /** dialogue_compare_stage（情景对话对比舞台：提问泡 -> 普通回答红线划掉下沉 -> 高情商回答鎏金展开） */
  promptText?: string;
  promptAtSec?: number;
  promptDurationSec?: number;
  promptAvatar?: DialogueAvatarPreset;
  ordinaryText?: string;
  ordinaryAtSec?: number;
  ordinaryDurationSec?: number;
  /** 普通回答出现时的轻柔旁白提示，例如「普通人可能只会说」 */
  ordinaryCaption?: string;
  ordinaryCaptionAtSec?: number;
  betterText?: string;
  betterAtSec?: number;
  betterDurationSec?: number;
  /** 高情商回答切入前的旁白提示，例如「高情商的场面话会说」 */
  betterCaption?: string;
  betterCaptionAtSec?: number;
  replyAvatar?: DialogueAvatarPreset;
  /** serif_quote_callout（实拍胸前大宋体金句/错落双行高光金句） */
  quoteLines?: DialogueQuoteLine[];
  quoteSizeMode?: 'hero' | 'parallel';
  /** verdict_equation（概念纠偏不等式，如 口无遮拦 ≠ 真诚） */
  leftTerm?: string;
  operator?: '≠' | '=' | '→';
  rightTerm?: string;
}

export type MorandiPaletteId = 'slate_blush' | 'mist_blue_mint' | 'sage_cream';

export interface LandscapeConfig {
  /** 由 scripts/select_adaptive_palette.py 自动选出（或手动覆盖）的 3 套莫兰迪渐变配色之一 */
  paletteId: MorandiPaletteId;
  paletteReason?: string;
  /** 原片实际宽高比（width / height，如 16:9=1.778、4:3=1.333、1:1=1.0），自动适配中窗尺寸与圆框缩放，防裁切防遮挡 */
  sourceAspectRatio?: number;
  /** 顶部默认常驻双行标题（第一行胶囊 + 第二行粗黑大字；可被 header_banner 随章节动态覆盖） */
  defaultBadgeText?: string;
  defaultTitleText?: string;
  /** 可选轻副标（默认留空，杜绝原片个人水印） */
  defaultSubline?: string;
}

export interface LandscapeFloatingTag {
  text: string;
  side: 'left' | 'right';
  topPct: number;
  appearAtSec: number;
}

export interface LandscapeThoughtRow {
  quote: string;
  englishSub?: string;
  side: 'left' | 'right';
  appearAtSec: number;
}

export interface LandscapeMemoCard {
  title: string;
  englishSub?: string;
  icon?: 'record' | 'review' | 'focus' | 'repeat' | 'chat' | 'script' | 'spark';
  appearAtSec: number;
}

export interface LandscapeStageItem {
  id: string;
  ruleId?: string;
  reason?: string;
  startSec: number;
  endSec: number;
  kind:
    | 'header_banner'
    | 'inframe_kinetic_hook'
    | 'broll_stage'
    | 'thought_bubbles_stage'
    | 'memo_checklist_stage'
    | 'chapter_blur_banner'
    | 'inframe_blur_quote'
    | 'dual_window_compare';
  /** 激活时是否自动隐藏底部主字幕（默认 thought_bubbles_stage / memo_checklist_stage / chapter_blur_banner 为 true） */
  hideMainSubtitle?: boolean;
  /** header_banner */
  badgeText?: string;
  titleText?: string;
  subline?: string;
  /** inframe_kinetic_hook */
  hookMode?: 'flank_keyword' | 'quote_ribbon' | 'floating_tags' | 'viewfinder_rec';
  leftChar?: string;
  rightChar?: string;
  bubbleText?: string;
  bubbleAtSec?: number;
  ribbonLead?: string;
  ribbonText?: string;
  floatingTags?: LandscapeFloatingTag[];
  /** broll_stage */
  brollSrc?: string;
  brollMediaType?: 'video' | 'image';
  brollTrimStartSec?: number;
  leftBadge?: string;
  centerOverlayQuote?: string;
  centerOverlayAtSec?: number;
  /** thought_bubbles_stage */
  thoughtRows?: LandscapeThoughtRow[];
  /** memo_checklist_stage */
  memoCards?: LandscapeMemoCard[];
  /** chapter_blur_banner */
  chapterLabel?: string;
  chapterTitle?: string;
  chapterSubPill?: string;
  /** inframe_blur_quote */
  quoteText?: string;
  quoteEnglish?: string;
  /** dual_window_compare */
  topWindowLabel?: string;
  topWindowSrc?: string;
  topWindowMediaType?: 'video' | 'image';
  bottomWindowLabel?: string;
  bottomWindowSrc?: string;
  bottomWindowMediaType?: 'video' | 'image';
}

export type LiveCinemaThemeId =
  | 'sapphire_gold'
  | 'obsidian_gold'
  | 'champagne_ivory'
  | 'emerald_slate'
  | 'titanium_ice';

export interface GalaBreakdownStep {
  stepNum: string;
  startSec: number;
  endSec: number;
  tag: string;
  insight: string;
}

export type FreezeIntroThemePreset =
  | 'sapphire_gold'
  | 'obsidian_gold'
  | 'champagne_ivory'
  | 'emerald_slate'
  | 'titanium_ice'
  | 'warm_editorial';

export interface PortraitFreezeIntro {
  /** 在原视频中触发定格的时间点（秒） */
  freezeAtSec: number;
  /** 原视频精确帧号（优先使用整数帧确保 0 帧误差无缝衔接） */
  freezeFrame?: number;
  /** 定格介绍动画持续时长（秒，建议 3.0~3.4s） */
  durationSec: number;
  /** 定格原画背景帧（Remotion public/ 相对路径） */
  bgSrc: string;
  /** 同分辨率透明底纯白描边人物抠图 PNG（Remotion public/ 相对路径） */
  portraitSrc: string;
  /** 人物向左平滑位移的百分比（相对容器宽度，横屏默认 -30，竖屏默认 -24） */
  shiftLeftPct?: number;
  /** 人物定格期间的轻缩放系数（默认 0.99） */
  portraitScale?: number;
  /** 可选主题预设（默认跟随 liveCinemaConfig.themeId 或 warm_editorial） */
  themePreset?: FreezeIntroThemePreset;
  /** 右侧介绍主名称（如「主讲老师 / 嘉宾姓名」） */
  name: string;
  /** 可选顶部轻副标 */
  eyebrow?: string;
  /** 右侧逐行展示的头衔列表 */
  credentials: string[];
  /** 压轴高亮资历徽章（如「主持15余年、1500多场」） */
  highlightCredential?: string;
}

export type LiveCinemaFreezeIntro = PortraitFreezeIntro;

export interface LiveCinemaConfig {
  /** 5 套影院级现场装裱配色（可由 scripts/select_live_theme.py 自动推荐，默认 sapphire_gold） */
  themeId?: LiveCinemaThemeId;
  themeReason?: string;
  /** 原片实际宽高比（width / height，支持 2.39:1 / 16:9 / 3:2 / 4:3 / 1:1 自适应零暴裁） */
  sourceAspectRatio?: number;
  /** 顶部场景眉标（如「现场主持拆解 · 2026 启幕盛典」/「发布会高光 · 幕后观察」） */
  eventEyebrow: string;
  /** 顶部主标题第一行（衬线纯白） */
  titleLine1: string;
  /** 顶部主标题第二行（金属高光渐变，可选留空） */
  titleLine2?: string;
  /** 拆解/导览卡步骤前缀，默认「拆解」，也可设为「看点」「现场」「观点」「幕后」 */
  stepBadgePrefix?: string;
  /** 可选：真定格人物抠图白描边介绍动画（在 freezeAtSec 冻结时间轴并在动画后无缝续播） */
  freezeIntro?: LiveCinemaFreezeIntro;
  /** 实时导览/拆解步骤列表；若为空数组则自动切换为无卡片纯享宽银幕布局 */
  steps: GalaBreakdownStep[];
}

export type GalaConfig = LiveCinemaConfig;

export interface GalaCountdownBeat {
  label: string;
  atSec: number;
  endSec: number;
}

export interface GalaFlankTag {
  text: string;
  side: 'left' | 'right';
  topPct: number;
  appearAtSec: number;
}

export interface LiveCinemaStageItem {
  id: string;
  ruleId?: string;
  reason?: string;
  startSec: number;
  endSec: number;
  kind:
    | 'countdown_pulse'
    | 'gold_quote_whisper'
    | 'quote_whisper'
    | 'key_pillar_tags'
    | 'speaker_lower_third'
    | 'stat_callout';
  /** countdown_pulse */
  countdownBeats?: GalaCountdownBeat[];
  countdownSide?: 'left' | 'right';
  /** quote_whisper / gold_quote_whisper */
  whisperMain?: string;
  whisperSub?: string;
  whisperSide?: 'left' | 'right';
  /** key_pillar_tags */
  pillarTags?: GalaFlankTag[];
  /** speaker_lower_third（嘉宾名片 / 现场地点机位角标） */
  speakerName?: string;
  speakerRole?: string;
  lowerThirdSide?: 'left' | 'right';
  /** stat_callout（现场核心数据 / 关键事实轻徽标） */
  statValue?: string;
  statLabel?: string;
  statSide?: 'left' | 'right';
  statTopPct?: number;
}

export type GalaStageItem = LiveCinemaStageItem;

export interface MatchaDeckConfig {
  /** 是否在画报态圆框旁显示随全片进度生长的小嫩芽微标（默认 true） */
  showSproutProgress?: boolean;
  /** 圆框 PIP 人脸纵向焦点百分比（默认 22，确保完整包含头顶） */
  faceFocusY?: number;
  /** 圆框 PIP 水平对齐方式（按画面留白评估：center / right，竖屏上方卡片布局默认 center） */
  pipAlign?: 'center' | 'right';
  /** 圆框 PIP 直径（像素，竖屏推荐 360~390，横屏推荐 210~240） */
  pipDiameter?: number;
  /** 圆框内人物缩放系数（默认 1.06，防止切头顶） */
  pipZoom?: number;
  /** 若原片底部深色区已有旧内嵌字幕，在实拍态开启底部黑幕羽化遮罩避免双字幕重影（默认 false） */
  maskBurnedInSubtitle?: boolean;
}

export interface MatchaStageItem {
  id: string;
  ruleId?: string;
  reason?: string;
  startSec: number;
  endSec: number;
  kind:
    | 'live_sticky_tags'
    | 'stat_counter_board'
    | 'quote_stack_dark'
    | 'step_checklist_light'
    | 'price_compare_dark'
    | 'growth_timeline_light'
    | 'calendar_flip_light'
    | 'mindmap_orbit_light'
    | 'card_grid_light'
    | 'hero_verdict_banner'
    | 'media_showcase_board'
    | 'phonetic_word_deck';
  /** 画报底色主题（实拍浮贴模式自动忽略） */
  theme?: 'light_matcha' | 'dark_forest';
  /** 单幕级圆框位置/尺寸覆盖（根据本幕实际构图留白按需指定） */
  pipAlign?: 'center' | 'right';
  pipDiameter?: number;
  pipBottomPct?: number;
  pipZoom?: number;
  /** live_sticky_tags：全屏实拍上的倾斜便利贴 + 状态胶囊 / 否定红叉 / 红线划除 */
  stickyTheme?: 'light' | 'dark';
  stickyEyebrow?: string;
  stickyTitle?: string;
  stickyUnderline?: boolean;
  stickyBottomPill?: string;
  /** 竖屏实拍浮贴垂直起点微调（默认 46.5，若人物下巴偏低可设为 50.5~51.5 绝不触碰下巴） */
  liveTopPct?: number;
  sidePills?: Array<{ text: string; tone?: 'dark' | 'light'; mark?: 'check' | 'cross' | 'up' | 'none'; appearAtSec?: number }>;
  rejectStack?: Array<{ text: string; appearAtSec?: number; crossAtSec?: number }>;
  strikeMyth?: { text: string; strikeAtSec?: number };
  /** stat_counter_board：深森绿滚动数字指标 + 双环圆形印章 */
  metricLabel?: string;
  metricTarget?: number;
  metricSuffix?: string;
  topMetrics?: Array<{ label: string; value: string; active?: boolean }>;
  stampLine1?: string;
  stampLine2?: string;
  /** quote_stack_dark：深森绿斜向词墙 + 倾斜私信/证言叠卡 */
  watermarkWords?: string[];
  quotes?: Array<{ badge?: string; text: string; highlight?: string; appearAtSec?: number }>;
  /** step_checklist_light：浅抹茶纸大标题 + 倾斜 01/02/03 编号步骤条 */
  headline?: string;
  steps?: Array<{ num: string; text: string; appearAtSec?: number }>;
  /** price_compare_dark：刻度尺荧光绿大价签 + 倾斜生活类比卡 */
  priceLabel?: string;
  pricePrefix?: string;
  priceValue?: string;
  priceUnit?: string;
  analogyEyebrow?: string;
  analogyTitle?: string;
  analogySub?: string;
  analogyAtSec?: number;
  /** growth_timeline_light：起点便签 + 动画上升折线 + 彩色节点胶囊 + 结果卡 */
  originTop?: string;
  originTitle?: string;
  milestones?: Array<{ text: string; color?: 'lime' | 'peach' | 'sky'; appearAtSec?: number }>;
  outcomeTitle?: string;
  outcomeSub?: string;
  outcomeAtSec?: number;
  /** calendar_flip_light：翻页桌面日历 + 右侧产出成果卡 */
  calendarDays?: string[];
  outputBadge?: string;
  outputAtSec?: number;
  /** mindmap_orbit_light：有机曲线发散思维导图 */
  mindmapTitle?: string;
  mindmapNodes?: string[];
  /** card_grid_light：2x2 倾斜场景卡片矩阵 */
  gridCards?: Array<{ text: string; appearAtSec?: number }>;
  /** hero_verdict_banner：居中发光抹茶星芒定论横幅 */
  verdictText?: string;
  /** media_showcase_board：网格舞台截图/插画画框 + 悬浮标签 */
  mediaSrc?: string;
  mediaTags?: Array<{ text: string; tone?: 'dark' | 'lime' | 'red'; appearAtSec?: number }>;
  /** phonetic_word_deck：森系抹茶/深森绿双主题四字拼音跟读卡（带多遍跟读扫光） */
  phoneticBadge?: string;
  phoneticWord?: CreamPhoneticWord;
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
  dialogueStages?: DialogueStageItem[];
  landscapeConfig?: LandscapeConfig;
  landscapeStages?: LandscapeStageItem[];
  liveCinemaConfig?: LiveCinemaConfig;
  liveCinemaStages?: LiveCinemaStageItem[];
  galaConfig?: GalaConfig;
  galaStages?: GalaStageItem[];
  matchaConfig?: MatchaDeckConfig;
  matchaStages?: MatchaStageItem[];
  /** 跨模板全局通用：真定格人物抠图白描边出场介绍动画（支持竖屏 9:16 全屏与横屏视窗） */
  freezeIntro?: PortraitFreezeIntro;
  brollClips?: BrollClipItem[];
  sfxCues?: SfxCueItem[];
}

import {
  AnimationIntensity,
  ArtworkShape,
  ControlButtonStyle,
  DEFAULT_THEME_CUSTOMIZATION,
  PlayerThemeId,
  ThemeCustomization,
  VisualizerStyle,
} from '../types/media';

export interface PlayerThemeBlueprint {
  id: PlayerThemeId;
  number: string;
  name: string;
  subtitle: string;
  palette: [string, string, string, string];
  supportsBackgroundOverride: boolean;
  supportsDynamicArtwork: boolean;
  hasGlowEffects: boolean;
  hasGridBackdrop?: boolean;
  rotateArtworkByDefault?: boolean;
  surfaces: {
    appBg: string;
    cardBg: string;
    elevatedBg: string;
    border: string;
    glassStart: string;
    glassEnd: string;
    glassBorder: string;
    nowPlayingGradient: string;
  };
  accent: {
    primary: string;
    hover: string;
    fgDark: string;
    fgLight: string;
    secondary: string;
    ctaText: string;
    glow: string;
  };
  typography: {
    displayFont: 'outfit' | 'serif' | 'mono' | 'sans';
    titleClass: string;
    metaClass: string;
  };
  defaults: {
    artworkShape: ArtworkShape;
    buttonStyle: ControlButtonStyle;
    visualizerStyle: VisualizerStyle;
    animationIntensity: AnimationIntensity;
  };
}

export interface ResolvedPlayerTheme {
  blueprint: PlayerThemeBlueprint;
  id: PlayerThemeId;
  name: string;
  subtitle: string;
  accentPrimary: string;
  accentHover: string;
  accentFgDark: string;
  accentFgLight: string;
  accentSecondary: string;
  accentSoft: string;
  accentBorder: string;
  accentRgb: string;
  ctaText: string;
  accentGlow: string;
  backgroundColor: string;
  cardBg: string;
  elevatedBg: string;
  border: string;
  glassStart: string;
  glassEnd: string;
  glassBorder: string;
  nowPlayingGradient: string;
  artworkShape: ArtworkShape;
  buttonStyle: ControlButtonStyle;
  visualizerStyle: VisualizerStyle;
  animationIntensity: AnimationIntensity;
  isAmoled: boolean;
  hasCustomOverrides: boolean;
}

export const PLAYER_THEMES: PlayerThemeBlueprint[] = [
  {
    id: 'midnight-purple',
    number: '01',
    name: 'Midnight Purple',
    subtitle: 'Deep obsidian canvas with electric violet glow',
    palette: ['#09090D', '#191326', '#A276FF', '#C084FC'],
    supportsBackgroundOverride: true,
    supportsDynamicArtwork: true,
    hasGlowEffects: true,
    rotateArtworkByDefault: true,
    surfaces: {
      appBg: '#09090D',
      cardBg: '#14121D',
      elevatedBg: '#1E1A2B',
      border: 'rgba(162, 118, 255, 0.2)',
      glassStart: 'rgba(22, 18, 36, 0.78)',
      glassEnd: 'rgba(11, 9, 18, 0.7)',
      glassBorder: 'rgba(192, 132, 252, 0.24)',
      nowPlayingGradient:
        'radial-gradient(circle at 50% 18%, rgba(162, 118, 255, 0.3) 0%, rgba(18, 12, 34, 0.94) 50%, #09090D 100%)',
    },
    accent: {
      primary: '#8B5CF6',
      hover: '#7C3AED',
      fgDark: '#C084FC',
      fgLight: '#7C3AED',
      secondary: '#A276FF',
      ctaText: '#FFFFFF',
      glow: 'rgba(162, 118, 255, 0.45)',
    },
    typography: {
      displayFont: 'outfit',
      titleClass: 'font-display tracking-tight font-bold',
      metaClass: 'tracking-wide',
    },
    defaults: {
      artworkShape: 'rounded',
      buttonStyle: 'glow',
      visualizerStyle: 'waveform',
      animationIntensity: 'full',
    },
  },
  {
    id: 'amoled-black',
    number: '02',
    name: 'AMOLED Black',
    subtitle: 'Pure #000000 monochrome luxury for OLED screens',
    palette: ['#000000', '#0A0A0C', '#FFFFFF', '#71717A'],
    supportsBackgroundOverride: false,
    supportsDynamicArtwork: false,
    hasGlowEffects: false,
    rotateArtworkByDefault: false,
    surfaces: {
      appBg: '#000000',
      cardBg: '#000000',
      elevatedBg: '#0D0D10',
      border: 'rgba(255, 255, 255, 0.14)',
      glassStart: 'rgba(0, 0, 0, 0.92)',
      glassEnd: 'rgba(0, 0, 0, 0.88)',
      glassBorder: 'rgba(255, 255, 255, 0.16)',
      nowPlayingGradient: 'linear-gradient(180deg, #000000 0%, #000000 100%)',
    },
    accent: {
      primary: '#FFFFFF',
      hover: '#E4E4E7',
      fgDark: '#FFFFFF',
      fgLight: '#18181B',
      secondary: '#A1A1AA',
      ctaText: '#000000',
      glow: 'rgba(255, 255, 255, 0.12)',
    },
    typography: {
      displayFont: 'sans',
      titleClass: 'font-display tracking-tight font-semibold',
      metaClass: 'text-[#A1A1AA]',
    },
    defaults: {
      artworkShape: 'sharp',
      buttonStyle: 'monochrome',
      visualizerStyle: 'pulse',
      animationIntensity: 'minimal',
    },
  },
  {
    id: 'ocean-blue',
    number: '03',
    name: 'Ocean Blue',
    subtitle: 'Deep navy clarity with fluid sapphire waves',
    palette: ['#061121', '#0D223D', '#0284C7', '#38BDF8'],
    supportsBackgroundOverride: true,
    supportsDynamicArtwork: true,
    hasGlowEffects: true,
    rotateArtworkByDefault: false,
    surfaces: {
      appBg: '#061121',
      cardBg: '#0C1C33',
      elevatedBg: '#122947',
      border: 'rgba(56, 189, 248, 0.2)',
      glassStart: 'rgba(11, 29, 54, 0.78)',
      glassEnd: 'rgba(6, 17, 33, 0.72)',
      glassBorder: 'rgba(125, 211, 252, 0.22)',
      nowPlayingGradient:
        'radial-gradient(circle at 50% 16%, rgba(56, 189, 248, 0.24) 0%, rgba(10, 29, 54, 0.95) 54%, #050E1B 100%)',
    },
    accent: {
      primary: '#0284C7',
      hover: '#0369A1',
      fgDark: '#38BDF8',
      fgLight: '#0284C7',
      secondary: '#7DD3FC',
      ctaText: '#FFFFFF',
      glow: 'rgba(56, 189, 248, 0.38)',
    },
    typography: {
      displayFont: 'sans',
      titleClass: 'font-display tracking-tight font-semibold',
      metaClass: 'text-sky-200/75',
    },
    defaults: {
      artworkShape: 'rounded',
      buttonStyle: 'glass',
      visualizerStyle: 'waveform',
      animationIntensity: 'full',
    },
  },
  {
    id: 'sunset-orange',
    number: '04',
    name: 'Sunset Orange',
    subtitle: 'Warm charcoal backdrop with radiant amber horizon',
    palette: ['#141010', '#241814', '#F97316', '#FBBF24'],
    supportsBackgroundOverride: true,
    supportsDynamicArtwork: true,
    hasGlowEffects: true,
    rotateArtworkByDefault: false,
    surfaces: {
      appBg: '#141010',
      cardBg: '#1E1715',
      elevatedBg: '#2A201C',
      border: 'rgba(251, 146, 60, 0.22)',
      glassStart: 'rgba(34, 22, 18, 0.8)',
      glassEnd: 'rgba(20, 14, 13, 0.74)',
      glassBorder: 'rgba(251, 191, 36, 0.24)',
      nowPlayingGradient:
        'radial-gradient(circle at 50% 18%, rgba(249, 115, 22, 0.28) 0%, rgba(42, 22, 16, 0.92) 48%, #141010 100%)',
    },
    accent: {
      primary: '#EA580C',
      hover: '#C2410C',
      fgDark: '#FB923C',
      fgLight: '#EA580C',
      secondary: '#FBBF24',
      ctaText: '#FFFFFF',
      glow: 'rgba(249, 115, 22, 0.45)',
    },
    typography: {
      displayFont: 'outfit',
      titleClass: 'font-display tracking-tight font-bold',
      metaClass: 'text-amber-100/75',
    },
    defaults: {
      artworkShape: 'rounded',
      buttonStyle: 'glow',
      visualizerStyle: 'bars',
      animationIntensity: 'full',
    },
  },
  {
    id: 'rose-gold',
    number: '05',
    name: 'Rose Gold',
    subtitle: 'Deep burgundy elegance with brushed rose metallic trim',
    palette: ['#180A11', '#26111B', '#D98A92', '#F4C6CA'],
    supportsBackgroundOverride: true,
    supportsDynamicArtwork: true,
    hasGlowEffects: true,
    rotateArtworkByDefault: false,
    surfaces: {
      appBg: '#180A11',
      cardBg: '#24101A',
      elevatedBg: '#301723',
      border: 'rgba(232, 180, 184, 0.24)',
      glassStart: 'rgba(38, 16, 27, 0.8)',
      glassEnd: 'rgba(24, 10, 17, 0.74)',
      glassBorder: 'rgba(244, 198, 202, 0.24)',
      nowPlayingGradient:
        'radial-gradient(circle at 50% 16%, rgba(217, 138, 146, 0.25) 0%, rgba(43, 16, 29, 0.94) 52%, #15080F 100%)',
    },
    accent: {
      primary: '#C9727B',
      hover: '#B55D67',
      fgDark: '#F2B8BE',
      fgLight: '#BE5A66',
      secondary: '#F5D0D3',
      ctaText: '#FFFFFF',
      glow: 'rgba(232, 180, 184, 0.36)',
    },
    typography: {
      displayFont: 'serif',
      titleClass: 'font-serif-editorial tracking-tight font-semibold',
      metaClass: 'text-rose-100/75',
    },
    defaults: {
      artworkShape: 'rounded',
      buttonStyle: 'glass',
      visualizerStyle: 'halo',
      animationIntensity: 'subtle',
    },
  },
  {
    id: 'forest-green',
    number: '06',
    name: 'Forest Green',
    subtitle: 'Deep pine serenity with calm emerald acoustics',
    palette: ['#07130D', '#0E2017', '#10B981', '#6EE7B7'],
    supportsBackgroundOverride: true,
    supportsDynamicArtwork: true,
    hasGlowEffects: true,
    rotateArtworkByDefault: false,
    surfaces: {
      appBg: '#07130D',
      cardBg: '#0E1F16',
      elevatedBg: '#152C20',
      border: 'rgba(52, 211, 153, 0.2)',
      glassStart: 'rgba(13, 33, 23, 0.78)',
      glassEnd: 'rgba(7, 19, 13, 0.72)',
      glassBorder: 'rgba(110, 231, 183, 0.22)',
      nowPlayingGradient:
        'radial-gradient(circle at 50% 18%, rgba(16, 185, 129, 0.22) 0%, rgba(11, 31, 22, 0.94) 55%, #06110B 100%)',
    },
    accent: {
      primary: '#059669',
      hover: '#047857',
      fgDark: '#34D399',
      fgLight: '#059669',
      secondary: '#6EE7B7',
      ctaText: '#FFFFFF',
      glow: 'rgba(16, 185, 129, 0.36)',
    },
    typography: {
      displayFont: 'sans',
      titleClass: 'font-display tracking-tight font-semibold',
      metaClass: 'text-emerald-100/70',
    },
    defaults: {
      artworkShape: 'rounded',
      buttonStyle: 'glass',
      visualizerStyle: 'pulse',
      animationIntensity: 'subtle',
    },
  },
  {
    id: 'cyber-neon',
    number: '07',
    name: 'Cyber Neon',
    subtitle: 'High-contrast synth grid with cyan and magenta energy',
    palette: ['#05070B', '#0D111A', '#00F5D4', '#FF2A85'],
    supportsBackgroundOverride: true,
    supportsDynamicArtwork: false,
    hasGlowEffects: true,
    hasGridBackdrop: true,
    rotateArtworkByDefault: false,
    surfaces: {
      appBg: '#05070B',
      cardBg: '#0C1018',
      elevatedBg: '#131A26',
      border: 'rgba(0, 245, 212, 0.28)',
      glassStart: 'rgba(10, 14, 24, 0.84)',
      glassEnd: 'rgba(5, 7, 11, 0.78)',
      glassBorder: 'rgba(0, 245, 212, 0.32)',
      nowPlayingGradient:
        'radial-gradient(circle at 22% 18%, rgba(0, 245, 212, 0.2) 0%, transparent 45%), radial-gradient(circle at 80% 25%, rgba(255, 42, 133, 0.18) 0%, #05070B 60%)',
    },
    accent: {
      primary: '#00D2B8',
      hover: '#00B8A0',
      fgDark: '#00F5D4',
      fgLight: '#0284C7',
      secondary: '#FF2A85',
      ctaText: '#05070B',
      glow: 'rgba(0, 245, 212, 0.45)',
    },
    typography: {
      displayFont: 'mono',
      titleClass: 'font-display tracking-wider font-bold',
      metaClass: 'font-mono text-cyan-200/75',
    },
    defaults: {
      artworkShape: 'sharp',
      buttonStyle: 'tech',
      visualizerStyle: 'bars',
      animationIntensity: 'full',
    },
  },
  {
    id: 'liquid-glass',
    number: '08',
    name: 'Liquid Glass',
    subtitle: 'Translucent midnight sapphire layers with optical depth',
    palette: ['#090D16', '#131B2E', '#1D4ED8', '#60A5FA'],
    supportsBackgroundOverride: true,
    supportsDynamicArtwork: true,
    hasGlowEffects: true,
    rotateArtworkByDefault: false,
    surfaces: {
      appBg: '#09090D',
      cardBg: '#141926',
      elevatedBg: '#1C2438',
      border: 'rgba(147, 197, 253, 0.18)',
      glassStart: 'rgba(19, 27, 46, 0.72)',
      glassEnd: 'rgba(11, 15, 26, 0.62)',
      glassBorder: 'rgba(147, 197, 253, 0.2)',
      nowPlayingGradient:
        'radial-gradient(circle at 50% 18%, rgba(37, 99, 235, 0.26) 0%, rgba(11, 16, 30, 0.94) 55%, #09090D 100%)',
    },
    accent: {
      primary: '#1D4ED8',
      hover: '#1E40AF',
      fgDark: '#60A5FA',
      fgLight: '#1D4ED8',
      secondary: '#3B82F6',
      ctaText: '#FFFFFF',
      glow: 'rgba(59, 130, 246, 0.4)',
    },
    typography: {
      displayFont: 'outfit',
      titleClass: 'font-display tracking-tight font-bold',
      metaClass: 'text-[#A1A1AA]',
    },
    defaults: {
      artworkShape: 'floating',
      buttonStyle: 'glass',
      visualizerStyle: 'bars',
      animationIntensity: 'full',
    },
  },
];

export const THEME_ACCENT_SWATCHES = [
  { color: '#1D4ED8', label: 'Dark Blue' },
  { color: '#8B5CF6', label: 'Electric Violet' },
  { color: '#38BDF8', label: 'Ocean Cyan' },
  { color: '#EA580C', label: 'Sunset Amber' },
  { color: '#C9727B', label: 'Rose Gold' },
  { color: '#059669', label: 'Forest Emerald' },
  { color: '#00F5D4', label: 'Cyber Mint' },
  { color: '#FFFFFF', label: 'Pure White' },
];

export const THEME_BACKGROUND_SWATCHES = [
  { color: '#09090D', label: 'Obsidian' },
  { color: '#061121', label: 'Deep Navy' },
  { color: '#141010', label: 'Warm Charcoal' },
  { color: '#180A11', label: 'Burgundy' },
  { color: '#07130D', label: 'Deep Pine' },
  { color: '#05070B', label: 'Void Slate' },
];

export function hexToRgbTuple(hex: string): [number, number, number] {
  const clean = hex.replace('#', '').trim();
  const full =
    clean.length === 3
      ? clean
          .split('')
          .map((c) => c + c)
          .join('')
      : clean.padEnd(6, '0').slice(0, 6);
  const num = parseInt(full, 16);
  if (Number.isNaN(num)) return [29, 78, 216];
  return [(num >> 16) & 255, (num >> 8) & 255, num & 255];
}

export function rgbTupleToHex(r: number, g: number, b: number): string {
  const clamp = (n: number) => Math.max(0, Math.min(255, Math.round(n)));
  return (
    '#' +
    [clamp(r), clamp(g), clamp(b)]
      .map((x) => x.toString(16).padStart(2, '0'))
      .join('')
  );
}

export function getRelativeLuminance(hex: string): number {
  const [r, g, b] = hexToRgbTuple(hex).map((v) => {
    const s = v / 255;
    return s <= 0.03928 ? s / 12.92 : Math.pow((s + 0.055) / 1.055, 2.4);
  });
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
}

export function adjustHexBrightness(hex: string, factor: number): string {
  const [r, g, b] = hexToRgbTuple(hex);
  if (factor >= 0) {
    return rgbTupleToHex(
      r + (255 - r) * factor,
      g + (255 - g) * factor,
      b + (255 - b) * factor
    );
  }
  const f = 1 + factor;
  return rgbTupleToHex(r * f, g * f, b * f);
}

export function getThemeBlueprint(id: PlayerThemeId): PlayerThemeBlueprint {
  return PLAYER_THEMES.find((t) => t.id === id) ?? PLAYER_THEMES[PLAYER_THEMES.length - 1];
}

export function resolvePlayerTheme(
  themeId: PlayerThemeId,
  customization?: Partial<ThemeCustomization> | null
): ResolvedPlayerTheme {
  const blueprint = getThemeBlueprint(themeId);
  const custom: ThemeCustomization = {
    ...DEFAULT_THEME_CUSTOMIZATION,
    ...(customization ?? {}),
  };

  const accentPrimary = custom.accentColor || blueprint.accent.primary;
  const hasCustomAccent = Boolean(custom.accentColor);
  const [ar, ag, ab] = hexToRgbTuple(accentPrimary);
  const accentLum = getRelativeLuminance(accentPrimary);

  const accentHover = hasCustomAccent
    ? accentLum > 0.7
      ? adjustHexBrightness(accentPrimary, -0.14)
      : adjustHexBrightness(accentPrimary, -0.18)
    : blueprint.accent.hover;

  const accentFgDark = hasCustomAccent
    ? accentLum < 0.25
      ? adjustHexBrightness(accentPrimary, 0.38)
      : accentPrimary
    : blueprint.accent.fgDark;

  const accentFgLight = hasCustomAccent
    ? accentLum > 0.65
      ? adjustHexBrightness(accentPrimary, -0.55)
      : accentPrimary
    : blueprint.accent.fgLight;

  const accentSecondary = hasCustomAccent
    ? adjustHexBrightness(accentPrimary, 0.25)
    : blueprint.accent.secondary;

  const ctaText = hasCustomAccent
    ? accentLum > 0.55
      ? '#09090D'
      : '#FFFFFF'
    : blueprint.accent.ctaText;

  const accentSoft = `rgba(${ar}, ${ag}, ${ab}, ${blueprint.id === 'amoled-black' && !hasCustomAccent ? 0.14 : 0.18})`;
  const accentBorder = `rgba(${ar}, ${ag}, ${ab}, 0.38)`;
  const accentGlow = `rgba(${ar}, ${ag}, ${ab}, 0.42)`;

  const allowBgOverride = blueprint.supportsBackgroundOverride && Boolean(custom.backgroundColor);
  const backgroundColor = allowBgOverride && custom.backgroundColor ? custom.backgroundColor : blueprint.surfaces.appBg;
  const [br, bg, bb] = hexToRgbTuple(backgroundColor);

  const cardBg = allowBgOverride
    ? adjustHexBrightness(backgroundColor, 0.06)
    : blueprint.surfaces.cardBg;

  const elevatedBg = allowBgOverride
    ? adjustHexBrightness(backgroundColor, 0.11)
    : blueprint.surfaces.elevatedBg;

  const glassStart = allowBgOverride
    ? `rgba(${Math.min(255, br + 16)}, ${Math.min(255, bg + 16)}, ${Math.min(255, bb + 22)}, 0.78)`
    : blueprint.surfaces.glassStart;

  const glassEnd = allowBgOverride
    ? `rgba(${br}, ${bg}, ${bb}, 0.72)`
    : blueprint.surfaces.glassEnd;

  const nowPlayingGradient =
    blueprint.id === 'amoled-black'
      ? 'linear-gradient(180deg, #000000 0%, #000000 100%)'
      : allowBgOverride || hasCustomAccent
        ? `radial-gradient(circle at 50% 18%, rgba(${ar}, ${ag}, ${ab}, 0.26) 0%, rgba(${br}, ${bg}, ${bb}, 0.94) 55%, ${backgroundColor} 100%)`
        : blueprint.surfaces.nowPlayingGradient;

  const artworkShape = custom.artworkShape ?? blueprint.defaults.artworkShape;
  const buttonStyle = custom.buttonStyle ?? blueprint.defaults.buttonStyle;
  const visualizerStyle = custom.visualizerStyle ?? blueprint.defaults.visualizerStyle;
  const animationIntensity = custom.animationIntensity ?? blueprint.defaults.animationIntensity;

  const hasCustomOverrides = Boolean(
    custom.accentColor ||
      (blueprint.supportsBackgroundOverride && custom.backgroundColor) ||
      custom.artworkShape ||
      custom.buttonStyle ||
      custom.visualizerStyle ||
      custom.animationIntensity
  );

  return {
    blueprint,
    id: blueprint.id,
    name: blueprint.name,
    subtitle: blueprint.subtitle,
    accentPrimary,
    accentHover,
    accentFgDark,
    accentFgLight,
    accentSecondary,
    accentSoft,
    accentBorder,
    accentRgb: `${ar}, ${ag}, ${ab}`,
    ctaText,
    accentGlow,
    backgroundColor,
    cardBg,
    elevatedBg,
    border: blueprint.surfaces.border,
    glassStart,
    glassEnd,
    glassBorder: blueprint.surfaces.glassBorder,
    nowPlayingGradient,
    artworkShape,
    buttonStyle,
    visualizerStyle,
    animationIntensity,
    isAmoled: blueprint.id === 'amoled-black',
    hasCustomOverrides,
  };
}

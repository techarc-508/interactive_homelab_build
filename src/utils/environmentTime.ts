import type { TimePhase } from '../types/kaminari';

export interface LightingState {
  phase: TimePhase;
  phaseLabel: string;
  skyTopHex: string;
  skyHorizonHex: string;
  fogHex: string;
  fogDensity: number;
  sunColorHex: string;
  sunIntensity: number;
  hemiSkyHex: string;
  hemiGroundHex: string;
  hemiIntensity: number;
  sunPosition: [number, number, number];
  starOpacity: number;
  lanternIntensity: number;
  windowGlowIntensity: number;
  conduitGlowIntensity: number;
  fireflyIntensity: number;
  petalIntensity: number;
  isDarkTheme: boolean;
}

export const PHASE_HOURS: Record<TimePhase, number> = {
  morning: 6.5,
  day: 12.5,
  sunset: 17.5,
  bluehour: 19.5,
  night: 23.0,
};

export const PHASE_LABELS: Record<TimePhase, string> = {
  morning: 'Morning Mist',
  day: 'Clear Daylight',
  sunset: 'Golden Sunset',
  bluehour: 'Blue Hour',
  night: 'Moonlit Night',
};

export function getPhaseFromHour(hour: number): TimePhase {
  const h = ((hour % 24) + 24) % 24;
  if (h >= 5 && h < 8) return 'morning';
  if (h >= 8 && h < 16.5) return 'day';
  if (h >= 16.5 && h < 18.5) return 'sunset';
  if (h >= 18.5 && h < 21) return 'bluehour';
  return 'night';
}

interface ColorStop {
  hour: number;
  skyTop: [number, number, number];
  skyHorizon: [number, number, number];
  fog: [number, number, number];
  fogDensity: number;
  sunColor: [number, number, number];
  sunIntensity: number;
  hemiSky: [number, number, number];
  hemiGround: [number, number, number];
  hemiIntensity: number;
  starOpacity: number;
  lantern: number;
  windowGlow: number;
  conduitGlow: number;
  fireflies: number;
  petals: number;
}

const KEYFRAMES: ColorStop[] = [
  {
    hour: 0,
    skyTop: [10, 16, 30],
    skyHorizon: [20, 32, 54],
    fog: [17, 27, 46],
    fogDensity: 0.0085,
    sunColor: [148, 176, 224],
    sunIntensity: 0.42,
    hemiSky: [38, 56, 94],
    hemiGround: [12, 18, 22],
    hemiIntensity: 0.36,
    starOpacity: 0.95,
    lantern: 2.2,
    windowGlow: 1.85,
    conduitGlow: 1.35,
    fireflies: 1.0,
    petals: 0.25,
  },
  {
    hour: 5,
    skyTop: [36, 52, 82],
    skyHorizon: [162, 126, 134],
    fog: [140, 122, 132],
    fogDensity: 0.011,
    sunColor: [248, 184, 136],
    sunIntensity: 0.85,
    hemiSky: [138, 146, 176],
    hemiGround: [48, 56, 46],
    hemiIntensity: 0.75,
    starOpacity: 0.25,
    lantern: 1.05,
    windowGlow: 0.9,
    conduitGlow: 0.75,
    fireflies: 0.3,
    petals: 0.6,
  },
  {
    hour: 6.8,
    skyTop: [108, 152, 198],
    skyHorizon: [242, 212, 180],
    fog: [218, 206, 194],
    fogDensity: 0.0095,
    sunColor: [255, 224, 178],
    sunIntensity: 1.65,
    hemiSky: [188, 212, 232],
    hemiGround: [94, 102, 76],
    hemiIntensity: 0.9,
    starOpacity: 0,
    lantern: 0.35,
    windowGlow: 0.35,
    conduitGlow: 0.45,
    fireflies: 0,
    petals: 0.9,
  },
  {
    hour: 12.5,
    skyTop: [82, 148, 214],
    skyHorizon: [210, 228, 240],
    fog: [198, 218, 226],
    fogDensity: 0.0055,
    sunColor: [255, 246, 226],
    sunIntensity: 2.25,
    hemiSky: [192, 224, 246],
    hemiGround: [96, 114, 82],
    hemiIntensity: 1.05,
    starOpacity: 0,
    lantern: 0.08,
    windowGlow: 0.12,
    conduitGlow: 0.35,
    fireflies: 0,
    petals: 1.0,
  },
  {
    hour: 17.5,
    skyTop: [54, 70, 120],
    skyHorizon: [238, 142, 92],
    fog: [194, 134, 112],
    fogDensity: 0.008,
    sunColor: [255, 158, 92],
    sunIntensity: 1.75,
    hemiSky: [214, 148, 122],
    hemiGround: [70, 58, 48],
    hemiIntensity: 0.85,
    starOpacity: 0.08,
    lantern: 1.1,
    windowGlow: 1.05,
    conduitGlow: 0.85,
    fireflies: 0.25,
    petals: 0.85,
  },
  {
    hour: 19.5,
    skyTop: [18, 32, 68],
    skyHorizon: [58, 76, 124],
    fog: [36, 52, 86],
    fogDensity: 0.0085,
    sunColor: [142, 168, 216],
    sunIntensity: 0.52,
    hemiSky: [56, 78, 126],
    hemiGround: [18, 24, 28],
    hemiIntensity: 0.48,
    starOpacity: 0.78,
    lantern: 1.95,
    windowGlow: 1.65,
    conduitGlow: 1.25,
    fireflies: 0.85,
    petals: 0.4,
  },
  {
    hour: 22.0,
    skyTop: [10, 16, 30],
    skyHorizon: [20, 32, 54],
    fog: [17, 27, 46],
    fogDensity: 0.0085,
    sunColor: [148, 176, 224],
    sunIntensity: 0.42,
    hemiSky: [38, 56, 94],
    hemiGround: [12, 18, 22],
    hemiIntensity: 0.36,
    starOpacity: 0.95,
    lantern: 2.2,
    windowGlow: 1.85,
    conduitGlow: 1.35,
    fireflies: 1.0,
    petals: 0.25,
  },
  {
    hour: 24.0,
    skyTop: [10, 16, 30],
    skyHorizon: [20, 32, 54],
    fog: [17, 27, 46],
    fogDensity: 0.0085,
    sunColor: [148, 176, 224],
    sunIntensity: 0.42,
    hemiSky: [38, 56, 94],
    hemiGround: [12, 18, 22],
    hemiIntensity: 0.36,
    starOpacity: 0.95,
    lantern: 2.2,
    windowGlow: 1.85,
    conduitGlow: 1.35,
    fireflies: 1.0,
    petals: 0.25,
  },
];

function lerp(a: number, b: number, t: number): number {
  return a + (b - a) * t;
}

function rgbToHex(rgb: [number, number, number]): string {
  const r = Math.max(0, Math.min(255, Math.round(rgb[0])));
  const g = Math.max(0, Math.min(255, Math.round(rgb[1])));
  const b = Math.max(0, Math.min(255, Math.round(rgb[2])));
  return (
    '#' +
    r.toString(16).padStart(2, '0') +
    g.toString(16).padStart(2, '0') +
    b.toString(16).padStart(2, '0')
  );
}

function lerpRgb(
  a: [number, number, number],
  b: [number, number, number],
  t: number
): [number, number, number] {
  return [lerp(a[0], b[0], t), lerp(a[1], b[1], t), lerp(a[2], b[2], t)];
}

export function computeLightingState(hourInput: number): LightingState {
  const h = ((hourInput % 24) + 24) % 24;
  const phase = getPhaseFromHour(h);

  let prev = KEYFRAMES[0];
  let next = KEYFRAMES[KEYFRAMES.length - 1];

  for (let i = 0; i < KEYFRAMES.length - 1; i++) {
    if (h >= KEYFRAMES[i].hour && h <= KEYFRAMES[i + 1].hour) {
      prev = KEYFRAMES[i];
      next = KEYFRAMES[i + 1];
      break;
    }
  }

  const span = Math.max(0.001, next.hour - prev.hour);
  const rawT = (h - prev.hour) / span;
  // Smoothstep for gentle natural atmospheric transitions
  const t = rawT * rawT * (3 - 2 * rawT);

  // Sun / Moon arc position across the sanctuary sky
  const isDaySun = h >= 5.2 && h <= 18.8;
  let sunPos: [number, number, number];
  if (isDaySun) {
    const dayArc = (h - 5.2) / (18.8 - 5.2); // 0..1
    const angle = dayArc * Math.PI;
    sunPos = [
      Math.cos(angle) * -46,
      Math.max(8, Math.sin(angle) * 44),
      -26 + Math.sin(angle) * 10,
    ];
  } else {
    // Moonlight from high rear-right ridge
    sunPos = [28, 34, -32];
  }

  const isDarkTheme = h < 5.75 || h >= 18.25;

  return {
    phase,
    phaseLabel: PHASE_LABELS[phase],
    skyTopHex: rgbToHex(lerpRgb(prev.skyTop, next.skyTop, t)),
    skyHorizonHex: rgbToHex(lerpRgb(prev.skyHorizon, next.skyHorizon, t)),
    fogHex: rgbToHex(lerpRgb(prev.fog, next.fog, t)),
    fogDensity: lerp(prev.fogDensity, next.fogDensity, t),
    sunColorHex: rgbToHex(lerpRgb(prev.sunColor, next.sunColor, t)),
    sunIntensity: lerp(prev.sunIntensity, next.sunIntensity, t),
    hemiSkyHex: rgbToHex(lerpRgb(prev.hemiSky, next.hemiSky, t)),
    hemiGroundHex: rgbToHex(lerpRgb(prev.hemiGround, next.hemiGround, t)),
    hemiIntensity: lerp(prev.hemiIntensity, next.hemiIntensity, t),
    sunPosition: sunPos,
    starOpacity: lerp(prev.starOpacity, next.starOpacity, t),
    lanternIntensity: lerp(prev.lantern, next.lantern, t),
    windowGlowIntensity: lerp(prev.windowGlow, next.windowGlow, t),
    conduitGlowIntensity: lerp(prev.conduitGlow, next.conduitGlow, t),
    fireflyIntensity: lerp(prev.fireflies, next.fireflies, t),
    petalIntensity: lerp(prev.petals, next.petals, t),
    isDarkTheme,
  };
}

/**
 * Shared deterministic ground height function for the Kaminari Sanctuary valley.
 * Central courtyard plateau around (0,0) is gently flattened for the fortress,
 * river carves a shallow channel around z = +10..+15, and outer ridges rise smoothly.
 */
export function groundHeightAt(x: number, z: number): number {
  const r = Math.sqrt(x * x + z * z);

  // Fortress terrace plateau at center (0, -4)
  const fortressDist = Math.hypot(x, z + 4);
  const plateau = fortressDist < 9 ? 1.4 : fortressDist < 15 ? 1.4 * (1 - (fortressDist - 9) / 6) : 0;

  // Automation shrine elevated knoll on back-right (20, -14)
  const shrineDist = Math.hypot(x - 20, z + 14);
  const shrineKnoll = shrineDist < 8 ? 2.4 * Math.cos((shrineDist / 8) * (Math.PI / 2)) : 0;

  // Observation tower ridge on back-left (-19, -11)
  const towerDist = Math.hypot(x + 19, z + 11);
  const towerKnoll = towerDist < 8 ? 2.1 * Math.cos((towerDist / 8) * (Math.PI / 2)) : 0;

  // River channel meandering along z ≈ 11 + sin(x * 0.1) * 2.2
  const riverCenterZ = 11 + Math.sin(x * 0.1) * 2.2;
  const riverDist = Math.abs(z - riverCenterZ);
  const riverCarve = riverDist < 3.4 ? -1.15 * Math.cos((riverDist / 3.4) * (Math.PI / 2)) : 0;

  // Gentle organic mountain valley rise beyond radius 24
  const valleySlope = r > 24 ? Math.pow((r - 24) * 0.095, 1.38) : 0;
  const backRidge = z < -18 ? Math.pow((-18 - z) * 0.15, 1.35) : 0;

  const microRipple =
    Math.sin(x * 0.18) * Math.cos(z * 0.16) * 0.22 +
    Math.sin(x * 0.07 - z * 0.09) * 0.3;

  // Keep central courtyard & river bridge approaches clean
  const centerBlend = Math.min(1, Math.max(0, (r - 6) / 14));

  return (
    plateau +
    shrineKnoll +
    towerKnoll +
    riverCarve +
    valleySlope +
    backRidge +
    microRipple * centerBlend
  );
}

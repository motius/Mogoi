export type NightPreset = "balanced" | "moonlight" | "neon";

export type MogoiTuning = {
  name: string;
  clarity: {
    microContrast: number;
    sharpening: number;
    texture: number;
    highlightRecovery: number;
    shadowLift: number;
  };
  night: {
    exposureCompensation: number;
    denoiseLuma: number;
    denoiseChroma: number;
    frameCount: number;
    highlightProtection: number;
  };
  color: {
    temperature: number;
    saturation: number;
    vibrance: number;
  };
};

export type NightProcessingRecipe = {
  preset: NightPreset;
  exposureCompensation: number;
  denoiseLuma: number;
  denoiseChroma: number;
  frameCount: number;
  highlightProtection: number;
  overlayColor: string;
  overlayOpacity: number;
  stages: string[];
};

export const DEFAULT_TUNING: MogoiTuning = {
  name: "Mogoi Default",
  clarity: {
    microContrast: 0.62,
    sharpening: 0.42,
    texture: 0.54,
    highlightRecovery: 0.68,
    shadowLift: 0.22,
  },
  night: {
    exposureCompensation: 0.35,
    denoiseLuma: 0.58,
    denoiseChroma: 0.66,
    frameCount: 8,
    highlightProtection: 0.72,
  },
  color: {
    temperature: 0.04,
    saturation: 0.06,
    vibrance: 0.16,
  },
};

export const MOGOI_S26_XML = `<?xml version="1.0" encoding="UTF-8"?>
<mogoiCamera version="1.0">
  <profile name="Mogoi S26 Clarity">
    <clarity>
      <microContrast>0.78</microContrast>
      <sharpening>0.46</sharpening>
      <texture>0.64</texture>
      <highlightRecovery>0.82</highlightRecovery>
      <shadowLift>0.26</shadowLift>
    </clarity>
    <night>
      <exposureCompensation>0.42</exposureCompensation>
      <denoiseLuma>0.62</denoiseLuma>
      <denoiseChroma>0.70</denoiseChroma>
      <frameCount>10</frameCount>
      <highlightProtection>0.80</highlightProtection>
    </night>
    <color>
      <temperature>0.02</temperature>
      <saturation>0.04</saturation>
      <vibrance>0.20</vibrance>
    </color>
  </profile>
</mogoiCamera>`;

function clamp(value: number, min = 0, max = 1) {
  return Math.min(max, Math.max(min, value));
}

function readTag(xml: string, tag: string) {
  const match = xml.match(new RegExp(`<${tag}\\s*>([^<]+)</${tag}>`, "i"));
  return match?.[1]?.trim() ?? "";
}

function readNumber(xml: string, tag: string, fallback: number) {
  const raw = readTag(xml, tag);
  if (!raw) return fallback;
  const value = Number(raw);
  return Number.isFinite(value) ? value : fallback;
}

/**
 * Parses Mogoi's portable XML tuning format. Unknown tags are intentionally ignored so
 * device-specific vendor fields can be preserved in a future raw-config store without
 * breaking supported controls.
 */
export function parseMogoiXml(xml: string, base: MogoiTuning = DEFAULT_TUNING): MogoiTuning {
  const profileName = xml.match(/<profile\b[^>]*\bname=["']([^"']+)["']/i)?.[1] ?? base.name;
  return {
    name: profileName,
    clarity: {
      microContrast: clamp(readNumber(xml, "microContrast", base.clarity.microContrast)),
      sharpening: clamp(readNumber(xml, "sharpening", base.clarity.sharpening)),
      texture: clamp(readNumber(xml, "texture", base.clarity.texture)),
      highlightRecovery: clamp(readNumber(xml, "highlightRecovery", base.clarity.highlightRecovery)),
      shadowLift: clamp(readNumber(xml, "shadowLift", base.clarity.shadowLift)),
    },
    night: {
      exposureCompensation: clamp(readNumber(xml, "exposureCompensation", base.night.exposureCompensation), -1, 1),
      denoiseLuma: clamp(readNumber(xml, "denoiseLuma", base.night.denoiseLuma)),
      denoiseChroma: clamp(readNumber(xml, "denoiseChroma", base.night.denoiseChroma)),
      frameCount: Math.round(Math.min(24, Math.max(1, readNumber(xml, "frameCount", base.night.frameCount)))),
      highlightProtection: clamp(readNumber(xml, "highlightProtection", base.night.highlightProtection)),
    },
    color: {
      temperature: clamp(readNumber(xml, "temperature", base.color.temperature), -1, 1),
      saturation: clamp(readNumber(xml, "saturation", base.color.saturation), -1, 1),
      vibrance: clamp(readNumber(xml, "vibrance", base.color.vibrance), -1, 1),
    },
  };
}

export function buildNightProcessingRecipe(tuning: MogoiTuning, preset: NightPreset): NightProcessingRecipe {
  const multipliers: Record<NightPreset, { exposure: number; denoise: number; color: string; opacity: number }> = {
    balanced: { exposure: 1, denoise: 1, color: "#2F4B58", opacity: 0.08 },
    moonlight: { exposure: 1.18, denoise: 1.12, color: "#415C86", opacity: 0.13 },
    neon: { exposure: 0.86, denoise: 0.92, color: "#683F5B", opacity: 0.12 },
  };
  const selected = multipliers[preset];
  const exposureCompensation = Number((tuning.night.exposureCompensation * selected.exposure).toFixed(2));
  const denoiseLuma = Number(clamp(tuning.night.denoiseLuma * selected.denoise).toFixed(2));
  const denoiseChroma = Number(clamp(tuning.night.denoiseChroma * selected.denoise).toFixed(2));
  return {
    preset,
    exposureCompensation,
    denoiseLuma,
    denoiseChroma,
    frameCount: tuning.night.frameCount,
    highlightProtection: tuning.night.highlightProtection,
    overlayColor: selected.color,
    overlayOpacity: selected.opacity + tuning.color.vibrance * 0.04,
    stages: [
      `Align ${tuning.night.frameCount} frames`,
      `Luma denoise ${Math.round(denoiseLuma * 100)}%`,
      `Chroma denoise ${Math.round(denoiseChroma * 100)}%`,
      `Recover highlights ${Math.round(tuning.night.highlightProtection * 100)}%`,
      `Micro-contrast ${Math.round(tuning.clarity.microContrast * 100)}%`,
    ],
  };
}

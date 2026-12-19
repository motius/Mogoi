import { describe, expect, it } from "vitest";

import { DEFAULT_TUNING, MOGOI_S26_XML, buildNightProcessingRecipe, parseMogoiXml } from "./tuning";

describe("Mogoi tuning profiles", () => {
  it("parses the bundled S26 clarity XML profile", () => {
    const tuning = parseMogoiXml(MOGOI_S26_XML);
    expect(tuning.name).toBe("Mogoi S26 Clarity");
    expect(tuning.clarity.microContrast).toBe(0.78);
    expect(tuning.night.frameCount).toBe(10);
    expect(tuning.color.vibrance).toBe(0.2);
  });

  it("preserves defaults and clamps unsafe values", () => {
    const tuning = parseMogoiXml(
      `<profile name="External"><clarity><microContrast>4</microContrast></clarity><night><frameCount>99</frameCount></night></profile>`,
    );
    expect(tuning.clarity.microContrast).toBe(1);
    expect(tuning.clarity.sharpening).toBe(DEFAULT_TUNING.clarity.sharpening);
    expect(tuning.night.frameCount).toBe(24);
  });

  it("builds a night recipe for a selected creative preset", () => {
    const tuning = parseMogoiXml(MOGOI_S26_XML);
    const recipe = buildNightProcessingRecipe(tuning, "moonlight");
    expect(recipe.preset).toBe("moonlight");
    expect(recipe.stages).toHaveLength(5);
    expect(recipe.exposureCompensation).toBeGreaterThan(tuning.night.exposureCompensation);
    expect(recipe.overlayColor).toBe("#415C86");
  });
});

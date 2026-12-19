# Mogoi Camera

[![Download latest APK](https://img.shields.io/badge/Download-latest%20APK-F4B66A?style=for-the-badge&logo=android&logoColor=090B0D)](https://github.com/motius/Mogoi/releases/latest) [![Install with Expo Go](https://img.shields.io/badge/Install%20with-Expo%20Go-4630EB?style=for-the-badge&logo=expo&logoColor=white)](https://expo.dev/go) [![Build Android](https://img.shields.io/badge/Build-Android%20APK-9ED4C7?style=for-the-badge&logo=githubactions&logoColor=090B0D)](https://github.com/motius/Mogoi/actions/workflows/android-preview.yml)

Mogoi Camera is an Android-first, LMC-inspired camera app with an S26-style dark interface, clarity-oriented controls, native Expo camera capture, and a portable XML tuning format for app-level photography recipes.

> **Important:** Mogoi's clarity and night rules are software-level recipes. They do not access Samsung's proprietary S26 sensor calibration, ISP firmware, hidden camera APIs, or LMC/GCam binary processing. The app exposes safe, documented controls that can be connected to a native image-processing module later.

## Highlights

- S26-inspired graphite interface with Mogoi Amber capture accents.
- Native `expo-camera` preview and still capture on supported devices.
- Gallery save through `expo-media-library`.
- Flash, HDR-style, RAW-style, focal-length, and clarity controls.
- Advanced clarity sliders for micro-contrast, sharpening, texture, highlight recovery, and shadow lift.
- Custom night presets: Balanced, Moonlight, and Neon.
- Night recipe controls for exposure compensation, luma/chroma denoise, frame count, and highlight protection.
- Portable XML profile parser with normalized values, defaults, and safety clamping.
- Bundled `Mogoi S26 Clarity` XML profile as an importable starting point.
- Browser-safe viewfinder simulator for review when a physical camera is unavailable.

## Download and installation

### Android APK

Use the **Download latest APK** button above or open the [Releases page](https://github.com/motius/Mogoi/releases/latest). A release APK must be published by the repository maintainer before this link contains an installable artifact. Android may require enabling installation from the browser or file manager used to download the APK.

### Expo Go development install

Install [Expo Go](https://expo.dev/go) on an Android or iOS device, start the project with `pnpm dev:metro`, then open the generated Expo development link. Expo Go is useful for UI testing, but native camera behavior, permissions, gallery saving, RAW capture, and final image processing should be verified on a development or release build.

### Build an installable APK

```bash
pnpm install
pnpm exec eas build --platform android --profile preview
```

The repository includes an Android preview workflow at `.github/workflows/android-preview.yml`. Configure an `EXPO_TOKEN` repository secret and the workflow can produce an APK through EAS when run manually or from a tag. Signed production releases require the maintainer's Android signing credentials and EAS project configuration.

## Local development

```bash
pnpm install
pnpm check
pnpm test
pnpm dev
```

The fixed Expo mobile starter uses Metro on port `8081` and the API listener on port `3000`. The application does not require a backend for camera capture or local tuning profiles.

## XML tuning format

Mogoi accepts an app-level XML profile with a `profile` element and three sections: `clarity`, `night`, and `color`. Normalized controls generally use `0.0` to `1.0`; signed color and exposure controls accept `-1.0` to `1.0`; `frameCount` is clamped to `1` through `24`.

```xml
<mogoiCamera version="1.0">
  <profile name="My Night Profile">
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
</mogoiCamera>
```

The parser lives in [`lib/tuning.ts`](lib/tuning.ts). Unknown vendor-specific tags are ignored rather than silently mapped to a different control. The bundled reference profile is [`configs/mogoi-s26-clarity.xml`](configs/mogoi-s26-clarity.xml).

## How night processing works

A selected night preset builds a deterministic `NightProcessingRecipe`. The recipe describes frame alignment, luma denoise, chroma denoise, highlight recovery, and micro-contrast stages. Balanced keeps a neutral cool overlay, Moonlight adds a blue-hour bias and extra denoise, and Neon protects colored highlights with a magenta bias. In the current Expo milestone, the recipe drives the preview treatment and is ready to be handed to a native image-processing implementation; it does not claim to rewrite the sensor's RAW pipeline.

## Project structure

```text
app/(tabs)/index.tsx       Camera surface and settings drawer
lib/tuning.ts              XML parser and night recipe builder
lib/tuning.test.ts         Parser and recipe tests
configs/                   Portable tuning profiles
architecture.md            Product and technical architecture
requirements.md            Product requirements and boundaries
.github/workflows/         Optional Android APK build workflow
```

## Roadmap

1. Add a native frame processor for device-specific YUV/RAW input.
2. Connect `NightProcessingRecipe` to multi-frame alignment and denoise.
3. Add file-picker import for external XML profiles and a profile manager.
4. Add signed Android releases and publish APK/AAB links on GitHub Releases.
5. Validate tuning on real S26 hardware without implying access to proprietary Samsung ISP settings.

## License

Choose and add a license before accepting external contributions or distributing production binaries.

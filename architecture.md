# Mogoi Camera — Architecture & Design

## Product direction

Mogoi Camera is a premium, LMC-inspired camera experience for Android-first photography workflows. The first milestone is a camera-first mobile surface with a browser-safe preview shell, native Expo camera capture, and a settings drawer ready to receive real camera configuration files when the user supplies them.

## Design

### Chosen style: Nocturne Instrument — 0.78 probability
A precision camera instrument expressed through near-black surfaces, warm amber optics, and compact technical readouts.

### Design movement
Industrial minimalism meets flagship Android camera UI: calm, tactile, and information-dense without feeling busy.

### Core principles
1. **Preview first:** the viewfinder owns the screen; controls orbit it rather than compete with it.
2. **Tactile clarity:** every control has a clear active state, label, and enough hit area for one-handed use.
3. **Quiet premium:** black glass, graphite separators, and a single amber signature accent create focus.
4. **Honest capability:** browser preview uses a visual simulator, while native builds use the Expo camera and media library when permissions are granted.

### Color philosophy
The interface is built on near-black graphite so the camera preview feels luminous. Amber is the brand's optical signal: it marks active capture, focus, and clarity states. Muted sage/blue accents are reserved for secondary telemetry so they never compete with the shutter.

### Layout paradigm
A vertical instrument stack: brand/status strip at the top, a tall framed viewfinder in the middle, then a compact control rail, shutter dock, and mode selector. The screen avoids dashboard-like grids and keeps the thumb zone concentrated at the bottom.

### Signature elements
- Amber focus reticle and capture ring.
- Small uppercase telemetry labels with wide tracking.
- A “Clarity” pill that makes the app's differentiator visible without hiding the composition.

### Interaction philosophy
Controls respond immediately with a filled or outlined state. The shutter gives a small scale response and haptic feedback on supported devices. Settings are presented as a bottom drawer so the viewfinder context stays intact.

### Animation
Use short, restrained transitions: 160–220ms opacity/translate changes for drawers and toasts, a 90ms press scale on the shutter, and no decorative looping motion that distracts from framing.

### Typography system
Use the platform sans for legibility. Large labels are semibold with slight tracking; telemetry uses compact uppercase text; helper text is small and low-contrast. Numbers and focal lengths should remain visually stable and easy to scan.

### Brand essence
A precise, clarity-first camera for people who want more control without losing the speed of a flagship phone camera. Personality: focused, tactile, quietly confident.

### Brand voice
Headlines and controls are concise, specific, and optically themed.
- “Clarity is on.”
- “Frame the light.”

### Wordmark & logo
The wordmark uses a compact “M” aperture mark: three dark blades around an amber center, paired with the MOGOI CAMERA label. The mark is represented in the UI by a circular amber lens glyph and is supplied as the square launcher icon.

### Signature brand color
**Mogoi Amber — `#F4B66A`**, a warm lens-like highlight that reads as capture-ready against graphite.

## Technical architecture

- **Client:** Expo Router, React Native, TypeScript, NativeWind-compatible starter.
- **Primary route:** `app/(tabs)/index.tsx`, with the tab bar hidden so the camera surface can own the full viewport.
- **Native camera:** `expo-camera` `CameraView`, `useCameraPermissions`, and `takePictureAsync`.
- **Gallery save:** `expo-media-library` permission and `saveToLibraryAsync` after capture.
- **Browser preview:** deterministic faux viewfinder with framing guides and camera telemetry; no fake device permission prompt.
- **Settings state:** local React state for flash, HDR-style, RAW-style, clarity mode, and configuration readiness. Future imported configs should map into this state without changing the visual contract.
- **Runtime:** fixed Mobile Expo listeners: Metro on 8081 and API on 3000. No backend is required for this milestone.

## Tuning and processing architecture

Mogoi now includes a portable XML profile contract in `lib/tuning.ts` with normalized clarity, night, and color parameters. Profiles are parsed with safe defaults and range clamping; unknown vendor-specific tags are ignored until a native adapter explicitly supports them. `buildNightProcessingRecipe` converts a profile plus a creative night preset into a deterministic multi-stage recipe for frame alignment, luma/chroma denoise, highlight recovery, and micro-contrast. The current Expo milestone uses that recipe to drive the browser preview treatment and settings telemetry. A future native frame processor can consume the same recipe for real YUV/RAW processing.

## Delivery boundary

This milestone is a functional camera UI and native capture foundation, not a replacement for OEM camera ISP behavior. True LMC/GCam-level processing, device-specific XML tuning, RAW pipeline control, and S26 hardware integration require real config files, device testing, and a native image-processing pipeline beyond Expo Web Preview.

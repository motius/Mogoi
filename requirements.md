# Mogoi Camera — Requirements

## User request

Build a camera app named **Mogoi Camera**, inspired by LMC, with an S26-style look and clarity-focused shooting experience. The user referenced a MediaFire Configs folder, but that folder was empty at the time of inspection, so no external camera configuration files are currently available to import.

## Approved first milestone

- Premium, dark S26-style mobile camera interface.
- Viewfinder-first layout with framing guides and clarity-oriented telemetry.
- Photo/video mode selection.
- Prominent shutter control.
- Zoom presets for common focal lengths.
- Flash control with off, auto, and on states.
- HDR-style toggle.
- RAW-style toggle.
- Gallery thumbnail/access affordance.
- Settings drawer for camera preferences and future configuration-file import readiness.
- Browser-safe preview shell for visual review.
- Native camera permission and photo capture through Expo Camera when running on a device.
- Save captured photos to the device gallery when media-library permission is granted.

## Tuning requirements

The app must expose adjustable clarity controls for micro-contrast, sharpening, texture recovery, highlight recovery, and shadow lift. It must also expose night exposure, luma denoise, chroma denoise, frame count, highlight protection, and the Balanced, Moonlight, and Neon presets. The parser must clamp unsafe values and preserve defaults for missing XML tags. The bundled profile is a documented reference profile, not a claim that Samsung's proprietary S26 ISP settings have been extracted.

## Constraints and truthfulness

- The current preview cannot emulate an S26 sensor, ISP, or LMC/GCam processing pipeline.
- The empty MediaFire folder means exact config parity cannot be claimed yet.
- The UI must avoid implying that HDR/RAW toggles already change sensor processing; in this milestone they express the requested capture workflow and provide the state surface for later native implementation.
- Native-only behaviors are not considered verified by the browser preview alone.

## Future import contract

When the user uploads actual XML/JSON/config files, preserve their source values and add a parser/adapter that maps supported fields into the camera settings surface. Unsupported device-specific values should be reported instead of silently discarded.

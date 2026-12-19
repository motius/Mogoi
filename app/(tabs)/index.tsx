import { Ionicons } from "@expo/vector-icons";
import { CameraView, useCameraPermissions } from "expo-camera";
import * as MediaLibrary from "expo-media-library";
import { useRef, useState } from "react";
import {
  ActivityIndicator,
  Alert,
  Image,
  Modal,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { StatusBar } from "expo-status-bar";
import {
  DEFAULT_TUNING,
  MOGOI_S26_XML,
  type MogoiTuning,
  type NightPreset,
  buildNightProcessingRecipe,
  parseMogoiXml,
} from "@/lib/tuning";

const AMBER = "#F4B66A";
const INK = "#090B0D";
const PANEL = "#111519";
const MUTED = "#818A91";
const LINE = "rgba(255,255,255,0.12)";

type IconName = keyof typeof Ionicons.glyphMap;

const WEB_ICON_GLYPHS: Partial<Record<IconName, string>> = {
  "aperture-outline": "◉",
  "camera-outline": "▣",
  "camera-reverse-outline": "↻",
  "checkmark-circle": "✓",
  close: "×",
  "cloud-download-outline": "↓",
  "flash-outline": "ϟ",
  "images-outline": "▧",
  "moon-outline": "◐",
  "radio-button-on-outline": "◉",
  "scan-outline": "⌗",
  "settings-outline": "⚙",
  "sparkles-outline": "✦",
  "sunny-outline": "☼",
  "chevron-forward": "›",
};

function AppIcon({ name, size = 24, color }: { name: IconName; size?: number; color: string }) {
  if (Platform.OS === "web") {
    return <Text accessibilityElementsHidden style={{ color, fontSize: size, lineHeight: size, textAlign: "center" }}>{WEB_ICON_GLYPHS[name] ?? "•"}</Text>;
  }
  return <Ionicons name={name} size={size} color={color} />;
}

type FlashMode = "off" | "auto" | "on";
type CameraMode = "photo" | "video";

const zoomPresets = [
  { label: ".6", value: 0 },
  { label: "1×", value: 0.05 },
  { label: "2×", value: 0.18 },
  { label: "3×", value: 0.3 },
];

function ControlButton({
  icon,
  label,
  active = false,
  onPress,
}: {
  icon: keyof typeof Ionicons.glyphMap;
  label: string;
  active?: boolean;
  onPress: () => void;
}) {
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={label}
      onPress={onPress}
      style={({ pressed }) => [styles.controlButton, active && styles.controlButtonActive, pressed && styles.pressed]}
    >
      <AppIcon name={icon} size={18} color={active ? INK : "#E7EBED"} />
      <Text style={[styles.controlLabel, active && styles.controlLabelActive]}>{label}</Text>
    </Pressable>
  );
}

function TuneSlider({
  label,
  value,
  min = 0,
  max = 1,
  onChange,
}: {
  label: string;
  value: number;
  min?: number;
  max?: number;
  onChange: (value: number) => void;
}) {
  const normalized = Math.max(0, Math.min(1, (value - min) / (max - min)));
  return (
    <View style={styles.sliderRow}>
      <View style={styles.sliderHeader}>
        <Text style={styles.sliderLabel}>{label}</Text>
        <Text style={styles.sliderValue}>{value.toFixed(2)}</Text>
      </View>
      <Pressable
        accessibilityRole="adjustable"
        accessibilityLabel={label}
        onPress={(event) => {
          const ratio = Math.max(0, Math.min(1, event.nativeEvent.locationX / 260));
          const next = min + ratio * (max - min);
          onChange(Number(next.toFixed(2)));
        }}
        style={styles.sliderTrack}
      >
        <View style={[styles.sliderFill, { width: `${normalized * 100}%` }]} />
        <View style={[styles.sliderThumb, { left: `${normalized * 100}%` }]} />
      </Pressable>
    </View>
  );
}

function FakeViewfinder({ overlayColor, overlayOpacity }: { overlayColor: string; overlayOpacity: number }) {
  return (
    <View style={styles.fakeViewfinder}>
      <View style={styles.sceneSky} />
      <View style={styles.sceneGlow} />
      <View style={styles.sceneBuildingOne} />
      <View style={styles.sceneBuildingTwo} />
      <View style={styles.sceneBuildingThree} />
      <View style={styles.sceneStreet} />
      <View style={styles.sceneReflection} />
      <View style={[styles.processingOverlay, { backgroundColor: overlayColor, opacity: overlayOpacity }]} />
      <View style={styles.gridVertical} />
      <View style={styles.gridHorizontal} />
      <View style={styles.focusReticle}>
        <View style={styles.focusCornerTopLeft} />
        <View style={styles.focusCornerTopRight} />
        <View style={styles.focusCornerBottomLeft} />
        <View style={styles.focusCornerBottomRight} />
        <View style={styles.focusDot} />
      </View>
      <View style={styles.previewVignette} />
      <View style={styles.previewCaption}>
        <Text style={styles.previewCaptionTitle}>NIGHT CLARITY</Text>
        <Text style={styles.previewCaptionSub}>SMART EXPOSURE  ·  1/1.7″</Text>
      </View>
    </View>
  );
}

function SettingsDrawer({
  visible,
  onClose,
  clarity,
  onClarityChange,
  tuning,
  onTuningChange,
  nightPreset,
  onNightPresetChange,
  onLoadXml,
}: {
  visible: boolean;
  onClose: () => void;
  clarity: boolean;
  onClarityChange: (value: boolean) => void;
  tuning: MogoiTuning;
  onTuningChange: (value: MogoiTuning) => void;
  nightPreset: NightPreset;
  onNightPresetChange: (value: NightPreset) => void;
  onLoadXml: () => void;
}) {
  return (
    <Modal visible={visible} transparent animationType="slide" onRequestClose={onClose}>
      <View style={styles.modalBackdrop}>
        <Pressable style={StyleSheet.absoluteFill} onPress={onClose} />
        <View style={styles.drawer}>
          <View style={styles.drawerHandle} />
          <View style={styles.drawerHeader}>
            <View>
              <Text style={styles.drawerEyebrow}>MOGOI CAMERA</Text>
              <Text style={styles.drawerTitle}>Capture settings</Text>
            </View>
            <Pressable onPress={onClose} accessibilityLabel="Close settings" style={styles.closeButton}>
              <AppIcon name="close" size={21} color="#E7EBED" />
            </Pressable>
          </View>

          <View style={styles.settingRow}>
            <View style={styles.settingIcon}><AppIcon name="sparkles-outline" size={20} color={AMBER} /></View>
            <View style={styles.settingCopy}>
              <Text style={styles.settingTitle}>S26 clarity profile</Text>
              <Text style={styles.settingSub}>Preserves micro-contrast and highlight detail</Text>
            </View>
            <Pressable
              onPress={() => onClarityChange(!clarity)}
              accessibilityRole="switch"
              accessibilityState={{ checked: clarity }}
              style={[styles.switch, clarity && styles.switchOn]}
            >
              <View style={[styles.switchKnob, clarity && styles.switchKnobOn]} />
            </Pressable>
          </View>

          <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={styles.drawerScroll}>
          <View style={styles.settingRow}>
            <View style={styles.settingIcon}><AppIcon name="scan-outline" size={20} color="#9ED4C7" /></View>
            <View style={styles.settingCopy}>
              <Text style={styles.settingTitle}>Focus peaking</Text>
              <Text style={styles.settingSub}>Edge assist for low-light framing</Text>
            </View>
            <AppIcon name="checkmark-circle" size={22} color="#9ED4C7" />
          </View>

          <View style={styles.tuningSection}>
            <View style={styles.sectionHeadingRow}>
              <View>
                <Text style={styles.sectionEyebrow}>ADVANCED TUNING</Text>
                <Text style={styles.sectionTitle}>S26 clarity sliders</Text>
              </View>
              <Text style={styles.profileName}>{tuning.name}</Text>
            </View>
            <TuneSlider label="Micro-contrast" value={tuning.clarity.microContrast} onChange={(value) => onTuningChange({ ...tuning, clarity: { ...tuning.clarity, microContrast: value } })} />
            <TuneSlider label="Sharpening" value={tuning.clarity.sharpening} onChange={(value) => onTuningChange({ ...tuning, clarity: { ...tuning.clarity, sharpening: value } })} />
            <TuneSlider label="Texture recovery" value={tuning.clarity.texture} onChange={(value) => onTuningChange({ ...tuning, clarity: { ...tuning.clarity, texture: value } })} />
            <TuneSlider label="Highlight recovery" value={tuning.clarity.highlightRecovery} onChange={(value) => onTuningChange({ ...tuning, clarity: { ...tuning.clarity, highlightRecovery: value } })} />
            <TuneSlider label="Shadow lift" value={tuning.clarity.shadowLift} onChange={(value) => onTuningChange({ ...tuning, clarity: { ...tuning.clarity, shadowLift: value } })} />
          </View>

          <View style={styles.tuningSection}>
            <View style={styles.sectionHeadingRow}>
              <View>
                <Text style={styles.sectionEyebrow}>CUSTOM NIGHT PROCESSING</Text>
                <Text style={styles.sectionTitle}>Night filter</Text>
              </View>
              <AppIcon name="moon-outline" size={20} color={AMBER} />
            </View>
            <View style={styles.presetRow}>
              {(["balanced", "moonlight", "neon"] as NightPreset[]).map((preset) => (
                <Pressable key={preset} onPress={() => onNightPresetChange(preset)} style={[styles.presetButton, nightPreset === preset && styles.presetButtonActive]}>
                  <Text style={[styles.presetText, nightPreset === preset && styles.presetTextActive]}>{preset.toUpperCase()}</Text>
                </Pressable>
              ))}
            </View>
            <TuneSlider label="Night exposure" value={tuning.night.exposureCompensation} min={-1} max={1} onChange={(value) => onTuningChange({ ...tuning, night: { ...tuning.night, exposureCompensation: value } })} />
            <TuneSlider label="Luma denoise" value={tuning.night.denoiseLuma} onChange={(value) => onTuningChange({ ...tuning, night: { ...tuning.night, denoiseLuma: value } })} />
            <TuneSlider label="Chroma denoise" value={tuning.night.denoiseChroma} onChange={(value) => onTuningChange({ ...tuning, night: { ...tuning.night, denoiseChroma: value } })} />
            <TuneSlider label="Highlight protection" value={tuning.night.highlightProtection} onChange={(value) => onTuningChange({ ...tuning, night: { ...tuning.night, highlightProtection: value } })} />
          </View>

          <Pressable style={styles.configCard} onPress={onLoadXml} accessibilityRole="button" accessibilityLabel="Load bundled S26 XML profile">
            <View style={styles.configCardIcon}><AppIcon name="cloud-download-outline" size={20} color={AMBER} /></View>
            <View style={styles.settingCopy}>
              <Text style={styles.settingTitle}>Config library</Text>
              <Text style={styles.settingSub}>Load bundled XML or add external profiles</Text>
              <Text style={styles.configStatus}>LOAD S26 XML PROFILE</Text>
            </View>
            <AppIcon name="chevron-forward" size={18} color={MUTED} />
          </Pressable>

          <Text style={styles.drawerFooter}>XML controls are normalized and clamped safely. Native ISP-specific tags need a device processor adapter.</Text>
          </ScrollView>
        </View>
      </View>
    </Modal>
  );
}

export default function HomeScreen() {
  const insets = useSafeAreaInsets();
  const cameraRef = useRef<CameraView>(null);
  const [permission, requestPermission] = useCameraPermissions();
  const [mediaPermission, requestMediaPermission] = MediaLibrary.usePermissions();
  const [cameraMode, setCameraMode] = useState<CameraMode>("photo");
  const [flash, setFlash] = useState<FlashMode>("auto");
  const [hdr, setHdr] = useState(true);
  const [raw, setRaw] = useState(false);
  const [clarity, setClarity] = useState(true);
  const [tuning, setTuning] = useState<MogoiTuning>(DEFAULT_TUNING);
  const [nightPreset, setNightPreset] = useState<NightPreset>("balanced");
  const [zoom, setZoom] = useState(0.05);
  const [settingsOpen, setSettingsOpen] = useState(false);
  const [lastCapture, setLastCapture] = useState<string | null>(null);
  const [toast, setToast] = useState("Clarity profile ready");
  const [busy, setBusy] = useState(false);
  const nightRecipe = buildNightProcessingRecipe(tuning, nightPreset);

  const showToast = (message: string) => {
    setToast(message);
    setTimeout(() => setToast("Clarity profile ready"), 2200);
  };

  const cycleFlash = () => {
    const next: FlashMode = flash === "off" ? "auto" : flash === "auto" ? "on" : "off";
    setFlash(next);
    showToast(`Flash ${next}`);
  };

  const takePhoto = async () => {
    if (cameraMode === "video") {
      showToast("Video capture is queued for the next native pass");
      return;
    }

    if (Platform.OS === "web") {
      setLastCapture("mock-capture");
      showToast("Preview capture saved to session");
      return;
    }

    if (!permission?.granted) {
      const response = await requestPermission();
      if (!response.granted) {
        Alert.alert("Camera access needed", "Allow Mogoi Camera to use your camera, then try again.");
        return;
      }
    }

    setBusy(true);
    try {
      const photo = await cameraRef.current?.takePictureAsync({ quality: 1, skipProcessing: false });
      if (!photo?.uri) return;
      setLastCapture(photo.uri);
      if (!mediaPermission?.granted) {
        const response = await requestMediaPermission();
        if (!response.granted) {
          showToast("Photo captured · gallery access is off");
          return;
        }
      }
      await MediaLibrary.Asset.create(photo.uri);
      showToast("Photo saved to gallery");
    } catch {
      showToast("Capture failed · check camera access");
    } finally {
      setBusy(false);
    }
  };

  const requestNativeCamera = async () => {
    const response = await requestPermission();
    if (!response.granted) showToast("Camera permission is still off");
  };

  const loadBundledXml = () => {
    setTuning(parseMogoiXml(MOGOI_S26_XML));
    showToast("Mogoi S26 XML profile loaded");
  };

  const hasNativeCamera = Platform.OS !== "web" && permission?.granted;

  return (
    <View style={styles.screen}>
      <StatusBar style="light" />
      <View style={[styles.content, { paddingTop: Math.max(insets.top, 14) }]}>
        <View style={styles.topBar}>
          <View style={styles.brandLockup}>
            <View style={styles.brandMark}><AppIcon name="aperture-outline" size={20} color={INK} /></View>
            <View>
              <Text style={styles.brandName}>MOGOI</Text>
              <Text style={styles.brandType}>CAMERA / 01</Text>
            </View>
          </View>
          <View style={styles.topBarRight}>
            <View style={styles.liveDot} />
            <Text style={styles.liveText}>LIVE</Text>
            <Pressable onPress={() => setSettingsOpen(true)} accessibilityLabel="Open camera settings" style={styles.settingsButton}>
              <AppIcon name="settings-outline" size={19} color="#DCE1E2" />
            </Pressable>
          </View>
        </View>

        <View style={styles.previewFrame}>
          {hasNativeCamera ? (
            <CameraView ref={cameraRef} style={StyleSheet.absoluteFill} facing="back" mode="picture" zoom={zoom} flash={flash} />
          ) : (
            <FakeViewfinder overlayColor={nightRecipe.overlayColor} overlayOpacity={nightRecipe.overlayOpacity} />
          )}
          <View style={styles.previewTopPills}>
            <View style={styles.previewPill}><AppIcon name="sunny-outline" size={13} color={AMBER} /><Text style={styles.previewPillText}>S26 LOOK</Text></View>
            <View style={styles.previewPill}><Text style={styles.previewPillText}>12 MP</Text></View>
          </View>
          {Platform.OS !== "web" && !permission?.granted ? (
            <View style={styles.permissionCard}>
              <AppIcon name="camera-outline" size={25} color={AMBER} />
              <Text style={styles.permissionTitle}>Camera access is off</Text>
              <Text style={styles.permissionBody}>Enable the camera to frame and capture with Mogoi.</Text>
              <Pressable onPress={requestNativeCamera} style={styles.permissionButton}>
                <Text style={styles.permissionButtonText}>Enable camera</Text>
              </Pressable>
            </View>
          ) : null}
          {hasNativeCamera ? <View style={styles.nativeReticle} /> : null}
        </View>

        <View style={styles.statusLine}>
          <View style={styles.statusMessage}><View style={styles.statusIndicator} /><Text style={styles.statusText}>{toast}</Text></View>
          <Text style={styles.statusTelemetry}>{raw ? "RAW · 10BIT" : "HEIF · 10BIT"}</Text>
        </View>

        <View style={styles.controlRail}>
          <ControlButton icon="flash-outline" label={flash.toUpperCase()} active={flash !== "off"} onPress={cycleFlash} />
          <ControlButton icon="sparkles-outline" label="HDR" active={hdr} onPress={() => { setHdr(!hdr); showToast(`HDR ${!hdr ? "on" : "off"}`); }} />
          <ControlButton icon="radio-button-on-outline" label="RAW" active={raw} onPress={() => { setRaw(!raw); showToast(`RAW ${!raw ? "on" : "off"}`); }} />
          <ControlButton icon="scan-outline" label="CLARITY" active={clarity} onPress={() => { setClarity(!clarity); showToast(`Clarity ${!clarity ? "on" : "off"}`); }} />
        </View>

        <View style={styles.zoomRow}>
          <Text style={styles.zoomLabel}>FOCAL</Text>
          {zoomPresets.map((preset) => {
            const active = Math.abs(zoom - preset.value) < 0.01;
            return (
              <Pressable
                key={preset.label}
                onPress={() => { setZoom(preset.value); showToast(`${preset.label} focal length selected`); }}
                style={[styles.zoomButton, active && styles.zoomButtonActive]}
              >
                <Text style={[styles.zoomText, active && styles.zoomTextActive]}>{preset.label}</Text>
              </Pressable>
            );
          })}
        </View>

        <View style={styles.captureDock}>
          <Pressable onPress={() => lastCapture && showToast("Gallery preview ready")} accessibilityLabel="Open gallery" style={styles.galleryButton}>
            {lastCapture && lastCapture !== "mock-capture" ? <Image source={{ uri: lastCapture }} style={styles.galleryImage} /> : <AppIcon name="images-outline" size={23} color="#DCE1E2" />}
            <View style={styles.galleryBadge}><Text style={styles.galleryBadgeText}>{lastCapture ? "1" : "0"}</Text></View>
          </Pressable>
          <Pressable
            onPress={takePhoto}
            accessibilityRole="button"
            accessibilityLabel={cameraMode === "photo" ? "Capture photo" : "Record video"}
            style={({ pressed }) => [styles.shutterOuter, pressed && styles.shutterPressed]}
          >
            <View style={[styles.shutterInner, cameraMode === "video" && styles.videoShutter]}>
              {busy ? <ActivityIndicator color={INK} /> : null}
            </View>
          </Pressable>
          <Pressable onPress={() => showToast("Front camera queued")} accessibilityLabel="Switch camera" style={styles.galleryButton}>
            <AppIcon name="camera-reverse-outline" size={25} color="#DCE1E2" />
          </Pressable>
        </View>

        <View style={[styles.modeRow, { paddingBottom: Math.max(insets.bottom, 12) }]}>
          <Pressable onPress={() => setCameraMode("video")}><Text style={[styles.modeText, cameraMode === "video" && styles.modeTextActive]}>VIDEO</Text></Pressable>
          <Pressable onPress={() => setCameraMode("photo")}><Text style={[styles.modeText, cameraMode === "photo" && styles.modeTextActive]}>PHOTO</Text></Pressable>
          <Pressable onPress={() => showToast("Portrait profile queued")}><Text style={styles.modeText}>PORTRAIT</Text></Pressable>
        </View>
      </View>

      <SettingsDrawer
        visible={settingsOpen}
        onClose={() => setSettingsOpen(false)}
        clarity={clarity}
        onClarityChange={setClarity}
        tuning={tuning}
        onTuningChange={setTuning}
        nightPreset={nightPreset}
        onNightPresetChange={(preset) => { setNightPreset(preset); showToast(`${preset} night filter active`); }}
        onLoadXml={loadBundledXml}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: INK },
  content: { flex: 1, paddingHorizontal: 16 },
  topBar: { flexDirection: "row", alignItems: "center", justifyContent: "space-between", paddingBottom: 14 },
  brandLockup: { flexDirection: "row", alignItems: "center", gap: 10 },
  brandMark: { width: 34, height: 34, borderRadius: 17, backgroundColor: AMBER, alignItems: "center", justifyContent: "center" },
  brandName: { color: "#F1F4F4", fontSize: 14, letterSpacing: 3, fontWeight: "700" },
  brandType: { color: MUTED, fontSize: 8, letterSpacing: 2, marginTop: 2 },
  topBarRight: { flexDirection: "row", alignItems: "center", gap: 7 },
  liveDot: { width: 6, height: 6, borderRadius: 3, backgroundColor: "#9ED4C7" },
  liveText: { color: "#9ED4C7", fontSize: 9, letterSpacing: 1.5, fontWeight: "700", marginRight: 8 },
  settingsButton: { width: 34, height: 34, borderRadius: 17, borderWidth: 1, borderColor: LINE, alignItems: "center", justifyContent: "center" },
  previewFrame: { flex: 1, minHeight: 280, overflow: "hidden", borderRadius: 22, borderWidth: 1, borderColor: "rgba(244,182,106,0.34)", backgroundColor: "#121A1A", position: "relative" },
  fakeViewfinder: { ...StyleSheet.absoluteFill, overflow: "hidden", backgroundColor: "#182326" },
  sceneSky: { ...StyleSheet.absoluteFill, backgroundColor: "#14282D" },
  sceneGlow: { position: "absolute", top: "18%", left: "43%", width: 130, height: 130, borderRadius: 65, backgroundColor: "rgba(244,182,106,0.18)" },
  sceneBuildingOne: { position: "absolute", bottom: "16%", left: "-6%", width: "43%", height: "48%", backgroundColor: "#223135", transform: [{ skewX: "-7deg" }] },
  sceneBuildingTwo: { position: "absolute", bottom: "16%", left: "30%", width: "37%", height: "66%", backgroundColor: "#11191D", transform: [{ skewX: "5deg" }] },
  sceneBuildingThree: { position: "absolute", bottom: "16%", right: "-10%", width: "38%", height: "37%", backgroundColor: "#2B3838", transform: [{ skewX: "-8deg" }] },
  sceneStreet: { position: "absolute", bottom: 0, left: 0, right: 0, height: "17%", backgroundColor: "#0B1114" },
  sceneReflection: { position: "absolute", bottom: "13%", left: "26%", width: "55%", height: 10, backgroundColor: "rgba(244,182,106,0.30)", transform: [{ rotate: "-5deg" }] },
  processingOverlay: { ...StyleSheet.absoluteFill, zIndex: 1 },
  gridVertical: { position: "absolute", top: 0, bottom: 0, left: "50%", width: 1, backgroundColor: "rgba(255,255,255,0.16)" },
  gridHorizontal: { position: "absolute", left: 0, right: 0, top: "50%", height: 1, backgroundColor: "rgba(255,255,255,0.16)" },
  focusReticle: { position: "absolute", width: 64, height: 64, left: "50%", top: "47%", marginLeft: -32, marginTop: -32 },
  focusCornerTopLeft: { position: "absolute", top: 0, left: 0, width: 16, height: 2, backgroundColor: AMBER },
  focusCornerTopRight: { position: "absolute", top: 0, right: 0, width: 16, height: 2, backgroundColor: AMBER },
  focusCornerBottomLeft: { position: "absolute", bottom: 0, left: 0, width: 16, height: 2, backgroundColor: AMBER },
  focusCornerBottomRight: { position: "absolute", bottom: 0, right: 0, width: 16, height: 2, backgroundColor: AMBER },
  focusDot: { position: "absolute", top: "50%", left: "50%", width: 4, height: 4, marginTop: -2, marginLeft: -2, borderRadius: 2, backgroundColor: AMBER },
  previewVignette: { ...StyleSheet.absoluteFill, borderWidth: 20, borderColor: "rgba(0,0,0,0.16)" },
  previewCaption: { position: "absolute", left: 16, bottom: 16 },
  previewCaptionTitle: { color: "#F3F5F3", fontSize: 10, fontWeight: "700", letterSpacing: 2 },
  previewCaptionSub: { color: "rgba(231,235,237,0.65)", fontSize: 8, letterSpacing: 1, marginTop: 5 },
  previewTopPills: { position: "absolute", top: 14, left: 14, right: 14, flexDirection: "row", justifyContent: "space-between" },
  previewPill: { flexDirection: "row", alignItems: "center", gap: 5, backgroundColor: "rgba(7,10,12,0.62)", borderRadius: 12, paddingHorizontal: 9, paddingVertical: 6 },
  previewPillText: { color: "#EFF2F1", fontSize: 8, letterSpacing: 1.1, fontWeight: "700" },
  permissionCard: { position: "absolute", left: 20, right: 20, top: "30%", backgroundColor: "rgba(9,11,13,0.92)", borderWidth: 1, borderColor: "rgba(244,182,106,0.35)", borderRadius: 18, padding: 20, alignItems: "center" },
  permissionTitle: { color: "#F1F4F4", fontSize: 16, fontWeight: "700", marginTop: 10 },
  permissionBody: { color: MUTED, fontSize: 12, textAlign: "center", lineHeight: 18, marginTop: 6, maxWidth: 230 },
  permissionButton: { backgroundColor: AMBER, borderRadius: 20, paddingHorizontal: 18, paddingVertical: 10, marginTop: 15 },
  permissionButtonText: { color: INK, fontSize: 12, fontWeight: "800" },
  nativeReticle: { position: "absolute", width: 64, height: 64, borderWidth: 1, borderColor: AMBER, left: "50%", top: "48%", marginLeft: -32, marginTop: -32, opacity: 0.75 },
  statusLine: { flexDirection: "row", justifyContent: "space-between", alignItems: "center", paddingVertical: 11 },
  statusMessage: { flexDirection: "row", alignItems: "center", gap: 7 },
  statusIndicator: { width: 6, height: 6, borderRadius: 3, backgroundColor: AMBER },
  statusText: { color: "#B7C0C2", fontSize: 10, letterSpacing: 0.2 },
  statusTelemetry: { color: MUTED, fontSize: 9, letterSpacing: 1 },
  controlRail: { flexDirection: "row", gap: 7, paddingBottom: 10 },
  controlButton: { flex: 1, minHeight: 44, borderRadius: 12, borderWidth: 1, borderColor: LINE, alignItems: "center", justifyContent: "center", gap: 3, backgroundColor: "rgba(255,255,255,0.025)" },
  controlButtonActive: { backgroundColor: AMBER, borderColor: AMBER },
  controlLabel: { color: "#A6B0B2", fontSize: 8, fontWeight: "700", letterSpacing: 0.7 },
  controlLabelActive: { color: INK },
  pressed: { opacity: 0.74 },
  zoomRow: { flexDirection: "row", alignItems: "center", gap: 8, paddingVertical: 7 },
  zoomLabel: { color: MUTED, fontSize: 8, letterSpacing: 1.2, marginRight: 3 },
  zoomButton: { width: 42, height: 28, borderRadius: 14, alignItems: "center", justifyContent: "center" },
  zoomButtonActive: { backgroundColor: "rgba(244,182,106,0.16)" },
  zoomText: { color: "#7E898D", fontSize: 11, fontWeight: "700" },
  zoomTextActive: { color: AMBER },
  captureDock: { flexDirection: "row", alignItems: "center", justifyContent: "space-between", paddingVertical: 8 },
  galleryButton: { width: 48, height: 48, borderRadius: 14, borderWidth: 1, borderColor: LINE, alignItems: "center", justifyContent: "center", position: "relative", overflow: "hidden" },
  galleryImage: { width: "100%", height: "100%" },
  galleryBadge: { position: "absolute", right: 4, top: 4, minWidth: 14, height: 14, borderRadius: 7, backgroundColor: AMBER, alignItems: "center", justifyContent: "center" },
  galleryBadgeText: { color: INK, fontSize: 8, fontWeight: "800" },
  shutterOuter: { width: 76, height: 76, borderRadius: 38, borderWidth: 3, borderColor: AMBER, alignItems: "center", justifyContent: "center" },
  shutterInner: { width: 58, height: 58, borderRadius: 29, backgroundColor: AMBER, alignItems: "center", justifyContent: "center" },
  videoShutter: { width: 52, height: 52, borderRadius: 16, backgroundColor: "#E07777" },
  shutterPressed: { transform: [{ scale: 0.93 }] },
  modeRow: { flexDirection: "row", alignItems: "center", justifyContent: "center", gap: 28, paddingTop: 3 },
  modeText: { color: "#667175", fontSize: 10, fontWeight: "700", letterSpacing: 1.2 },
  modeTextActive: { color: AMBER },
  modalBackdrop: { flex: 1, backgroundColor: "rgba(0,0,0,0.64)", justifyContent: "flex-end" },
  drawer: { maxHeight: "90%", backgroundColor: PANEL, borderTopLeftRadius: 26, borderTopRightRadius: 26, paddingHorizontal: 20, paddingTop: 10, paddingBottom: 28, borderTopWidth: 1, borderColor: "rgba(244,182,106,0.28)" },
  drawerScroll: { paddingBottom: 8 },
  drawerHandle: { width: 34, height: 4, borderRadius: 2, backgroundColor: "#495256", alignSelf: "center", marginBottom: 20 },
  drawerHeader: { flexDirection: "row", justifyContent: "space-between", alignItems: "center", marginBottom: 20 },
  drawerEyebrow: { color: AMBER, fontSize: 8, letterSpacing: 1.8, fontWeight: "800" },
  drawerTitle: { color: "#F0F3F2", fontSize: 22, fontWeight: "700", marginTop: 5 },
  closeButton: { width: 34, height: 34, borderRadius: 17, backgroundColor: "rgba(255,255,255,0.06)", alignItems: "center", justifyContent: "center" },
  settingRow: { flexDirection: "row", alignItems: "center", paddingVertical: 14, borderBottomWidth: 1, borderBottomColor: LINE },
  settingIcon: { width: 38, height: 38, borderRadius: 12, backgroundColor: "rgba(255,255,255,0.05)", alignItems: "center", justifyContent: "center", marginRight: 12 },
  settingCopy: { flex: 1 },
  settingTitle: { color: "#E9EEED", fontSize: 13, fontWeight: "700" },
  settingSub: { color: MUTED, fontSize: 11, marginTop: 4, lineHeight: 15 },
  switch: { width: 42, height: 25, borderRadius: 14, backgroundColor: "#273033", padding: 3, justifyContent: "center" },
  switchOn: { backgroundColor: AMBER },
  switchKnob: { width: 19, height: 19, borderRadius: 10, backgroundColor: "#899296" },
  switchKnobOn: { backgroundColor: INK, alignSelf: "flex-end" },
  tuningSection: { borderTopWidth: 1, borderTopColor: LINE, paddingTop: 16, marginTop: 12 },
  sectionHeadingRow: { flexDirection: "row", justifyContent: "space-between", alignItems: "flex-start", marginBottom: 12 },
  sectionEyebrow: { color: AMBER, fontSize: 8, letterSpacing: 1.4, fontWeight: "800" },
  sectionTitle: { color: "#E9EEED", fontSize: 15, fontWeight: "700", marginTop: 5 },
  profileName: { color: MUTED, fontSize: 9, maxWidth: 110, textAlign: "right" },
  sliderRow: { marginBottom: 11 },
  sliderHeader: { flexDirection: "row", justifyContent: "space-between", marginBottom: 6 },
  sliderLabel: { color: "#B6C0C1", fontSize: 10 },
  sliderValue: { color: AMBER, fontSize: 10, fontVariant: ["tabular-nums"] },
  sliderTrack: { height: 18, justifyContent: "center", backgroundColor: "#273033", borderRadius: 9, overflow: "visible" },
  sliderFill: { height: 18, borderRadius: 9, backgroundColor: "rgba(244,182,106,0.62)" },
  sliderThumb: { position: "absolute", top: 2, width: 14, height: 14, marginLeft: -7, borderRadius: 7, backgroundColor: AMBER, borderWidth: 2, borderColor: "#FFF0D7" },
  presetRow: { flexDirection: "row", gap: 7, marginBottom: 14 },
  presetButton: { flex: 1, borderRadius: 10, borderWidth: 1, borderColor: LINE, paddingVertical: 9, alignItems: "center" },
  presetButtonActive: { backgroundColor: AMBER, borderColor: AMBER },
  presetText: { color: MUTED, fontSize: 8, fontWeight: "800", letterSpacing: 0.7 },
  presetTextActive: { color: INK },
  configCard: { flexDirection: "row", alignItems: "center", backgroundColor: "rgba(244,182,106,0.08)", borderWidth: 1, borderColor: "rgba(244,182,106,0.2)", borderRadius: 16, padding: 13, marginTop: 18 },
  configCardIcon: { width: 38, height: 38, borderRadius: 12, backgroundColor: "rgba(244,182,106,0.12)", alignItems: "center", justifyContent: "center", marginRight: 12 },
  configStatus: { color: AMBER, fontSize: 8, letterSpacing: 1.2, fontWeight: "800", marginTop: 7 },
  drawerFooter: { color: "#697477", fontSize: 10, lineHeight: 15, marginTop: 18 },
});

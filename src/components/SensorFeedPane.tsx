import {
  Camera,
  Compass,
  Eye,
  Layers,
  MoveHorizontal,
  RotateCcw,
  Upload,
} from 'lucide-react';
import React, { useRef, useState } from 'react';
import postDisasterImg from '../assets/images/post_disaster_uav_1796100851792.jpg';
import preDisasterImg from '../assets/images/pre_disaster_cartosat_1796100852092.jpg';
import type {
  CameraIntrinsics,
  Detection,
  DetectionClass,
  UAVTelemetry,
} from '../types/mission';

interface SensorFeedPaneProps {
  detections: Detection[];
  selectedDetectionId: string | null;
  onSelectDetection: (id: string) => void;
  telemetry: UAVTelemetry;
  intrinsics: CameraIntrinsics;
  uploadedImageUrl: string | null;
  uploadedFileName: string | null;
  onUploadUavImage: (file: File) => void;
  onResetDefaultImage: () => void;
}

const CLASS_STYLES: Record<
  DetectionClass,
  { border: string; bg: string; badge: string }
> = {
  Person: {
    border: 'border-rose-400',
    bg: 'bg-rose-500/15',
    badge: 'bg-rose-600 text-white',
  },
  Vehicle: {
    border: 'border-amber-400',
    bg: 'bg-amber-500/15',
    badge: 'bg-amber-500 text-slate-950',
  },
  Building: {
    border: 'border-cyan-400',
    bg: 'bg-cyan-500/15',
    badge: 'bg-cyan-500 text-slate-950',
  },
};

export const SensorFeedPane: React.FC<SensorFeedPaneProps> = ({
  detections,
  selectedDetectionId,
  onSelectDetection,
  telemetry,
  intrinsics,
  uploadedImageUrl,
  uploadedFileName,
  onUploadUavImage,
  onResetDefaultImage,
}) => {
  const [sliderPercent, setSliderPercent] = useState<number>(46);
  const [showDetections, setShowDetections] = useState<boolean>(true);
  const [showSarMask, setShowSarMask] = useState<boolean>(true);
  const [isDragging, setIsDragging] = useState<boolean>(false);

  const stageRef = useRef<HTMLDivElement | null>(null);
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  const activePostImage = uploadedImageUrl ?? postDisasterImg;

  const updateSliderFromClientX = (clientX: number) => {
    const el = stageRef.current;
    if (!el) return;
    const rect = el.getBoundingClientRect();
    const pct = ((clientX - rect.left) / rect.width) * 100;
    setSliderPercent(Math.max(4, Math.min(96, pct)));
  };

  const handlePointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
    // Allow clicking bounding boxes directly without hijacking when clicking a box button
    if ((e.target as HTMLElement).closest('[data-bbox-button="true"]')) {
      return;
    }
    e.currentTarget.setPointerCapture(e.pointerId);
    setIsDragging(true);
    updateSliderFromClientX(e.clientX);
  };

  const handlePointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    if (!isDragging) return;
    updateSliderFromClientX(e.clientX);
  };

  const handlePointerUp = (e: React.PointerEvent<HTMLDivElement>) => {
    if (!isDragging) return;
    setIsDragging(false);
    try {
      e.currentTarget.releasePointerCapture(e.pointerId);
    } catch {
      // Ignore if pointer already released
    }
  };

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      onUploadUavImage(file);
    }
    e.target.value = '';
  };

  const counts = detections.reduce(
    (acc, d) => {
      acc[d.class] += 1;
      return acc;
    },
    { Person: 0, Vehicle: 0, Building: 0 } as Record<DetectionClass, number>
  );

  return (
    <section
      aria-label="Multi-Temporal and Multimodal Sensor Feed"
      className="flex flex-col bg-[#0B0F17] border border-slate-800 rounded-md overflow-hidden h-full min-h-[540px]"
    >
      {/* Pane Header */}
      <div className="px-3.5 py-2.5 border-b border-slate-800 flex items-center justify-between gap-2 bg-[#0E1420] shrink-0">
        <div className="min-w-0">
          <h2 className="text-xs font-semibold uppercase tracking-wider text-slate-200 truncate">
            Multi-Temporal & Multimodal Sensor Feed
          </h2>
          <p className="text-[11px] font-mono text-slate-400 truncate">
            Cartosat-3 Optical vs. UAV + EOS-04/RISAT-1A SAR
          </p>
        </div>

        <div className="flex items-center gap-1.5 shrink-0">
          {uploadedImageUrl && (
            <button
              type="button"
              onClick={onResetDefaultImage}
              className="inline-flex items-center gap-1 px-2 py-1.5 rounded bg-slate-800 hover:bg-slate-700 text-slate-200 text-xs font-medium transition-colors cursor-pointer whitespace-nowrap"
              title="Restore default UAV mission frame"
            >
              <RotateCcw className="w-3.5 h-3.5" />
              <span>Reset</span>
            </button>
          )}
          <input
            ref={fileInputRef}
            type="file"
            accept="image/*"
            onChange={handleFileChange}
            className="hidden"
            aria-label="Upload UAV Image"
          />
          <button
            type="button"
            onClick={() => fileInputRef.current?.click()}
            className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded bg-cyan-500/15 hover:bg-cyan-500/25 border border-cyan-500/40 text-cyan-300 text-xs font-medium transition-colors cursor-pointer whitespace-nowrap focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-cyan-400"
          >
            <Upload className="w-3.5 h-3.5" />
            <span>Upload UAV Image</span>
          </button>
        </div>
      </div>

      {/* Layer Controls */}
      <div className="px-3.5 py-2 border-b border-slate-800/80 bg-[#090D14] flex flex-wrap items-center justify-between gap-2 shrink-0">
        <div className="flex items-center gap-3">
          <button
            type="button"
            role="switch"
            aria-checked={showDetections}
            onClick={() => setShowDetections((v) => !v)}
            className="inline-flex items-center gap-2 text-xs text-slate-200 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-cyan-400 rounded px-1 py-0.5"
          >
            <span
              className={`w-7 h-4 rounded-full transition-colors flex items-center px-0.5 ${
                showDetections ? 'bg-cyan-500' : 'bg-slate-700'
              }`}
            >
              <span
                className={`w-3 h-3 rounded-full bg-white transition-transform ${
                  showDetections ? 'translate-x-3' : 'translate-x-0'
                }`}
              />
            </span>
            <Eye className="w-3.5 h-3.5 text-cyan-400" />
            <span className="font-medium whitespace-nowrap">
              AI Object Detections
            </span>
          </button>

          <button
            type="button"
            role="switch"
            aria-checked={showSarMask}
            onClick={() => setShowSarMask((v) => !v)}
            className="inline-flex items-center gap-2 text-xs text-slate-200 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-cyan-400 rounded px-1 py-0.5"
          >
            <span
              className={`w-7 h-4 rounded-full transition-colors flex items-center px-0.5 ${
                showSarMask ? 'bg-sky-500' : 'bg-slate-700'
              }`}
            >
              <span
                className={`w-3 h-3 rounded-full bg-white transition-transform ${
                  showSarMask ? 'translate-x-3' : 'translate-x-0'
                }`}
              />
            </span>
            <Layers className="w-3.5 h-3.5 text-sky-400" />
            <span className="font-medium whitespace-nowrap">
              SAR Flood Inundation Mask
            </span>
          </button>
        </div>

        <div className="text-[11px] font-mono text-slate-400 tabular-nums">
          Split: {Math.round(sliderPercent)}%
        </div>
      </div>

      {/* Interactive Split-Slider Viewport */}
      <div className="p-3 flex-1 flex flex-col gap-3 overflow-y-auto">
        <div
          ref={stageRef}
          onPointerDown={handlePointerDown}
          onPointerMove={handlePointerMove}
          onPointerUp={handlePointerUp}
          className="relative w-full aspect-video rounded border border-slate-800 overflow-hidden bg-slate-950 select-none cursor-ew-resize shrink-0"
        >
          {/* Base Layer: Pre-Disaster Satellite (Cartosat-3 Optical) */}
          <img
            src={preDisasterImg}
            alt="Pre-Disaster Satellite Cartosat-3 Optical"
            referrerPolicy="no-referrer"
            className="absolute inset-0 w-full h-full object-cover pointer-events-none"
          />

          {/* Overlay Layer: Post-Disaster UAV + SAR (clipped to right of slider) */}
          <div
            className="absolute inset-0 pointer-events-none"
            style={{ clipPath: `inset(0 0 0 ${sliderPercent}%)` }}
          >
            <img
              src={activePostImage}
              alt={
                uploadedFileName
                  ? `Uploaded UAV frame: ${uploadedFileName}`
                  : 'Post-Disaster UAV + EOS-04/RISAT-1A SAR'
              }
              referrerPolicy="no-referrer"
              className="absolute inset-0 w-full h-full object-cover"
            />

            {/* SAR Flood Inundation Mask Overlay */}
            {showSarMask && (
              <svg
                viewBox="0 0 1920 1080"
                preserveAspectRatio="none"
                className="absolute inset-0 w-full h-full pointer-events-none"
              >
                <defs>
                  <pattern
                    id="sarHatch"
                    width="20"
                    height="20"
                    patternTransform="rotate(35 0 0)"
                    patternUnits="userSpaceOnUse"
                  >
                    <line
                      x1="0"
                      y1="0"
                      x2="0"
                      y2="20"
                      stroke="rgba(56, 189, 248, 0.35)"
                      strokeWidth="2"
                    />
                  </pattern>
                </defs>
                {/* Primary arterial & courtyard flood surge polygon */}
                <path
                  d="M 0 605 L 480 590 L 965 565 L 1015 0 L 1185 0 L 1175 595 L 1920 635 L 1920 770 L 1170 765 L 1150 1080 L 955 1080 L 965 755 L 0 775 Z"
                  fill="rgba(14, 165, 233, 0.28)"
                  stroke="rgba(34, 211, 238, 0.78)"
                  strokeWidth="3"
                  strokeDasharray="10 6"
                />
                <path
                  d="M 0 605 L 480 590 L 965 565 L 1015 0 L 1185 0 L 1175 595 L 1920 635 L 1920 770 L 1170 765 L 1150 1080 L 955 1080 L 965 755 L 0 775 Z"
                  fill="url(#sarHatch)"
                />
                {/* Secondary river/canal surge upper left */}
                <path
                  d="M 0 0 L 760 0 L 660 110 L 340 165 L 0 215 Z"
                  fill="rgba(6, 182, 212, 0.26)"
                  stroke="rgba(34, 211, 238, 0.65)"
                  strokeWidth="2.5"
                />
              </svg>
            )}

            {/* AI Object Detections Bounding Boxes */}
            {showDetections &&
              detections.map((det) => {
                const [xmin, ymin, xmax, ymax] = det.bboxPx;
                const leftPct = (xmin / intrinsics.widthPx) * 100;
                const topPct = (ymin / intrinsics.heightPx) * 100;
                const widthPct = ((xmax - xmin) / intrinsics.widthPx) * 100;
                const heightPct = ((ymax - ymin) / intrinsics.heightPx) * 100;
                const style = CLASS_STYLES[det.class];
                const isSelected = det.id === selectedDetectionId;

                return (
                  <button
                    key={det.id}
                    type="button"
                    data-bbox-button="true"
                    onClick={(e) => {
                      e.stopPropagation();
                      onSelectDetection(det.id);
                    }}
                    style={{
                      left: `${leftPct}%`,
                      top: `${topPct}%`,
                      width: `${widthPct}%`,
                      height: `${heightPct}%`,
                    }}
                    className={`absolute border-2 ${style.border} ${
                      style.bg
                    } pointer-events-auto cursor-pointer transition-transform ${
                      isSelected
                        ? 'ring-2 ring-white shadow-[0_0_0_2px_rgba(6,182,212,0.8)] z-20'
                        : 'hover:brightness-125 z-10'
                    }`}
                    title={`${det.id}: ${det.labelDetail} (${Math.round(
                      det.confidence * 100
                    )}%)`}
                  >
                    <span
                      className={`absolute -top-4 left-0 px-1 py-0.25 text-[9px] font-mono font-semibold leading-tight whitespace-nowrap rounded-xs ${style.badge}`}
                    >
                      {det.class} {Math.round(det.confidence * 100)}%
                    </span>
                  </button>
                );
              })}
          </div>

          {/* Corner Sensor Labels */}
          <div className="absolute top-2 left-2 px-2 py-1 rounded bg-slate-950/85 border border-slate-700/80 text-[10px] font-mono text-slate-200 pointer-events-none">
            PRE: Cartosat-3 Optical
          </div>
          <div className="absolute top-2 right-2 px-2 py-1 rounded bg-slate-950/85 border border-cyan-500/50 text-[10px] font-mono text-cyan-300 pointer-events-none max-w-[52%] truncate">
            {uploadedFileName
              ? `POST: ${uploadedFileName}`
              : 'POST: UAV + EOS-04/RISAT-1A SAR'}
          </div>

          {/* Split Slider Divider & Grab Handle */}
          <div
            style={{ left: `${sliderPercent}%` }}
            className="absolute inset-y-0 w-0.5 bg-cyan-400 shadow-[0_0_10px_rgba(34,211,238,0.85)] pointer-events-none z-30"
          >
            <div className="absolute top-1/2 -translate-x-1/2 -translate-y-1/2 w-7 h-7 rounded-full bg-[#0B0F17] border-2 border-cyan-400 flex items-center justify-center text-cyan-300 shadow-lg">
              <MoveHorizontal className="w-3.5 h-3.5" />
            </div>
          </div>
        </div>

        {/* Accessible Range Slider Fallback / Fine Scrubber */}
        <div className="flex items-center gap-3 px-1">
          <span className="text-[11px] font-mono text-slate-400 shrink-0">
            Pre-Optical
          </span>
          <input
            type="range"
            min={4}
            max={96}
            value={Math.round(sliderPercent)}
            onChange={(e) => setSliderPercent(Number(e.target.value))}
            aria-label="Before and after disaster split comparison slider"
            className="w-full accent-cyan-400 h-1.5 bg-slate-800 rounded-lg cursor-pointer"
          />
          <span className="text-[11px] font-mono text-cyan-300 shrink-0">
            Post-UAV+SAR
          </span>
        </div>

        {/* Quick Detection Selector Strip */}
        <div className="border border-slate-800 rounded bg-[#090D14] p-2.5">
          <div className="flex items-center justify-between gap-2 mb-2">
            <span className="text-[11px] font-semibold uppercase tracking-wider text-slate-300">
              Edge Detections ({detections.length})
            </span>
            <div className="flex items-center gap-3 text-[11px] font-mono tabular-nums">
              <span className="text-rose-400">Person: {counts.Person}</span>
              <span className="text-amber-400">Vehicle: {counts.Vehicle}</span>
              <span className="text-cyan-400">Building: {counts.Building}</span>
            </div>
          </div>
          <div className="flex flex-wrap gap-1.5">
            {detections.map((det) => {
              const isSelected = det.id === selectedDetectionId;
              const dotColor =
                det.class === 'Person'
                  ? 'bg-rose-400'
                  : det.class === 'Vehicle'
                    ? 'bg-amber-400'
                    : 'bg-cyan-400';
              return (
                <button
                  key={det.id}
                  type="button"
                  onClick={() => onSelectDetection(det.id)}
                  className={`inline-flex items-center gap-1.5 px-2 py-1 rounded text-[11px] font-mono transition-colors cursor-pointer ${
                    isSelected
                      ? 'bg-cyan-500/20 border border-cyan-400 text-cyan-100'
                      : 'bg-[#111827] hover:bg-slate-800 border border-slate-800 text-slate-300'
                  }`}
                >
                  <span className={`w-1.5 h-1.5 rounded-full ${dotColor}`} />
                  <span>{det.id}</span>
                  <span className="text-slate-400">{det.class}</span>
                </button>
              );
            })}
          </div>
        </div>

        {/* Live UAV Metadata & Camera Intrinsics HUD */}
        <div className="border border-slate-800 rounded bg-[#090D14] p-3 space-y-2.5">
          <div className="flex items-center justify-between gap-2">
            <span className="text-[11px] font-semibold uppercase tracking-wider text-slate-300">
              UAV Metadata & Camera Intrinsics HUD
            </span>
            <span className="text-[10px] font-mono text-slate-400 truncate">
              {telemetry.sensorId}
            </span>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
            <div className="bg-[#0F1623] border border-slate-800/90 rounded p-2">
              <div className="flex items-center gap-1.5 text-[10px] font-mono uppercase text-slate-400 mb-1">
                <Compass className="w-3 h-3 text-cyan-400" />
                <span>GNSS Position</span>
              </div>
              <div className="text-xs font-mono text-slate-100 tabular-nums leading-relaxed">
                {telemetry.lat.toFixed(4)}° N, {telemetry.lon.toFixed(4)}° E
                <div className="text-cyan-300">
                  Altitude {telemetry.altMsl}m MSL
                </div>
              </div>
            </div>

            <div className="bg-[#0F1623] border border-slate-800/90 rounded p-2">
              <div className="flex items-center gap-1.5 text-[10px] font-mono uppercase text-slate-400 mb-1">
                <Compass className="w-3 h-3 text-amber-400" />
                <span>IMU Attitude</span>
              </div>
              <div className="text-xs font-mono text-slate-100 tabular-nums leading-relaxed">
                Roll: {telemetry.rollDeg.toFixed(1)}° · Pitch:{' '}
                {telemetry.pitchDeg.toFixed(1)}°
                <div className="text-amber-300">
                  Yaw: {String(telemetry.yawDeg).padStart(3, '0')}°
                </div>
              </div>
            </div>

            <div className="bg-[#0F1623] border border-slate-800/90 rounded p-2">
              <div className="flex items-center gap-1.5 text-[10px] font-mono uppercase text-slate-400 mb-1">
                <Camera className="w-3 h-3 text-emerald-400" />
                <span>Camera Intrinsics</span>
              </div>
              <div className="text-xs font-mono text-slate-100 tabular-nums leading-relaxed">
                fx: {intrinsics.fx}px · fy: {intrinsics.fy}px
                <div className="text-emerald-300">
                  cx: {intrinsics.cx}px · cy: {intrinsics.cy}px
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
};

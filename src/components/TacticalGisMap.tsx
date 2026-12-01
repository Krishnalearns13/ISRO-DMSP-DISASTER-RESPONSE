import {
  Anchor,
  Building2,
  Car,
  Crosshair,
  Hospital,
  LocateFixed,
  Minus,
  Plus,
  RotateCcw,
  School,
  User,
  X,
} from 'lucide-react';
import React, { useMemo, useRef, useState } from 'react';
import type {
  ActionPlanItem,
  CameraIntrinsics,
  Detection,
  Facility,
  FloodZone,
  LatLon,
  RoadSegment,
  UAVTelemetry,
} from '../types/mission';
import {
  latLonToLocalMeters,
  offsetMetersToLatLon,
  projectPixelToWgs84,
} from '../utils/georeferencing';

interface TacticalGisMapProps {
  telemetry: UAVTelemetry;
  intrinsics: CameraIntrinsics;
  detections: Detection[];
  selectedDetectionId: string | null;
  onSelectDetection: (id: string | null) => void;
  roads: RoadSegment[];
  facilities: Facility[];
  floodZones: FloodZone[];
  actionPlan: ActionPlanItem[];
}

const SVG_W = 800;
const SVG_H = 660;
// Map domain in local meters relative to UAV origin:
// East: -185m to +215m (span 400m) -> 2px per meter
// North: -170m to +200m (span 370m)
const MIN_EAST_M = -185;
const MAX_NORTH_M = 200;
const PX_PER_METER = 2.0;

export const TacticalGisMap: React.FC<TacticalGisMapProps> = ({
  telemetry,
  intrinsics,
  detections,
  selectedDetectionId,
  onSelectDetection,
  roads,
  facilities,
  floodZones,
  actionPlan,
}) => {
  const [zoom, setZoom] = useState<number>(1);
  const [pan, setPan] = useState<{ x: number; y: number }>({ x: 0, y: 0 });
  const [isPanning, setIsPanning] = useState<boolean>(false);
  const [hoverCoord, setHoverCoord] = useState<LatLon | null>(null);
  const panStartRef = useRef<{ x: number; y: number; panX: number; panY: number } | null>(
    null
  );
  const svgRef = useRef<SVGSVGElement | null>(null);

  const origin = useMemo(
    () => ({ lat: telemetry.lat, lon: telemetry.lon }),
    [telemetry.lat, telemetry.lon]
  );

  const toSvg = (point: LatLon): { x: number; y: number } => {
    const { northM, eastM } = latLonToLocalMeters(origin, point);
    return {
      x: (eastM - MIN_EAST_M) * PX_PER_METER,
      y: (MAX_NORTH_M - northM) * PX_PER_METER,
    };
  };

  // Compute exact UAV camera FOV footprint polygon from the 4 corners of 1920x1080
  const fovFootprintPoints = useMemo(() => {
    const corners: [number, number][] = [
      [0, 0],
      [intrinsics.widthPx, 0],
      [intrinsics.widthPx, intrinsics.heightPx],
      [0, intrinsics.heightPx],
    ];
    return corners
      .map(([u, v]) => {
        const g = projectPixelToWgs84(u, v, telemetry, intrinsics, 3.0);
        const p = toSvg({ lat: g.lat, lon: g.lon });
        return `${p.x.toFixed(1)},${p.y.toFixed(1)}`;
      })
      .join(' ');
  }, [telemetry, intrinsics]);

  const selectedDetection = useMemo(
    () => detections.find((d) => d.id === selectedDetectionId) ?? null,
    [detections, selectedDetectionId]
  );

  const handleMouseMove = (e: React.MouseEvent<SVGSVGElement>) => {
    if (isPanning && panStartRef.current) {
      const dx = e.clientX - panStartRef.current.x;
      const dy = e.clientY - panStartRef.current.y;
      setPan({
        x: panStartRef.current.panX + dx,
        y: panStartRef.current.panY + dy,
      });
    }

    const svg = svgRef.current;
    if (!svg) return;
    const rect = svg.getBoundingClientRect();
    const relX = (e.clientX - rect.left) / rect.width;
    const relY = (e.clientY - rect.top) / rect.height;

    // Invert pan & zoom transform centered at SVG_W/2, SVG_H/2
    const svgX = relX * SVG_W;
    const svgY = relY * SVG_H;
    const unX = (svgX - SVG_W / 2 - pan.x * (SVG_W / rect.width)) / zoom + SVG_W / 2;
    const unY = (svgY - SVG_H / 2 - pan.y * (SVG_H / rect.height)) / zoom + SVG_H / 2;

    const eastM = unX / PX_PER_METER + MIN_EAST_M;
    const northM = MAX_NORTH_M - unY / PX_PER_METER;
    setHoverCoord(offsetMetersToLatLon(origin, northM, eastM));
  };

  const handleMouseDown = (e: React.MouseEvent<SVGSVGElement>) => {
    if ((e.target as HTMLElement).closest('[data-pin="true"]')) return;
    setIsPanning(true);
    panStartRef.current = {
      x: e.clientX,
      y: e.clientY,
      panX: pan.x,
      panY: pan.y,
    };
  };

  const handleMouseUp = () => {
    setIsPanning(false);
    panStartRef.current = null;
  };

  const resetView = () => {
    setZoom(1);
    setPan({ x: 0, y: 0 });
  };

  const gridLines = useMemo(() => {
    const verticals: { x: number; label: string }[] = [];
    for (let e = -150; e <= 200; e += 50) {
      const ll = offsetMetersToLatLon(origin, 0, e);
      verticals.push({
        x: (e - MIN_EAST_M) * PX_PER_METER,
        label: `${ll.lon.toFixed(4)}°E`,
      });
    }
    const horizontals: { y: number; label: string }[] = [];
    for (let n = -150; n <= 150; n += 50) {
      const ll = offsetMetersToLatLon(origin, n, 0);
      horizontals.push({
        y: (MAX_NORTH_M - n) * PX_PER_METER,
        label: `${ll.lat.toFixed(4)}°N`,
      });
    }
    return { verticals, horizontals };
  }, [origin]);

  const uavSvg = toSvg({ lat: telemetry.lat, lon: telemetry.lon });
  const dispatchedPlans = actionPlan.filter((a) => a.dispatched);

  return (
    <section
      aria-label="Georeferenced Post-Mission GIS Map"
      className="flex flex-col bg-[#0B0F17] border border-slate-800 rounded-md overflow-hidden h-full min-h-[540px] relative"
    >
      {/* Header */}
      <div className="px-3.5 py-2.5 border-b border-slate-800 flex items-center justify-between gap-2 bg-[#0E1420] shrink-0">
        <div className="min-w-0">
          <h2 className="text-xs font-semibold uppercase tracking-wider text-slate-200 truncate">
            Georeferenced Post-Mission GIS Map
          </h2>
          <p className="text-[11px] font-mono text-slate-400 truncate">
            WGS84 / EPSG:4326 · RISAT-1A SAR + Road/Facility Fusion
          </p>
        </div>

        {/* Zoom Controls */}
        <div className="flex items-center gap-1 shrink-0">
          <button
            type="button"
            onClick={() => setZoom((z) => Math.max(0.85, Number((z - 0.2).toFixed(2))))}
            aria-label="Zoom out GIS map"
            className="p-1.5 rounded bg-[#111827] hover:bg-slate-800 border border-slate-700 text-slate-300 cursor-pointer"
          >
            <Minus className="w-3.5 h-3.5" />
          </button>
          <span className="px-2 text-[11px] font-mono text-slate-300 tabular-nums">
            {Math.round(zoom * 100)}%
          </span>
          <button
            type="button"
            onClick={() => setZoom((z) => Math.min(2.4, Number((z + 0.2).toFixed(2))))}
            aria-label="Zoom in GIS map"
            className="p-1.5 rounded bg-[#111827] hover:bg-slate-800 border border-slate-700 text-slate-300 cursor-pointer"
          >
            <Plus className="w-3.5 h-3.5" />
          </button>
          <button
            type="button"
            onClick={resetView}
            aria-label="Reset GIS map view"
            className="p-1.5 rounded bg-[#111827] hover:bg-slate-800 border border-slate-700 text-slate-300 cursor-pointer ml-1"
            title="Reset map zoom and pan"
          >
            <RotateCcw className="w-3.5 h-3.5" />
          </button>
        </div>
      </div>

      {/* Tactical Legend Bar */}
      <div className="px-3.5 py-1.5 border-b border-slate-800/80 bg-[#090D14] flex flex-wrap items-center gap-x-4 gap-y-1 text-[11px] font-mono text-slate-300 shrink-0">
        <span className="inline-flex items-center gap-1.5">
          <span className="w-3 h-0.5 bg-emerald-400 inline-block" />
          Clear Route
        </span>
        <span className="inline-flex items-center gap-1.5">
          <span className="w-3 h-0.5 border-t-2 border-dashed border-rose-500 inline-block" />
          Submerged / Blocked
        </span>
        <span className="inline-flex items-center gap-1.5">
          <span className="w-2.5 h-2.5 rounded-xs bg-sky-500/35 border border-sky-400 inline-block" />
          SAR Flood Zone
        </span>
        <span className="inline-flex items-center gap-1.5">
          <span className="w-3 h-0.5 border-t-2 border-dashed border-cyan-300 inline-block" />
          Rescue Dispatch ({dispatchedPlans.length})
        </span>
      </div>

      {/* Interactive SVG GIS Viewport */}
      <div className="relative flex-1 bg-[#070B12] overflow-hidden select-none">
        <svg
          ref={svgRef}
          viewBox={`0 0 ${SVG_W} ${SVG_H}`}
          preserveAspectRatio="xMidYMid meet"
          onMouseMove={handleMouseMove}
          onMouseDown={handleMouseDown}
          onMouseUp={handleMouseUp}
          onMouseLeave={() => {
            handleMouseUp();
            setHoverCoord(null);
          }}
          className={`w-full h-full ${
            isPanning ? 'cursor-grabbing' : 'cursor-crosshair'
          }`}
        >
          <defs>
            <pattern
              id="gisFloodHatch"
              width="12"
              height="12"
              patternTransform="rotate(45 0 0)"
              patternUnits="userSpaceOnUse"
            >
              <line
                x1="0"
                y1="0"
                x2="0"
                y2="12"
                stroke="rgba(56, 189, 248, 0.24)"
                strokeWidth="1.5"
              />
            </pattern>
            <marker
              id="routeArrow"
              viewBox="0 0 10 10"
              refX="7"
              refY="5"
              markerWidth="5"
              markerHeight="5"
              orient="auto-start-reverse"
            >
              <path d="M 0 1.5 L 8 5 L 0 8.5 z" fill="#22D3EE" />
            </marker>
          </defs>

          <g
            transform={`translate(${SVG_W / 2 + pan.x}, ${
              SVG_H / 2 + pan.y
            }) scale(${zoom}) translate(${-SVG_W / 2}, ${-SVG_H / 2})`}
          >
            {/* Coordinate Graticule */}
            {gridLines.verticals.map((v) => (
              <g key={v.label}>
                <line
                  x1={v.x}
                  y1={0}
                  x2={v.x}
                  y2={SVG_H}
                  stroke="#131C2E"
                  strokeWidth={1}
                />
                <text
                  x={v.x + 3}
                  y={14}
                  fill="#475569"
                  fontSize="9"
                  fontFamily="JetBrains Mono, monospace"
                >
                  {v.label}
                </text>
              </g>
            ))}
            {gridLines.horizontals.map((h) => (
              <g key={h.label}>
                <line
                  x1={0}
                  y1={h.y}
                  x2={SVG_W}
                  y2={h.y}
                  stroke="#131C2E"
                  strokeWidth={1}
                />
                <text
                  x={6}
                  y={h.y - 4}
                  fill="#475569"
                  fontSize="9"
                  fontFamily="JetBrains Mono, monospace"
                >
                  {h.label}
                </text>
              </g>
            ))}

            {/* Flood Inundation Zones */}
            {floodZones.map((zone) => {
              const pts = zone.polygon
                .map((p) => {
                  const s = toSvg(p);
                  return `${s.x.toFixed(1)},${s.y.toFixed(1)}`;
                })
                .join(' ');
              const center = zone.polygon.reduce(
                (acc, p) => ({
                  lat: acc.lat + p.lat / zone.polygon.length,
                  lon: acc.lon + p.lon / zone.polygon.length,
                }),
                { lat: 0, lon: 0 }
              );
              const cSvg = toSvg(center);

              return (
                <g key={zone.id}>
                  <polygon
                    points={pts}
                    fill={
                      zone.severity === 'severe'
                        ? 'rgba(14, 165, 233, 0.22)'
                        : 'rgba(56, 189, 248, 0.14)'
                    }
                    stroke="#0EA5E9"
                    strokeWidth={1.5}
                    strokeOpacity={0.75}
                  />
                  <polygon points={pts} fill="url(#gisFloodHatch)" />
                  <g transform={`translate(${cSvg.x}, ${cSvg.y})`}>
                    <rect
                      x={-48}
                      y={-11}
                      width={96}
                      height={18}
                      rx={3}
                      fill="#071826"
                      fillOpacity={0.88}
                      stroke="#0284C7"
                      strokeWidth={0.8}
                    />
                    <text
                      textAnchor="middle"
                      y={2}
                      fill="#7DD3FC"
                      fontSize="9"
                      fontFamily="JetBrains Mono, monospace"
                    >
                      SAR DEPTH: {zone.depthM.toFixed(2)}m
                    </text>
                  </g>
                </g>
              );
            })}

            {/* UAV Camera Footprint Polygon */}
            <polygon
              points={fovFootprintPoints}
              fill="rgba(34, 211, 238, 0.04)"
              stroke="#22D3EE"
              strokeWidth={1.2}
              strokeDasharray="6 4"
              strokeOpacity={0.65}
            />

            {/* Road Network Segments */}
            {roads.map((road) => {
              const d = road.points
                .map((p, idx) => {
                  const s = toSvg(p);
                  return `${idx === 0 ? 'M' : 'L'} ${s.x.toFixed(1)} ${s.y.toFixed(1)}`;
                })
                .join(' ');
              const mid = toSvg(road.points[Math.floor(road.points.length / 2)]);
              const isClear = road.status === 'Clear Route';

              return (
                <g key={road.id}>
                  <path
                    d={d}
                    fill="none"
                    stroke={isClear ? '#064E3B' : '#4C0519'}
                    strokeWidth={8}
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    opacity={0.7}
                  />
                  <path
                    d={d}
                    fill="none"
                    stroke={isClear ? '#10B981' : '#EF4444'}
                    strokeWidth={3}
                    strokeDasharray={isClear ? undefined : '7 5'}
                    strokeLinecap="round"
                    strokeLinejoin="round"
                  />
                  {/* Road Label */}
                  <g transform={`translate(${mid.x}, ${mid.y - 10})`}>
                    <rect
                      x={-68}
                      y={-9}
                      width={136}
                      height={15}
                      rx={2}
                      fill="#0B0F17"
                      fillOpacity={0.9}
                      stroke={isClear ? '#059669' : '#DC2626'}
                      strokeWidth={0.7}
                    />
                    <text
                      textAnchor="middle"
                      y={1.5}
                      fill={isClear ? '#6EE7B7' : '#FCA5A5'}
                      fontSize="8.5"
                      fontFamily="JetBrains Mono, monospace"
                    >
                      {isClear ? 'CLEAR' : 'BLOCKED'}: {road.name.split(' (')[0]}
                    </text>
                  </g>
                </g>
              );
            })}

            {/* Dispatched Animated Rescue Route Lines */}
            {dispatchedPlans.map((plan) => {
              const pathD = plan.routeWaypoints
                .map((p, idx) => {
                  const s = toSvg(p);
                  return `${idx === 0 ? 'M' : 'L'} ${s.x.toFixed(1)} ${s.y.toFixed(1)}`;
                })
                .join(' ');
              const midPt = toSvg(
                plan.routeWaypoints[Math.floor(plan.routeWaypoints.length / 2)]
              );
              return (
                <g key={`route-${plan.id}`}>
                  <path
                    d={pathD}
                    fill="none"
                    stroke="#06B6D4"
                    strokeWidth={7}
                    strokeOpacity={0.22}
                    strokeLinecap="round"
                    strokeLinejoin="round"
                  />
                  <path
                    d={pathD}
                    fill="none"
                    stroke="#22D3EE"
                    strokeWidth={3}
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    className="animate-route-flow"
                    markerEnd="url(#routeArrow)"
                  />
                  <g transform={`translate(${midPt.x}, ${midPt.y + 14})`}>
                    <rect
                      x={-54}
                      y={-9}
                      width={108}
                      height={16}
                      rx={3}
                      fill="#083344"
                      stroke="#22D3EE"
                      strokeWidth={1}
                    />
                    <text
                      textAnchor="middle"
                      y={2}
                      fill="#CFFAFE"
                      fontSize="9"
                      fontWeight={600}
                      fontFamily="JetBrains Mono, monospace"
                    >
                      {plan.priority} · {plan.unitId}
                    </text>
                  </g>
                </g>
              );
            })}

            {/* Critical Facilities */}
            {facilities.map((fac) => {
              const pos = toSvg({ lat: fac.lat, lon: fac.lon });
              const color =
                fac.type === 'hospital'
                  ? '#10B981'
                  : fac.type === 'shelter'
                    ? '#38BDF8'
                    : '#F59E0B';

              return (
                <g
                  key={fac.id}
                  transform={`translate(${pos.x}, ${pos.y})`}
                >
                  <rect
                    x={-13}
                    y={-13}
                    width={26}
                    height={26}
                    rx={5}
                    fill="#0B1120"
                    stroke={color}
                    strokeWidth={1.8}
                  />
                  {fac.type === 'hospital' && (
                    <g transform="translate(-7, -7)">
                      <Hospital width={14} height={14} className="text-emerald-400" />
                    </g>
                  )}
                  {fac.type === 'shelter' && (
                    <g transform="translate(-7, -7)">
                      <School width={14} height={14} className="text-sky-400" />
                    </g>
                  )}
                  {fac.type === 'ndrf' && (
                    <g transform="translate(-7, -7)">
                      <Anchor width={14} height={14} className="text-amber-400" />
                    </g>
                  )}
                  <g transform="translate(0, 22)">
                    <rect
                      x={-76}
                      y={-8}
                      width={152}
                      height={15}
                      rx={2}
                      fill="#0B0F17"
                      fillOpacity={0.92}
                      stroke="#1E293B"
                      strokeWidth={0.8}
                    />
                    <text
                      textAnchor="middle"
                      y={2.5}
                      fill="#E2E8F0"
                      fontSize="8.5"
                      fontWeight={600}
                      fontFamily="IBM Plex Sans, sans-serif"
                    >
                      {fac.name}
                    </text>
                  </g>
                </g>
              );
            })}

            {/* UAV GNSS Anchor Marker */}
            <g transform={`translate(${uavSvg.x}, ${uavSvg.y})`}>
              <circle
                r={12}
                fill="none"
                stroke="#22D3EE"
                strokeWidth={1}
                strokeDasharray="3 2"
                opacity={0.75}
              />
              <circle r={3.5} fill="#22D3EE" />
              <text
                x={14}
                y={3}
                fill="#67E8F9"
                fontSize="9"
                fontFamily="JetBrains Mono, monospace"
              >
                UAV 120m
              </text>
            </g>

            {/* Georeferenced Detection Pins */}
            {detections.map((det) => {
              const pos = toSvg({ lat: det.georef.lat, lon: det.georef.lon });
              const isSelected = det.id === selectedDetectionId;
              const pinColor =
                det.class === 'Person'
                  ? '#F43F5E'
                  : det.class === 'Vehicle'
                    ? '#F59E0B'
                    : '#06B6D4';

              return (
                <g
                  key={det.id}
                  data-pin="true"
                  transform={`translate(${pos.x}, ${pos.y})`}
                  onClick={() => onSelectDetection(det.id)}
                  className="cursor-pointer"
                >
                  {isSelected && (
                    <circle
                      r={19}
                      fill="none"
                      stroke="#FFFFFF"
                      strokeWidth={2}
                      strokeDasharray="4 3"
                    />
                  )}
                  <circle
                    r={13}
                    fill={pinColor}
                    fillOpacity={0.22}
                    stroke={pinColor}
                    strokeWidth={isSelected ? 2.5 : 1.8}
                  />
                  <g transform="translate(-7, -7)">
                    {det.class === 'Person' && (
                      <User width={14} height={14} className="text-rose-300" />
                    )}
                    {det.class === 'Vehicle' && (
                      <Car width={14} height={14} className="text-amber-300" />
                    )}
                    {det.class === 'Building' && (
                      <Building2 width={14} height={14} className="text-cyan-300" />
                    )}
                  </g>
                  <text
                    y={-17}
                    textAnchor="middle"
                    fill="#F8FAFC"
                    fontSize="9"
                    fontWeight={700}
                    fontFamily="JetBrains Mono, monospace"
                  >
                    {det.id}
                  </text>
                </g>
              );
            })}
          </g>
        </svg>

        {/* Map Overlay HUD: North Arrow & 50m Scale Bar */}
        <div className="absolute top-3 right-3 flex flex-col items-end gap-1.5 pointer-events-none">
          <div className="px-2 py-1 rounded bg-slate-950/90 border border-slate-800 text-[10px] font-mono text-slate-300 flex items-center gap-1.5">
            <span className="font-bold text-cyan-400">N ↑</span>
            <span>TRUE NORTH</span>
          </div>
          <div className="px-2 py-1 rounded bg-slate-950/90 border border-slate-800 text-[10px] font-mono text-slate-300 flex items-center gap-2">
            <span
              className="h-1.5 border-x border-b border-cyan-400 inline-block"
              style={{ width: `${Math.round(50 * zoom)}px` }}
            />
            <span>50m</span>
          </div>
        </div>

        {/* Live Cursor Coordinate Readout */}
        <div className="absolute top-3 left-3 px-2.5 py-1 rounded bg-slate-950/90 border border-slate-800 text-[11px] font-mono text-slate-300 tabular-nums pointer-events-none flex items-center gap-1.5">
          <Crosshair className="w-3 h-3 text-cyan-400" />
          <span>
            {hoverCoord
              ? `${hoverCoord.lat.toFixed(6)}° N, ${hoverCoord.lon.toFixed(6)}° E`
              : `${telemetry.lat.toFixed(6)}° N, ${telemetry.lon.toFixed(6)}° E`}
          </span>
        </div>

        {/* Georeferencing Math Inspector Card (opens on pin click) */}
        {selectedDetection ? (
          <div
            role="dialog"
            aria-label="Georeferencing Math Inspector"
            className="absolute bottom-3 left-3 right-3 bg-[#0B111D]/95 backdrop-blur-sm border border-cyan-500/50 rounded-md p-3 shadow-2xl z-30"
          >
            <div className="flex items-start justify-between gap-2 pb-2 border-b border-slate-800">
              <div className="flex items-center gap-2 min-w-0">
                <LocateFixed className="w-4 h-4 text-cyan-400 shrink-0" />
                <div className="min-w-0">
                  <h3 className="text-xs font-semibold text-slate-100 truncate">
                    Georeferencing Math Inspector — {selectedDetection.id} (
                    {selectedDetection.labelDetail})
                  </h3>
                  <p className="text-[11px] font-mono text-slate-400">
                    Pinhole Back-Projection + 3-Axis IMU Euler Ray Intersection
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => onSelectDetection(null)}
                aria-label="Close Math Inspector"
                className="p-1 rounded hover:bg-slate-800 text-slate-400 hover:text-slate-100 cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 pt-2.5 text-[11px] font-mono tabular-nums">
              <div className="bg-[#070B12] border border-slate-800 rounded p-2">
                <div className="text-[10px] text-slate-400 uppercase mb-0.5">
                  1. Pixel & Intrinsics
                </div>
                <div className="text-slate-100">
                  u: {selectedDetection.georef.u}px · v:{' '}
                  {selectedDetection.georef.v}px
                </div>
                <div className="text-slate-400 text-[10px]">
                  fx={intrinsics.fx}, fy={intrinsics.fy}
                </div>
              </div>

              <div className="bg-[#070B12] border border-slate-800 rounded p-2">
                <div className="text-[10px] text-slate-400 uppercase mb-0.5">
                  2. IMU & Ray Scale
                </div>
                <div className="text-slate-100">
                  R {telemetry.rollDeg}° · P {telemetry.pitchDeg}° · Y{' '}
                  {telemetry.yawDeg}°
                </div>
                <div className="text-amber-300 text-[10px]">
                  Alt {telemetry.altMsl}m · s ={' '}
                  {selectedDetection.georef.scaleFactor}
                </div>
              </div>

              <div className="bg-[#070B12] border border-slate-800 rounded p-2">
                <div className="text-[10px] text-slate-400 uppercase mb-0.5">
                  3. NED Ground Offsets
                </div>
                <div className="text-cyan-300">
                  ΔN: {selectedDetection.georef.offsetNorthM >= 0 ? '+' : ''}
                  {selectedDetection.georef.offsetNorthM}m
                </div>
                <div className="text-cyan-300">
                  ΔE: {selectedDetection.georef.offsetEastM >= 0 ? '+' : ''}
                  {selectedDetection.georef.offsetEastM}m
                </div>
              </div>

              <div className="bg-[#070B12] border border-emerald-800/60 rounded p-2">
                <div className="text-[10px] text-slate-400 uppercase mb-0.5">
                  4. WGS84 & Error
                </div>
                <div className="text-slate-100">
                  {selectedDetection.georef.lat.toFixed(6)},{' '}
                  {selectedDetection.georef.lon.toFixed(6)}
                </div>
                <div className="text-emerald-400 font-semibold">
                  ±{selectedDetection.georef.positionalErrorM}m (PASS ≤ 10m)
                </div>
              </div>
            </div>
          </div>
        ) : (
          <div className="absolute bottom-3 left-3 px-2.5 py-1.5 rounded bg-slate-950/90 border border-slate-800 text-[11px] font-mono text-slate-400 pointer-events-none">
            Click any detection pin on map or sensor feed to open Georeferencing Math Inspector
          </div>
        )}
      </div>
    </section>
  );
};

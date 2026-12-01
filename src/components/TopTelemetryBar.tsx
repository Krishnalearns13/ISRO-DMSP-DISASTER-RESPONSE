import {
  CheckCircle2,
  Cpu,
  Download,
  FileSpreadsheet,
  Satellite,
} from 'lucide-react';
import React from 'react';

interface TopTelemetryBarProps {
  meanErrorM: number;
  detectionCount: number;
  onExportGeoJson: () => void;
  onExportCsv: () => void;
}

export const TopTelemetryBar: React.FC<TopTelemetryBarProps> = ({
  meanErrorM,
  detectionCount,
  onExportGeoJson,
  onExportCsv,
}) => {
  const isPass = meanErrorM <= 10;

  return (
    <header className="w-full bg-[#0B0F17] border-b border-slate-800 px-4 py-2.5 flex flex-wrap items-center justify-between gap-3 shrink-0">
      {/* Mission Title Zone */}
      <div className="flex items-center gap-3 min-w-0">
        <div className="w-8 h-8 rounded bg-cyan-500/10 border border-cyan-500/30 flex items-center justify-center shrink-0 text-cyan-400">
          <Satellite className="w-4 h-4" />
        </div>
        <div className="min-w-0">
          <h1 className="text-sm sm:text-base font-bold tracking-tight text-slate-100 truncate">
            ISRO-DMSP // AGENTIC DISASTER RESPONSE COMMAND
          </h1>
          <div className="flex items-center gap-2 text-[11px] font-mono text-slate-400 tabular-nums">
            <span>SECTOR: CHENNAI-ADYAR BASIN</span>
            <span aria-hidden="true">·</span>
            <span>TARGETS TRACKED: {detectionCount}</span>
          </div>
        </div>
      </div>

      {/* Telemetry Badges & Client-Side Exports */}
      <div className="flex flex-wrap items-center gap-2.5">
        <div
          className="flex items-center gap-2 px-3 py-1.5 rounded bg-[#111827] border border-slate-800 text-xs font-mono text-slate-200 tabular-nums whitespace-nowrap"
          title="Onboard Jetson Orin Nano TensorRT INT8 inference telemetry"
        >
          <Cpu className="w-3.5 h-3.5 text-cyan-400 shrink-0" />
          <span>Edge Device: Jetson Orin Nano | INT8 | 42 FPS (23.8 ms)</span>
        </div>

        <div
          className={`flex items-center gap-2 px-3 py-1.5 rounded border text-xs font-mono tabular-nums whitespace-nowrap ${
            isPass
              ? 'bg-emerald-950/40 border-emerald-700/50 text-emerald-300'
              : 'bg-amber-950/40 border-amber-700/50 text-amber-300'
          }`}
          title="Direct georeferencing horizontal positional accuracy"
        >
          <CheckCircle2 className="w-3.5 h-3.5 text-emerald-400 shrink-0" />
          <span>
            Mean Positional Error: ±{meanErrorM.toFixed(1)}m (
            {isPass ? 'PASS' : 'WARN'} ≤ 10m Target)
          </span>
        </div>

        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={onExportGeoJson}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded bg-cyan-600 hover:bg-cyan-500 active:bg-cyan-700 text-slate-950 font-semibold text-xs transition-colors whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-cyan-400"
          >
            <Download className="w-3.5 h-3.5" />
            <span>Export GeoJSON</span>
          </button>

          <button
            type="button"
            onClick={onExportCsv}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded bg-[#162032] hover:bg-slate-800 border border-slate-700 text-slate-100 font-medium text-xs transition-colors whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-cyan-400"
          >
            <FileSpreadsheet className="w-3.5 h-3.5 text-cyan-400" />
            <span>Export CSV</span>
          </button>
        </div>
      </div>
    </header>
  );
};

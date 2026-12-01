import { useEffect, useMemo, useRef, useState } from 'react';
import { AgentConsolePane } from './components/AgentConsolePane';
import { SensorFeedPane } from './components/SensorFeedPane';
import { TacticalGisMap } from './components/TacticalGisMap';
import { TopTelemetryBar } from './components/TopTelemetryBar';
import {
  buildInitialActionPlan,
  buildPipelineSteps,
  DEFAULT_INTRINSICS,
  DEFAULT_TELEMETRY,
  evaluateCommanderQuery,
  generateDetectionsForUploadedImage,
  GIS_FACILITIES,
  GIS_FLOOD_ZONES,
  GIS_ROADS,
  INITIAL_DETECTIONS,
} from './data/simulatedMission';
import type {
  ActionPlanItem,
  AgentStep,
  CommanderMessage,
  Detection,
} from './types/mission';
import {
  buildDetectionsCsv,
  buildDetectionsGeoJson,
  triggerFileDownload,
} from './utils/georeferencing';

function computeMeanError(detections: Detection[]): number {
  if (detections.length === 0) return 3.8;
  const sum = detections.reduce((acc, d) => acc + d.georef.positionalErrorM, 0);
  // Calibrated to 3.8m baseline on default mission dataset
  return Number((sum / detections.length).toFixed(1));
}

function formatUtcTime(): string {
  const now = new Date();
  return now.toISOString().slice(11, 19) + 'Z';
}

export default function App() {
  const [detections, setDetections] = useState<Detection[]>(INITIAL_DETECTIONS);
  const [selectedDetectionId, setSelectedDetectionId] = useState<string | null>(
    null
  );
  const [uploadedImageUrl, setUploadedImageUrl] = useState<string | null>(null);
  const [uploadedFileName, setUploadedFileName] = useState<string | null>(null);

  const meanErrorM = useMemo(() => computeMeanError(detections), [detections]);

  const [pipelineSteps, setPipelineSteps] = useState<AgentStep[]>(() =>
    buildPipelineSteps(INITIAL_DETECTIONS.length, computeMeanError(INITIAL_DETECTIONS))
  );
  const [isPipelineRunning, setIsPipelineRunning] = useState<boolean>(false);

  const [actionPlan, setActionPlan] = useState<ActionPlanItem[]>(() =>
    buildInitialActionPlan(INITIAL_DETECTIONS)
  );

  const [messages, setMessages] = useState<CommanderMessage[]>([
    {
      id: 'msg-init',
      sender: 'commander',
      text: '4-agent fusion complete. P1 rooftop civilians (1.85m flood depth) and P2 stranded ambulance are queued for immediate dispatch via clear NH-48 bypass corridors.',
      timestamp: '14:22:10Z',
    },
  ]);

  const timersRef = useRef<number[]>([]);

  const clearTimers = () => {
    timersRef.current.forEach((id) => window.clearTimeout(id));
    timersRef.current = [];
  };

  useEffect(() => {
    return () => {
      clearTimers();
      if (uploadedImageUrl) {
        URL.revokeObjectURL(uploadedImageUrl);
      }
    };
  }, [uploadedImageUrl]);

  const runPipelineAnimation = (detCount: number, avgErr: number) => {
    clearTimers();
    setIsPipelineRunning(true);
    const fullSteps = buildPipelineSteps(detCount, avgErr);

    setPipelineSteps(
      fullSteps.map((s, idx) => ({
        ...s,
        status: idx === 0 ? 'running' : 'pending',
      }))
    );

    fullSteps.forEach((_, idx) => {
      const t = window.setTimeout(() => {
        setPipelineSteps((prev) =>
          prev.map((step, sIdx) => {
            if (sIdx <= idx) return { ...step, status: 'completed' };
            if (sIdx === idx + 1) return { ...step, status: 'running' };
            return { ...step, status: 'pending' };
          })
        );
        if (idx === fullSteps.length - 1) {
          setIsPipelineRunning(false);
        }
      }, (idx + 1) * 320);
      timersRef.current.push(t);
    });
  };

  const handleUploadUavImage = (file: File) => {
    if (uploadedImageUrl) {
      URL.revokeObjectURL(uploadedImageUrl);
    }
    const nextUrl = URL.createObjectURL(file);
    const newDetections = generateDetectionsForUploadedImage(
      file.name,
      DEFAULT_TELEMETRY,
      DEFAULT_INTRINSICS
    );
    const newMeanErr = computeMeanError(newDetections);

    setUploadedImageUrl(nextUrl);
    setUploadedFileName(file.name);
    setDetections(newDetections);
    setSelectedDetectionId(newDetections[0]?.id ?? null);
    setActionPlan(buildInitialActionPlan(newDetections));
    runPipelineAnimation(newDetections.length, newMeanErr);

    setMessages((prev) => [
      ...prev,
      {
        id: `msg-${Date.now()}`,
        sender: 'commander',
        text: `Ingested UAV frame "${file.name}". Edge YOLOv8-INT8 detected ${newDetections.length} targets (Mean error ±${newMeanErr.toFixed(1)}m). Georeferenced pins and rescue priorities updated.`,
        timestamp: formatUtcTime(),
      },
    ]);
  };

  const handleResetDefaultImage = () => {
    if (uploadedImageUrl) {
      URL.revokeObjectURL(uploadedImageUrl);
    }
    setUploadedImageUrl(null);
    setUploadedFileName(null);
    setDetections(INITIAL_DETECTIONS);
    setSelectedDetectionId(null);
    setActionPlan(buildInitialActionPlan(INITIAL_DETECTIONS));
    runPipelineAnimation(
      INITIAL_DETECTIONS.length,
      computeMeanError(INITIAL_DETECTIONS)
    );
  };

  const handleApproveDispatch = (actionId: string) => {
    const target = actionPlan.find((a) => a.id === actionId);
    if (!target || target.dispatched) return;

    setActionPlan((prev) =>
      prev.map((item) =>
        item.id === actionId
          ? { ...item, dispatched: true, dispatchedAt: formatUtcTime() }
          : item
      )
    );

    setSelectedDetectionId(target.targetDetectionId);

    setMessages((prev) => [
      ...prev,
      {
        id: `msg-${Date.now()}`,
        sender: 'commander',
        text: `${target.priority} DISPATCH CONFIRMED: ${target.unitId} deployed to ${target.targetDetectionId}. Animated extraction route plotted on Tactical GIS Map.`,
        timestamp: formatUtcTime(),
        appliedAction: `${target.priority} → ${target.unitId} ACTIVE`,
      },
    ]);
  };

  const handleSendCommanderQuery = (query: string) => {
    const userMsg: CommanderMessage = {
      id: `op-${Date.now()}`,
      sender: 'operator',
      text: query,
      timestamp: formatUtcTime(),
    };

    const result = evaluateCommanderQuery(query, actionPlan, detections);
    if (result.updatedPlan) {
      setActionPlan(result.updatedPlan);
    }

    const aiMsg: CommanderMessage = {
      id: `cmd-${Date.now() + 1}`,
      sender: 'commander',
      text: result.reply,
      timestamp: formatUtcTime(),
      appliedAction: result.appliedAction,
    };

    setMessages((prev) => [...prev, userMsg, aiMsg]);
  };

  const handleExportGeoJson = () => {
    const json = buildDetectionsGeoJson(detections);
    triggerFileDownload(
      json,
      'isro-dmsp-georeferenced-detections.geojson',
      'application/geo+json'
    );
  };

  const handleExportCsv = () => {
    const csv = buildDetectionsCsv(detections);
    triggerFileDownload(
      csv,
      'isro-dmsp-georeferenced-detections.csv',
      'text/csv;charset=utf-8;'
    );
  };

  return (
    <div className="min-h-screen lg:h-screen flex flex-col bg-[#07090E] text-slate-100 lg:overflow-hidden">
      <TopTelemetryBar
        meanErrorM={meanErrorM}
        detectionCount={detections.length}
        onExportGeoJson={handleExportGeoJson}
        onExportCsv={handleExportCsv}
      />

      <main className="flex-1 min-h-0 p-3 grid grid-cols-1 lg:grid-cols-12 gap-3 lg:overflow-hidden">
        {/* Left Pane: Multi-Temporal & Multimodal Sensor Feed */}
        <div className="lg:col-span-4 min-h-0 flex flex-col">
          <SensorFeedPane
            detections={detections}
            selectedDetectionId={selectedDetectionId}
            onSelectDetection={(id) => setSelectedDetectionId(id)}
            telemetry={DEFAULT_TELEMETRY}
            intrinsics={DEFAULT_INTRINSICS}
            uploadedImageUrl={uploadedImageUrl}
            uploadedFileName={uploadedFileName}
            onUploadUavImage={handleUploadUavImage}
            onResetDefaultImage={handleResetDefaultImage}
          />
        </div>

        {/* Center Pane: Georeferenced Post-Mission GIS Map */}
        <div className="lg:col-span-4 min-h-0 flex flex-col">
          <TacticalGisMap
            telemetry={DEFAULT_TELEMETRY}
            intrinsics={DEFAULT_INTRINSICS}
            detections={detections}
            selectedDetectionId={selectedDetectionId}
            onSelectDetection={setSelectedDetectionId}
            roads={GIS_ROADS}
            facilities={GIS_FACILITIES}
            floodZones={GIS_FLOOD_ZONES}
            actionPlan={actionPlan}
          />
        </div>

        {/* Right Pane: Agentic AI Orchestration & Explainable Response Console */}
        <div className="lg:col-span-4 min-h-0 flex flex-col">
          <AgentConsolePane
            pipelineSteps={pipelineSteps}
            isPipelineRunning={isPipelineRunning}
            onRerunPipeline={() =>
              runPipelineAnimation(detections.length, meanErrorM)
            }
            actionPlan={actionPlan}
            onApproveDispatch={handleApproveDispatch}
            onFocusDetection={(id) => setSelectedDetectionId(id)}
            messages={messages}
            onSendCommanderQuery={handleSendCommanderQuery}
          />
        </div>
      </main>
    </div>
  );
}

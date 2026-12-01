export type DetectionClass = 'Person' | 'Vehicle' | 'Building';

export interface UAVTelemetry {
  lat: number;
  lon: number;
  altMsl: number;
  rollDeg: number;
  pitchDeg: number;
  yawDeg: number;
  sensorId: string;
  captureTimestamp: string;
}

export interface CameraIntrinsics {
  fx: number;
  fy: number;
  cx: number;
  cy: number;
  widthPx: number;
  heightPx: number;
}

export interface GeoreferenceMathTrace {
  u: number;
  v: number;
  rayCam: [number, number, number];
  rayNed: [number, number, number];
  scaleFactor: number;
  offsetNorthM: number;
  offsetEastM: number;
  lat: number;
  lon: number;
  positionalErrorM: number;
}

export interface RawDetectionInput {
  id: string;
  class: DetectionClass;
  labelDetail: string;
  confidence: number;
  bboxPx: [number, number, number, number]; // [xmin, ymin, xmax, ymax] in 1920x1080 space
  timestamp: string;
  waterDepthM: number;
  priorityTag?: 'CRITICAL' | 'HIGH' | 'MONITOR';
}

export interface Detection extends RawDetectionInput {
  georef: GeoreferenceMathTrace;
}

export interface LatLon {
  lat: number;
  lon: number;
}

export interface RoadSegment {
  id: string;
  name: string;
  status: 'Clear Route' | 'Submerged / Blocked';
  waterDepthM: number;
  points: LatLon[];
}

export interface Facility {
  id: string;
  name: string;
  type: 'hospital' | 'shelter' | 'ndrf';
  lat: number;
  lon: number;
  capacityLabel: string;
  status: string;
}

export interface FloodZone {
  id: string;
  label: string;
  depthM: number;
  severity: 'severe' | 'moderate';
  polygon: LatLon[];
}

export type AgentStepStatus = 'pending' | 'running' | 'completed';

export interface AgentStep {
  id: string;
  order: number;
  name: string;
  subtitle: string;
  status: AgentStepStatus;
  durationMs: number;
  logs: string[];
}

export type PriorityRank = 'P1' | 'P2' | 'P3';

export interface ActionPlanItem {
  id: string;
  priority: PriorityRank;
  targetDetectionId: string;
  targetSummary: string;
  spatialReasoning: string;
  waterDepthM: number;
  roadStatus: string;
  nearestFacility: string;
  nearestDistanceM: number;
  recommendedUnit: string;
  unitId: string;
  routeWaypoints: LatLon[];
  dispatched: boolean;
  dispatchedAt?: string;
}

export interface CommanderMessage {
  id: string;
  sender: 'operator' | 'commander';
  text: string;
  timestamp: string;
  appliedAction?: string;
}

import type {
  ActionPlanItem,
  AgentStep,
  CameraIntrinsics,
  Detection,
  Facility,
  FloodZone,
  RawDetectionInput,
  RoadSegment,
  UAVTelemetry,
} from '../types/mission';
import {
  georeferenceDetections,
  offsetMetersToLatLon,
} from '../utils/georeferencing';

export const DEFAULT_TELEMETRY: UAVTelemetry = {
  lat: 13.0245,
  lon: 80.1762,
  altMsl: 120,
  rollDeg: -1.4,
  pitchDeg: -12.8,
  yawDeg: 48,
  sensorId: 'UAV-HEX-04 // EOS-04 SAR Fusion',
  captureTimestamp: '2026-11-30T14:22:08Z',
};

export const DEFAULT_INTRINSICS: CameraIntrinsics = {
  fx: 1420,
  fy: 1420,
  cx: 960,
  cy: 540,
  widthPx: 1920,
  heightPx: 1080,
};

/**
 * Detections aligned with visible features in post_disaster_uav_1796100851792.jpg (1920x1080 space).
 */
export const INITIAL_RAW_DETECTIONS: RawDetectionInput[] = [
  {
    id: 'DET-001',
    class: 'Vehicle',
    labelDetail: 'Stranded Emergency Ambulance',
    confidence: 0.96,
    bboxPx: [942, 680, 1030, 748],
    timestamp: '2026-11-30T14:22:08.112Z',
    waterDepthM: 1.45,
    priorityTag: 'CRITICAL',
  },
  {
    id: 'DET-002',
    class: 'Person',
    labelDetail: 'Stranded Civilians (3x on Terrace)',
    confidence: 0.93,
    bboxPx: [678, 782, 748, 845],
    timestamp: '2026-11-30T14:22:08.145Z',
    waterDepthM: 1.85,
    priorityTag: 'CRITICAL',
  },
  {
    id: 'DET-003',
    class: 'Person',
    labelDetail: 'Rooftop Evacuee Signaling (2x)',
    confidence: 0.91,
    bboxPx: [1324, 442, 1386, 502],
    timestamp: '2026-11-30T14:22:08.178Z',
    waterDepthM: 1.65,
    priorityTag: 'HIGH',
  },
  {
    id: 'DET-004',
    class: 'Building',
    labelDetail: 'School Block (Ground Floor Inundated)',
    confidence: 0.95,
    bboxPx: [586, 424, 886, 626],
    timestamp: '2026-11-30T14:22:08.204Z',
    waterDepthM: 1.3,
    priorityTag: 'HIGH',
  },
  {
    id: 'DET-005',
    class: 'Vehicle',
    labelDetail: 'Submerged Evacuation Van',
    confidence: 0.89,
    bboxPx: [1302, 676, 1374, 720],
    timestamp: '2026-11-30T14:22:08.238Z',
    waterDepthM: 1.2,
    priorityTag: 'MONITOR',
  },
  {
    id: 'DET-006',
    class: 'Building',
    labelDetail: 'Residential Cluster (Safe Terrace)',
    confidence: 0.94,
    bboxPx: [604, 756, 846, 954],
    timestamp: '2026-11-30T14:22:08.261Z',
    waterDepthM: 1.75,
    priorityTag: 'MONITOR',
  },
  {
    id: 'DET-007',
    class: 'Vehicle',
    labelDetail: 'Immobilized Sedan (South Arterial)',
    confidence: 0.87,
    bboxPx: [1068, 936, 1108, 994],
    timestamp: '2026-11-30T14:22:08.295Z',
    waterDepthM: 1.15,
    priorityTag: 'MONITOR',
  },
];

export const INITIAL_DETECTIONS: Detection[] = georeferenceDetections(
  INITIAL_RAW_DETECTIONS,
  DEFAULT_TELEMETRY,
  DEFAULT_INTRINSICS
);

const ORIGIN = { lat: DEFAULT_TELEMETRY.lat, lon: DEFAULT_TELEMETRY.lon };
const pt = (northM: number, eastM: number) =>
  offsetMetersToLatLon(ORIGIN, northM, eastM);

export const GIS_FLOOD_ZONES: FloodZone[] = [
  {
    id: 'SAR-FZ-01',
    label: 'Adyar Basin Core Surge (EOS-04 SAR)',
    depthM: 1.85,
    severity: 'severe',
    polygon: [
      pt(-70, -65),
      pt(45, -75),
      pt(92, -10),
      pt(85, 78),
      pt(12, 96),
      pt(-58, 65),
      pt(-75, 5),
    ],
  },
  {
    id: 'SAR-FZ-02',
    label: 'Canal Bank Overflow Sector',
    depthM: 1.25,
    severity: 'moderate',
    polygon: [
      pt(30, -135),
      pt(125, -120),
      pt(145, -25),
      pt(90, 20),
      pt(40, -65),
    ],
  },
];

export const GIS_ROADS: RoadSegment[] = [
  {
    id: 'RD-01',
    name: 'NH-48 Elevated Bypass',
    status: 'Clear Route',
    waterDepthM: 0.0,
    points: [
      pt(-160, 125),
      pt(-65, 130),
      pt(35, 122),
      pt(120, 108),
      pt(175, 85),
    ],
  },
  {
    id: 'RD-02',
    name: 'Hospital Approach Corridor',
    status: 'Clear Route',
    waterDepthM: 0.08,
    points: [pt(120, 108), pt(148, 152), pt(168, 180)],
  },
  {
    id: 'RD-03',
    name: 'NDRF Staging Link Rd',
    status: 'Clear Route',
    waterDepthM: 0.12,
    points: [pt(-160, 125), pt(-145, 72), pt(-122, 35)],
  },
  {
    id: 'RD-04',
    name: 'Central Arterial Main (Submerged)',
    status: 'Submerged / Blocked',
    waterDepthM: 1.55,
    points: [pt(-110, -10), pt(-35, 2), pt(22, 18), pt(88, 34)],
  },
  {
    id: 'RD-05',
    name: 'School Cross Street (Blocked)',
    status: 'Submerged / Blocked',
    waterDepthM: 1.75,
    points: [pt(-15, -125), pt(5, -45), pt(22, 18), pt(34, 85)],
  },
  {
    id: 'RD-06',
    name: 'West Canal Perimeter Rd',
    status: 'Clear Route',
    waterDepthM: 0.18,
    points: [pt(-145, -145), pt(-60, -150), pt(35, -142), pt(135, -130)],
  },
];

export const GIS_FACILITIES: Facility[] = [
  {
    id: 'FAC-HOSP',
    name: 'District General Hospital',
    type: 'hospital',
    ...pt(166, 178),
    capacityLabel: 'Trauma ICU: 18 Beds Free',
    status: 'Operational · Dry Access via NH-48',
  },
  {
    id: 'FAC-SHELTER',
    name: 'Govt High School Relief Shelter',
    type: 'shelter',
    ...pt(126, -112),
    capacityLabel: 'Occupancy: 142 / 320',
    status: 'Active Relief Camp · Upper Floors Dry',
  },
  {
    id: 'FAC-NDRF',
    name: 'NDRF Boat Staging Point',
    type: 'ndrf',
    ...pt(-122, 35),
    capacityLabel: 'Boats: #1, #2, #3 Ready',
    status: 'Staging Nominal · Waterline Entry',
  },
];

export function buildPipelineSteps(
  detectionCount: number,
  meanErrorM: number
): AgentStep[] {
  return [
    {
      id: 'agent-perception',
      order: 1,
      name: 'Perception Agent',
      subtitle: 'YOLOv8-Edge INT8',
      status: 'completed',
      durationMs: 23.8,
      logs: [
        `Loaded TensorRT INT8 engine on Jetson Orin Nano (42 FPS, 23.8 ms/frame).`,
        `Detected ${detectionCount} objects across Person, Vehicle, and Building classes.`,
        `Flagged stranded emergency ambulance (conf 0.96) and rooftop civilians (conf 0.93).`,
      ],
    },
    {
      id: 'agent-georef',
      order: 2,
      name: 'Georeferencing Agent',
      subtitle: 'Pinhole + IMU Projection',
      status: 'completed',
      durationMs: 4.2,
      logs: [
        `Fused GNSS (13.0245°N, 80.1762°E, 120m) + IMU (R -1.4°, P -12.8°, Y 048°).`,
        `Projected ${detectionCount} pixel centroids via FRD-to-NED ray-plane intersection.`,
        `Validated horizontal accuracy: Mean ±${meanErrorM.toFixed(1)}m (PASS ≤ 10m target).`,
      ],
    },
    {
      id: 'agent-fusion',
      order: 3,
      name: 'Geospatial Fusion Agent',
      subtitle: 'RISAT SAR + Road/Facility GIS',
      status: 'completed',
      durationMs: 11.4,
      logs: [
        `Ingested EOS-04 / RISAT-1A C-band SAR backscatter flood mask (depth 1.2m–1.85m).`,
        `Marked Central Arterial Main & School Cross St as Submerged / Blocked.`,
        `Verified NH-48 Elevated Bypass clear to District General Hospital (318m corridor).`,
      ],
    },
    {
      id: 'agent-commander',
      order: 4,
      name: 'Response Commander Agent',
      subtitle: 'Action Prioritization',
      status: 'completed',
      durationMs: 8.6,
      logs: [
        `Ranked 3 immediate rescue missions using severity × depth × access-blockage score.`,
        `P1 assigned to stranded rooftop civilians (1.85m surge); Boat #2 routed via Staging Point.`,
        `P2 assigned to immobilized ambulance extraction toward District General Hospital.`,
      ],
    },
  ];
}

export function buildInitialActionPlan(detections: Detection[]): ActionPlanItem[] {
  const personDet =
    detections.find((d) => d.id === 'DET-002') ??
    detections.find((d) => d.class === 'Person') ??
    detections[0];
  const ambulanceDet =
    detections.find((d) => d.id === 'DET-001') ??
    detections.find((d) => d.class === 'Vehicle') ??
    detections[1] ??
    detections[0];
  const buildingDet =
    detections.find((d) => d.id === 'DET-003') ??
    detections.find((d) => d.class === 'Building') ??
    detections[2] ??
    detections[0];

  const ndrf = GIS_FACILITIES.find((f) => f.id === 'FAC-NDRF')!;
  const hosp = GIS_FACILITIES.find((f) => f.id === 'FAC-HOSP')!;
  const shelter = GIS_FACILITIES.find((f) => f.id === 'FAC-SHELTER')!;

  return [
    {
      id: 'ACT-P1',
      priority: 'P1',
      targetDetectionId: personDet.id,
      targetSummary:
        '3 Stranded Civilians on Residential Rooftop (Sector SW)',
      spatialReasoning:
        'RISAT-1A SAR confirms 1.85m standing floodwater around perimeter; School Cross Street is completely submerged. Direct waterborne extraction required before nightfall.',
      waterDepthM: 1.85,
      roadStatus: 'School Cross Street Submerged / Blocked',
      nearestFacility: 'Govt High School Relief Shelter',
      nearestDistanceM: 195,
      recommendedUnit:
        'Deploy Inflatable Rescue Boat #2 via NH-48 Bypass Entry',
      unitId: 'Boat #2',
      routeWaypoints: [
        { lat: ndrf.lat, lon: ndrf.lon },
        pt(-68, 42),
        pt(-28, 12),
        { lat: personDet.georef.lat, lon: personDet.georef.lon },
        { lat: shelter.lat, lon: shelter.lon },
      ],
      dispatched: false,
    },
    {
      id: 'ACT-P2',
      priority: 'P2',
      targetDetectionId: ambulanceDet.id,
      targetSummary:
        'Stranded Emergency Ambulance in Central Arterial Surge',
      spatialReasoning:
        'Vehicle immobilized in 1.45m water at main junction; Central Arterial Main is blocked for wheeled ambulances. Tow/transfer patients along clear NH-48 corridor to trauma center.',
      waterDepthM: 1.45,
      roadStatus: 'Central Arterial Main Blocked · NH-48 Clear',
      nearestFacility: 'District General Hospital',
      nearestDistanceM: 285,
      recommendedUnit:
        'Dispatch Amphibious Rescue Unit #1 + Medical Transfer Van via NH-48',
      unitId: 'Amphibious #1',
      routeWaypoints: [
        { lat: ndrf.lat, lon: ndrf.lon },
        pt(-65, 130),
        pt(-15, 78),
        { lat: ambulanceDet.georef.lat, lon: ambulanceDet.georef.lon },
        pt(35, 122),
        pt(120, 108),
        { lat: hosp.lat, lon: hosp.lon },
      ],
      dispatched: false,
    },
    {
      id: 'ACT-P3',
      priority: 'P3',
      targetDetectionId: buildingDet.id,
      targetSummary:
        'Rooftop Evacuees & Waterlogged Complex (East Canal Sector)',
      spatialReasoning:
        '1.65m inundation isolating eastern residential terrace; access blocked from central junction. Evacuation boat sweep can stage directly from NH-48 shoulder.',
      waterDepthM: 1.65,
      roadStatus: 'East Spur Blocked · NH-48 Shoulder Accessible',
      nearestFacility: 'District General Hospital',
      nearestDistanceM: 210,
      recommendedUnit:
        'Deploy Inflatable Rescue Boat #3 from NH-48 East Shoulder',
      unitId: 'Boat #3',
      routeWaypoints: [
        { lat: ndrf.lat, lon: ndrf.lon },
        pt(-65, 130),
        pt(35, 122),
        { lat: buildingDet.georef.lat, lon: buildingDet.georef.lon },
        { lat: hosp.lat, lon: hosp.lon },
      ],
      dispatched: false,
    },
  ];
}

export interface CommanderQueryResult {
  reply: string;
  updatedPlan?: ActionPlanItem[];
  appliedAction?: string;
}

/**
 * Deterministic, state-aware Response Commander query engine.
 * Supports resource loss re-prioritization (e.g., Boat #2 unavailable),
 * water depth checks, hospital/shelter route queries, and UAV re-tasking.
 */
export function evaluateCommanderQuery(
  query: string,
  currentPlan: ActionPlanItem[],
  detections: Detection[]
): CommanderQueryResult {
  const q = query.toLowerCase();

  // 1. Resource constraint simulation: Boat #2 unavailable
  if (
    (q.includes('boat #2') || q.includes('boat 2')) &&
    (q.includes('unavailable') ||
      q.includes('offline') ||
      q.includes('damaged') ||
      q.includes('down') ||
      q.includes('re-prioritize') ||
      q.includes('reprioritize'))
  ) {
    const updatedPlan = currentPlan.map((item) => {
      if (item.priority === 'P1') {
        return {
          ...item,
          recommendedUnit:
            'Re-assigned: Inflatable Rescue Boat #3 (Diverted via West Canal Perimeter)',
          unitId: 'Boat #3 (Diverted)',
          spatialReasoning:
            'Boat #2 marked UNAVAILABLE. Commander Agent re-tasked Boat #3 from P3 reserve to P1 rooftop rescue via West Canal clear corridor (ETA +4 min).',
        };
      }
      if (item.priority === 'P3') {
        return {
          ...item,
          recommendedUnit:
            'Held for NDRF Helicopter Winch / Secondary Amphibious Sweep',
          unitId: 'Heli-Winch Alpha',
          spatialReasoning:
            'Boat #3 diverted to P1 critical life-safety mission. P3 East Canal terrace stable on 2nd-floor elevation; queued for Heli-Winch Alpha or Boat #1 turn-around.',
        };
      }
      return item;
    });

    return {
      reply:
        'Re-prioritization complete: Boat #2 marked offline. Boat #3 has been re-assigned to P1 (3 Stranded Civilians, 1.85m surge) via West Canal Perimeter Rd, while P3 East Canal evacuees are queued for NDRF Heli-Winch Alpha.',
      updatedPlan,
      appliedAction: 'Re-assigned Boat #3 → P1 · Queued Heli-Winch → P3',
    };
  }

  // 2. Boat #3 or Amphibious unavailable
  if (
    (q.includes('boat #3') || q.includes('boat 3') || q.includes('amphibious')) &&
    (q.includes('unavailable') || q.includes('offline') || q.includes('re-prioritize'))
  ) {
    const updatedPlan = currentPlan.map((item) => {
      if (item.priority === 'P2' && q.includes('amphibious')) {
        return {
          ...item,
          recommendedUnit:
            'Re-assigned: Inflatable Rescue Boat #1 + NH-48 Tow Relay',
          unitId: 'Boat #1',
          spatialReasoning:
            'Amphibious #1 offline. Boat #1 tasked to extract ambulance crew and transfer patients onto NH-48 Elevated Bypass dry medical van.',
        };
      }
      return item;
    });
    return {
      reply:
        'Contingency routing calculated: Boat #1 from NDRF Staging Point maintains continuous shuttle coverage along the clear NH-48 Elevated Bypass shoulder without crossing submerged intersections.',
      updatedPlan,
      appliedAction: 'Activated Boat #1 Contingency Shuttle',
    };
  }

  // 3. Water depth or flood severity query
  if (q.includes('depth') || q.includes('water') || q.includes('sar') || q.includes('flood')) {
    const maxDet = [...detections].sort((a, b) => b.waterDepthM - a.waterDepthM)[0];
    return {
      reply: `EOS-04 / RISAT-1A SAR fusion measures peak inundation of ${maxDet.waterDepthM.toFixed(
        2
      )}m around ${maxDet.id} (${maxDet.labelDetail}). Central Arterial Main (1.55m) and School Cross Street (1.75m) remain impassable to wheeled vehicles; NH-48 Elevated Bypass is 100% dry.`,
    };
  }

  // 4. Hospital or route query
  if (q.includes('hospital') || q.includes('route') || q.includes('shelter') || q.includes('fastest')) {
    return {
      reply:
        'Fastest dry evacuation corridor is NH-48 Elevated Bypass → Hospital Approach Corridor (0.08m runoff, Clear Route) to District General Hospital (18 Trauma ICU beds free, 285m from junction). Govt High School Relief Shelter currently holds 142/320 evacuees.',
    };
  }

  // 5. Georeferencing accuracy query
  if (q.includes('accuracy') || q.includes('error') || q.includes('georef') || q.includes('math')) {
    const avgErr =
      detections.reduce((acc, d) => acc + d.georef.positionalErrorM, 0) /
      Math.max(1, detections.length);
    return {
      reply: `Pinhole + 3-axis IMU projection (Alt 120m, Roll -1.4°, Pitch -12.8°, Yaw 048°) yields a mean horizontal positional error of ±${avgErr.toFixed(
        1
      )}m across ${detections.length} detections, well within the ≤10m mission threshold.`,
    };
  }

  // Default contextual commander response
  const activeDispatches = currentPlan.filter((p) => p.dispatched).length;
  return {
    reply: `Commander status nominal: ${detections.length} georeferenced detections tracked (${activeDispatches}/${currentPlan.length} units dispatched). NH-48 Elevated Bypass & West Canal Perimeter remain clear. Ask to simulate unit unavailability (e.g., "Re-prioritize if Boat #2 is unavailable") or inspect facility routes.`,
  };
}

/**
 * Generates realistic simulated detections when the user uploads a custom UAV image.
 */
export function generateDetectionsForUploadedImage(
  fileName: string,
  telemetry: UAVTelemetry,
  intrinsics: CameraIntrinsics
): Detection[] {
  // Deterministic hash from filename so each uploaded image gets realistic varied boxes
  let hash = 0;
  for (let i = 0; i < fileName.length; i++) {
    hash = (hash * 31 + fileName.charCodeAt(i)) % 997;
  }
  const shiftX = (hash % 120) - 60;
  const shiftY = ((hash >> 2) % 90) - 45;
  const now = new Date().toISOString();

  const raw: RawDetectionInput[] = [
    {
      id: 'DET-U01',
      class: 'Person',
      labelDetail: 'Stranded Rooftop Group (Edge Det)',
      confidence: 0.94,
      bboxPx: [520 + shiftX, 390 + shiftY, 605 + shiftX, 465 + shiftY],
      timestamp: now,
      waterDepthM: 1.9,
      priorityTag: 'CRITICAL',
    },
    {
      id: 'DET-U02',
      class: 'Vehicle',
      labelDetail: 'Submerged Response Vehicle',
      confidence: 0.91,
      bboxPx: [990 + shiftX, 620 + shiftY, 1085 + shiftX, 695 + shiftY],
      timestamp: now,
      waterDepthM: 1.4,
      priorityTag: 'CRITICAL',
    },
    {
      id: 'DET-U03',
      class: 'Building',
      labelDetail: 'Inundated Ground Structure',
      confidence: 0.95,
      bboxPx: [1220 - shiftX, 310 + shiftY, 1460 - shiftX, 510 + shiftY],
      timestamp: now,
      waterDepthM: 1.55,
      priorityTag: 'HIGH',
    },
    {
      id: 'DET-U04',
      class: 'Person',
      labelDetail: 'Isolated Person on Elevated Deck',
      confidence: 0.88,
      bboxPx: [1310 - shiftX, 680 - shiftY, 1370 - shiftX, 745 - shiftY],
      timestamp: now,
      waterDepthM: 1.7,
      priorityTag: 'HIGH',
    },
    {
      id: 'DET-U05',
      class: 'Vehicle',
      labelDetail: 'Stalled Utility Truck',
      confidence: 0.86,
      bboxPx: [420 + shiftX, 740 - shiftY, 510 + shiftX, 805 - shiftY],
      timestamp: now,
      waterDepthM: 1.1,
      priorityTag: 'MONITOR',
    },
  ];

  return georeferenceDetections(raw, telemetry, intrinsics);
}

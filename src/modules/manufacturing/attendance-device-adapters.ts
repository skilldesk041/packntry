export type DeviceProtocolType =
  "usb_file_import" | "lan_tcp_ip" | "cloud_push_adms" | "vendor_api";

export type DeviceIntegrationStatus = "supported" | "connector_required" | "not_verified";

export interface BiometricCompatibilityEntry {
  id: string;
  manufacturer: string;
  modelSeries: string;
  connectionMethod: DeviceProtocolType;
  connectionLabel: string;
  sdkOrProtocol: string;
  supportedOperations: string[];
  integrationStatus: DeviceIntegrationStatus;
  statusLabel: string;
  knownLimitations: string;
}

/**
 * Honest biometric hardware compatibility matrix.
 * Packntry NEVER pretends an unverified LAN/cloud device is connected or supported.
 * Only USB/CSV File Import is live natively in the cloud ERP without a local Windows connector.
 */
export const BIOMETRIC_COMPATIBILITY_MATRIX: BiometricCompatibilityEntry[] = [
  {
    id: "csv-import",
    manufacturer: "Universal (All Brands)",
    modelSeries: "CSV / TXT Export Files",
    connectionMethod: "usb_file_import",
    connectionLabel: "File Import (USB / Export)",
    sdkOrProtocol: "UTF-8 CSV (employeeCode, workDate, checkIn, checkOut, status)",
    supportedOperations: [
      "Preview",
      "Validate",
      "Employee Code Mapping",
      "Duplicate Check",
      "Import",
    ],
    integrationStatus: "supported",
    statusLabel: "Supported Now",
    knownLimitations: "Manual file upload; no live real-time streaming.",
  },
  {
    id: "zkteco-lan",
    manufacturer: "ZKTeco",
    modelSeries: "K40 Pro / K50 / uFace / SpeedFace",
    connectionMethod: "lan_tcp_ip",
    connectionLabel: "LAN / TCP-IP (Port 4370)",
    sdkOrProtocol: "ZKTeco Standalone Protocol (via local Packntry Windows Connector)",
    supportedOperations: ["Pull Punch Logs", "Incremental Sync", "Device Heartbeat"],
    integrationStatus: "connector_required",
    statusLabel: "Connector Required",
    knownLimitations:
      "Requires local factory PC connector on private LAN. Not verified on physical hardware in this cloud deployment.",
  },
  {
    id: "zkteco-adms",
    manufacturer: "ZKTeco / eSSL",
    modelSeries: "ADMS / Cloud Push Series",
    connectionMethod: "cloud_push_adms",
    connectionLabel: "Cloud Push (ADMS HTTP)",
    sdkOrProtocol: "Push Protocol (iclock/cdata)",
    supportedOperations: ["Event Ingestion", "Replay Protection", "Heartbeat"],
    integrationStatus: "not_verified",
    statusLabel: "Not Verified Yet",
    knownLimitations:
      "Requires dedicated device registration secret and firmware ADMS endpoint configuration.",
  },
  {
    id: "hikvision-isapi",
    manufacturer: "Hikvision",
    modelSeries: "MinMoe / DS-K1T Series",
    connectionMethod: "vendor_api",
    connectionLabel: "Vendor API (ISAPI)",
    sdkOrProtocol: "Hikvision ISAPI REST / Digest Auth",
    supportedOperations: ["Pull Access Events", "Device Status"],
    integrationStatus: "connector_required",
    statusLabel: "Connector Required",
    knownLimitations: "Requires LAN reachability via local connector and valid ISAPI credentials.",
  },
  {
    id: "suprema-biostar",
    manufacturer: "Suprema",
    modelSeries: "BioStation / FaceStation",
    connectionMethod: "vendor_api",
    connectionLabel: "Vendor API (BioStar 2)",
    sdkOrProtocol: "BioStar 2 REST API",
    supportedOperations: ["Event Log Pull", "User ID Sync"],
    integrationStatus: "not_verified",
    statusLabel: "Not Verified Yet",
    knownLimitations: "Requires licensed BioStar 2 server instance.",
  },
  {
    id: "realtime-biometrics",
    manufacturer: "Realtime",
    modelSeries: "T502 / RS20 / Pro Series",
    connectionMethod: "usb_file_import",
    connectionLabel: "USB Export / Vendor Software CSV",
    sdkOrProtocol: "CSV export via vendor desktop utility",
    supportedOperations: ["Import via CSV Center"],
    integrationStatus: "supported",
    statusLabel: "Via File Import",
    knownLimitations:
      "Direct TCP/IP push is not implemented; export CSV from device utility and import.",
  },
];

export interface RuleSimulationInput {
  shiftStart: string; // HH:MM
  shiftEnd: string; // HH:MM
  breakMinutes: number;
  graceMinutes: number;
  halfDayThresholdHours: number;
  fullDayHours: number;
  checkIn: string; // HH:MM
  checkOut: string; // HH:MM
  isOvernight?: boolean;
}

export interface RuleSimulationOutput {
  workingMinutes: number;
  workingHours: number;
  lateMinutes: number;
  earlyDepartureMinutes: number;
  overtimeHours: number;
  status: "present" | "half_day" | "missing_punch" | "absent";
  payableUnits: number;
  explanation: string;
}

function parseMinutes(hhmm: string): number | null {
  const m = /^(\d{1,2}):(\d{2})$/.exec(hhmm.trim());
  if (!m) return null;
  const h = Number(m[1]);
  const min = Number(m[2]);
  if (h < 0 || h > 23 || min < 0 || min > 59) return null;
  return h * 60 + min;
}

/**
 * Deterministic attendance rule simulator (pure function, zero DB writes).
 * Used by both the Attendance Rules "Test Rules" preview and import validation.
 */
export function simulateAttendanceRule(input: RuleSimulationInput): RuleSimulationOutput {
  const startMin = parseMinutes(input.shiftStart);
  let endMin = parseMinutes(input.shiftEnd);
  const inMin = parseMinutes(input.checkIn);
  let outMin = parseMinutes(input.checkOut);

  if (inMin === null && outMin === null) {
    return {
      workingMinutes: 0,
      workingHours: 0,
      lateMinutes: 0,
      earlyDepartureMinutes: 0,
      overtimeHours: 0,
      status: "absent",
      payableUnits: 0,
      explanation: "No check-in or check-out punch provided.",
    };
  }

  if (inMin === null || outMin === null) {
    return {
      workingMinutes: 0,
      workingHours: 0,
      lateMinutes: 0,
      earlyDepartureMinutes: 0,
      overtimeHours: 0,
      status: "missing_punch",
      payableUnits: 0,
      explanation: "Missing check-in or check-out punch — flagged for supervisor review.",
    };
  }

  if (startMin !== null && endMin !== null) {
    if (input.isOvernight || endMin <= startMin) {
      endMin += 1440;
    }
  }

  if (outMin <= inMin) {
    outMin += 1440;
  }

  const grossMinutes = Math.max(0, outMin - inMin);
  const netMinutes = Math.max(0, grossMinutes - Math.max(0, input.breakMinutes));
  const workingHours = Number((netMinutes / 60).toFixed(2));

  const lateRaw = startMin !== null ? inMin - startMin : 0;
  const lateMinutes = lateRaw > input.graceMinutes ? lateRaw : 0;

  const earlyRaw = endMin !== null ? endMin - outMin : 0;
  const earlyDepartureMinutes = earlyRaw > input.graceMinutes ? earlyRaw : 0;

  const overtimeMinutes = Math.max(0, netMinutes - input.fullDayHours * 60);
  const overtimeHours = Number((overtimeMinutes / 60).toFixed(2));

  let status: RuleSimulationOutput["status"] = "present";
  let payableUnits = 1;
  let explanation = `Worked ${workingHours}h (break ${input.breakMinutes}m deducted).`;

  if (workingHours < input.halfDayThresholdHours) {
    status = "absent";
    payableUnits = 0;
    explanation = `Worked ${workingHours}h, below half-day threshold (${input.halfDayThresholdHours}h).`;
  } else if (workingHours < input.fullDayHours) {
    status = "half_day";
    payableUnits = 0.5;
    explanation = `Worked ${workingHours}h, between half-day (${input.halfDayThresholdHours}h) and full-day (${input.fullDayHours}h).`;
  }

  if (lateMinutes > 0) {
    explanation += ` Late by ${lateMinutes}m (grace ${input.graceMinutes}m).`;
  }
  if (overtimeHours > 0) {
    explanation += ` Overtime: ${overtimeHours}h.`;
  }

  return {
    workingMinutes: netMinutes,
    workingHours,
    lateMinutes,
    earlyDepartureMinutes,
    overtimeHours,
    status,
    payableUnits,
    explanation,
  };
}

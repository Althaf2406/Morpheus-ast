// --- Pure formatting for the printed alarm log ---
export type AlarmSeverity = "CRITICAL" | "HIGH" | "MEDIUM" | "LOW" | "INFO";
export interface AlarmFields {
  readonly time: string;
  readonly severity: AlarmSeverity;
  readonly functionName: string;
  readonly fileLocation: string;
}
/** One single-line alarm record: time, severity tag, function, file:line. */
export function formatAlarmLine(f: AlarmFields): string {
  return `${f.time}  [${f.severity}]  ${f.functionName}  ${f.fileLocation}`;
}
/** Token name of the severity tag border: danger for HIGH and CRITICAL, else caution. */
export function severityTagBorderColor(severity: AlarmSeverity): "danger" | "caution" {
  return severity === "HIGH" || severity === "CRITICAL" ? "danger" : "caution";
}

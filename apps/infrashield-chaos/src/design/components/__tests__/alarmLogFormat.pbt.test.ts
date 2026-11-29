/**
 * Property-based test: Alarm_Log line formatting and severity tag color.
 *
 * **Feature: infrashield-visual-world, Property 8: Alarm log lines contain all four required fields and tag color follows severity**
 * **Validates: Requirements 6.10, 6.11**
 */
import * as fc from "fast-check";
import { describe, it, expect } from "vitest";
import {
  formatAlarmLine,
  severityTagBorderColor,
  type AlarmSeverity,
} from "../alarmLogFormat.ts";

const severityArb = fc.constantFrom<AlarmSeverity>("CRITICAL", "HIGH", "MEDIUM", "LOW", "INFO");
const textArb = fc.stringMatching(/^[A-Za-z0-9_$.\/-]{1,24}$/);
const timeArb = fc
  .tuple(fc.integer({ min: 0, max: 23 }), fc.integer({ min: 0, max: 59 }), fc.integer({ min: 0, max: 59 }))
  .map(([h, m, s]) => [h, m, s].map((n) => String(n).padStart(2, "0")).join(":"));
const locationArb = fc
  .tuple(textArb, fc.integer({ min: 1, max: 99999 }))
  .map(([file, line]) => `${file}:${line}`);

describe("Property 8: Alarm log lines contain all four required fields and tag color follows severity", () => {
  it("formatAlarmLine returns a single line containing time, severity, function name, and file:line", () => {
    fc.assert(
      fc.property(timeArb, severityArb, textArb, locationArb, (time, severity, functionName, fileLocation) => {
        const line = formatAlarmLine({ time, severity, functionName, fileLocation });
        expect(line).not.toMatch(/[\r\n]/);
        expect(line).toContain(time);
        expect(line).toContain(severity);
        expect(line).toContain(functionName);
        expect(line).toContain(fileLocation);
      }),
      { numRuns: 100 },
    );
  });

  it("severityTagBorderColor is danger for HIGH and CRITICAL, caution otherwise", () => {
    fc.assert(
      fc.property(severityArb, (severity) => {
        const expected = severity === "HIGH" || severity === "CRITICAL" ? "danger" : "caution";
        expect(severityTagBorderColor(severity)).toBe(expected);
      }),
      { numRuns: 100 },
    );
  });
});

import { describe, expect, it } from "vitest";
import { basename, faultShortLabel, shortLampLabels } from "../displayNames.ts";

describe("rack display names", () => {
  it("basename keeps only the last path segment", () => {
    expect(basename("sample/api-gateway.ts")).toBe("api-gateway.ts");
    expect(basename("a.ts")).toBe("a.ts");
  });
  it("fault types get short labels", () => {
    expect(faultShortLabel("UNCAUGHT_EXCEPTION")).toBe("EXCEPTION");
    expect(faultShortLabel("NETWORK_FAILURE")).toBe("NETWORK");
    expect(faultShortLabel("EXTREME_PAYLOAD")).toBe("PAYLOAD");
    expect(faultShortLabel("LATENCY")).toBe("LATENCY");
  });
  it("drops a first word shared by siblings, keeps unrelated names", () => {
    expect(shortLampLabels(["routeRequest", "handleGetUsers", "handleGetConfig", "parse"]))
      .toEqual(["routeRequest", "GetUsers", "GetConfig", "parse"]);
  });
  it("keeps full names when shortening would collide", () => {
    expect(shortLampLabels(["handleUsers", "getUsers"])).toEqual(["handleUsers", "getUsers"]);
    expect(shortLampLabels(["handleUsers", "fetchUsers", "handleX", "fetchY"])).toEqual(["handleUsers", "fetchUsers", "X", "Y"]);
  });
});

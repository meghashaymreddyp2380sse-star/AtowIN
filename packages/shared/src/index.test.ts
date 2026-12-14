import { describe, expect, it } from "vitest";
import { canTransition, type RequestStatus } from "./index";
describe("request transition map", () => {
  it("allows the forward lifecycle", () => {
    const path: RequestStatus[] = [
      "requested",
      "searching",
      "accepted",
      "arriving",
      "in_progress",
      "completed",
    ];
    for (let i = 0; i < path.length - 1; i++)
      expect(canTransition(path[i], path[i + 1])).toBe(true);
  });
  it("rejects backward and terminal transitions", () => {
    expect(canTransition("completed", "accepted")).toBe(false);
    expect(canTransition("cancelled", "searching")).toBe(false);
    expect(canTransition("requested", "completed")).toBe(false);
  });
});

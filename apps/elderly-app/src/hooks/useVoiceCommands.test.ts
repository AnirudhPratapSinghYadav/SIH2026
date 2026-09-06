import { describe, expect, it } from "vitest";

import { matchVoiceCommand } from "./useVoiceCommands";

describe("matchVoiceCommand", () => {
  it("routes English keywords", () => {
    expect(matchVoiceCommand("open games")).toBe("/games");
    expect(matchVoiceCommand("Reminders please")).toBe("/reminders");
    expect(matchVoiceCommand("family photos")).toBe("/memories");
    expect(matchVoiceCommand("settings")).toBe("/settings");
  });

  it("routes Assamese romanizations Chrome actually returns on en-IN", () => {
    expect(matchVoiceCommand("khel")).toBe("/games");
    expect(matchVoiceCommand("khela")).toBe("/games");
    expect(matchVoiceCommand("smarak")).toBe("/reminders");
    expect(matchVoiceCommand("osud")).toBe("/reminders");
    expect(matchVoiceCommand("dawai")).toBe("/reminders");
    expect(matchVoiceCommand("smriti")).toBe("/memories");
    expect(matchVoiceCommand("seting")).toBe("/settings");
  });

  it("returns null when nothing matches", () => {
    expect(matchVoiceCommand("hello there")).toBeNull();
  });
});

import { describe, expect, it } from "vitest";

import { loginFailMessageKey } from "./auth";

describe("loginFailMessageKey", () => {
  it("maps each fail reason to a localised copy key", () => {
    expect(loginFailMessageKey("pin")).toBe("loginPinShort");
    expect(loginFailMessageKey("phone")).toBe("loginPhoneInvalid");
    expect(loginFailMessageKey("network")).toBe("loginCannotReach");
    expect(loginFailMessageKey("no_token")).toBe("loginNoSession");
    expect(loginFailMessageKey("rejected")).toBe("pinRetry");
    expect(loginFailMessageKey("offline_unpaired")).toBe("pinRetry");
  });
});

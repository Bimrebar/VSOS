import { describe, expect, it } from "vitest";
import { asId, newId } from "../../src/domain/ids.js";

describe("branded ids", () => {
  it("newId generates a unique value per call", () => {
    const a = newId("Client");
    const b = newId("Client");
    expect(typeof a).toBe("string");
    expect(a).not.toBe(b);
  });

  it("asId brands an existing string without generating a new value", () => {
    const raw = "client-123";
    const id = asId(raw, "Client");
    expect(id).toBe(raw);
  });
});

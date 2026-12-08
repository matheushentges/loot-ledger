import { describe, expect, it } from "vitest";
import { pickActiveCharacter } from "../src/lib/active-character";

const chars = [{ id: "a" }, { id: "b" }, { id: "c" }];

describe("pickActiveCharacter", () => {
  it("usa o personagem do cookie", () => {
    expect(pickActiveCharacter(chars, "b")).toEqual({ id: "b" });
  });

  it("cai no primeiro quando o cookie é de outra conta ou de um personagem apagado", () => {
    expect(pickActiveCharacter(chars, "x")).toEqual({ id: "a" });
  });

  it("cai no primeiro sem cookie", () => {
    expect(pickActiveCharacter(chars, undefined)).toEqual({ id: "a" });
    expect(pickActiveCharacter(chars, "")).toEqual({ id: "a" });
  });

  it("devolve null sem personagens", () => {
    expect(pickActiveCharacter([], "a")).toBeNull();
  });
});

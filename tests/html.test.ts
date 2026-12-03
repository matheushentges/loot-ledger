import { describe, expect, it } from "vitest";
import { escapeHtml } from "../src/lib/html";

describe("escapeHtml", () => {
  it("neutraliza tags e atributos com script", () => {
    expect(escapeHtml(`<img src=x onerror="alert(1)">`)).toBe("&lt;img src=x onerror=&quot;alert(1)&quot;&gt;");
    expect(escapeHtml("<script>fetch('//evil')</script>")).toBe("&lt;script&gt;fetch(&#39;//evil&#39;)&lt;/script&gt;");
  });

  it("mantém legível o texto comum das paradas", () => {
    expect(escapeHtml("Hi > Cormaya > Yes")).toBe("Hi &gt; Cormaya &gt; Yes");
    expect(escapeHtml("Escada & corda")).toBe("Escada &amp; corda");
    expect(escapeHtml("Parada")).toBe("Parada");
  });
});

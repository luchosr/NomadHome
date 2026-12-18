import { existsSync, statSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { render, screen } from "@testing-library/react";
import { describe, it, expect } from "vitest";
import { t } from "@nomadhome/shared";
import { CoLivingSection } from "./CoLivingSection.js";
import { WorkspaceSection } from "./WorkspaceSection.js";

// Spec: "Landing photographs are served from the application's own origin".
const MAX_BYTES = 250 * 1024;
const REMOTE_HOSTS = ["images.unsplash.com", "picsum.photos"];

describe("landing photographs are self-hosted", () => {
  it("no non-test source file references a remote image host", () => {
    const sources = import.meta.glob("/src/**/*.{ts,tsx}", {
      query: "?raw",
      import: "default",
      eager: true,
    }) as Record<string, string>;
    const offenders = Object.entries(sources)
      .filter(([path]) => !/\.test\.tsx?$/.test(path) && !path.includes("/test/"))
      .filter(([, source]) => REMOTE_HOSTS.some((host) => source.includes(host)))
      .map(([path]) => path);
    expect(offenders).toEqual([]);
  });

  it.each([
    ["co-living", <CoLivingSection key="c" />, "home.coliving.image_alt"],
    ["workspace", <WorkspaceSection key="w" />, "home.workspace.image_alt"],
  ] as const)("%s photo uses a local file and reserves its space", (_name, ui, altKey) => {
    render(ui);
    const img = screen.getByAltText(t(altKey));
    const src = img.getAttribute("src") ?? "";
    expect(src).not.toMatch(/^https?:\/\//);
    expect(src).not.toMatch(/unsplash|picsum/);
    expect(Number(img.getAttribute("width"))).toBeGreaterThan(0);
    expect(Number(img.getAttribute("height"))).toBeGreaterThan(0);
    expect(img).toHaveAttribute("loading", "lazy");
  });

  it.each(["coliving.webp", "workspace.webp"])("%s exists within the size budget", (file) => {
    const path = fileURLToPath(new URL(`../../assets/landing/${file}`, import.meta.url));
    expect(existsSync(path)).toBe(true);
    expect(statSync(path).size).toBeLessThanOrEqual(MAX_BYTES);
  });
});

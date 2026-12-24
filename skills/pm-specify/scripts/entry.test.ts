import { test, expect } from "bun:test";
import { mkdtempSync, mkdirSync, writeFileSync, readdirSync, rmSync } from "node:fs";
import { join } from "node:path";
import { tmpdir } from "node:os";
import { inspectEntry } from "./entry.ts";

test("discovery entry handles empty, unmanaged, foreign, standalone and managed roots without writes", () => {
  const root = mkdtempSync(join(tmpdir(), "pm-entry-"));
  try {
    const put = (path: string, text = "") => writeFileSync(join(root, path), text);
    expect(inspectEntry(root).route).toBe("new");
    expect(readdirSync(root)).toEqual([]);
    put("README.md", "# Existing product");
    expect(inspectEntry(root).route).toBe("unmanaged");
    mkdirSync(join(root, "planning"));
    put("planning/notes.md", "# Legacy");
    expect(inspectEntry(root).route).toBe("blocked");
    expect(inspectEntry(root, "product").route).toBe("unmanaged");
    put("planning/SPECIFICATION.md", "# Product");
    expect(inspectEntry(root).route).toBe("blocked");
    mkdirSync(join(root, "planning/specification"));
    expect(inspectEntry(root).route).toBe("blocked");
    put("planning/specification/DISCOVERY.md", "# Discovery");
    expect(inspectEntry(root).route).toBe("standalone");
    put("planning/config.md", "# Config");
    expect(inspectEntry(root).route).toBe("blocked");
    put("planning/NOW.md", "# Now");
    expect(inspectEntry(root).route).toBe("managed");
    expect(inspectEntry(root, "../other").route).toBe("blocked");
    expect(inspectEntry(root, ".git/book").route).toBe("blocked");
    put("AGENTS.md", "- PM state directory: `planning/`\n");
    expect(inspectEntry(root, "product").route).toBe("blocked");
    put("CLAUDE.md", "- PM state directory: `other/`\n");
    expect(inspectEntry(root).route).toBe("blocked");
  } finally {
    rmSync(root, { recursive: true, force: true });
  }
});

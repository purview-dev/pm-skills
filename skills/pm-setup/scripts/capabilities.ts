import { join } from "node:path";
import inventory from "../references/capabilities.json";

export const capabilities = Object.keys(inventory);
export const aliases = new Map(Object.entries(inventory).flatMap(([owner, operations]) =>
  operations.map(operation => [operation, owner] as const)));

export function capabilityFor(name: string) {
  const owner = aliases.get(name);
  return owner ? { owner, operation: name } :
    capabilities.includes(name) ? { owner: name, operation: null } : null;
}

/** Resolve a persisted command or path without mutating the recorded command. */
export function capabilityPath(root: string, name: string, ...parts: string[]): string {
  const route = capabilityFor(name);
  if (!route?.operation) return join(root, name, ...parts);
  return join(root, route.owner, "references", route.operation,
    ...parts.map((part, i) => i === 0 && part === "SKILL.md" ? "operation.md" : part));
}

// SemVer 2.0 for this repository's releases: parse, compare, and bump
// `package.json`'s version. Releases are stable only. Parsing and ordering
// still understand historical prerelease versions (`26.0.0-pre.14`) so old
// tags and the version on main compare correctly, but nothing bumps to one.

export interface Version {
  major: number;
  minor: number;
  patch: number;
  /** Dot-separated identifiers; empty for a stable version. */
  prerelease: (string | number)[];
}

export const PARTS = ["patch", "minor", "major"] as const;
export type Part = (typeof PARTS)[number];

const IDENTIFIER = /^(0|[1-9]\d*|\d*[A-Za-z-][0-9A-Za-z-]*)$/;
const VERSION = /^(0|[1-9]\d*)\.(0|[1-9]\d*)\.(0|[1-9]\d*)(?:-([0-9A-Za-z-]+(?:\.[0-9A-Za-z-]+)*))?$/;

/** The version, or null when it is not SemVer 2.0 (build metadata is not used here). */
export function parse(text: string): Version | null {
  const match = VERSION.exec(text.trim().replace(/^v/, ""));
  if (!match) return null;
  const prerelease = match[4] ? match[4].split(".") : [];
  if (!prerelease.every((id) => IDENTIFIER.test(id))) return null; // no leading zeros in numbers
  return {
    major: Number(match[1]),
    minor: Number(match[2]),
    patch: Number(match[3]),
    prerelease: prerelease.map((id) => (/^\d+$/.test(id) ? Number(id) : id)),
  };
}

export const format = (v: Version) => `${v.major}.${v.minor}.${v.patch}${v.prerelease.length ? `-${v.prerelease.join(".")}` : ""}`;

export const isPrerelease = (v: Version) => v.prerelease.length > 0;

/** SemVer precedence: negative when a < b, 0 when equal, positive when a > b. */
export function compare(a: Version, b: Version): number {
  for (const key of ["major", "minor", "patch"] as const) if (a[key] !== b[key]) return a[key] - b[key];
  // A prerelease has lower precedence than its release.
  if (!a.prerelease.length || !b.prerelease.length) return b.prerelease.length - a.prerelease.length;
  for (let i = 0; i < Math.max(a.prerelease.length, b.prerelease.length); i++) {
    const x = a.prerelease[i];
    const y = b.prerelease[i];
    if (x === undefined) return -1;
    if (y === undefined) return 1;
    if (x === y) continue;
    if (typeof x === "number" && typeof y === "number") return x - y;
    if (typeof x === "number") return -1; // numbers sort before labels
    if (typeof y === "number") return 1;
    return x < y ? -1 : 1;
  }
  return 0;
}

/** The next stable version for a bump part. Prerelease inputs are refused. */
export function bump(current: Version, part: Part): Version {
  if (isPrerelease(current)) {
    throw new Error(`${format(current)} is a prerelease; prereleases are not used. Set a stable version with set.`);
  }
  const { major, minor, patch } = current;
  switch (part) {
    case "major":
      return { major: major + 1, minor: 0, patch: 0, prerelease: [] };
    case "minor":
      return { major, minor: minor + 1, patch: 0, prerelease: [] };
    case "patch":
      return { major, minor, patch: patch + 1, prerelease: [] };
  }
}

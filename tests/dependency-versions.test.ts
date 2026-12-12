// 宿主依赖版本测试：断言 @deepseek-ai/dsh-*、传递 cordis/cosmokit/schemastery 依赖版本单一且对齐，
// 且相关新版本条目列入 pnpm-workspace.yaml 的 minimumReleaseAgeExclude。
import { readFileSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { describe, expect, it } from 'vitest';
import { parse } from 'yaml';

/** 仓库根目录（tests/ 的上一级）。 */
const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');

/** dsh 子包的包名前缀。 */
const DSH_PREFIX = '@deepseek-ai/dsh-';

/** 需要保持单一解析版本的共享与传递 peer 依赖包名。 */
const SHARED_DEEPSEEK_PACKAGES = [
  '@deepseek-ai/cordis',
  '@deepseek-ai/cordis-plugin-loader',
  '@deepseek-ai/cordis-plugin-include',
  '@deepseek-ai/cordis-plugin-group',
  '@deepseek-ai/cosmokit',
  '@deepseek-ai/schemastery',
] as const;

/** 确切版本号：不含 ~、^、范围与通配符。 */
const EXACT_VERSION = /^\d+\.\d+\.\d+(?:-[0-9A-Za-z.-]+)?$/;

/** 收集 package.json 各依赖字段中的指定前缀或包名及其版本。 */
function readPackageManifest(): {
  dshDeps: Map<string, string>;
  metaToolsVersion: string | undefined;
} {
  const pkg = JSON.parse(readFileSync(path.join(ROOT, 'package.json'), 'utf8')) as Record<
    string,
    unknown
  >;
  const dshDeps = new Map<string, string>();
  let metaToolsVersion: string | undefined;
  for (const field of [
    'dependencies',
    'devDependencies',
    'peerDependencies',
    'optionalDependencies',
  ]) {
    const record = (pkg[field] ?? {}) as Record<string, string>;
    for (const [name, version] of Object.entries(record)) {
      if (name.startsWith(DSH_PREFIX)) dshDeps.set(name, version);
      if (name === 'dsh-plugin-meta-tools') metaToolsVersion = version;
    }
  }
  return { dshDeps, metaToolsVersion };
}

/** 读取 pnpm-workspace.yaml 中 minimumReleaseAgeExclude 列表的条目。 */
function readMinimumReleaseAgeExclude(): string[] {
  const doc = parse(readFileSync(path.join(ROOT, 'pnpm-workspace.yaml'), 'utf8')) as {
    minimumReleaseAgeExclude?: unknown;
  };
  return Array.isArray(doc.minimumReleaseAgeExclude)
    ? doc.minimumReleaseAgeExclude.filter((item): item is string => typeof item === 'string')
    : [];
}

/** 从 pnpm-lock.yaml 的 packages 节收集每个包名的全部解析版本。 */
function readLockfilePackageVersions(): Map<string, Set<string>> {
  const lock = parse(readFileSync(path.join(ROOT, 'pnpm-lock.yaml'), 'utf8')) as {
    packages?: Record<string, unknown>;
  };
  const versionsByName = new Map<string, Set<string>>();
  for (const key of Object.keys(lock.packages ?? {})) {
    const at = key.lastIndexOf('@');
    if (at <= 0) continue;
    const name = key.slice(0, at);
    const version = key.slice(at + 1);
    let versions = versionsByName.get(name);
    if (!versions) {
      versions = new Set<string>();
      versionsByName.set(name, versions);
    }
    versions.add(version);
  }
  return versionsByName;
}

describe('宿主依赖版本', () => {
  const { dshDeps, metaToolsVersion } = readPackageManifest();
  const excludes = readMinimumReleaseAgeExclude();
  const lockVersions = readLockfilePackageVersions();

  it('全部 dsh 子包锁定为同一个确切版本', () => {
    expect(dshDeps.size).toBeGreaterThan(0);
    const versions = new Set(dshDeps.values());
    expect([...versions]).toHaveLength(1);
    for (const version of versions) expect(version).toMatch(EXACT_VERSION);
  });

  it('锁文件中全部直接与传递 dsh-* 依赖解析为同一目标版本', () => {
    const targetVersion = [...new Set(dshDeps.values())][0];
    const resolvedDshEntries = [...lockVersions.entries()].filter(([name]) =>
      name.startsWith(DSH_PREFIX),
    );
    expect(resolvedDshEntries.length).toBeGreaterThanOrEqual(dshDeps.size);
    for (const [name, versions] of resolvedDshEntries) {
      expect([...versions], `${name} 版本分裂或未对齐`).toEqual([targetVersion]);
    }
  });

  it('传递 cordis、cosmokit 与 schemastery 依赖在锁文件中各有唯一解析版本', () => {
    for (const name of SHARED_DEEPSEEK_PACKAGES) {
      const versions = lockVersions.get(name);
      expect(versions?.size, `${name} 缺失或存在多个版本`).toBe(1);
    }
    const loaderVer = [...(lockVersions.get('@deepseek-ai/cordis-plugin-loader') ?? [])][0];
    const includeVer = [...(lockVersions.get('@deepseek-ai/cordis-plugin-include') ?? [])][0];
    const groupVer = [...(lockVersions.get('@deepseek-ai/cordis-plugin-group') ?? [])][0];
    expect(includeVer).toBe(loaderVer);
    expect(groupVer).toBe(loaderVer);
  });

  it('每个 dsh-* 与共享传递依赖以同版本列入 minimumReleaseAgeExclude', () => {
    const expected = new Set<string>();
    for (const [name, versions] of lockVersions.entries()) {
      if (
        name.startsWith(DSH_PREFIX) ||
        (SHARED_DEEPSEEK_PACKAGES as readonly string[]).includes(name)
      ) {
        for (const version of versions) expected.add(`${name}@${version}`);
      }
    }
    if (metaToolsVersion) expected.add(`dsh-plugin-meta-tools@${metaToolsVersion}`);
    const missing = [...expected].filter((entry) => !excludes.includes(entry));
    expect(missing).toEqual([]);
  });

  it('minimumReleaseAgeExclude 中的 dsh 条目都对应锁文件中的依赖', () => {
    const resolvedDsh = new Set(
      [...lockVersions.entries()]
        .filter(([name]) => name.startsWith(DSH_PREFIX))
        .flatMap(([name, versions]) => [...versions].map((version) => `${name}@${version}`)),
    );
    const stale = excludes.filter(
      (entry) => entry.startsWith(DSH_PREFIX) && !resolvedDsh.has(entry),
    );
    expect(stale).toEqual([]);
  });
});

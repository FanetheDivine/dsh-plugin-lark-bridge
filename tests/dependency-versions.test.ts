// 宿主依赖版本测试：校验 package.json 的 @deepseek-ai/dsh-* 直接依赖锁定同一确切版本、
// 可选 peerDependencies 以同版本下界声明兼容范围、传递 cordis/cosmokit/schemastery 单一对齐，
// 且全部新发布条目列入 pnpm-workspace.yaml 的 minimumReleaseAgeExclude。
import { readFileSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { describe, expect, it } from 'vitest';
import { parse as parseYaml } from 'yaml';

/** 仓库根目录（tests/ 的上一级）。 */
const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');

/** dsh 子包的包名前缀。 */
const DSH_PREFIX = '@deepseek-ai/dsh-';

/** DeepSeek 作用域前缀（含 cordis / cosmokit / schemastery 等传递依赖）。 */
const DEEPSEEK_PREFIX = '@deepseek-ai/';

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

/** package.json 中与依赖声明相关的字段。 */
interface PackageManifest {
  dependencies?: Record<string, string>;
  devDependencies?: Record<string, string>;
  peerDependencies?: Record<string, string>;
  optionalDependencies?: Record<string, string>;
}

/** 读取根目录 package.json。 */
function readManifest(): PackageManifest {
  return JSON.parse(readFileSync(path.join(ROOT, 'package.json'), 'utf8')) as PackageManifest;
}

/** 从依赖表中筛选 dsh 子包及其版本声明。 */
function pickDshDependencies(record: Record<string, string> | undefined): Map<string, string> {
  const deps = new Map<string, string>();
  for (const [name, version] of Object.entries(record ?? {})) {
    if (name.startsWith(DSH_PREFIX)) deps.set(name, version);
  }
  return deps;
}

/** 收集直接在构建与运行中安装的全部 dsh 子包及其版本。 */
function readInstalledDshDependencies(pkg: PackageManifest): Map<string, string> {
  const deps = new Map<string, string>();
  for (const field of ['dependencies', 'devDependencies', 'optionalDependencies'] as const) {
    for (const [name, version] of pickDshDependencies(pkg[field])) deps.set(name, version);
  }
  return deps;
}

/** 读取 pnpm-workspace.yaml 中 minimumReleaseAgeExclude 列表的条目。 */
function readMinimumReleaseAgeExclude(): string[] {
  const workspace = parseYaml(readFileSync(path.join(ROOT, 'pnpm-workspace.yaml'), 'utf8')) as {
    minimumReleaseAgeExclude?: unknown;
  } | null;
  if (!Array.isArray(workspace?.minimumReleaseAgeExclude)) return [];
  return workspace.minimumReleaseAgeExclude.filter(
    (entry): entry is string => typeof entry === 'string',
  );
}

/** 从 pnpm-lock.yaml 的 packages 节收集每个包名的全部解析版本。 */
function readLockfilePackageVersions(): Map<string, Set<string>> {
  const lock = parseYaml(readFileSync(path.join(ROOT, 'pnpm-lock.yaml'), 'utf8')) as {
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
  const pkg = readManifest();
  const installed = readInstalledDshDependencies(pkg);
  const peers = pickDshDependencies(pkg.peerDependencies);
  const metaToolsVersion = pkg.dependencies?.['dsh-plugin-meta-tools'];
  const excludes = readMinimumReleaseAgeExclude();
  const lockVersions = readLockfilePackageVersions();
  const versions = new Set(installed.values());
  const [targetVersion] = [...versions];

  it('全部 dsh 直接依赖锁定为同一个确切版本', () => {
    expect(installed.size).toBeGreaterThan(0);
    expect([...versions]).toHaveLength(1);
    for (const version of versions) expect(version).toMatch(EXACT_VERSION);
  });

  it('声明 peerDependencies 时，每个 dsh 子包使用与锁定版本一致的下界范围', () => {
    expect(targetVersion).toBeDefined();
    for (const [name, range] of peers) {
      expect(installed.get(name), name).toBe(targetVersion);
      expect(range, name).toBe(`>=${targetVersion}`);
    }
  });

  it('锁文件中全部直接与传递 dsh-* 依赖解析为同一目标版本', () => {
    const resolvedDshEntries = [...lockVersions.entries()].filter(([name]) =>
      name.startsWith(DSH_PREFIX),
    );
    expect(resolvedDshEntries.length).toBeGreaterThanOrEqual(installed.size);
    for (const [name, resolved] of resolvedDshEntries) {
      expect([...resolved], `${name} 版本分裂或未对齐`).toEqual([targetVersion]);
    }
  });

  it('传递 cordis、cosmokit 与 schemastery 依赖在锁文件中各有唯一解析版本', () => {
    for (const name of SHARED_DEEPSEEK_PACKAGES) {
      const resolved = lockVersions.get(name);
      expect(resolved?.size, `${name} 缺失或存在多个版本`).toBe(1);
    }
    const loaderVer = [...(lockVersions.get('@deepseek-ai/cordis-plugin-loader') ?? [])][0];
    const includeVer = [...(lockVersions.get('@deepseek-ai/cordis-plugin-include') ?? [])][0];
    const groupVer = [...(lockVersions.get('@deepseek-ai/cordis-plugin-group') ?? [])][0];
    expect(includeVer).toBe(loaderVer);
    expect(groupVer).toBe(loaderVer);
  });

  it('每个 dsh-* 与共享传递依赖以同版本列入 minimumReleaseAgeExclude', () => {
    const expected = new Set<string>();
    for (const [name, resolved] of lockVersions.entries()) {
      if (
        name.startsWith(DSH_PREFIX) ||
        (SHARED_DEEPSEEK_PACKAGES as readonly string[]).includes(name)
      ) {
        for (const version of resolved) expected.add(`${name}@${version}`);
      }
    }
    if (metaToolsVersion) expected.add(`dsh-plugin-meta-tools@${metaToolsVersion}`);
    const missing = [...expected].filter((entry) => !excludes.includes(entry));
    expect(missing).toEqual([]);
  });

  it('minimumReleaseAgeExclude 中的 @deepseek-ai/* 条目均存在于依赖或锁文件中且 dsh 条目版本一致', () => {
    const lockedEntries = new Set(
      [...lockVersions.entries()].flatMap(([name, resolved]) =>
        [...resolved].map((version) => `${name}@${version}`),
      ),
    );
    const allowed = new Set([
      ...[...installed].map(([name, version]) => `${name}@${version}`),
      ...lockedEntries,
    ]);
    const stale = excludes.filter((entry) => {
      if (!entry.startsWith(DEEPSEEK_PREFIX)) return false;
      if (!allowed.has(entry)) return true;
      return (
        entry.startsWith(DSH_PREFIX) &&
        targetVersion !== undefined &&
        !entry.endsWith(`@${targetVersion}`)
      );
    });
    expect(stale).toEqual([]);
  });
});

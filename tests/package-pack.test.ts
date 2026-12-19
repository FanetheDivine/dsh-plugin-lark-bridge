// 包内容回归测试：npm pack --dry-run 校验 tarball 进出包边界、全部构建产物、多行资产、无 lark-cli 与 exports 一致性。
import { spawnSync } from 'node:child_process';
import { existsSync, readFileSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { describe, expect, it } from 'vitest';

import { assertFreshDist, expectedBuildProducts } from './support/dist-freshness.ts';
import { packedFilePaths } from './support/pack-report.ts';

/** 仓库根目录（tests/ 的上一级）。 */
const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');

/** 禁止进入发布 tarball 的仓库内部目录前缀。 */
const FORBIDDEN_PREFIXES = ['src/', 'tests/', 'scripts/', 'specs/', '.specify/', '.dsh/'] as const;

/** package.json 中与发布内容相关的声明。 */
interface PackageManifest {
  exports?: Record<string, unknown>;
  dependencies?: Record<string, string>;
}

/** 读取根目录 package.json。 */
function readManifest(): PackageManifest {
  return JSON.parse(readFileSync(path.join(ROOT, 'package.json'), 'utf8')) as PackageManifest;
}

/** 列出 package.json exports 中指向静态文件的非通配相对路径。 */
function declaredStaticExportPaths(pkg: PackageManifest): string[] {
  const out = new Set<string>();
  const visit = (value: unknown): void => {
    if (typeof value === 'string') {
      const normalized = value.replace(/^\.\//, '');
      if (!normalized.includes('*')) out.add(normalized);
      return;
    }
    if (value !== null && typeof value === 'object') {
      for (const child of Object.values(value as Record<string, unknown>)) visit(child);
    }
  };
  visit(pkg.exports);
  return [...out];
}

/** 必须进包的全部文件（全量构建产物、exports 目标、补丁、多行元数据与 README）。 */
function requiredPackedFiles(pkg: PackageManifest): string[] {
  const set = new Set<string>([
    ...expectedBuildProducts(ROOT),
    ...declaredStaticExportPaths(pkg),
    'cordis.patch.yml',
    'README.md',
    'icon.svg',
    'locale/en.json',
    'locale/zh.json',
    'rows/lark-super-agent/icon.svg',
    'rows/lark-super-agent/locale/en.json',
    'rows/lark-super-agent/locale/zh.json',
    'rows/sa-dispatch/icon.svg',
    'rows/sa-dispatch/locale/en.json',
    'rows/sa-dispatch/locale/zh.json',
  ]);
  return [...set].sort();
}

/** 执行 npm pack --dry-run --json，返回 tarball 内文件路径集合。 */
function readPackedPaths(): Set<string> {
  assertFreshDist(ROOT);
  const res =
    process.platform === 'win32'
      ? spawnSync('cmd.exe', ['/d', '/s', '/c', 'npm pack --dry-run --json'], {
          cwd: ROOT,
          encoding: 'utf8',
          maxBuffer: 20 * 1024 * 1024,
        })
      : spawnSync('npm', ['pack', '--dry-run', '--json'], {
          cwd: ROOT,
          encoding: 'utf8',
          maxBuffer: 20 * 1024 * 1024,
        });
  if (res.status !== 0) {
    throw new Error(`npm pack --dry-run 失败：${String(res.stderr ?? res.stdout ?? '未知错误')}`);
  }
  const report: unknown = JSON.parse(String(res.stdout ?? '[]'));
  return new Set(packedFilePaths(report));
}

describe('npm 包内容（npm pack --dry-run）', () => {
  const manifest = readManifest();

  it('tarball 含全部构建产物、exports 目标、补丁与多行元数据，不含内部开发目录', () => {
    const packed = readPackedPaths();
    const missing = requiredPackedFiles(manifest).filter((file) => !packed.has(file));
    expect(missing).toEqual([]);

    const forbidden = [...packed].filter((file) =>
      FORBIDDEN_PREFIXES.some((prefix) => file.startsWith(prefix)),
    );
    expect(forbidden).toEqual([]);
    expect(existsSync(path.join(ROOT, 'dist', 'client.css'))).toBe(false);
  }, 30_000);

  it('清单与 tarball 均不携带 lark-cli，并随包声明 dsh-plugin-meta-tools', () => {
    expect(manifest.dependencies?.['@larksuite/cli']).toBeUndefined();
    expect(manifest.dependencies?.['dsh-plugin-meta-tools']).toBe('0.2.1');
    const packed = readPackedPaths();
    const forbidden = [...packed].filter(
      (file) =>
        file.startsWith('node_modules/@larksuite/cli/') ||
        /(^|\/)lark-cli(?:\.exe)?$/i.test(file) ||
        /(^|\/)(?:\.lark-cli|lark-cli-cache)(?:\/|$)/i.test(file) ||
        /lark-cli.*\.(?:zip|tgz|tar|gz)$/i.test(file),
    );
    expect(forbidden).toEqual([]);
  }, 30_000);
});

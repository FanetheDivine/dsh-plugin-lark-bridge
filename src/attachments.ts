/**
 * 附件解析与校验：把模型给出的路径解析成本地文件，并按扩展名判定图片或文件。
 * 导出上限常量、AttachmentError 与 resolveAttachments。
 */
import { stat } from 'node:fs/promises';
import { homedir } from 'node:os';
import { basename, dirname, extname, join, resolve } from 'node:path';

import { toHostWorkspacePath } from './workspace-path.ts';

/** 单次通知最多携带的附件条数。 */
export const MAX_NOTIFY_ATTACHMENTS = 10;

/** 图片附件的体积上限，与飞书上传图片接口一致。 */
export const MAX_IMAGE_BYTES = 10 * 1024 * 1024;

/** 非图片附件的体积上限，与飞书上传文件接口一致。 */
export const MAX_FILE_BYTES = 30 * 1024 * 1024;

/** 按图片消息发送的扩展名，取自飞书上传图片接口的支持列表。 */
export const IMAGE_EXTENSIONS: ReadonlySet<string> = new Set([
  'jpg',
  'jpeg',
  'png',
  'webp',
  'gif',
  'bmp',
  'ico',
  'tiff',
  'heic',
]);

/** Windows 命令行里无法安全表达的字符；命中时该附件不可用。 */
const WINDOWS_UNSUPPORTED_NAME = /["%!^&|<>]|\r|\n/;

/** 附件形态。 */
export type AttachmentKind = 'image' | 'file';

/** 一个待发送的附件。 */
export interface Attachment {
  /** 解析后的 Host 原生绝对路径。 */
  readonly path: string;
  /** 文件名，作为 CLI 参数与飞书侧显示名。 */
  readonly name: string;
  /** 文件所在目录，作为 lark-cli 的工作目录。 */
  readonly dir: string;
  readonly kind: AttachmentKind;
}

/** 附件不可用。 */
export class AttachmentError extends Error {
  /** 稳定错误码。 */
  readonly code: string;

  constructor(code: string, message: string) {
    super(message);
    this.name = 'AttachmentError';
    this.code = code;
  }
}

/** 输入是否带路径根：POSIX `/`、Windows `X:\` 或 `X:/`、UNC `\\`。 */
function looksRooted(value: string): boolean {
  return /^(?:[A-Za-z]:[\\/]|\\\\|\/\/|\/)/.test(value);
}

/** 把 `~` 或 `~/x` 展开为用户主目录。 */
function expandHome(value: string): string {
  if (value === '~') return homedir();
  if (value.startsWith('~/') || value.startsWith('~\\')) return join(homedir(), value.slice(2));
  return value;
}

/**
 * 按解析顺序给出候选路径：先会话工作目录，再完整路径。
 * @param raw - 调用参数里的原始路径。
 * @param workspace - 会话工作目录。
 * @param platform - 目标平台，决定路径归一化方式。
 * @returns 去重后的候选绝对路径，最多两个。
 */
export function attachmentCandidates(
  raw: string,
  workspace: string,
  platform: NodeJS.Platform = process.platform,
): string[] {
  const candidates: string[] = [];
  const relative = !looksRooted(raw) && !raw.startsWith('~');
  if (relative) candidates.push(resolve(workspace === '' ? process.cwd() : workspace, raw));
  const host = resolve(toHostWorkspacePath(expandHome(raw), platform));
  if (!candidates.includes(host)) candidates.push(host);
  return candidates;
}

/** 按扩展名判定形态。 */
export function attachmentKind(name: string): AttachmentKind {
  const extension = extname(name).toLowerCase().replace(/^\./, '');
  return IMAGE_EXTENSIONS.has(extension) ? 'image' : 'file';
}

/** 读取文件大小；不存在或不可读时返回 undefined。 */
async function sizeOf(path: string): Promise<number | undefined> {
  try {
    const info = await stat(path);
    if (!info.isFile()) return undefined;
    return info.size;
  } catch {
    return undefined;
  }
}

/** 校验体积，超限时抛出。 */
function assertSize(name: string, size: number, kind: AttachmentKind): void {
  const limit = kind === 'image' ? MAX_IMAGE_BYTES : MAX_FILE_BYTES;
  if (size > limit) {
    throw new AttachmentError(
      'attachment-too-large',
      `附件超过体积上限：${name} 为 ${size} 字节，上限 ${limit} 字节`,
    );
  }
}

/**
 * 校验并解析一个附件。
 * @param raw - 调用参数里的原始路径。
 * @param workspace - 会话工作目录。
 * @param platform - 目标平台。
 * @returns 解析后的附件。
 * @throws AttachmentError - 路径无命中、非普通文件、体积超限或文件名不可用。
 */
export async function resolveAttachment(
  raw: string,
  workspace: string,
  platform: NodeJS.Platform = process.platform,
): Promise<Attachment> {
  const trimmed = raw.trim();
  if (trimmed === '') {
    throw new AttachmentError('invalid-attachment', '附件路径不能为空');
  }
  const candidates = attachmentCandidates(trimmed, workspace, platform);
  let found: { path: string; size: number } | undefined;
  for (const candidate of candidates) {
    const size = await sizeOf(candidate);
    if (size !== undefined) {
      found = { path: candidate, size };
      break;
    }
  }
  if (found === undefined) {
    throw new AttachmentError(
      'attachment-not-found',
      `附件不存在或不是普通文件：${trimmed}（已尝试 ${candidates.join('、')}）`,
    );
  }
  const name = basename(found.path);
  if (platform === 'win32' && WINDOWS_UNSUPPORTED_NAME.test(name)) {
    throw new AttachmentError(
      'attachment-name-unsupported',
      `Windows 下无法传递该文件名：${name}（文件名不能含 " % ! ^ & | < > 与换行）`,
    );
  }
  const kind = attachmentKind(name);
  assertSize(name, found.size, kind);
  return { path: found.path, name, dir: dirname(found.path), kind };
}

/**
 * 校验并解析一组附件。
 * @param raws - 调用参数里的附件路径列表。
 * @param workspace - 会话工作目录。
 * @param platform - 目标平台。
 * @returns 与输入同序的附件列表。
 * @throws AttachmentError - 数量超限或任一附件不可用。
 */
export async function resolveAttachments(
  raws: readonly string[],
  workspace: string,
  platform: NodeJS.Platform = process.platform,
): Promise<Attachment[]> {
  if (raws.length > MAX_NOTIFY_ATTACHMENTS) {
    throw new AttachmentError(
      'too-many-attachments',
      `附件最多 ${MAX_NOTIFY_ATTACHMENTS} 个，本次为 ${raws.length} 个`,
    );
  }
  const attachments: Attachment[] = [];
  for (const raw of raws) attachments.push(await resolveAttachment(raw, workspace, platform));
  return attachments;
}

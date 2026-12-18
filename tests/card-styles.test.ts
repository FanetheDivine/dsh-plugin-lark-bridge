// 卡片样式测试：正文主前景色、仅悬停热区变色、圆角裁切与分区块内边距。
import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';

/** 读取仓库内的卡片样式。 */
function cssOf(name: string): string {
  return readFileSync(new URL(`../src/client/${name}`, import.meta.url), 'utf8');
}

/** 取一个选择器的规则块；不存在时返回 undefined。 */
function findRule(css: string, selector: string): string | undefined {
  const source = css.replace(/\/\*[\s\S]*?\*\//g, '');
  for (const match of source.matchAll(/([^{}]+)\{([^{}]*)\}/g)) {
    if (match[1]?.trim() === selector) return match[2] ?? '';
  }
  return undefined;
}

/** 取一个选择器的规则块，缺失时抛错。 */
function ruleOf(css: string, selector: string): string {
  const rule = findRule(css, selector);
  if (rule === undefined) throw new Error(`missing CSS rule: ${selector}`);
  return rule;
}

/** 断言规则使用正文主前景色。 */
function expectPrimaryColor(css: string, selector: string): void {
  expect(ruleOf(css, selector)).toContain('color: var(--dsw-alias-label-primary)');
}

/** 取指定媒体查询下所有规则块；用于断言悬停规则只在支持悬停的设备生效。 */
function mediaBlocksOf(css: string, query: string): string[] {
  const source = css.replace(/\/\*[\s\S]*?\*\//g, '');
  const opener = `@media (${query}) {`;
  const blocks: string[] = [];
  let index = source.indexOf(opener);
  while (index >= 0) {
    const end = source.indexOf('\n}', index);
    if (end < 0) break;
    blocks.push(source.slice(index + opener.length, end));
    index = source.indexOf(opener, end);
  }
  return blocks;
}

/** 取选择器组同时包含这些选择器的全部规则块；用于断言多个元素共用同一声明。 */
function rulesWithAll(css: string, selectors: readonly string[]): string[] {
  const source = css.replace(/\/\*[\s\S]*?\*\//g, '');
  const blocks: string[] = [];
  for (const match of source.matchAll(/([^{}]+)\{([^{}]*)\}/g)) {
    const list = (match[1] ?? '').split(',').map((part) => part.trim());
    if (selectors.every((selector) => list.includes(selector))) blocks.push(match[2] ?? '');
  }
  return blocks;
}

describe('卡片正文颜色', () => {
  it('通知卡片整块头部作为悬停与折叠热区，容器裁切圆角，分区块遵循设计令牌', () => {
    const css = cssOf('notify-card.css');
    expectPrimaryColor(css, '.dsh-lark-notify');
    expectPrimaryColor(css, '.dsh-lark-notify-body');
    expect(ruleOf(css, '.dsh-lark-notify')).not.toContain('padding');
    expect(ruleOf(css, '.dsh-lark-notify')).not.toContain('transition');
    expect(ruleOf(css, '.dsh-lark-notify')).toContain('overflow: hidden');
    expect(findRule(css, '.dsh-lark-notify:hover')).toBeUndefined();
    expect(ruleOf(css, '.dsh-lark-notify-header')).toContain('cursor: pointer');
    expect(ruleOf(css, '.dsh-lark-notify-header')).toContain('transition: background-color 0.1s');
    expect(ruleOf(css, '.dsh-lark-notify-header:hover')).toContain(
      'background: var(--dsw-alias-turn-trigger-bg-hover, var(--dsw-alias-interactive-bg-hover))',
    );
    // 标题行不得保留自己的悬停背景，避免与头部热区叠加出两层高亮。
    expect(findRule(css, '.dsh-lark-notify-head:hover')).toBeUndefined();
    expect(ruleOf(css, '.dsh-lark-notify-head')).toContain('padding: 10px 14px');
    expect(ruleOf(css, '.dsh-lark-notify-head')).not.toContain('transition');
    expect(ruleOf(css, '.dsh-lark-notify-header,\n  .dsh-lark-notify-toggle-icon')).toContain(
      'transition: none',
    );
    expect(ruleOf(css, '.dsh-lark-notify-head:focus-visible')).toContain('--dsw-focus-ring');
    expect(ruleOf(css, '.dsh-lark-notify-body')).toContain('padding: 8px 14px 12px');
    expect(ruleOf(css, '.dsh-lark-notify-body')).toContain(
      'border-top: 0.5px solid var(--dsw-alias-border-l2)',
    );
    expect(ruleOf(css, '.dsh-lark-notify-meta')).toContain('padding: 8px 14px 12px');
    expect(ruleOf(css, '.dsh-lark-notify-meta')).toContain(
      'border-top: 0.5px solid var(--dsw-alias-border-l2)',
    );
    expect(
      ruleOf(css, '.dsh-lark-notify-head[aria-expanded="true"] .dsh-lark-notify-toggle-icon'),
    ).toContain('transform: rotate(180deg)');
  });

  it('通知正文区遵循排版与主前景色令牌，并覆盖 compact 变体的三级色', () => {
    const css = cssOf('notify-card.css');
    const notifyBody = ruleOf(css, '.dsh-lark-notify-body');
    for (const declaration of [
      'min-width: 0',
      'padding: 8px 14px 12px',
      'border-top: 0.5px solid var(--dsw-alias-border-l2)',
      'color: var(--dsw-alias-label-primary)',
      'overflow-wrap: anywhere',
    ]) {
      expect(notifyBody).toContain(declaration);
    }
    expect(notifyBody).not.toContain('white-space: pre-wrap');
    expectPrimaryColor(css, '.dsh-lark-notify-body > [data-markdown-variant="compact"]');
  });

  it('会话链接悬停才出现下划线，附件链接常显下划线，两者共用颜色与指针声明', () => {
    const css = cssOf('notify-card.css');
    const shared = rulesWithAll(css, [
      '.dsh-lark-notify-session-link',
      '.dsh-lark-notify-attachment-link',
    ]).join('\n');
    for (const declaration of [
      'color: var(--dsw-alias-label-primary)',
      'cursor: pointer',
      'padding: 0',
      'background: transparent',
      'font: inherit',
      'overflow-wrap: anywhere',
    ]) {
      expect(shared).toContain(declaration);
    }
    // 会话链接与附件链接不再共用常显下划线。
    expect(shared).not.toContain('text-decoration');
    expect(ruleOf(css, '.dsh-lark-notify-attachment-link')).toContain('text-decoration: underline');
    expect(
      rulesWithAll(css, [
        '.dsh-lark-notify-session-link:hover',
        '.dsh-lark-notify-attachment-link:not(:disabled):hover',
      ]).join('\n'),
    ).toContain('text-decoration: underline');
    // 下划线规则只在支持悬停的设备生效。
    const hoverBlocks = mediaBlocksOf(css, 'hover: hover');
    expect(hoverBlocks.length).toBeGreaterThan(0);
    expect(
      hoverBlocks.some(
        (block) =>
          block.includes('.dsh-lark-notify-session-link:hover') &&
          block.includes('.dsh-lark-notify-attachment-link:not(:disabled):hover'),
      ),
    ).toBe(true);
    expect(ruleOf(css, '.dsh-lark-notify-session-link:focus-visible')).toContain(
      '--dsw-focus-ring',
    );
    expect(ruleOf(css, '.dsh-lark-notify-session-id')).not.toContain('text-decoration');
    expect(ruleOf(css, '.dsh-lark-notify-attachment-link:disabled')).toContain('cursor: default');
    expect(findRule(css, '.dsh-lark-notify-attachment')).toBeUndefined();
  });
});

// @vitest-environment jsdom
// lark_notify 卡片测试：热区折叠、两种模式默认状态、Markdown 正文、常显任务/会话行、归档标记与历史兼容。
import type { TranslateNS } from '@deepseek-ai/dsh-client-ui-slots';
import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it, vi } from 'vitest';

// 平台 Markdown 渲染依赖 katex 等未安装的包，替换为原样透传正文的桩。
vi.mock('@deepseek-ai/dsh-client-ui-primitives', async (importOriginal) => {
  const { createElement } = await import('react');
  return {
    ...(await importOriginal<object>()),
    MarkdownText: (props: { text: string; variant?: string; labels?: unknown }) =>
      createElement(
        'div',
        { 'data-markdown': props.variant ?? '', 'data-labels': props.labels === undefined },
        props.text,
      ),
  };
});

import { en, type NS, zh } from '../src/client/locales.ts';
import { NotifyCard, type NotifyCardProps } from '../src/client/notify-card.tsx';

const t = ((key: keyof typeof zh) => zh[key]) as TranslateNS<typeof NS>;

interface RenderOptions {
  readonly sessionId?: string;
  readonly attachments?: readonly string[];
  readonly summary?: string;
  readonly taskId?: string;
  readonly known?: boolean;
  readonly archived?: boolean;
  readonly openSession?: (sessionId: string) => void;
  readonly openFile?: (path: string) => void;
}

/** 构造通知卡片及固定会话快照。 */
function cardProps(options: RenderOptions = {}): NotifyCardProps {
  const sessionId = options.sessionId;
  const known = options.known ?? true;
  const archived = options.archived ?? false;
  const useWorkspaces = (<S>(selector: (state: unknown) => S): S =>
    selector({
      items: known && sessionId !== undefined ? [{ sessionIds: [sessionId] }] : [],
      archivedSessionIds: archived && sessionId !== undefined ? [sessionId] : [],
    })) as NotifyCardProps['useWorkspaces'];
  return {
    node: {
      data: {
        text: '第一行\n第二行',
        ...(options.summary === undefined ? {} : { summary: options.summary }),
        ...(options.attachments === undefined ? {} : { attachments: options.attachments }),
        ...(options.taskId === undefined ? {} : { taskId: options.taskId }),
        ...(sessionId === undefined ? {} : { sessionId }),
      },
    },
    t,
    useWorkspaces,
    openSession: options.openSession ?? vi.fn(),
    ...(options.openFile === undefined ? {} : { openFile: options.openFile }),
  };
}

/** 静态渲染一张通知卡片。 */
function render(options: RenderOptions = {}): string {
  return renderToStaticMarkup(createElement(NotifyCard, cardProps(options)));
}

/** 把卡片挂到文档并返回容器与卸载函数。 */
async function mount(options: RenderOptions = {}) {
  const { createRoot } = await import('react-dom/client');
  const { act } = await import('react');
  const container = document.createElement('div');
  document.body.appendChild(container);
  const root = createRoot(container);
  await act(async () => {
    root.render(createElement(NotifyCard, cardProps(options)));
  });
  return {
    container,
    act,
    unmount: async () => {
      await act(async () => root.unmount());
      container.remove();
    },
  };
}

describe('NotifyCard 正文', () => {
  it('文本模式默认展开，正文交给宿主 compact Markdown 渲染', () => {
    const html = render();
    expect(html).toContain('data-dsh-lark-notify-card');
    expect(html).toContain('data-expanded="true"');
    expect(html).toContain('data-dsh-lark-notify-toggle');
    expect(html).toContain('dsh-lark-notify-body');
    expect(html).toContain('<div data-markdown="compact" data-labels="false">第一行\n第二行</div>');
    expect(html).not.toContain('dsh-lark-notify-session');
  });

  it('标题、列表、代码块与加粗的原文全部交给 Markdown 渲染器', () => {
    const markdown =
      '## 结论\n\n- 第一项\n- 第二项\n\n**要点**：见 `src/index.ts`\n\n```ts\nconst a = 1;\n```';
    const html = renderToStaticMarkup(
      createElement(NotifyCard, { ...cardProps(), node: { data: { text: markdown } } }),
    );
    expect(html).toContain('data-markdown="compact"');
    expect(html).toContain('## 结论');
    expect(html).toContain('- 第一项');
    expect(html).toContain('**要点**');
    expect(html).toContain('```ts');
    expect(html).not.toContain('已发送');
    expect(html).not.toContain('已回复');
    expect(html).not.toContain('messageId');
  });

  it('历史通知只有一个正文区域，没有任务与会话行', () => {
    const container = document.createElement('div');
    container.innerHTML = render();
    const section = container.querySelector('section');
    expect(section?.querySelectorAll('.dsh-lark-notify-body')).toHaveLength(1);
    expect(section?.querySelector('.dsh-lark-notify-body')?.textContent).toBe('第一行\n第二行');
    expect(section?.querySelector('.dsh-lark-notify-meta')).toBeNull();
  });
});

describe('NotifyCard 引用来源', () => {
  it('文本模式正文是唯一的引用来源', () => {
    const container = document.createElement('div');
    container.innerHTML = render({ taskId: 'task-1', sessionId: 'session-1' });
    const sources = container.querySelectorAll('[data-text-interaction-source]');
    expect(sources).toHaveLength(1);
    expect(sources[0]?.classList.contains('dsh-lark-notify-body')).toBe(true);
    expect(container.querySelector('section')?.hasAttribute('data-text-interaction-source')).toBe(
      false,
    );
  });

  it('卡片模式展开后正文成为引用来源，收起时来源消失', async () => {
    const { container, act, unmount } = await mount({ summary: 'xxx 任务已完成' });
    expect(container.querySelectorAll('[data-text-interaction-source]')).toHaveLength(0);
    await act(async () =>
      container.querySelector<HTMLButtonElement>('[data-dsh-lark-notify-toggle]')?.click(),
    );
    const sources = container.querySelectorAll('[data-text-interaction-source]');
    expect(sources).toHaveLength(1);
    expect(sources[0]?.classList.contains('dsh-lark-notify-body')).toBe(true);
    await unmount();
  });

  it('标题、任务、会话与附件行都不是引用来源', () => {
    const container = document.createElement('div');
    container.innerHTML = render({
      summary: '总结',
      taskId: 'task-1',
      sessionId: 'session-1',
      attachments: ['/tmp/报告.pdf'],
    });
    const selectors = [
      '[data-dsh-lark-notify-toggle]',
      '[data-dsh-lark-notify-task]',
      '[data-dsh-lark-notify-session]',
      '[data-dsh-lark-notify-attachments]',
    ];
    for (const selector of selectors) {
      const element = container.querySelector(selector);
      expect(element, selector).not.toBeNull();
      expect(element?.hasAttribute('data-text-interaction-source'), selector).toBe(false);
    }
  });

  it('纯附件通知没有正文来源', () => {
    const html = renderToStaticMarkup(
      createElement(NotifyCard, {
        ...cardProps(),
        node: { data: { text: '', attachments: ['/tmp/报告.pdf'] } },
      }),
    );
    expect(html).toContain('data-dsh-lark-notify-attachments');
    expect(html).not.toContain('data-text-interaction-source');
  });
});

describe('NotifyCard 热区折叠', () => {
  it('文本模式热区显示「通知」标题，点击收起正文，再次点击展开', async () => {
    const { container, act, unmount } = await mount();
    const card = container.querySelector('.dsh-lark-notify');
    const toggle = container.querySelector<HTMLButtonElement>('[data-dsh-lark-notify-toggle]');
    expect(toggle?.getAttribute('type')).toBe('button');
    expect(toggle?.getAttribute('aria-expanded')).toBe('true');
    expect(toggle?.getAttribute('aria-label')).toBe('收起');
    expect(toggle?.querySelector('.dsh-lark-notify-title')?.textContent).toBe('通知');
    expect(container.querySelector('.dsh-lark-notify-body')).not.toBeNull();

    await act(async () => toggle?.click());
    expect(card?.getAttribute('data-expanded')).toBe('false');
    expect(toggle?.getAttribute('aria-expanded')).toBe('false');
    expect(toggle?.getAttribute('aria-label')).toBe('展开');
    expect(container.querySelector('.dsh-lark-notify-body')).toBeNull();

    await act(async () => toggle?.click());
    expect(card?.getAttribute('data-expanded')).toBe('true');
    expect(container.querySelector('.dsh-lark-notify-body')?.textContent).toBe('第一行\n第二行');
    await unmount();
  });

  it('点击正文区不改变展开状态', async () => {
    const { container, act, unmount } = await mount();
    const card = container.querySelector('.dsh-lark-notify');
    const body = container.querySelector<HTMLElement>('.dsh-lark-notify-body');
    await act(async () => body?.click());
    expect(card?.getAttribute('data-expanded')).toBe('true');
    expect(container.querySelector('.dsh-lark-notify-body')).not.toBeNull();
    await unmount();
  });

  it('卡片模式默认折叠，总结在热区内，点击展开完整正文', async () => {
    const html = render({ summary: 'xxx 任务已完成' });
    expect(html).toContain('data-expanded="false"');
    expect(html).toContain('data-dsh-lark-notify-summary');
    expect(html).not.toContain('<details');
    expect(html).not.toContain('dsh-lark-notify-body');

    const { container, act, unmount } = await mount({ summary: 'xxx 任务已完成' });
    const card = container.querySelector('.dsh-lark-notify');
    const toggle = container.querySelector<HTMLButtonElement>('[data-dsh-lark-notify-toggle]');
    expect(toggle?.querySelector('[data-dsh-lark-notify-summary]')?.textContent).toBe(
      'xxx 任务已完成',
    );
    expect(toggle?.getAttribute('aria-label')).toBe('展开');

    await act(async () => toggle?.click());
    expect(card?.getAttribute('data-expanded')).toBe('true');
    expect(container.querySelector('.dsh-lark-notify-body')?.textContent).toBe('第一行\n第二行');
    await unmount();
  });

  it('折叠态任务与会话行常显，点击会话链接不改变展开状态', async () => {
    const html = render({ summary: '总结', taskId: 'task-1', sessionId: 'session-1' });
    expect(html).toContain('data-expanded="false"');
    expect(html).toContain('data-dsh-lark-notify-task');
    expect(html).toContain('data-dsh-lark-notify-session-link');

    const openSession = vi.fn();
    const { container, act, unmount } = await mount({
      summary: '总结',
      taskId: 'task-1',
      sessionId: 'session-1',
      openSession,
    });
    const card = container.querySelector('.dsh-lark-notify');
    const link = container.querySelector<HTMLButtonElement>('[data-dsh-lark-notify-session-link]');
    await act(async () => link?.click());
    expect(openSession).toHaveBeenCalledWith('session-1');
    expect(card?.getAttribute('data-expanded')).toBe('false');
    await unmount();
  });
});

describe('NotifyCard 会话链接', () => {
  it('有效未归档会话显示完整标识和链接', () => {
    const html = render({ sessionId: 'session-1' });
    expect(html).toContain('会话');
    expect(html).toContain('session-1');
    expect(html).toContain('data-dsh-lark-notify-session-link');
    expect(html).toContain('打开会话 session-1');
    expect(html).not.toContain('已归档');
  });

  it('目录中的未知会话只显示只读标识', () => {
    const html = render({ sessionId: 'session-missing', known: false });
    expect(html).toContain('session-missing');
    expect(html).toContain('dsh-lark-notify-session-id');
    expect(html).not.toContain('data-dsh-lark-notify-session-link');
  });

  it('已归档会话显示特殊标记且不能跳转', () => {
    const html = render({ sessionId: 'session-archived', archived: true });
    expect(html).toContain('session-archived');
    expect(html).toContain('已归档');
    expect(html).toContain('data-dsh-lark-notify-archived');
    expect(html).not.toContain('data-dsh-lark-notify-session-link');
  });

  it('点击链接以来源 sessionId 调用宿主导航', async () => {
    const openSession = vi.fn();
    const { container, act, unmount } = await mount({ sessionId: 'session-1', openSession });
    const button = container.querySelector<HTMLButtonElement>(
      '[data-dsh-lark-notify-session-link]',
    );
    expect(button).not.toBeNull();
    await act(async () => button?.click());
    expect(openSession).toHaveBeenCalledWith('session-1');
    await unmount();
  });
});

describe('NotifyCard 卡片模式与任务', () => {
  it('带 task_id 时显示任务标识，并链接到任务会话', () => {
    const html = render({ taskId: 'task-1', sessionId: 'session-task-1' });
    expect(html).toContain('data-dsh-lark-notify-task');
    expect(html).toContain('任务');
    expect(html).toContain('task-1');
    expect(html).toContain('data-dsh-lark-notify-session-link');
    expect(html).toContain('打开会话 session-task-1');
  });

  it('任务会话已归档时沿用已归档标记', () => {
    const html = render({ taskId: 'task-1', sessionId: 'session-task-1', archived: true });
    expect(html).toContain('已归档');
    expect(html).not.toContain('data-dsh-lark-notify-session-link');
  });

  it('不带 task_id 且没有元数据时不显示任务与会话', () => {
    const html = render();
    expect(html).not.toContain('data-dsh-lark-notify-task');
    expect(html).not.toContain('dsh-lark-notify-session');
  });
});

describe('NotifyCard 文案', () => {
  it('会话、归档、热区与 Markdown 文案键在中英文字典中都有值', () => {
    for (const key of [
      'notify.session',
      'notify.openSession',
      'notify.archived',
      'notify.task',
      'notify.title',
      'notify.collapse',
      'notify.expand',
      'notify.copy',
      'notify.copied',
      'notify.footnotes',
    ] as const) {
      expect(zh[key]).not.toBe('');
      expect(en[key]).not.toBe('');
    }
  });

  it('缺少翻译函数时使用英文回退', () => {
    const textMode = renderToStaticMarkup(
      createElement(NotifyCard, { ...cardProps(), t: undefined }),
    );
    expect(textMode).toContain('Notification');
    expect(textMode).toContain('aria-label="Collapse"');
    const cardMode = renderToStaticMarkup(
      createElement(NotifyCard, { ...cardProps({ summary: 'done' }), t: undefined }),
    );
    expect(cardMode).toContain('aria-label="Expand"');
  });
});

describe('NotifyCard 附件', () => {
  it('在任务行下方逐行渲染附件链接，文本为文件名、提示为完整路径', () => {
    const html = render({ attachments: ['reports/年度.md', 'charts/图.png'], taskId: 'task-1' });
    expect(html).toContain('data-dsh-lark-notify-attachments');
    expect(html.match(/data-dsh-lark-notify-attachment="/g)).toHaveLength(2);
    expect(html).toContain('>年度.md</button>');
    expect(html).toContain('>图.png</button>');
    expect(html).toContain('title="reports/年度.md"');
    expect(html).toContain('title="charts/图.png"');
    expect(html).toContain(`aria-label="${zh['notify.openAttachment']} 年度.md"`);
    expect(html).toContain('class="dsh-lark-notify-attachment-link"');
    expect(html).toContain(zh['notify.attachments']);
    expect(html.indexOf('年度.md')).toBeGreaterThan(html.indexOf('data-dsh-lark-notify-task'));
  });

  it('点击附件按原始路径打开，且只发一次请求', async () => {
    const opened: string[] = [];
    const view = await mount({
      attachments: ['reports/年度.md', 'charts/图.png'],
      openFile: (path) => opened.push(path),
    });
    const links = view.container.querySelectorAll<HTMLButtonElement>(
      '[data-dsh-lark-notify-attachment]',
    );
    expect(links).toHaveLength(2);
    await view.act(async () => {
      links[1]?.click();
    });
    expect(opened).toEqual(['charts/图.png']);
    await view.unmount();
  });

  it('宿主没有打开能力时附件名不可点', async () => {
    const html = render({ attachments: ['reports/年度.md'] });
    expect(html).toContain('disabled=""');
    const view = await mount({ attachments: ['reports/年度.md'] });
    const link = view.container.querySelector<HTMLButtonElement>(
      '[data-dsh-lark-notify-attachment]',
    );
    expect(link?.disabled).toBe(true);
    await view.unmount();
  });

  it('没有附件时不渲染附件区', () => {
    expect(render({ taskId: 'task-1' })).not.toContain('data-dsh-lark-notify-attachments');
  });

  it('纯附件通知不渲染空正文区', () => {
    const html = renderToStaticMarkup(
      createElement(NotifyCard, {
        ...cardProps(),
        node: { data: { text: '', attachments: ['out/only.pdf'] } },
      }),
    );
    expect(html).not.toContain('dsh-lark-notify-body');
    expect(html).toContain('>only.pdf</button>');
    expect(html).toContain('data-expanded="true"');
  });

  it('英文回退文案用于附件标签与打开提示', () => {
    const html = renderToStaticMarkup(
      createElement(NotifyCard, {
        ...cardProps(),
        t: undefined,
        node: { data: { text: 'x', attachments: ['a.pdf'] } },
      }),
    );
    expect(html).toContain('Attachments');
    expect(html).toContain('aria-label="Open attachment a.pdf"');
  });
});

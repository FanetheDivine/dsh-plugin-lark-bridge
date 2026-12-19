/**
 * Node 单元测试使用的平台模型入口：把 `@deepseek-ai/dsh-client-ui-primitives` 指向
 * `form-model.ts` 源码，避开已发布 lib 内联的未声明依赖与 CSS Module；
 * 同文件被纯逻辑导出模块引用的 UI 组件名提供最小空函数占位。
 */

export type {
  SettingsFieldSpec,
  SettingsFieldState,
  SettingsFieldWrite,
  SettingsFormActions,
  SettingsFormPathOp,
  SettingsFormScope,
  SettingsFormScopeSnapshot,
  SettingsFormShell,
  SettingsSecretSpec,
} from '@deepseek-ai/dsh-client-ui-primitives/src/client/settings-form/form-model.ts';
export {
  SettingsFormModel,
  settingsNumberField,
  settingsTextField,
} from '@deepseek-ai/dsh-client-ui-primitives/src/client/settings-form/form-model.ts';

const noop = () => null;

export const Button = noop;
export const IconChevronDownOutlineRegular = noop;
export const Menu = noop;
export const Modal = noop;
export const Pill = noop;
export const SettingsForm = noop;
export const useClipboardCopy = () => ({ copied: false, copy: () => undefined });

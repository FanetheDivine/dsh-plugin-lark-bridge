/**
 * 测试使用的平台组件入口：直接把 `@deepseek-ai/dsh-client-ui-primitives` 指向包的源码。
 * 已发布的 lib 内联了未声明的第三方依赖（shiki、katex 等），源码只依赖 react、clsx
 * 与 dsh-client-store；vitest 能处理源码里的 CSS Module。
 */

export { Button } from '@deepseek-ai/dsh-client-ui-primitives/src/client/Button.tsx';
export { Checkbox } from '@deepseek-ai/dsh-client-ui-primitives/src/client/Checkbox.tsx';
export { writeClipboard } from '@deepseek-ai/dsh-client-ui-primitives/src/client/clipboard.ts';
export { FileTypeIcon } from '@deepseek-ai/dsh-client-ui-primitives/src/client/FileTypeIcon.tsx';
export { Input } from '@deepseek-ai/dsh-client-ui-primitives/src/client/Input.tsx';
export {
  IconCheckOutlineRegular,
  IconChevronDownOutlineRegular,
  IconClockOutlineRegular,
  IconCloseFillRegular,
  IconCloseOutlineRegular,
  IconDataOutlineRegular,
  IconPaperPlaneOutlineRegular,
  IconPlusOutlineRegular,
  IconWarningOutlineRegular,
} from '@deepseek-ai/dsh-client-ui-primitives/src/client/icons/index.tsx';
export { Menu, MenuItemButton } from '@deepseek-ai/dsh-client-ui-primitives/src/client/Menu.tsx';
export {
  MenuGroup,
  observeStickyMenuGroups,
} from '@deepseek-ai/dsh-client-ui-primitives/src/client/MenuGroup.tsx';
export { MenuSurface } from '@deepseek-ai/dsh-client-ui-primitives/src/client/MenuSurface.tsx';
export { Modal } from '@deepseek-ai/dsh-client-ui-primitives/src/client/Modal.tsx';
export { Pill } from '@deepseek-ai/dsh-client-ui-primitives/src/client/Pill.tsx';
export { StateDot } from '@deepseek-ai/dsh-client-ui-primitives/src/client/StateDot.tsx';
export { Switch } from '@deepseek-ai/dsh-client-ui-primitives/src/client/Switch.tsx';
export type { SettingsFieldProps } from '@deepseek-ai/dsh-client-ui-primitives/src/client/settings-form/fields.tsx';
export {
  SettingsSecretField,
  SettingsValueField,
} from '@deepseek-ai/dsh-client-ui-primitives/src/client/settings-form/fields.tsx';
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
export type {
  SettingsFormLabels,
  SettingsFormProps,
} from '@deepseek-ai/dsh-client-ui-primitives/src/client/settings-form/SettingsForm.tsx';
export { SettingsForm } from '@deepseek-ai/dsh-client-ui-primitives/src/client/settings-form/SettingsForm.tsx';
export type { TagTone } from '@deepseek-ai/dsh-client-ui-primitives/src/client/Tag.tsx';
export { Tag } from '@deepseek-ai/dsh-client-ui-primitives/src/client/Tag.tsx';
export { Toast } from '@deepseek-ai/dsh-client-ui-primitives/src/client/Toast.tsx';
export { useClipboardCopy } from '@deepseek-ai/dsh-client-ui-primitives/src/client/use-clipboard-copy.ts';

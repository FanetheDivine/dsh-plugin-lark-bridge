/**
 * 「调度会话」配置页的「普通任务」与「复杂任务」分组：每组提供默认任务切换、
 * 复用官方模型选择器的模型项与复用预设目录的预设项。
 * 导出 COMMON_TASK_MODEL_FIELD_NAMES、COMPLEX_TASK_MODEL_FIELD_NAMES、
 * COMMON_TASK_PRESET_FIELD、COMPLEX_TASK_PRESET_FIELD、DEFAULT_TASK_TYPE_FIELD 与 TaskTypeGroup。
 */
import { ModelSelect } from '@deepseek-ai/dsh-client-ui-model-selection/src/client/ModelSelect.tsx';
import { Pill } from '@deepseek-ai/dsh-client-ui-primitives/client';
import type { GlobalStandardProps, TranslateNS } from '@deepseek-ai/dsh-client-ui-slots';
import type { CSSProperties } from 'react';

import type { TaskType } from '../lark-super-agent/api.ts';
import { emptyModelProjection, renderModelSlot } from './config-page.tsx';
import type { NS } from './locales.ts';
import type { ModelDefaultsInjected, ModelFieldNames } from './model-defaults.ts';
import type { PresetDefaultsInjected } from './preset-defaults.ts';
import { PresetSelect } from './preset-select.tsx';

/** 普通任务模型在行配置里的三个字段名。 */
export const COMMON_TASK_MODEL_FIELD_NAMES: ModelFieldNames = {
  provider: 'commonTaskProvider',
  model: 'commonTaskModel',
  effort: 'commonTaskEffort',
};

/** 复杂任务模型在行配置里的三个字段名。 */
export const COMPLEX_TASK_MODEL_FIELD_NAMES: ModelFieldNames = {
  provider: 'complexTaskProvider',
  model: 'complexTaskModel',
  effort: 'complexTaskEffort',
};

/** 普通任务预设在行配置里的字段名。 */
export const COMMON_TASK_PRESET_FIELD = 'commonTaskPreset';

/** 复杂任务预设在行配置里的字段名。 */
export const COMPLEX_TASK_PRESET_FIELD = 'complexTaskPreset';

/** 默认任务类型的字段名。 */
export const DEFAULT_TASK_TYPE_FIELD = 'defaultTaskType';

/** 任务类型分组的属性。 */
export interface TaskTypeGroupProps {
  readonly taskType: TaskType;
  readonly isDefault: boolean;
  readonly onSetDefault: () => void;
  readonly t: TranslateNS<typeof NS>;
  readonly modelDefaults: ModelDefaultsInjected;
  readonly presetDefaults: PresetDefaultsInjected;
  readonly available: boolean;
  readonly disabled: boolean;
  readonly useMobile: GlobalStandardProps['useMobile'];
  readonly useDocumentPortal: GlobalStandardProps['useDocumentPortal'];
}

const KEYS = {
  common: {
    label: 'taskConfig.commonTask.label',
    modelDescription: 'taskConfig.commonTask.modelDescription',
    presetDescription: 'taskConfig.commonTask.presetDescription',
  },
  complex: {
    label: 'taskConfig.complexTask.label',
    modelDescription: 'taskConfig.complexTask.modelDescription',
    presetDescription: 'taskConfig.complexTask.presetDescription',
  },
} as const;

/** 渲染单个任务类型的分组：顶部标题与默认切换，组内包含模型与预设选择器。 */
export function TaskTypeGroup({
  taskType,
  isDefault,
  onSetDefault,
  t,
  modelDefaults,
  presetDefaults,
  available,
  disabled,
  useMobile,
  useDocumentPortal,
}: TaskTypeGroupProps) {
  const { label, modelDescription, presetDescription } = KEYS[taskType];
  return (
    <section data-dsh-lark-task-group={taskType} style={groupStyle}>
      <div style={headerRowStyle}>
        <span style={groupTitleStyle}>{t(label)}</span>
        <Pill
          data-dsh-lark-default-task-type={taskType}
          active={isDefault}
          disabled={disabled}
          onClick={onSetDefault}
        >
          {isDefault ? t('taskConfig.taskType.default') : t('taskConfig.taskType.setDefault')}
        </Pill>
      </div>
      <div data-dsh-lark-config-model={taskType} style={subFieldStyle}>
        <span style={subLabelStyle}>{t('taskConfig.model.label')}</span>
        <div style={{ display: 'grid' }}>
          <ModelSelect
            {...modelDefaults}
            locked={disabled}
            available={available}
            useProjection={emptyModelProjection}
            useMobile={useMobile}
            useDocumentPortal={useDocumentPortal}
            renderSlot={renderModelSlot}
          />
        </div>
        <p style={descriptionStyle}>{t(modelDescription)}</p>
      </div>
      <div data-dsh-lark-config-preset={taskType} style={subFieldStyle}>
        <span style={subLabelStyle}>{t('taskConfig.preset.label')}</span>
        <PresetSelect {...presetDefaults} locked={disabled} t={t} />
        <p style={descriptionStyle}>{t(presetDescription)}</p>
      </div>
    </section>
  );
}

const groupStyle: CSSProperties = {
  display: 'flex',
  flexDirection: 'column',
  gap: 12,
  padding: '12px 0',
  borderTop: '0.5px solid var(--dsw-alias-border-l2)',
};

const headerRowStyle: CSSProperties = {
  display: 'flex',
  alignItems: 'center',
  justifyContent: 'space-between',
  gap: 12,
};

const groupTitleStyle: CSSProperties = {
  fontSize: 13,
  fontWeight: 600,
  lineHeight: 1.5,
  color: 'var(--dsw-alias-label-primary)',
};

const subFieldStyle: CSSProperties = {
  display: 'flex',
  flexDirection: 'column',
  gap: 6,
};

const subLabelStyle: CSSProperties = {
  fontSize: 12,
  fontWeight: 500,
  lineHeight: 1.5,
  color: 'var(--dsw-alias-label-primary)',
};

const descriptionStyle: CSSProperties = {
  margin: 0,
  fontSize: 12,
  lineHeight: 1.5,
  color: 'var(--dsw-alias-label-secondary)',
};

import * as React from 'react';

export type ToolingStage = 'trial' | 'accept' | 'production' | 'maintenance';

export interface ToolingWalkthroughStep {
  id: string;
  stage: ToolingStage;
  title: string;
  description: string;
  status: 'pending' | 'in_progress' | 'done' | 'blocked';
  occurredAt: string | null;
  owner: string;
}

export interface ToolingWalkthrough {
  toolingId: string;
  toolingCode: string;
  toolingName: string;
  steps: ToolingWalkthroughStep[];
}

export interface ApiClientLike {
  get<T>(path: string, init?: { query?: Record<string, string | number | boolean> }): Promise<T>;
}

export interface ReviewToolingWalkthroughProps {
  /** 类型化 HTTP 客户端（T-D2-api-client 产出），必须接真 API。 */
  apiClient: ApiClientLike;
  /** 要查看的模具 ID。 */
  toolingId: string;
}

export const WALKTHROUGH_ENDPOINT = '/tnet/tooling/walkthrough';

export const STAGE_ORDER: readonly ToolingStage[] = ['trial', 'accept', 'production', 'maintenance'];

export const STAGE_LABEL: Record<ToolingStage, string> = {
  trial: '试模',
  accept: '验收',
  production: '量产',
  maintenance: '维护',
};

export const STATUS_LABEL: Record<ToolingWalkthroughStep['status'], string> = {
  pending: '待开始',
  in_progress: '进行中',
  done: '已完成',
  blocked: '受阻',
};

export class WalkthroughValidationError extends Error {
  readonly code: string;

  constructor(code: string, message: string) {
    super(message);
    this.name = 'WalkthroughValidationError';
    this.code = code;
  }
}

const STAGE_SET: ReadonlySet<string> = new Set<string>(STAGE_ORDER);
const STATUS_SET: ReadonlySet<string> = new Set<string>([
  'pending',
  'in_progress',
  'done',
  'blocked',
]);

function isStage(value: unknown): value is ToolingStage {
  return typeof value === 'string' && STAGE_SET.has(value);
}

function isStatus(value: unknown): value is ToolingWalkthroughStep['status'] {
  return typeof value === 'string' && STATUS_SET.has(value);
}

function isNonEmptyString(value: unknown): value is string {
  return typeof value === 'string' && value.trim().length > 0;
}

export function validateToolingId(toolingId: unknown): string {
  if (!isNonEmptyString(toolingId)) {
    throw new WalkthroughValidationError('INVALID_TOOLING_ID', 'toolingId 必须是非空字符串');
  }
  return toolingId.trim();
}

function validateStep(raw: unknown, index: number): ToolingWalkthroughStep {
  if (raw == null || typeof raw !== 'object') {
    throw new WalkthroughValidationError(
      'INVALID_STEP',
      `steps[${index}] 必须是对象`,
    );
  }
  const record = raw as Record<string, unknown>;
  if (!isNonEmptyString(record.id)) {
    throw new WalkthroughValidationError('INVALID_STEP_ID', `steps[${index}].id 非法`);
  }
  if (!isStage(record.stage)) {
    throw new WalkthroughValidationError('INVALID_STEP_STAGE', `steps[${index}].stage 非法`);
  }
  if (!isNonEmptyString(record.title)) {
    throw new WalkthroughValidationError('INVALID_STEP_TITLE', `steps[${index}].title 非法`);
  }
  if (typeof record.description !== 'string') {
    throw new WalkthroughValidationError(
      'INVALID_STEP_DESCRIPTION',
      `steps[${index}].description 非法`,
    );
  }
  if (!isStatus(record.status)) {
    throw new WalkthroughValidationError('INVALID_STEP_STATUS', `steps[${index}].status 非法`);
  }
  if (record.occurredAt !== null && typeof record.occurredAt !== 'string') {
    throw new WalkthroughValidationError(
      'INVALID_STEP_OCCURRED_AT',
      `steps[${index}].occurredAt 非法`,
    );
  }
  if (!isNonEmptyString(record.owner)) {
    throw new WalkthroughValidationError('INVALID_STEP_OWNER', `steps[${index}].owner 非法`);
  }
  return {
    id: record.id,
    stage: record.stage,
    title: record.title,
    description: record.description,
    status: record.status,
    occurredAt: record.occurredAt,
    owner: record.owner,
  };
}

export function validateWalkthrough(payload: unknown): ToolingWalkthrough {
  if (payload == null || typeof payload !== 'object') {
    throw new WalkthroughValidationError('INVALID_PAYLOAD', '响应体必须是对象');
  }
  const record = payload as Record<string, unknown>;
  if (!isNonEmptyString(record.toolingId)) {
    throw new WalkthroughValidationError('INVALID_TOOLING_ID', 'toolingId 非法');
  }
  if (!isNonEmptyString(record.toolingCode)) {
    throw new WalkthroughValidationError('INVALID_TOOLING_CODE', 'toolingCode 非法');
  }
  if (!isNonEmptyString(record.toolingName)) {
    throw new WalkthroughValidationError('INVALID_TOOLING_NAME', 'toolingName 非法');
  }
  if (!Array.isArray(record.steps)) {
    throw new WalkthroughValidationError('INVALID_STEPS', 'steps 必须是数组');
  }
  const steps = record.steps.map((item: unknown, index: number) => validateStep(item, index));
  return {
    toolingId: record.toolingId,
    toolingCode: record.toolingCode,
    toolingName: record.toolingName,
    steps,
  };
}

export function groupByStage(
  steps: readonly ToolingWalkthroughStep[],
): Array<{ stage: ToolingStage; steps: ToolingWalkthroughStep[] }> {
  return STAGE_ORDER.map((stage) => ({
    stage,
    steps: steps.filter((step) => step.stage === stage),
  }));
}

export function computeProgress(steps: readonly ToolingWalkthroughStep[]): number {
  if (steps.length === 0) {
    return 0;
  }
  const done = steps.filter((step) => step.status === 'done').length;
  return Math.round((done / steps.length) * 100);
}

type LoadState =
  | { kind: 'loading' }
  | { kind: 'error'; message: string }
  | { kind: 'ready'; data: ToolingWalkthrough };

export function ReviewToolingWalkthrough(props: ReviewToolingWalkthroughProps): React.ReactElement {
  const { apiClient, toolingId } = props;
  const [state, setState] = React.useState<LoadState>({ kind: 'loading' });

  React.useEffect(() => {
    let cancelled = false;
    setState({ kind: 'loading' });

    const run = async (): Promise<void> => {
      try {
        const id = validateToolingId(toolingId);
        const raw = await apiClient.get<unknown>(WALKTHROUGH_ENDPOINT, {
          query: { toolingId: id },
        });
        const data = validateWalkthrough(raw);
        if (!cancelled) {
          setState({ kind: 'ready', data });
        }
      } catch (error) {
        if (cancelled) {
          return;
        }
        const message =
          error instanceof WalkthroughValidationError
            ? `${error.code}: ${error.message}`
            : error instanceof Error
              ? error.message
              : '加载模具走查失败';
        setState({ kind: 'error', message });
      }
    };

    void run();

    return () => {
      cancelled = true;
    };
  }, [apiClient, toolingId]);

  if (state.kind === 'loading') {
    return React.createElement('div', { 'data-testid': 'walkthrough-loading' }, '加载中…');
  }

  if (state.kind === 'error') {
    return React.createElement(
      'div',
      { 'data-testid': 'walkthrough-error', role: 'alert' },
      state.message,
    );
  }

  const { data } = state;
  const groups = groupByStage(data.steps);
  const progress = computeProgress(data.steps);

  return React.createElement(
    'section',
    { 'data-testid': 'walkthrough-root', 'data-tooling-id': data.toolingId },
    React.createElement(
      'header',
      { 'data-testid': 'walkthrough-header' },
      React.createElement('h2', null, `${data.toolingCode} · ${data.toolingName}`),
      React.createElement(
        'p',
        { 'data-testid': 'walkthrough-progress' },
        `完成度 ${progress}%`,
      ),
    ),
    React.createElement(
      'div',
      { 'data-testid': 'walkthrough-stages' },
      groups.map((group) =>
        React.createElement(
          'section',
          { key: group.stage, 'data-testid': `walkthrough-stage-${group.stage}` },
          React.createElement('h3', null, STAGE_LABEL[group.stage]),
          group.steps.length === 0
            ? React.createElement('p', null, '暂无记录')
            : React.createElement(
                'ul',
                null,
                group.steps.map((step) =>
                  React.createElement(
                    'li',
                    { key: step.id, 'data-testid': `walkthrough-step-${step.id}` },
                    React.createElement('strong', null, step.title),
                    React.createElement(
                      'span',
                      { 'data-status': step.status },
                      ` [${STATUS_LABEL[step.status]}]`,
                    ),
                    React.createElement('p', null, step.description),
                    React.createElement(
                      'small',
                      null,
                      `负责人：${step.owner} · 时间：${step.occurredAt ?? '未记录'}`,
                    ),
                  ),
                ),
              ),
        ),
      ),
    ),
  );
}

export default ReviewToolingWalkthrough;

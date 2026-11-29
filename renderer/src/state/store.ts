/**
 * T-D2-state — 渲染进程状态容器（岗位 / 租户 / 任务上下文）
 *
 * 设计要点：
 * - 纯 TypeScript，无第三方运行时依赖，可在 Electron renderer 与 vitest 中直接使用。
 * - 单一 store 实例 + 订阅机制（subscribe / getSnapshot），便于接入 React useSyncExternalStore。
 * - 所有变更走 action，action 内部做输入校验，非法输入抛 StateError（带错误码）。
 * - 幂等：重复设置相同上下文 / 重复切换同一岗位不产生新快照、不通知订阅者。
 * - 与 T-D1-shell 的 IPC 契约解耦：只暴露可序列化的上下文对象，由 shell 层负责传输。
 */

export type TenantId = string;
export type PostId = string;
export type TaskId = string;

export type StateErrorCode =
  | 'INVALID_TENANT'
  | 'INVALID_POST'
  | 'INVALID_TASK'
  | 'TENANT_REQUIRED'
  | 'POST_NOT_IN_TENANT';

export class StateError extends Error {
  readonly code: StateErrorCode;

  constructor(code: StateErrorCode, message: string) {
    super(message);
    this.name = 'StateError';
    this.code = code;
  }
}

export interface TenantContext {
  readonly tenantId: TenantId;
  readonly tenantName: string;
}

export interface PostContext {
  readonly postId: PostId;
  readonly postName: string;
  readonly tenantId: TenantId;
}

export interface TaskContext {
  readonly taskId: TaskId;
  readonly title: string;
  readonly tenantId: TenantId;
  readonly postId: PostId;
}

export interface DesktopState {
  readonly tenant: TenantContext | null;
  readonly post: PostContext | null;
  readonly task: TaskContext | null;
  readonly revision: number;
}

export type Listener = (state: DesktopState) => void;

export interface Unsubscribe {
  (): void;
}

export interface SetTenantInput {
  tenantId: TenantId;
  tenantName: string;
}

export interface SetPostInput {
  postId: PostId;
  postName: string;
}

export interface SetTaskInput {
  taskId: TaskId;
  title: string;
}

const ID_PATTERN = /^[A-Za-z0-9][A-Za-z0-9._:-]{0,127}$/;

function assertId(value: unknown, code: StateErrorCode, field: string): string {
  if (typeof value !== 'string') {
    throw new StateError(code, field + ' must be a string');
  }
  const trimmed = value.trim();
  if (!ID_PATTERN.test(trimmed)) {
    throw new StateError(code, field + ' has invalid format: ' + JSON.stringify(value));
  }
  return trimmed;
}

function assertName(value: unknown, code: StateErrorCode, field: string): string {
  if (typeof value !== 'string') {
    throw new StateError(code, field + ' must be a string');
  }
  const trimmed = value.trim();
  if (trimmed.length === 0 || trimmed.length > 256) {
    throw new StateError(code, field + ' must be 1..256 chars');
  }
  return trimmed;
}

const INITIAL_STATE: DesktopState = Object.freeze({
  tenant: null,
  post: null,
  task: null,
  revision: 0,
});

export class DesktopStore {
  private state: DesktopState = INITIAL_STATE;
  private readonly listeners = new Set<Listener>();

  getSnapshot(): DesktopState {
    return this.state;
  }

  subscribe(listener: Listener): Unsubscribe {
    if (typeof listener !== 'function') {
      throw new StateError('INVALID_TASK', 'listener must be a function');
    }
    this.listeners.add(listener);
    return () => {
      this.listeners.delete(listener);
    };
  }

  /**
   * 设置当前租户。切换租户会清空岗位与任务上下文（跨租户不可复用）。
   * 幂等：同一租户重复设置不产生新快照。
   */
  setTenant(input: SetTenantInput): DesktopState {
    if (input === null || typeof input !== 'object') {
      throw new StateError('INVALID_TENANT', 'tenant input must be an object');
    }
    const tenantId = assertId(input.tenantId, 'INVALID_TENANT', 'tenantId');
    const tenantName = assertName(input.tenantName, 'INVALID_TENANT', 'tenantName');

    const current = this.state.tenant;
    if (current !== null && current.tenantId === tenantId && current.tenantName === tenantName) {
      return this.state;
    }

    const next: DesktopState = Object.freeze({
      tenant: Object.freeze({ tenantId, tenantName }),
      post: null,
      task: null,
      revision: this.state.revision + 1,
    });
    return this.commit(next);
  }

  /**
   * 设置当前岗位。必须已有租户，且岗位归属该租户。
   * 切换岗位会清空任务上下文。
   */
  setPost(input: SetPostInput): DesktopState {
    if (input === null || typeof input !== 'object') {
      throw new StateError('INVALID_POST', 'post input must be an object');
    }
    const postId = assertId(input.postId, 'INVALID_POST', 'postId');
    const postName = assertName(input.postName, 'INVALID_POST', 'postName');

    const tenant = this.state.tenant;
    if (tenant === null) {
      throw new StateError('TENANT_REQUIRED', 'tenant must be set before post');
    }

    const current = this.state.post;
    if (
      current !== null &&
      current.postId === postId &&
      current.postName === postName &&
      current.tenantId === tenant.tenantId
    ) {
      return this.state;
    }

    const next: DesktopState = Object.freeze({
      tenant,
      post: Object.freeze({ postId, postName, tenantId: tenant.tenantId }),
      task: null,
      revision: this.state.revision + 1,
    });
    return this.commit(next);
  }

  /**
   * 设置当前任务上下文。必须已有租户与岗位。
   */
  setTask(input: SetTaskInput): DesktopState {
    if (input === null || typeof input !== 'object') {
      throw new StateError('INVALID_TASK', 'task input must be an object');
    }
    const taskId = assertId(input.taskId, 'INVALID_TASK', 'taskId');
    const title = assertName(input.title, 'INVALID_TASK', 'title');

    const tenant = this.state.tenant;
    const post = this.state.post;
    if (tenant === null) {
      throw new StateError('TENANT_REQUIRED', 'tenant must be set before task');
    }
    if (post === null) {
      throw new StateError('POST_NOT_IN_TENANT', 'post must be set before task');
    }

    const current = this.state.task;
    if (
      current !== null &&
      current.taskId === taskId &&
      current.title === title &&
      current.tenantId === tenant.tenantId &&
      current.postId === post.postId
    ) {
      return this.state;
    }

    const next: DesktopState = Object.freeze({
      tenant,
      post,
      task: Object.freeze({
        taskId,
        title,
        tenantId: tenant.tenantId,
        postId: post.postId,
      }),
      revision: this.state.revision + 1,
    });
    return this.commit(next);
  }

  /** 清空任务上下文（保留租户与岗位）。 */
  clearTask(): DesktopState {
    if (this.state.task === null) {
      return this.state;
    }
    const next: DesktopState = Object.freeze({
      tenant: this.state.tenant,
      post: this.state.post,
      task: null,
      revision: this.state.revision + 1,
    });
    return this.commit(next);
  }

  /** 重置为初始状态（登出等场景）。 */
  reset(): DesktopState {
    if (this.state === INITIAL_STATE) {
      return this.state;
    }
    const next: DesktopState = Object.freeze({
      tenant: null,
      post: null,
      task: null,
      revision: this.state.revision + 1,
    });
    return this.commit(next);
  }

  private commit(next: DesktopState): DesktopState {
    this.state = next;
    for (const listener of Array.from(this.listeners)) {
      listener(next);
    }
    return next;
  }
}

export function createDesktopStore(): DesktopStore {
  return new DesktopStore();
}

export const desktopStore = createDesktopStore();

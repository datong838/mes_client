/**
 * T-F5-handoff-chain
 * 模块: TNET / 域: framework
 *
 * 跨岗接续时间线 + 链路导航。
 * 复用原型 src/shared 的跨岗公共工作区语义：一个 handoff chain 由若干
 * handoff 节点组成，每个节点记录「从哪个岗位/工作区交接到哪个岗位/工作区」、
 * 时间戳、状态与备注。本模块提供：
 *   - 输入校验（严格错误码）
 *   - 幂等提交（同一 chainId + nodeId 重复提交返回既有节点）
 *   - 时间线构建（按时间排序、状态归一）
 *   - 链路导航（上一跳 / 下一跳 / 跳转定位）
 *
 * 纯内存实现，无外部依赖，可在 renderer 与测试中直接使用。
 */

export type HandoffStatus = 'pending' | 'accepted' | 'rejected' | 'completed';

export interface HandoffWorkspaceRef {
  /** 工作区标识，例如 "src/shared" 或跨岗公共工作区 id */
  readonly workspaceId: string;
  /** 岗位标识，例如 "frontend" / "backend" */
  readonly roleId: string;
}

export interface HandoffNodeInput {
  /** 链路 id，同一业务链路的多个节点共享 */
  readonly chainId: string;
  /** 节点 id，链路内唯一，用于幂等 */
  readonly nodeId: string;
  /** 交接发起方 */
  readonly from: HandoffWorkspaceRef;
  /** 交接接收方 */
  readonly to: HandoffWorkspaceRef;
  /** 交接发生时间（ISO 字符串或毫秒时间戳） */
  readonly at: string | number;
  /** 状态，缺省 pending */
  readonly status?: HandoffStatus;
  /** 备注 */
  readonly note?: string;
}

export interface HandoffNode {
  readonly chainId: string;
  readonly nodeId: string;
  readonly from: HandoffWorkspaceRef;
  readonly to: HandoffWorkspaceRef;
  /** 归一化后的毫秒时间戳 */
  readonly at: number;
  readonly status: HandoffStatus;
  readonly note: string;
}

export interface HandoffTimelineEntry {
  readonly index: number;
  readonly node: HandoffNode;
  /** 相对链路起点的耗时（毫秒） */
  readonly elapsedMs: number;
}

export interface HandoffChain {
  readonly chainId: string;
  readonly nodes: readonly HandoffNode[];
  readonly timeline: readonly HandoffTimelineEntry[];
  readonly startedAt: number;
  readonly endedAt: number;
  readonly durationMs: number;
}

export interface HandoffNavigation {
  readonly chainId: string;
  readonly currentIndex: number;
  readonly total: number;
  readonly current: HandoffNode | null;
  readonly previous: HandoffNode | null;
  readonly next: HandoffNode | null;
  readonly canGoPrevious: boolean;
  readonly canGoNext: boolean;
}

export type HandoffErrorCode =
  | 'INVALID_INPUT'
  | 'INVALID_CHAIN_ID'
  | 'INVALID_NODE_ID'
  | 'INVALID_WORKSPACE'
  | 'INVALID_TIME'
  | 'INVALID_STATUS'
  | 'CHAIN_NOT_FOUND'
  | 'NODE_NOT_FOUND'
  | 'CHAIN_CONFLICT';

export interface HandoffError {
  readonly ok: false;
  readonly code: HandoffErrorCode;
  readonly message: string;
}

export interface HandoffOk<T> {
  readonly ok: true;
  readonly value: T;
}

export type HandoffResult<T> = HandoffOk<T> | HandoffError;

export interface SubmitOutcome {
  readonly node: HandoffNode;
  /** true 表示本次为重复提交，返回既有节点 */
  readonly duplicate: boolean;
}

const STATUS_SET: ReadonlySet<string> = new Set<HandoffStatus>([
  'pending',
  'accepted',
  'rejected',
  'completed',
]);

function fail(code: HandoffErrorCode, message: string): HandoffError {
  return { ok: false, code, message };
}

function isNonEmptyString(v: unknown): v is string {
  return typeof v === 'string' && v.trim().length > 0;
}

function normalizeTime(at: string | number): number | null {
  if (typeof at === 'number') {
    return Number.isFinite(at) && at >= 0 ? Math.floor(at) : null;
  }
  if (typeof at === 'string') {
    const trimmed = at.trim();
    if (trimmed.length === 0) return null;
    const parsed = Date.parse(trimmed);
    if (Number.isNaN(parsed)) return null;
    return parsed;
  }
  return null;
}

function validateWorkspaceRef(
  ref: unknown,
  field: string,
): HandoffError | null {
  if (ref === null || typeof ref !== 'object') {
    return fail('INVALID_WORKSPACE', `${field} 必须是对象`);
  }
  const r = ref as Record<string, unknown>;
  if (!isNonEmptyString(r['workspaceId'])) {
    return fail('INVALID_WORKSPACE', `${field}.workspaceId 必须是非空字符串`);
  }
  if (!isNonEmptyString(r['roleId'])) {
    return fail('INVALID_WORKSPACE', `${field}.roleId 必须是非空字符串`);
  }
  return null;
}

/**
 * 校验并归一化输入节点。
 */
export function normalizeNodeInput(
  input: unknown,
): HandoffResult<HandoffNode> {
  if (input === null || typeof input !== 'object') {
    return fail('INVALID_INPUT', '输入必须是对象');
  }
  const raw = input as Record<string, unknown>;

  if (!isNonEmptyString(raw['chainId'])) {
    return fail('INVALID_CHAIN_ID', 'chainId 必须是非空字符串');
  }
  if (!isNonEmptyString(raw['nodeId'])) {
    return fail('INVALID_NODE_ID', 'nodeId 必须是非空字符串');
  }

  const fromErr = validateWorkspaceRef(raw['from'], 'from');
  if (fromErr) return fromErr;
  const toErr = validateWorkspaceRef(raw['to'], 'to');
  if (toErr) return toErr;

  const at = normalizeTime(raw['at'] as string | number);
  if (at === null) {
    return fail('INVALID_TIME', 'at 必须是合法的 ISO 时间或非负毫秒时间戳');
  }

  let status: HandoffStatus = 'pending';
  if (raw['status'] !== undefined) {
    if (typeof raw['status'] !== 'string' || !STATUS_SET.has(raw['status'])) {
      return fail('INVALID_STATUS', `status 必须是 ${[...STATUS_SET].join('/')}`);
    }
    status = raw['status'] as HandoffStatus;
  }

  let note = '';
  if (raw['note'] !== undefined) {
    if (typeof raw['note'] !== 'string') {
      return fail('INVALID_INPUT', 'note 必须是字符串');
    }
    note = raw['note'];
  }

  const from = raw['from'] as HandoffWorkspaceRef;
  const to = raw['to'] as HandoffWorkspaceRef;

  return {
    ok: true,
    value: {
      chainId: raw['chainId'] as string,
      nodeId: raw['nodeId'] as string,
      from: { workspaceId: from.workspaceId, roleId: from.roleId },
      to: { workspaceId: to.workspaceId, roleId: to.roleId },
      at,
      status,
      note,
    },
  };
}

function compareNodes(a: HandoffNode, b: HandoffNode): number {
  if (a.at !== b.at) return a.at - b.at;
  return a.nodeId < b.nodeId ? -1 : a.nodeId > b.nodeId ? 1 : 0;
}

/**
 * 跨岗接续链路存储 + 时间线 + 导航。
 */
export class HandoffChainStore {
  private readonly chains = new Map<string, Map<string, HandoffNode>>();

  /**
   * 提交一个交接节点。同一 chainId + nodeId 重复提交返回既有节点（幂等）。
   */
  submit(input: unknown): HandoffResult<SubmitOutcome> {
    const normalized = normalizeNodeInput(input);
    if (!normalized.ok) return normalized;
    const node = normalized.value;

    let chain = this.chains.get(node.chainId);
    if (!chain) {
      chain = new Map<string, HandoffNode>();
      this.chains.set(node.chainId, chain);
    }

    const existing = chain.get(node.nodeId);
    if (existing) {
      return { ok: true, value: { node: existing, duplicate: true } };
    }

    chain.set(node.nodeId, node);
    return { ok: true, value: { node, duplicate: false } };
  }

  /**
   * 获取链路（按时间排序 + 时间线）。
   */
  getChain(chainId: unknown): HandoffResult<HandoffChain> {
    if (!isNonEmptyString(chainId)) {
      return fail('INVALID_CHAIN_ID', 'chainId 必须是非空字符串');
    }
    const chain = this.chains.get(chainId);
    if (!chain || chain.size === 0) {
      return fail('CHAIN_NOT_FOUND', `链路 ${chainId} 不存在`);
    }

    const nodes = [...chain.values()].sort(compareNodes);
    const startedAt = nodes[0]!.at;
    const endedAt = nodes[nodes.length - 1]!.at;
    const timeline: HandoffTimelineEntry[] = nodes.map((node, index) => ({
      index,
      node,
      elapsedMs: node.at - startedAt,
    }));

    return {
      ok: true,
      value: {
        chainId,
        nodes,
        timeline,
        startedAt,
        endedAt,
        durationMs: endedAt - startedAt,
      },
    };
  }

  /**
   * 链路导航：定位到指定节点，返回上一跳 / 下一跳。
   */
  navigate(chainId: unknown, nodeId: unknown): HandoffResult<HandoffNavigation> {
    const chainRes = this.getChain(chainId);
    if (!chainRes.ok) return chainRes;
    const chain = chainRes.value;

    if (!isNonEmptyString(nodeId)) {
      return fail('INVALID_NODE_ID', 'nodeId 必须是非空字符串');
    }

    const currentIndex = chain.nodes.findIndex((n) => n.nodeId === nodeId);
    if (currentIndex < 0) {
      return fail('NODE_NOT_FOUND', `节点 ${nodeId} 不在链路 ${chain.chainId} 中`);
    }

    const current = chain.nodes[currentIndex]!;
    const previous = currentIndex > 0 ? chain.nodes[currentIndex - 1]! : null;
    const next =
      currentIndex < chain.nodes.length - 1
        ? chain.nodes[currentIndex + 1]!
        : null;

    return {
      ok: true,
      value: {
        chainId: chain.chainId,
        currentIndex,
        total: chain.nodes.length,
        current,
        previous,
        next,
        canGoPrevious: previous !== null,
        canGoNext: next !== null,
      },
    };
  }

  /**
   * 列出所有链路 id。
   */
  listChains(): readonly string[] {
    return [...this.chains.keys()].sort();
  }

  /**
   * 清空（测试用）。
   */
  clear(): void {
    this.chains.clear();
  }
}

/**
 * 便捷函数：从节点数组直接构建时间线（不经过存储）。
 */
export function buildTimeline(
  nodes: readonly HandoffNode[],
): HandoffResult<readonly HandoffTimelineEntry[]> {
  if (!Array.isArray(nodes) || nodes.length === 0) {
    return fail('INVALID_INPUT', 'nodes 必须是非空数组');
  }
  const sorted = [...nodes].sort(compareNodes);
  const startedAt = sorted[0]!.at;
  return {
    ok: true,
    value: sorted.map((node, index) => ({
      index,
      node,
      elapsedMs: node.at - startedAt,
    })),
  };
}

export default HandoffChainStore;

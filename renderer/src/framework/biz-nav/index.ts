/**
 * F.biz-nav — 业务链路导航 + 业务目录（模块 TNET / 域 framework）
 *
 * 复用原型 src/shared 的业务链路定义，并向渲染层暴露：
 *  - 业务链路导航：按链路 + 岗位返回可见节点顺序与入口节点
 *  - 业务目录：链路摘要 + 跨岗公共工作区聚合，支持岗位过滤与关键字检索
 *  - 注册能力：业务链路 / 跨岗公共工作区（重复提交幂等）
 *
 * 分层（合并在本文件内）：
 *  - handler：normalize* 入参校验 + BizNavService 公共方法编排 + BizNavError 错误码
 *  - service：链路导航、目录聚合、搜索等业务逻辑
 *  - repo：createInMemoryBizNavRepo 数据访问（内存注册表，可替换为真实数据源）
 */

/* =========================== 错误码 =========================== */

export type BizNavErrorCode =
  | 'INVALID_ARGUMENT'
  | 'CHAIN_NOT_FOUND'
  | 'NODE_NOT_FOUND'
  | 'WORKSPACE_NOT_FOUND'
  | 'CONFLICT';

export class BizNavError extends Error {
  public readonly code: BizNavErrorCode;
  public readonly details: Readonly<Record<string, unknown>>;

  public constructor(
    code: BizNavErrorCode,
    message: string,
    details: Readonly<Record<string, unknown>> = {}
  ) {
    super(message);
    this.name = 'BizNavError';
    this.code = code;
    this.details = details;
  }
}

/* =========================== 领域类型 =========================== */

export interface BusinessNode {
  readonly id: string;
  readonly name: string;
  readonly module: string;
  readonly route: string;
  readonly roles: readonly string[];
  readonly dependsOn?: readonly string[];
}

export interface BusinessChain {
  readonly id: string;
  readonly name: string;
  readonly description?: string;
  readonly nodes: readonly BusinessNode[];
}

export interface WorkspaceEntry {
  readonly id: string;
  readonly name: string;
  readonly chainId: string;
  readonly shared: boolean;
  readonly roles: readonly string[];
}

export interface BizCatalogData {
  readonly chains: readonly BusinessChain[];
  readonly workspaces: readonly WorkspaceEntry[];
}

export interface ChainSummary {
  readonly id: string;
  readonly name: string;
  readonly description?: string;
  readonly nodeCount: number;
  readonly modules: readonly string[];
}

export interface NavigateResult {
  readonly chainId: string;
  readonly chainName: string;
  readonly description?: string;
  readonly entryNodeId: string;
  readonly nodes: readonly BusinessNode[];
}

export interface CatalogView {
  readonly role?: string;
  readonly keyword?: string;
  readonly chains: readonly ChainSummary[];
  readonly workspaces: readonly WorkspaceEntry[];
}

export interface SearchHit {
  readonly kind: 'chain' | 'node' | 'workspace';
  readonly id: string;
  readonly name: string;
  readonly chainId?: string;
  readonly route?: string;
}

/* ======================= 入参校验（handler） ======================= */

function isPlainObject(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

function asRecord(input: unknown, target: string): Record<string, unknown> {
  if (input === undefined || input === null) {
    return {};
  }
  if (!isPlainObject(input)) {
    throw new BizNavError('INVALID_ARGUMENT', `${target} 入参必须为对象`, { target });
  }
  return input;
}

function requireObject(input: unknown, target: string): Record<string, unknown> {
  if (!isPlainObject(input)) {
    throw new BizNavError('INVALID_ARGUMENT', `${target} 必须为对象`, { target });
  }
  return input;
}

function requireString(source: Record<string, unknown>, field: string): string {
  const value = source[field];
  if (typeof value !== 'string') {
    throw new BizNavError('INVALID_ARGUMENT', `字段 ${field} 必须为字符串`, { field });
  }
  const trimmed = value.trim();
  if (trimmed === '') {
    throw new BizNavError('INVALID_ARGUMENT', `字段 ${field} 不能为空字符串`, { field });
  }
  return trimmed;
}

function optionalString(source: Record<string, unknown>, field: string): string | undefined {
  const value = source[field];
  if (value === undefined || value === null) {
    return undefined;
  }
  if (typeof value !== 'string') {
    throw new BizNavError('INVALID_ARGUMENT', `字段 ${field} 必须为字符串`, { field });
  }
  const trimmed = value.trim();
  if (trimmed === '') {
    throw new BizNavError('INVALID_ARGUMENT', `字段 ${field} 不能为空字符串`, { field });
  }
  return trimmed;
}

function requireStringArray(
  source: Record<string, unknown>,
  field: string,
  allowEmpty = false
): string[] {
  const value = source[field];
  if (!Array.isArray(value)) {
    throw new BizNavError('INVALID_ARGUMENT', `字段 ${field} 必须为字符串数组`, { field });
  }
  const items: readonly unknown[] = value;
  const result: string[] = [];
  for (const item of items) {
    if (typeof item !== 'string' || item.trim() === '') {
      throw new BizNavError('INVALID_ARGUMENT', `字段 ${field} 的元素必须为非空字符串`, { field });
    }
    result.push(item.trim());
  }
  if (!allowEmpty && result.length === 0) {
    throw new BizNavError('INVALID_ARGUMENT', `字段 ${field} 不能为空数组`, { field });
  }
  return result;
}

function normalizeNode(raw: unknown, index: number): BusinessNode {
  const record = requireObject(raw, `nodes[${index}]`);
  const id = requireString(record, 'id');
  const name = requireString(record, 'name');
  const moduleId = requireString(record, 'module');
  const route = requireString(record, 'route');
  if (!route.startsWith('/')) {
    throw new BizNavError('INVALID_ARGUMENT', `字段 route 必须以 / 开头: ${route}`, { route });
  }
  const roles = requireStringArray(record, 'roles');
  const rawDependsOn = record['dependsOn'];
  const dependsOn =
    rawDependsOn === undefined || rawDependsOn === null
      ? undefined
      : requireStringArray(record, 'dependsOn');
  return dependsOn === undefined
    ? { id, name, module: moduleId, route, roles }
    : { id, name, module: moduleId, route, roles, dependsOn };
}

function normalizeRegisterChainInput(rawInput: unknown): BusinessChain {
  const record = asRecord(rawInput, 'registerChain');
  const id = requireString(record, 'id');
  const name = requireString(record, 'name');
  const description = optionalString(record, 'description');
  const rawNodes = record['nodes'];
  if (!Array.isArray(rawNodes) || rawNodes.length === 0) {
    throw new BizNavError('INVALID_ARGUMENT', '字段 nodes 必须为非空数组', { field: 'nodes' });
  }
  const nodeInputs: readonly unknown[] = rawNodes;
  const nodes: BusinessNode[] = nodeInputs.map((item: unknown, index: number) =>
    normalizeNode(item, index)
  );
  const nodeIds = new Set<string>();
  for (const node of nodes) {
    if (nodeIds.has(node.id)) {
      throw new BizNavError('INVALID_ARGUMENT', `节点 id 重复: ${node.id}`, { nodeId: node.id });
    }
    nodeIds.add(node.id);
  }
  for (const node of nodes) {
    for (const dependency of node.dependsOn ?? []) {
      if (!nodeIds.has(dependency)) {
        throw new BizNavError('INVALID_ARGUMENT', `节点 ${node.id} 依赖的节点不存在: ${dependency}`, {
          nodeId: node.id,
          dependsOn: dependency
        });
      }
    }
  }
  return description === undefined
    ? { id, name, nodes }
    : { id, name, description, nodes };
}

function normalizeRegisterWorkspaceInput(rawInput: unknown): WorkspaceEntry {
  const record = asRecord(rawInput, 'registerWorkspace');
  const id = requireString(record, 'id');
  const name = requireString(record, 'name');
  const chainId = requireString(record, 'chainId');
  const roles = requireStringArray(record, 'roles');
  const rawShared = record['shared'];
  if (rawShared !== undefined && rawShared !== null && typeof rawShared !== 'boolean') {
    throw new BizNavError('INVALID_ARGUMENT', '字段 shared 必须为布尔值', { field: 'shared' });
  }
  const shared = rawShared === true;
  return { id, name, chainId, shared, roles };
}

function normalizeCatalogQuery(rawInput: unknown): { role?: string; keyword?: string } {
  const record = asRecord(rawInput, 'catalog');
  const role = optionalString(record, 'role');
  const keyword = optionalString(record, 'keyword');
  const query: { role?: string; keyword?: string } = {};
  if (role !== undefined) {
    query.role = role;
  }
  if (keyword !== undefined) {
    query.keyword = keyword;
  }
  return query;
}

function normalizeChainScopedInput(
  rawInput: unknown,
  target: string
): { chainId: string; role?: string } {
  const record = asRecord(rawInput, target);
  const chainId = requireString(record, 'chainId');
  const role = optionalString(record, 'role');
  return role === undefined ? { chainId } : { chainId, role };
}

function normalizeWorkspaceQueryInput(
  rawInput: unknown
): { workspaceId: string; role?: string } {
  const record = asRecord(rawInput, 'getWorkspace');
  const workspaceId = requireString(record, 'workspaceId');
  const role = optionalString(record, 'role');
  return role === undefined ? { workspaceId } : { workspaceId, role };
}

function normalizeSearchInput(rawInput: unknown): { keyword: string; role?: string } {
  const record = asRecord(rawInput, 'search');
  const keyword = requireString(record, 'keyword');
  const role = optionalString(record, 'role');
  return role === undefined ? { keyword } : { keyword, role };
}

/* =========================== 工具函数 =========================== */

function chainSignature(chain: BusinessChain): string {
  return JSON.stringify({
    id: chain.id,
    name: chain.name,
    description: chain.description ?? null,
    nodes: chain.nodes.map((node) => ({
      id: node.id,
      name: node.name,
      module: node.module,
      route: node.route,
      roles: [...node.roles].sort(),
      dependsOn: node.dependsOn === undefined ? [] : [...node.dependsOn].sort()
    }))
  });
}

function workspaceSignature(entry: WorkspaceEntry): string {
  return JSON.stringify({
    id: entry.id,
    name: entry.name,
    chainId: entry.chainId,
    shared: entry.shared,
    roles: [...entry.roles].sort()
  });
}

function matchesText(value: string, needle: string): boolean {
  return value.toLowerCase().includes(needle);
}

function chainMatchesKeyword(chain: ChainSummary, needle: string): boolean {
  if (matchesText(chain.id, needle) || matchesText(chain.name, needle)) {
    return true;
  }
  if (chain.description !== undefined && matchesText(chain.description, needle)) {
    return true;
  }
  return chain.modules.some((moduleId) => matchesText(moduleId, needle));
}

/* =========================== 数据访问（repo） =========================== */

export interface BizNavRepo {
  listChains(): readonly BusinessChain[];
  findChain(chainId: string): BusinessChain | undefined;
  saveChain(chain: BusinessChain): void;
  listWorkspaces(): readonly WorkspaceEntry[];
  findWorkspace(workspaceId: string): WorkspaceEntry | undefined;
  saveWorkspace(entry: WorkspaceEntry): void;
  reset(): void;
}

export function createInMemoryBizNavRepo(
  seed: BizCatalogData = { chains: [], workspaces: [] }
): BizNavRepo {
  const chainStore = new Map<string, BusinessChain>();
  const workspaceStore = new Map<string, WorkspaceEntry>();

  const seedCatalog = (catalog: BizCatalogData): void => {
    for (const chain of catalog.chains) {
      chainStore.set(chain.id, chain);
    }
    for (const entry of catalog.workspaces) {
      workspaceStore.set(entry.id, entry);
    }
  };

  seedCatalog(seed);

  return {
    listChains: () => Array.from(chainStore.values()),
    findChain: (chainId: string) => chainStore.get(chainId),
    saveChain: (chain: BusinessChain) => {
      chainStore.set(chain.id, chain);
    },
    listWorkspaces: () => Array.from(workspaceStore.values()),
    findWorkspace: (workspaceId: string) => workspaceStore.get(workspaceId),
    saveWorkspace: (entry: WorkspaceEntry) => {
      workspaceStore.set(entry.id, entry);
    },
    reset: () => {
      chainStore.clear();
      workspaceStore.clear();
      seedCatalog(seed);
    }
  };
}

/* ==================== 原型 src/shared 复用的业务目录种子 ==================== */

export const SHARED_PROTOTYPE_CATALOG: BizCatalogData = {
  chains: [
    {
      id: 'chain-procure-to-pay',
      name: '采购到付款',
      description: '采购申请 → 采购订单 → 收货入库 → 付款结算',
      nodes: [
        {
          id: 'node-purchase-request',
          name: '采购申请',
          module: 'TNET',
          route: '/tnet/purchase/request',
          roles: ['buyer', 'planner']
        },
        {
          id: 'node-purchase-order',
          name: '采购订单',
          module: 'TNET',
          route: '/tnet/purchase/order',
          roles: ['buyer'],
          dependsOn: ['node-purchase-request']
        },
        {
          id: 'node-goods-receipt',
          name: '收货入库',
          module: 'TNET',
          route: '/tnet/warehouse/receipt',
          roles: ['buyer', 'warehouse'],
          dependsOn: ['node-purchase-order']
        },
        {
          id: 'node-payment-settlement',
          name: '付款结算',
          module: 'TNET',
          route: '/tnet/finance/payment',
          roles: ['finance'],
          dependsOn: ['node-goods-receipt']
        }
      ]
    },
    {
      id: 'chain-order-to-delivery',
      name: '订单到交付',
      description: '销售订单 → 生产排程 → 出库发运 → 客户签收',
      nodes: [
        {
          id: 'node-sales-order',
          name: '销售订单',
          module: 'TNET',
          route: '/tnet/sales/order',
          roles: ['sales', 'planner']
        },
        {
          id: 'node-production-schedule',
          name: '生产排程',
          module: 'TNET',
          route: '/tnet/production/schedule',
          roles: ['planner', 'warehouse'],
          dependsOn: ['node-sales-order']
        },
        {
          id: 'node-outbound-shipment',
          name: '出库发运',
          module: 'TNET',
          route: '/tnet/warehouse/shipment',
          roles: ['warehouse'],
          dependsOn: ['node-production-schedule']
        },
        {
          id: 'node-customer-receipt',
          name: '客户签收',
          module: 'TNET',
          route: '/tnet/sales/receipt',
          roles: ['sales'],
          dependsOn: ['node-outbound-shipment']
        }
      ]
    }
  ],
  workspaces: [
    {
      id: 'ws-shared-planning',
      name: '跨岗公共工作区 · 计划协同',
      chainId: 'chain-procure-to-pay',
      shared: true,
      roles: ['buyer', 'planner', 'warehouse', 'finance']
    },
    {
      id: 'ws-shared-delivery',
      name: '跨岗公共工作区 · 交付跟踪',
      chainId: 'chain-order-to-delivery',
      shared: true,
      roles: ['sales', 'planner', 'warehouse']
    }
  ]
};

/* =========================== 业务服务 =========================== */

export class BizNavService {
  private readonly repo: BizNavRepo;

  public constructor(repo?: BizNavRepo) {
    this.repo = repo ?? createInMemoryBizNavRepo(SHARED_PROTOTYPE_CATALOG);
  }

  public reset(): void {
    this.repo.reset();
  }

  public registerChain(rawInput: unknown): BusinessChain {
    const input = normalizeRegisterChainInput(rawInput);
    const existing = this.repo.findChain(input.id);
    if (existing !== undefined) {
      if (chainSignature(existing) !== chainSignature(input)) {
        throw new BizNavError('CONFLICT', `业务链路 ${input.id} 已存在且内容不一致`, {
          chainId: input.id
        });
      }
      return existing;
    }
    this.repo.saveChain(input);
    return input;
  }

  public registerWorkspace(rawInput: unknown): WorkspaceEntry {
    const input = normalizeRegisterWorkspaceInput(rawInput);
    if (this.repo.findChain(input.chainId) === undefined) {
      throw new BizNavError('CHAIN_NOT_FOUND', `业务链路不存在: ${input.chainId}`, {
        chainId: input.chainId
      });
    }
    const existing = this.repo.findWorkspace(input.id);
    if (existing !== undefined) {
      if (workspaceSignature(existing) !== workspaceSignature(input)) {
        throw new BizNavError('CONFLICT', `工作区 ${input.id} 已存在且内容不一致`, {
          workspaceId: input.id
        });
      }
      return existing;
    }
    this.repo.saveWorkspace(input);
    return input;
  }

  public getChain(rawInput: unknown): BusinessChain {
    const record = asRecord(rawInput, 'getChain');
    const chainId = requireString(record, 'chainId');
    const chain = this.repo.findChain(chainId);
    if (chain === undefined) {
      throw new BizNavError('CHAIN_NOT_FOUND', `业务链路不存在: ${chainId}`, { chainId });
    }
    return chain;
  }

  public getWorkspace(rawInput: unknown): WorkspaceEntry {
    const input = normalizeWorkspaceQueryInput(rawInput);
    const entry = this.repo.findWorkspace(input.workspaceId);
    if (entry === undefined) {
      throw new BizNavError('WORKSPACE_NOT_FOUND', `工作区不存在: ${input.workspaceId}`, {
        workspaceId: input.workspaceId
      });
    }
    if (input.role !== undefined && !entry.roles.includes(input.role)) {
      throw new BizNavError(
        'WORKSPACE_NOT_FOUND',
        `岗位 ${input.role} 无权访问工作区 ${input.workspaceId}`,
        { workspaceId: input.workspaceId, role: input.role }
      );
    }
    return entry;
  }

  public navigate(rawInput: unknown): NavigateResult {
    const input = normalizeChainScopedInput(rawInput, 'navigate');
    const chain = this.repo.findChain(input.chainId);
    if (chain === undefined) {
      throw new BizNavError('CHAIN_NOT_FOUND', `业务链路不存在: ${input.chainId}`, {
        chainId: input.chainId
      });
    }
    const role = input.role;
    const nodes =
      role === undefined
        ? chain.nodes.slice()
        : chain.nodes.filter((node) => node.roles.includes(role));
    const entry = nodes[0];
    if (entry === undefined) {
      throw new BizNavError('NODE_NOT_FOUND', `链路 ${chain.id} 在该岗位下没有可见节点`, {
        chainId: chain.id,
        role: role ?? null
      });
    }
    const description = chain.description;
    return description === undefined
      ? { chainId: chain.id, chainName: chain.name, entryNodeId: entry.id, nodes }
      : {
          chainId: chain.id,
          chainName: chain.name,
          description,
          entryNodeId: entry.id,
          nodes
        };
  }

  public listChains(rawInput?: unknown): readonly ChainSummary[] {
    const query = normalizeCatalogQuery(rawInput);
    return this.buildChainSummaries(query.role);
  }

  public catalog(rawInput?: unknown): CatalogView {
    const query = normalizeCatalogQuery(rawInput);
    let chains = this.buildChainSummaries(query.role);
    let workspaces = this.visibleWorkspaces(query.role);
    const keyword = query.keyword;
    if (keyword !== undefined) {
      const needle = keyword.toLowerCase();
      chains = chains.filter((chain) => chainMatchesKeyword(chain, needle));
      const matchedChainIds = new Set(chains.map((chain) => chain.id));
      workspaces = workspaces.filter(
        (entry) =>
          matchesText(entry.name, needle) ||
          matchesText(entry.id, needle) ||
          matchedChainIds.has(entry.chainId)
      );
    }
    const view: {
      role?: string;
      keyword?: string;
      chains: readonly ChainSummary[];
      workspaces: readonly WorkspaceEntry[];
    } = { chains, workspaces };
    if (query.role !== undefined) {
      view.role = query.role;
    }
    if (keyword !== undefined) {
      view.keyword = keyword;
    }
    return view;
  }

  public search(rawInput: unknown): readonly SearchHit[] {
    const input = normalizeSearchInput(rawInput);
    const needle = input.keyword.toLowerCase();
    const targetRole = input.role;
    const hits: SearchHit[] = [];

    for (const chain of this.repo.listChains()) {
      const visibleNodes =
        targetRole === undefined
          ? chain.nodes
          : chain.nodes.filter((node) => node.roles.includes(targetRole));
      if (targetRole !== undefined && visibleNodes.length === 0) {
        continue;
      }
      if (matchesText(chain.id, needle) || matchesText(chain.name, needle)) {
        hits.push({ kind: 'chain', id: chain.id, name: chain.name });
      }
      for (const node of visibleNodes) {
        if (
          matchesText(node.id, needle) ||
          matchesText(node.name, needle) ||
          matchesText(node.route, needle)
        ) {
          hits.push({
            kind: 'node',
            id: node.id,
            name: node.name,
            chainId: chain.id,
            route: node.route
          });
        }
      }
    }

    for (const entry of this.visibleWorkspaces(targetRole)) {
      if (matchesText(entry.id, needle) || matchesText(entry.name, needle)) {
        hits.push({ kind: 'workspace', id: entry.id, name: entry.name, chainId: entry.chainId });
      }
    }

    return hits;
  }

  private buildChainSummaries(role?: string): ChainSummary[] {
    const targetRole = role;
    const summaries: ChainSummary[] = [];
    for (const chain of this.repo.listChains()) {
      const visibleNodes =
        targetRole === undefined
          ? chain.nodes
          : chain.nodes.filter((node) => node.roles.includes(targetRole));
      if (targetRole !== undefined && visibleNodes.length === 0) {
        continue;
      }
      const modules = Array.from(new Set(visibleNodes.map((node) => node.module)));
      const description = chain.description;
      const base = { id: chain.id, name: chain.name, nodeCount: visibleNodes.length, modules };
      const summary: ChainSummary =
        description === undefined ? base : { ...base, description };
      summaries.push(summary);
    }
    summaries.sort((left, right) => left.id.localeCompare(right.id));
    return summaries;
  }

  private visibleWorkspaces(role?: string): WorkspaceEntry[] {
    const entries = [...this.repo.listWorkspaces()];
    const targetRole = role;
    const visible =
      targetRole === undefined
        ? entries
        : entries.filter((entry) => entry.roles.includes(targetRole));
    return visible.slice().sort((left, right) => left.id.localeCompare(right.id));
  }
}

/* =========================== 对外入口 =========================== */

export function createBizNav(repo?: BizNavRepo): BizNavService {
  return new BizNavService(repo);
}

export const bizNav: BizNavService = createBizNav();

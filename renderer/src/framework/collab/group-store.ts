/**
 * Group (conversation) store for the collab framework.
 *
 * Holds group metadata in memory with validated, idempotent upserts and a
 * simple subscription mechanism for the renderer UI layer.
 */

export interface GroupMember {
  readonly userId: string;
  readonly role: 'owner' | 'admin' | 'member';
}

export interface Group {
  readonly id: string;
  readonly name: string;
  readonly members: readonly GroupMember[];
  readonly updatedAt: number;
}

export interface UpsertGroupInput {
  readonly id: string;
  readonly name: string;
  readonly members: readonly GroupMember[];
}

export type GroupStoreErrorCode =
  | 'INVALID_ARGUMENT'
  | 'DUPLICATE_MEMBER'
  | 'GROUP_NOT_FOUND';

export class GroupStoreError extends Error {
  public readonly code: GroupStoreErrorCode;

  constructor(code: GroupStoreErrorCode, message: string) {
    super(message);
    this.name = 'GroupStoreError';
    this.code = code;
  }
}

export interface GroupStoreOptions {
  readonly now?: () => number;
}

const ROLES: readonly GroupMember['role'][] = ['owner', 'admin', 'member'];

function isNonEmptyString(value: unknown): value is string {
  return typeof value === 'string' && value.trim().length > 0;
}

function validateMembers(raw: unknown): readonly GroupMember[] {
  if (!Array.isArray(raw)) {
    throw new GroupStoreError('INVALID_ARGUMENT', 'members must be an array');
  }
  const seen = new Set<string>();
  const members: GroupMember[] = [];
  for (const entry of raw) {
    if (typeof entry !== 'object' || entry === null) {
      throw new GroupStoreError('INVALID_ARGUMENT', 'member must be an object');
    }
    const candidate = entry as Record<string, unknown>;
    if (!isNonEmptyString(candidate['userId'])) {
      throw new GroupStoreError('INVALID_ARGUMENT', 'member.userId is required');
    }
    const role = candidate['role'];
    if (typeof role !== 'string' || !ROLES.includes(role as GroupMember['role'])) {
      throw new GroupStoreError('INVALID_ARGUMENT', `member.role must be one of ${ROLES.join(', ')}`);
    }
    if (seen.has(candidate['userId'])) {
      throw new GroupStoreError('DUPLICATE_MEMBER', `duplicate member ${candidate['userId']}`);
    }
    seen.add(candidate['userId']);
    members.push({ userId: candidate['userId'], role: role as GroupMember['role'] });
  }
  return members;
}

function validateUpsertInput(input: unknown): UpsertGroupInput {
  if (typeof input !== 'object' || input === null) {
    throw new GroupStoreError('INVALID_ARGUMENT', 'group input must be an object');
  }
  const candidate = input as Record<string, unknown>;
  if (!isNonEmptyString(candidate['id'])) {
    throw new GroupStoreError('INVALID_ARGUMENT', 'id is required');
  }
  if (!isNonEmptyString(candidate['name'])) {
    throw new GroupStoreError('INVALID_ARGUMENT', 'name is required');
  }
  return {
    id: candidate['id'],
    name: candidate['name'],
    members: validateMembers(candidate['members']),
  };
}

export class GroupStore {
  private readonly groups = new Map<string, Group>();
  private readonly listeners = new Set<(groups: readonly Group[]) => void>();
  private readonly now: () => number;

  constructor(options: GroupStoreOptions = {}) {
    this.now = options.now ?? (() => Date.now());
  }

  /**
   * Create or update a group. Idempotent: upserting identical content returns
   * the existing group unchanged (no timestamp bump, no notification).
   */
  upsertGroup(input: UpsertGroupInput): Group {
    const validated = validateUpsertInput(input);
    const existing = this.groups.get(validated.id);
    if (existing && this.isSameContent(existing, validated)) {
      return existing;
    }
    const group: Group = {
      id: validated.id,
      name: validated.name,
      members: validated.members,
      updatedAt: this.now(),
    };
    this.groups.set(group.id, group);
    this.notify();
    return group;
  }

  getGroup(id: string): Group | undefined {
    if (!isNonEmptyString(id)) {
      throw new GroupStoreError('INVALID_ARGUMENT', 'id is required');
    }
    return this.groups.get(id);
  }

  requireGroup(id: string): Group {
    const group = this.getGroup(id);
    if (!group) {
      throw new GroupStoreError('GROUP_NOT_FOUND', `group ${id} not found`);
    }
    return group;
  }

  listGroups(): readonly Group[] {
    return Array.from(this.groups.values());
  }

  removeGroup(id: string): boolean {
    if (!isNonEmptyString(id)) {
      throw new GroupStoreError('INVALID_ARGUMENT', 'id is required');
    }
    const removed = this.groups.delete(id);
    if (removed) {
      this.notify();
    }
    return removed;
  }

  /** Subscribe to store changes. Returns an unsubscribe function. */
  subscribe(listener: (groups: readonly Group[]) => void): () => void {
    if (typeof listener !== 'function') {
      throw new GroupStoreError('INVALID_ARGUMENT', 'listener must be a function');
    }
    this.listeners.add(listener);
    return () => {
      this.listeners.delete(listener);
    };
  }

  private isSameContent(existing: Group, input: UpsertGroupInput): boolean {
    if (existing.name !== input.name) {
      return false;
    }
    if (existing.members.length !== input.members.length) {
      return false;
    }
    return existing.members.every((member, index) => {
      const other = input.members[index];
      return other !== undefined && member.userId === other.userId && member.role === other.role;
    });
  }

  private notify(): void {
    const snapshot = this.listGroups();
    for (const listener of this.listeners) {
      listener(snapshot);
    }
  }
}

export function createGroupStore(options: GroupStoreOptions = {}): GroupStore {
  return new GroupStore(options);
}

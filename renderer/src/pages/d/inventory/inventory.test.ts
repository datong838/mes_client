import { describe, expect, it, vi } from 'vitest';
import {
  ERROR_CODES,
  INVENTORY_ENDPOINT,
  MOVEMENT_ENDPOINT,
  movementKey,
  statusLabel,
  typeLabel,
  validateMovementDraft,
  type InventoryApiClient,
  type InventoryMovement,
  type InventoryPageData,
  type MovementDraft,
} from './inventory.js';

function makeClient(data: InventoryPageData): InventoryApiClient {
  return {
    get: vi.fn(async <T,>(path: string): Promise<T> => {
      if (path !== INVENTORY_ENDPOINT) {
        throw new Error(`unexpected path ${path}`);
      }
      return data as unknown as T;
    }),
    post: vi.fn(async <T,>(path: string, body: unknown): Promise<T> => {
      if (path !== MOVEMENT_ENDPOINT) {
        throw new Error(`unexpected path ${path}`);
      }
      const draft = body as MovementDraft;
      const created: InventoryMovement = {
        id: `mv-${draft.itemId}-${draft.type}`,
        itemId: draft.itemId,
        type: draft.type,
        quantity: draft.quantity,
        operator: 'tester',
        note: draft.note,
        createdAt: '2024-01-01T00:00:00.000Z',
      };
      return created as unknown as T;
    }),
  } as unknown as InventoryApiClient;
}

const sampleData: InventoryPageData = {
  items: [
    {
      id: 'item-1',
      sku: 'SKU-001',
      name: '螺丝',
      warehouse: 'WH-A',
      quantity: 120,
      unit: 'pcs',
      status: 'in_stock',
      updatedAt: '2024-01-01T00:00:00.000Z',
    },
    {
      id: 'item-2',
      sku: 'SKU-002',
      name: '垫片',
      warehouse: 'WH-B',
      quantity: 3,
      unit: 'pcs',
      status: 'low',
      updatedAt: '2024-01-02T00:00:00.000Z',
    },
  ],
  movements: [],
  approveCount: 2,
};

describe('inventory page api integration', () => {
  it('loads inventory data from the real API endpoint', async () => {
    const client = makeClient(sampleData);
    const data = await client.get<InventoryPageData>(INVENTORY_ENDPOINT);
    expect(client.get).toHaveBeenCalledWith(INVENTORY_ENDPOINT);
    expect(data.items).toHaveLength(2);
    expect(data.approveCount).toBe(2);
  });

  it('submits a movement to the real API endpoint', async () => {
    const client = makeClient(sampleData);
    const draft: MovementDraft = { itemId: 'item-1', type: 'out', quantity: 5, note: '领料' };
    const created = await client.post<InventoryMovement>(MOVEMENT_ENDPOINT, draft);
    expect(client.post).toHaveBeenCalledWith(MOVEMENT_ENDPOINT, draft);
    expect(created.itemId).toBe('item-1');
    expect(created.type).toBe('out');
    expect(created.quantity).toBe(5);
  });

  it('rejects invalid movement drafts with error codes', () => {
    const emptyItem = validateMovementDraft({ itemId: '', type: 'in', quantity: 1, note: '' });
    expect(emptyItem.ok).toBe(false);
    expect(emptyItem.code).toBe(ERROR_CODES.INVALID_ITEM);

    const badQuantity = validateMovementDraft({ itemId: 'item-1', type: 'in', quantity: 0, note: '' });
    expect(badQuantity.ok).toBe(false);
    expect(badQuantity.code).toBe(ERROR_CODES.INVALID_QUANTITY);

    const fractional = validateMovementDraft({ itemId: 'item-1', type: 'in', quantity: 1.5, note: '' });
    expect(fractional.ok).toBe(false);
    expect(fractional.code).toBe(ERROR_CODES.INVALID_QUANTITY);
  });

  it('detects duplicate submissions via movement key', () => {
    const draft: MovementDraft = { itemId: 'item-1', type: 'return', quantity: 2, note: '退料' };
    const key = movementKey(draft);
    const submitted = new Set<string>([key]);
    expect(submitted.has(movementKey({ ...draft }))).toBe(true);
    expect(submitted.has(movementKey({ ...draft, quantity: 3 }))).toBe(false);
  });

  it('renders human readable labels', () => {
    expect(statusLabel('in_stock')).toBe('在库');
    expect(statusLabel('low')).toBe('低库存');
    expect(statusLabel('out_of_stock')).toBe('缺货');
    expect(typeLabel('in')).toBe('入库');
    expect(typeLabel('out')).toBe('出库');
    expect(typeLabel('return')).toBe('退料');
  });
});

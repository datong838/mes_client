/**
 * T-D2 component-kit — shared renderer component library.
 *
 * Framework-agnostic, dependency-free building blocks for the desktop
 * renderer: table, form, status badge, canvas and action bar. Every
 * component is a pure factory that returns a plain descriptor object so it
 * can be rendered by any view layer (React/Vue/custom) and unit-tested
 * without a DOM.
 *
 * Layering inside this module:
 *   - validation helpers (input validation + error codes)
 *   - service functions (business rules, idempotency)
 *   - component factories (orchestration)
 */

/* ------------------------------------------------------------------ */
/* Error codes                                                         */
/* ------------------------------------------------------------------ */

export const ComponentErrorCode = {
  INVALID_ARGUMENT: 'COMPONENT_INVALID_ARGUMENT',
  DUPLICATE_SUBMIT: 'COMPONENT_DUPLICATE_SUBMIT',
  UNKNOWN_COMPONENT: 'COMPONENT_UNKNOWN',
} as const;

export type ComponentErrorCode =
  (typeof ComponentErrorCode)[keyof typeof ComponentErrorCode];

export class ComponentError extends Error {
  public readonly code: ComponentErrorCode;
  public readonly details?: Record<string, unknown>;

  constructor(
    code: ComponentErrorCode,
    message: string,
    details?: Record<string, unknown>,
  ) {
    super(message);
    this.name = 'ComponentError';
    this.code = code;
    if (details !== undefined) {
      this.details = details;
    }
  }
}

/* ------------------------------------------------------------------ */
/* Validation helpers                                                  */
/* ------------------------------------------------------------------ */

function assertNonEmptyString(value: unknown, field: string): string {
  if (typeof value !== 'string' || value.trim().length === 0) {
    throw new ComponentError(
      ComponentErrorCode.INVALID_ARGUMENT,
      `Field "${field}" must be a non-empty string`,
      { field, value },
    );
  }
  return value;
}

function assertArray<T>(value: unknown, field: string): readonly T[] {
  if (!Array.isArray(value)) {
    throw new ComponentError(
      ComponentErrorCode.INVALID_ARGUMENT,
      `Field "${field}" must be an array`,
      { field },
    );
  }
  return value as readonly T[];
}

function assertObject(value: unknown, field: string): Record<string, unknown> {
  if (typeof value !== 'object' || value === null || Array.isArray(value)) {
    throw new ComponentError(
      ComponentErrorCode.INVALID_ARGUMENT,
      `Field "${field}" must be a plain object`,
      { field },
    );
  }
  return value as Record<string, unknown>;
}

/* ------------------------------------------------------------------ */
/* Shared types                                                        */
/* ------------------------------------------------------------------ */

export type ComponentKind =
  | 'table'
  | 'form'
  | 'status-badge'
  | 'canvas'
  | 'action-bar';

export interface ComponentDescriptor<K extends ComponentKind, P> {
  readonly kind: K;
  readonly id: string;
  readonly props: P;
}

/* ------------------------------------------------------------------ */
/* Table                                                               */
/* ------------------------------------------------------------------ */

export interface TableColumn<Row> {
  readonly key: string;
  readonly title: string;
  readonly width?: number;
  readonly align?: 'left' | 'center' | 'right';
  readonly render?: (row: Row, rowIndex: number) => string;
}

export interface TableProps<Row> {
  readonly columns: readonly TableColumn<Row>[];
  readonly rows: readonly Row[];
  readonly rowKey: (row: Row, rowIndex: number) => string;
  readonly emptyText: string;
  readonly striped: boolean;
}

export interface TableModel<Row> {
  readonly headers: readonly string[];
  readonly cells: readonly (readonly string[])[];
  readonly rowKeys: readonly string[];
  readonly isEmpty: boolean;
}

export interface TableOptions<Row> {
  readonly id: string;
  readonly columns: readonly TableColumn<Row>[];
  readonly rows: readonly Row[];
  readonly rowKey?: (row: Row, rowIndex: number) => string;
  readonly emptyText?: string;
  readonly striped?: boolean;
}

/**
 * Service: build a render-ready table model from raw rows.
 * Validates columns/rows and enforces unique row keys.
 */
export function buildTableModel<Row>(
  columns: readonly TableColumn<Row>[],
  rows: readonly Row[],
  rowKey: (row: Row, rowIndex: number) => string,
): TableModel<Row> {
  const cols = assertArray<TableColumn<Row>>(columns, 'columns');
  if (cols.length === 0) {
    throw new ComponentError(
      ComponentErrorCode.INVALID_ARGUMENT,
      'Table requires at least one column',
      { field: 'columns' },
    );
  }
  const seenColumnKeys = new Set<string>();
  for (const col of cols) {
    assertNonEmptyString(col.key, 'columns[].key');
    assertNonEmptyString(col.title, 'columns[].title');
    if (seenColumnKeys.has(col.key)) {
      throw new ComponentError(
        ComponentErrorCode.INVALID_ARGUMENT,
        `Duplicate column key "${col.key}"`,
        { field: 'columns', key: col.key },
      );
    }
    seenColumnKeys.add(col.key);
  }

  const dataRows = assertArray<Row>(rows, 'rows');
  const headers = cols.map((c) => c.title);
  const cells: string[][] = [];
  const rowKeys: string[] = [];
  const seenRowKeys = new Set<string>();

  dataRows.forEach((row, rowIndex) => {
    const key = rowKey(row, rowIndex);
    assertNonEmptyString(key, 'rowKey');
    if (seenRowKeys.has(key)) {
      throw new ComponentError(
        ComponentErrorCode.INVALID_ARGUMENT,
        `Duplicate row key "${key}"`,
        { field: 'rowKey', key },
      );
    }
    seenRowKeys.add(key);
    rowKeys.push(key);
    cells.push(
      cols.map((col) => {
        if (typeof col.render === 'function') {
          return String(col.render(row, rowIndex));
        }
        const raw = (row as Record<string, unknown>)[col.key];
        return raw === undefined || raw === null ? '' : String(raw);
      }),
    );
  });

  return {
    headers,
    cells,
    rowKeys,
    isEmpty: dataRows.length === 0,
  };
}

export function createTable<Row>(
  options: TableOptions<Row>,
): ComponentDescriptor<'table', TableProps<Row> & { model: TableModel<Row> }> {
  const opts = assertObject(options, 'options');
  const id = assertNonEmptyString(opts['id'], 'id');
  const columns = assertArray<TableColumn<Row>>(opts['columns'], 'columns');
  const rows = assertArray<Row>(opts['rows'], 'rows');
  const rowKey =
    typeof opts['rowKey'] === 'function'
      ? (opts['rowKey'] as (row: Row, rowIndex: number) => string)
      : (_row: Row, rowIndex: number): string => String(rowIndex);
  const emptyText =
    typeof opts['emptyText'] === 'string' ? opts['emptyText'] : 'No data';
  const striped = opts['striped'] === true;

  const model = buildTableModel(columns, rows, rowKey);

  return {
    kind: 'table',
    id,
    props: { columns, rows, rowKey, emptyText, striped, model },
  };
}

/* ------------------------------------------------------------------ */
/* Form                                                                */
/* ------------------------------------------------------------------ */

export type FormFieldType = 'text' | 'number' | 'boolean' | 'select';

export interface FormFieldOption {
  readonly label: string;
  readonly value: string;
}

export interface FormField {
  readonly name: string;
  readonly label: string;
  readonly type: FormFieldType;
  readonly required?: boolean;
  readonly options?: readonly FormFieldOption[];
  readonly placeholder?: string;
}

export type FormValues = Readonly<Record<string, string | number | boolean>>;

export interface FormValidationResult {
  readonly valid: boolean;
  readonly errors: Readonly<Record<string, string>>;
}

export interface FormProps {
  readonly fields: readonly FormField[];
  readonly values: FormValues;
  readonly validation: FormValidationResult;
  readonly submitLabel: string;
}

export interface FormOptions {
  readonly id: string;
  readonly fields: readonly FormField[];
  readonly values?: FormValues;
  readonly submitLabel?: string;
}

/**
 * Service: validate form values against field definitions.
 * Returns a structured result instead of throwing for user input errors.
 */
export function validateForm(
  fields: readonly FormField[],
  values: FormValues,
): FormValidationResult {
  const defs = assertArray<FormField>(fields, 'fields');
  const input = assertObject(values, 'values');
  const errors: Record<string, string> = {};

  for (const field of defs) {
    assertNonEmptyString(field.name, 'fields[].name');
    assertNonEmptyString(field.label, 'fields[].label');
    const raw = input[field.name];
    const missing = raw === undefined || raw === '';

    if (field.required === true && missing) {
      errors[field.name] = `${field.label} is required`;
      continue;
    }
    if (missing) {
      continue;
    }

    switch (field.type) {
      case 'number': {
        if (typeof raw !== 'number' || !Number.isFinite(raw)) {
          errors[field.name] = `${field.label} must be a number`;
        }
        break;
      }
      case 'boolean': {
        if (typeof raw !== 'boolean') {
          errors[field.name] = `${field.label} must be a boolean`;
        }
        break;
      }
      case 'select': {
        const options = field.options ?? [];
        if (!options.some((o) => o.value === raw)) {
          errors[field.name] = `${field.label} has an invalid option`;
        }
        break;
      }
      case 'text': {
        if (typeof raw !== 'string') {
          errors[field.name] = `${field.label} must be text`;
        }
        break;
      }
      default: {
        errors[field.name] = `${field.label} has an unsupported type`;
      }
    }
  }

  return { valid: Object.keys(errors).length === 0, errors };
}

export function createForm(
  options: FormOptions,
): ComponentDescriptor<'form', FormProps> {
  const opts = assertObject(options, 'options');
  const id = assertNonEmptyString(opts['id'], 'id');
  const fields = assertArray<FormField>(opts['fields'], 'fields');
  if (fields.length === 0) {
    throw new ComponentError(
      ComponentErrorCode.INVALID_ARGUMENT,
      'Form requires at least one field',
      { field: 'fields' },
    );
  }
  const values =
    opts['values'] === undefined
      ? ({} as FormValues)
      : (assertObject(opts['values'], 'values') as FormValues);
  const submitLabel =
    typeof opts['submitLabel'] === 'string' ? opts['submitLabel'] : 'Submit';

  const validation = validateForm(fields, values);

  return {
    kind: 'form',
    id,
    props: { fields, values, validation, submitLabel },
  };
}

/* ------------------------------------------------------------------ */
/* Status badge                                                        */
/* ------------------------------------------------------------------ */

export type StatusTone = 'neutral' | 'info' | 'success' | 'warning' | 'danger';

export interface StatusBadgeProps {
  readonly status: string;
  readonly label: string;
  readonly tone: StatusTone;
}

export interface StatusBadgeOptions {
  readonly id: string;
  readonly status: string;
  readonly label?: string;
  readonly tone?: StatusTone;
}

const STATUS_TONE_MAP: Readonly<Record<string, StatusTone>> = {
  ok: 'success',
  success: 'success',
  done: 'success',
  running: 'info',
  pending: 'info',
  queued: 'info',
  warn: 'warning',
  warning: 'warning',
  error: 'danger',
  failed: 'danger',
  offline: 'neutral',
};

/** Service: resolve a tone for a status string. */
export function resolveStatusTone(status: string): StatusTone {
  const key = assertNonEmptyString(status, 'status').toLowerCase();
  return STATUS_TONE_MAP[key] ?? 'neutral';
}

export function createStatusBadge(
  options: StatusBadgeOptions,
): ComponentDescriptor<'status-badge', StatusBadgeProps> {
  const opts = assertObject(options, 'options');
  const id = assertNonEmptyString(opts['id'], 'id');
  const status = assertNonEmptyString(opts['status'], 'status');
  const label =
    typeof opts['label'] === 'string' && opts['label'].trim().length > 0
      ? opts['label']
      : status;
  const tone =
    opts['tone'] !== undefined
      ? assertTone(opts['tone'])
      : resolveStatusTone(status);

  return { kind: 'status-badge', id, props: { status, label, tone } };
}

function assertTone(value: unknown): StatusTone {
  const tones: readonly StatusTone[] = [
    'neutral',
    'info',
    'success',
    'warning',
    'danger',
  ];
  if (typeof value !== 'string' || !tones.includes(value as StatusTone)) {
    throw new ComponentError(
      ComponentErrorCode.INVALID_ARGUMENT,
      `Invalid tone "${String(value)}"`,
      { field: 'tone', value },
    );
  }
  return value as StatusTone;
}

/* ------------------------------------------------------------------ */
/* Canvas                                                              */
/* ------------------------------------------------------------------ */

export interface CanvasNode {
  readonly id: string;
  readonly x: number;
  readonly y: number;
  readonly width: number;
  readonly height: number;
  readonly label?: string;
}

export interface CanvasProps {
  readonly width: number;
  readonly height: number;
  readonly nodes: readonly CanvasNode[];
  readonly zoom: number;
}

export interface CanvasOptions {
  readonly id: string;
  readonly width: number;
  readonly height: number;
  readonly nodes?: readonly CanvasNode[];
  readonly zoom?: number;
}

function assertFiniteNumber(value: unknown, field: string): number {
  if (typeof value !== 'number' || !Number.isFinite(value)) {
    throw new ComponentError(
      ComponentErrorCode.INVALID_ARGUMENT,
      `Field "${field}" must be a finite number`,
      { field, value },
    );
  }
  return value;
}

/** Service: validate canvas nodes (unique ids, positive size, in-bounds). */
export function validateCanvasNodes(
  nodes: readonly CanvasNode[],
  width: number,
  height: number,
): readonly CanvasNode[] {
  const list = assertArray<CanvasNode>(nodes, 'nodes');
  const seen = new Set<string>();
  for (const node of list) {
    assertNonEmptyString(node.id, 'nodes[].id');
    if (seen.has(node.id)) {
      throw new ComponentError(
        ComponentErrorCode.INVALID_ARGUMENT,
        `Duplicate canvas node id "${node.id}"`,
        { field: 'nodes', id: node.id },
      );
    }
    seen.add(node.id);
    assertFiniteNumber(node.x, 'nodes[].x');
    assertFiniteNumber(node.y, 'nodes[].y');
    const w = assertFiniteNumber(node.width, 'nodes[].width');
    const h = assertFiniteNumber(node.height, 'nodes[].height');
    if (w <= 0 || h <= 0) {
      throw new ComponentError(
        ComponentErrorCode.INVALID_ARGUMENT,
        `Canvas node "${node.id}" must have positive size`,
        { field: 'nodes', id: node.id },
      );
    }
    if (node.x < 0 || node.y < 0 || node.x + w > width || node.y + h > height) {
      throw new ComponentError(
        ComponentErrorCode.INVALID_ARGUMENT,
        `Canvas node "${node.id}" is out of bounds`,
        { field: 'nodes', id: node.id },
      );
    }
  }
  return list;
}

export function createCanvas(
  options: CanvasOptions,
): ComponentDescriptor<'canvas', CanvasProps> {
  const opts = assertObject(options, 'options');
  const id = assertNonEmptyString(opts['id'], 'id');
  const width = assertFiniteNumber(opts['width'], 'width');
  const height = assertFiniteNumber(opts['height'], 'height');
  if (width <= 0 || height <= 0) {
    throw new ComponentError(
      ComponentErrorCode.INVALID_ARGUMENT,
      'Canvas width and height must be positive',
      { field: 'width/height' },
    );
  }
  const nodes =
    opts['nodes'] === undefined
      ? []
      : validateCanvasNodes(
          assertArray<CanvasNode>(opts['nodes'], 'nodes'),
          width,
          height,
        );
  const zoom =
    opts['zoom'] === undefined ? 1 : assertFiniteNumber(opts['zoom'], 'zoom');
  if (zoom <= 0) {
    throw new ComponentError(
      ComponentErrorCode.INVALID_ARGUMENT,
      'Canvas zoom must be positive',
      { field: 'zoom', value: zoom },
    );
  }

  return { kind: 'canvas', id, props: { width, height, nodes, zoom } };
}

/* ------------------------------------------------------------------ */
/* Action bar                                                          */
/* ------------------------------------------------------------------ */

export interface ActionItem {
  readonly id: string;
  readonly label: string;
  readonly disabled?: boolean;
  readonly primary?: boolean;
}

export interface ActionBarProps {
  readonly actions: readonly ActionItem[];
  readonly align: 'left' | 'right';
}

export interface ActionBarOptions {
  readonly id: string;
  readonly actions: readonly ActionItem[];
  readonly align?: 'left' | 'right';
}

/** Service: validate action items (unique ids, non-empty labels). */
export function validateActions(
  actions: readonly ActionItem[],
): readonly ActionItem[] {
  const list = assertArray<ActionItem>(actions, 'actions');
  if (list.length === 0) {
    throw new ComponentError(
      ComponentErrorCode.INVALID_ARGUMENT,
      'Action bar requires at least one action',
      { field: 'actions' },
    );
  }
  const seen = new Set<string>();
  for (const action of list) {
    assertNonEmptyString(action.id, 'actions[].id');
    assertNonEmptyString(action.label, 'actions[].label');
    if (seen.has(action.id)) {
      throw new ComponentError(
        ComponentErrorCode.INVALID_ARGUMENT,
        `Duplicate action id "${action.id}"`,
        { field: 'actions', id: action.id },
      );
    }
    seen.add(action.id);
  }
  return list;
}

export function createActionBar(
  options: ActionBarOptions,
): ComponentDescriptor<'action-bar', ActionBarProps> {
  const opts = assertObject(options, 'options');
  const id = assertNonEmptyString(opts['id'], 'id');
  const actions = validateActions(
    assertArray<ActionItem>(opts['actions'], 'actions'),
  );
  const align = opts['align'] === 'left' ? 'left' : 'right';
  return { kind: 'action-bar', id, props: { actions, align } };
}

/* ------------------------------------------------------------------ */
/* Idempotent registry (duplicate-submit guard)                        */
/* ------------------------------------------------------------------ */

export type AnyComponentDescriptor =
  | ComponentDescriptor<'table', unknown>
  | ComponentDescriptor<'form', unknown>
  | ComponentDescriptor<'status-badge', unknown>
  | ComponentDescriptor<'canvas', unknown>
  | ComponentDescriptor<'action-bar', unknown>;

export interface ComponentRegistry {
  register(descriptor: AnyComponentDescriptor): void;
  get(id: string): AnyComponentDescriptor;
  has(id: string): boolean;
  size(): number;
  clear(): void;
}

/**
 * Service: in-memory registry keyed by component id.
 * Re-registering the same id is rejected with DUPLICATE_SUBMIT so repeated
 * submissions are idempotent-safe (caller can detect and ignore).
 */
export function createComponentRegistry(): ComponentRegistry {
  const store = new Map<string, AnyComponentDescriptor>();

  return {
    register(descriptor: AnyComponentDescriptor): void {
      const desc = assertObject(descriptor, 'descriptor');
      const id = assertNonEmptyString(desc['id'], 'id');
      if (store.has(id)) {
        throw new ComponentError(
          ComponentErrorCode.DUPLICATE_SUBMIT,
          `Component "${id}" already registered`,
          { id },
        );
      }
      store.set(id, descriptor);
    },
    get(id: string): AnyComponentDescriptor {
      const key = assertNonEmptyString(id, 'id');
      const found = store.get(key);
      if (found === undefined) {
        throw new ComponentError(
          ComponentErrorCode.UNKNOWN_COMPONENT,
          `Component "${key}" not found`,
          { id: key },
        );
      }
      return found;
    },
    has(id: string): boolean {
      return typeof id === 'string' && store.has(id);
    },
    size(): number {
      return store.size;
    },
    clear(): void {
      store.clear();
    },
  };
}

/* ------------------------------------------------------------------ */
/* Barrel re-exports (single entry point for consumers)                */
/* ------------------------------------------------------------------ */

export const componentKit = {
  createTable,
  createForm,
  createStatusBadge,
  createCanvas,
  createActionBar,
  createComponentRegistry,
  buildTableModel,
  validateForm,
  validateCanvasNodes,
  validateActions,
  resolveStatusTone,
} as const;

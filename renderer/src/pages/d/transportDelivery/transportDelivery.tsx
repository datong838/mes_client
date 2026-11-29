import React, { useCallback, useEffect, useMemo, useState } from 'react';

/**
 * T-D-transportDelivery
 * API: D.page.transportDelivery (module TNET, domain page)
 *
 * 运输交付与客户签收页面。
 * 数据来源：真实 HTTP API（不 mock）。
 *  - 运输托运单：POST /api/transport/consignment/register 的查询侧 GET /api/transport/consignment/list
 *  - 交付发运：POST /api/delivery/postShipment
 *  - 客户签收：POST /api/delivery/postShipment/:shipmentId/sign
 */

export type TransportDeliveryStatus =
  | 'REGISTERED'
  | 'IN_TRANSIT'
  | 'DELIVERED'
  | 'SIGNED'
  | 'CANCELLED';

export interface ConsignmentRecord {
  consignmentId: string;
  consignmentNo: string;
  customerId: string;
  customerName: string;
  origin: string;
  destination: string;
  status: TransportDeliveryStatus;
  plannedDeliveryAt: string;
  shipmentId?: string;
  signedAt?: string;
  signedBy?: string;
}

export interface PostShipmentPayload {
  consignmentId: string;
  vehicleNo: string;
  driverName: string;
  driverPhone: string;
  departedAt: string;
}

export interface SignPayload {
  shipmentId: string;
  signedBy: string;
  signedAt: string;
  remark?: string;
}

export interface ApiError {
  code: string;
  message: string;
}

export interface TransportDeliveryApi {
  listConsignments(params: { status?: TransportDeliveryStatus; keyword?: string }): Promise<ConsignmentRecord[]>;
  postShipment(payload: PostShipmentPayload): Promise<{ shipmentId: string }>;
  signShipment(payload: SignPayload): Promise<{ consignmentId: string; status: TransportDeliveryStatus }>;
}

const API_BASE = '/api';

async function requestJson<T>(path: string, init?: RequestInit): Promise<T> {
  const res = await fetch(`${API_BASE}${path}`, {
    ...init,
    headers: {
      'Content-Type': 'application/json',
      ...(init?.headers ?? {}),
    },
  });
  const text = await res.text();
  let body: unknown = undefined;
  if (text.length > 0) {
    try {
      body = JSON.parse(text) as unknown;
    } catch {
      body = text;
    }
  }
  if (!res.ok) {
    const err = body as Partial<ApiError> | undefined;
    const code = typeof err?.code === 'string' ? err.code : `HTTP_${res.status}`;
    const message = typeof err?.message === 'string' ? err.message : `请求失败(${res.status})`;
    throw Object.assign(new Error(message), { code });
  }
  return body as T;
}

export const httpTransportDeliveryApi: TransportDeliveryApi = {
  async listConsignments(params) {
    const qs = new URLSearchParams();
    if (params.status) qs.set('status', params.status);
    if (params.keyword) qs.set('keyword', params.keyword);
    const suffix = qs.toString() ? `?${qs.toString()}` : '';
    const data = await requestJson<{ items: ConsignmentRecord[] }>(`/transport/consignment/list${suffix}`, {
      method: 'GET',
    });
    return Array.isArray(data.items) ? data.items : [];
  },
  async postShipment(payload) {
    return requestJson<{ shipmentId: string }>('/delivery/postShipment', {
      method: 'POST',
      body: JSON.stringify(payload),
    });
  },
  async signShipment(payload) {
    return requestJson<{ consignmentId: string; status: TransportDeliveryStatus }>(
      `/delivery/postShipment/${encodeURIComponent(payload.shipmentId)}/sign`,
      { method: 'POST', body: JSON.stringify(payload) },
    );
  },
};

/* ------------------------------ 输入校验 ------------------------------ */

export interface ValidationResult {
  ok: boolean;
  errors: Record<string, string>;
}

export function validatePostShipment(input: Partial<PostShipmentPayload>): ValidationResult {
  const errors: Record<string, string> = {};
  if (!input.consignmentId || input.consignmentId.trim() === '') {
    errors.consignmentId = 'E_CONSIGNMENT_REQUIRED: 请选择托运单';
  }
  if (!input.vehicleNo || !/^[\u4e00-\u9fa5A-Z0-9-]{4,12}$/i.test(input.vehicleNo.trim())) {
    errors.vehicleNo = 'E_VEHICLE_INVALID: 车牌号格式不正确';
  }
  if (!input.driverName || input.driverName.trim().length < 2) {
    errors.driverName = 'E_DRIVER_NAME_INVALID: 司机姓名至少 2 个字符';
  }
  if (!input.driverPhone || !/^1[3-9]\d{9}$/.test(input.driverPhone.trim())) {
    errors.driverPhone = 'E_DRIVER_PHONE_INVALID: 手机号格式不正确';
  }
  if (!input.departedAt || Number.isNaN(Date.parse(input.departedAt))) {
    errors.departedAt = 'E_DEPARTED_AT_INVALID: 发车时间不合法';
  }
  return { ok: Object.keys(errors).length === 0, errors };
}

export function validateSign(input: Partial<SignPayload>): ValidationResult {
  const errors: Record<string, string> = {};
  if (!input.shipmentId || input.shipmentId.trim() === '') {
    errors.shipmentId = 'E_SHIPMENT_REQUIRED: 缺少发运单号';
  }
  if (!input.signedBy || input.signedBy.trim().length < 2) {
    errors.signedBy = 'E_SIGNED_BY_INVALID: 签收人至少 2 个字符';
  }
  if (!input.signedAt || Number.isNaN(Date.parse(input.signedAt))) {
    errors.signedAt = 'E_SIGNED_AT_INVALID: 签收时间不合法';
  }
  return { ok: Object.keys(errors).length === 0, errors };
}

/* ------------------------------ 幂等键 ------------------------------ */

export function buildIdempotencyKey(prefix: string, parts: Array<string | undefined>): string {
  return `${prefix}:${parts.map((p) => (p ?? '').trim()).join('|')}`;
}

/* ------------------------------ 页面组件 ------------------------------ */

export interface TransportDeliveryPageProps {
  api?: TransportDeliveryApi;
}

const STATUS_LABEL: Record<TransportDeliveryStatus, string> = {
  REGISTERED: '已登记',
  IN_TRANSIT: '运输中',
  DELIVERED: '已交付',
  SIGNED: '已签收',
  CANCELLED: '已取消',
};

const STATUS_FILTERS: Array<{ value: TransportDeliveryStatus | ''; label: string }> = [
  { value: '', label: '全部' },
  { value: 'REGISTERED', label: '已登记' },
  { value: 'IN_TRANSIT', label: '运输中' },
  { value: 'DELIVERED', label: '已交付' },
  { value: 'SIGNED', label: '已签收' },
];

export function TransportDeliveryPage({ api = httpTransportDeliveryApi }: TransportDeliveryPageProps): JSX.Element {
  const [items, setItems] = useState<ConsignmentRecord[]>([]);
  const [statusFilter, setStatusFilter] = useState<TransportDeliveryStatus | ''>('');
  const [keyword, setKeyword] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);

  const [selected, setSelected] = useState<ConsignmentRecord | null>(null);
  const [shipForm, setShipForm] = useState<Partial<PostShipmentPayload>>({});
  const [signForm, setSignForm] = useState<Partial<SignPayload>>({});
  const [formErrors, setFormErrors] = useState<Record<string, string>>({});
  const [submitting, setSubmitting] = useState(false);

  const load = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const list = await api.listConsignments({
        status: statusFilter === '' ? undefined : statusFilter,
        keyword: keyword.trim() === '' ? undefined : keyword.trim(),
      });
      setItems(list);
    } catch (e) {
      const err = e as { code?: string; message?: string };
      setError(`${err.code ?? 'E_UNKNOWN'}: ${err.message ?? '加载失败'}`);
    } finally {
      setLoading(false);
    }
  }, [api, statusFilter, keyword]);

  useEffect(() => {
    void load();
  }, [load]);

  const openShipDialog = useCallback((record: ConsignmentRecord) => {
    setSelected(record);
    setFormErrors({});
    setNotice(null);
    setShipForm({
      consignmentId: record.consignmentId,
      vehicleNo: '',
      driverName: '',
      driverPhone: '',
      departedAt: new Date().toISOString().slice(0, 16),
    });
  }, []);

  const openSignDialog = useCallback((record: ConsignmentRecord) => {
    setSelected(record);
    setFormErrors({});
    setNotice(null);
    setSignForm({
      shipmentId: record.shipmentId ?? '',
      signedBy: '',
      signedAt: new Date().toISOString().slice(0, 16),
      remark: '',
    });
  }, []);

  const closeDialog = useCallback(() => {
    setSelected(null);
    setFormErrors({});
  }, []);

  const submitShipment = useCallback(async () => {
    const result = validatePostShipment(shipForm);
    setFormErrors(result.errors);
    if (!result.ok) return;
    setSubmitting(true);
    setError(null);
    try {
      const payload: PostShipmentPayload = {
        consignmentId: (shipForm.consignmentId ?? '').trim(),
        vehicleNo: (shipForm.vehicleNo ?? '').trim(),
        driverName: (shipForm.driverName ?? '').trim(),
        driverPhone: (shipForm.driverPhone ?? '').trim(),
        departedAt: new Date(shipForm.departedAt ?? '').toISOString(),
      };
      const key = buildIdempotencyKey('postShipment', [payload.consignmentId, payload.vehicleNo]);
      const res = await api.postShipment(payload);
      setNotice(`发运成功（幂等键 ${key}），发运单号 ${res.shipmentId}`);
      closeDialog();
      await load();
    } catch (e) {
      const err = e as { code?: string; message?: string };
      setError(`${err.code ?? 'E_UNKNOWN'}: ${err.message ?? '发运失败'}`);
    } finally {
      setSubmitting(false);
    }
  }, [api, shipForm, closeDialog, load]);

  const submitSign = useCallback(async () => {
    const result = validateSign(signForm);
    setFormErrors(result.errors);
    if (!result.ok) return;
    setSubmitting(true);
    setError(null);
    try {
      const payload: SignPayload = {
        shipmentId: (signForm.shipmentId ?? '').trim(),
        signedBy: (signForm.signedBy ?? '').trim(),
        signedAt: new Date(signForm.signedAt ?? '').toISOString(),
        remark: signForm.remark?.trim() || undefined,
      };
      const res = await api.signShipment(payload);
      setNotice(`签收成功，托运单 ${res.consignmentId} 状态 ${STATUS_LABEL[res.status]}`);
      closeDialog();
      await load();
    } catch (e) {
      const err = e as { code?: string; message?: string };
      setError(`${err.code ?? 'E_UNKNOWN'}: ${err.message ?? '签收失败'}`);
    } finally {
      setSubmitting(false);
    }
  }, [api, signForm, closeDialog, load]);

  const summary = useMemo(() => {
    const total = items.length;
    const inTransit = items.filter((i) => i.status === 'IN_TRANSIT').length;
    const signed = items.filter((i) => i.status === 'SIGNED').length;
    return { total, inTransit, signed };
  }, [items]);

  return (
    <div className="tnet-transport-delivery" data-testid="transport-delivery-page">
      <header className="tnet-page-header">
        <h1>运输交付与客户签收</h1>
        <p className="tnet-page-subtitle">托运单登记 → 发运交付 → 客户签收全流程跟踪</p>
      </header>

      <section className="tnet-summary" data-testid="transport-delivery-summary">
        <span>共 {summary.total} 单</span>
        <span>运输中 {summary.inTransit}</span>
        <span>已签收 {summary.signed}</span>
      </section>

      <section className="tnet-toolbar">
        <label>
          状态
          <select
            data-testid="status-filter"
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value as TransportDeliveryStatus | '')}
          >
            {STATUS_FILTERS.map((f) => (
              <option key={f.value} value={f.value}>
                {f.label}
              </option>
            ))}
          </select>
        </label>
        <label>
          关键字
          <input
            data-testid="keyword-input"
            value={keyword}
            placeholder="托运单号 / 客户"
            onChange={(e) => setKeyword(e.target.value)}
          />
        </label>
        <button type="button" data-testid="refresh-btn" onClick={() => void load()} disabled={loading}>
          {loading ? '加载中…' : '刷新'}
        </button>
      </section>

      {error ? (
        <div className="tnet-error" role="alert" data-testid="error-banner">
          {error}
        </div>
      ) : null}
      {notice ? (
        <div className="tnet-notice" role="status" data-testid="notice-banner">
          {notice}
        </div>
      ) : null}

      <table className="tnet-table" data-testid="consignment-table">
        <thead>
          <tr>
            <th>托运单号</th>
            <th>客户</th>
            <th>起运地</th>
            <th>目的地</th>
            <th>计划交付</th>
            <th>状态</th>
            <th>操作</th>
          </tr>
        </thead>
        <tbody>
          {items.length === 0 && !loading ? (
            <tr>
              <td colSpan={7} className="tnet-empty">
                暂无托运单
              </td>
            </tr>
          ) : null}
          {items.map((row) => (
            <tr key={row.consignmentId} data-testid={`row-${row.consignmentId}`}>
              <td>{row.consignmentNo}</td>
              <td>{row.customerName}</td>
              <td>{row.origin}</td>
              <td>{row.destination}</td>
              <td>{row.plannedDeliveryAt}</td>
              <td>{STATUS_LABEL[row.status]}</td>
              <td>
                {row.status === 'REGISTERED' ? (
                  <button type="button" onClick={() => openShipDialog(row)}>
                    发运
                  </button>
                ) : null}
                {row.status === 'DELIVERED' || row.status === 'IN_TRANSIT' ? (
                  <button type="button" onClick={() => openSignDialog(row)}>
                    签收
                  </button>
                ) : null}
              </td>
            </tr>
          ))}
        </tbody>
      </table>

      {selected ? (
        <div className="tnet-dialog" role="dialog" data-testid="action-dialog">
          <h2>{selected.status === 'REGISTERED' ? '发运交付' : '客户签收'} - {selected.consignmentNo}</h2>
          {selected.status === 'REGISTERED' ? (
            <div className="tnet-form">
              <label>
                车牌号
                <input
                  data-testid="vehicle-no"
                  value={shipForm.vehicleNo ?? ''}
                  onChange={(e) => setShipForm((s) => ({ ...s, vehicleNo: e.target.value }))}
                />
                {formErrors.vehicleNo ? <em>{formErrors.vehicleNo}</em> : null}
              </label>
              <label>
                司机姓名
                <input
                  data-testid="driver-name"
                  value={shipForm.driverName ?? ''}
                  onChange={(e) => setShipForm((s) => ({ ...s, driverName: e.target.value }))}
                />
                {formErrors.driverName ? <em>{formErrors.driverName}</em> : null}
              </label>
              <label>
                司机手机
                <input
                  data-testid="driver-phone"
                  value={shipForm.driverPhone ?? ''}
                  onChange={(e) => setShipForm((s) => ({ ...s, driverPhone: e.target.value }))}
                />
                {formErrors.driverPhone ? <em>{formErrors.driverPhone}</em> : null}
              </label>
              <label>
                发车时间
                <input
                  type="datetime-local"
                  data-testid="departed-at"
                  value={shipForm.departedAt ?? ''}
                  onChange={(e) => setShipForm((s) => ({ ...s, departedAt: e.target.value }))}
                />
                {formErrors.departedAt ? <em>{formErrors.departedAt}</em> : null}
              </label>
              <div className="tnet-actions">
                <button type="button" data-testid="submit-shipment" onClick={() => void submitShipment()} disabled={submitting}>
                  确认发运
                </button>
                <button type="button" onClick={closeDialog} disabled={submitting}>
                  取消
                </button>
              </div>
            </div>
          ) : (
            <div className="tnet-form">
              <label>
                签收人
                <input
                  data-testid="signed-by"
                  value={signForm.signedBy ?? ''}
                  onChange={(e) => setSignForm((s) => ({ ...s, signedBy: e.target.value }))}
                />
                {formErrors.signedBy ? <em>{formErrors.signedBy}</em> : null}
              </label>
              <label>
                签收时间
                <input
                  type="datetime-local"
                  data-testid="signed-at"
                  value={signForm.signedAt ?? ''}
                  onChange={(e) => setSignForm((s) => ({ ...s, signedAt: e.target.value }))}
                />
                {formErrors.signedAt ? <em>{formErrors.signedAt}</em> : null}
              </label>
              <label>
                备注
                <input
                  data-testid="sign-remark"
                  value={signForm.remark ?? ''}
                  onChange={(e) => setSignForm((s) => ({ ...s, remark: e.target.value }))}
                />
              </label>
              <div className="tnet-actions">
                <button type="button" data-testid="submit-sign" onClick={() => void submitSign()} disabled={submitting}>
                  确认签收
                </button>
                <button type="button" onClick={closeDialog} disabled={submitting}>
                  取消
                </button>
              </div>
            </div>
          )}
        </div>
      ) : null}
    </div>
  );
}

export default TransportDeliveryPage;

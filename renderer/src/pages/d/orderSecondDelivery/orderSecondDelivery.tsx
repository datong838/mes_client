import React, { useCallback, useEffect, useMemo, useState } from 'react';

import { ProtoPage, ProtoSection, ProtoStatus } from '../../../components/ProtoLayout.js';

/**
 * D.page.orderSecondDelivery
 * 第二批交付准备页面。
 *
 * 数据来源：T-D2-api-client 提供的类型化 HTTP 客户端（接真 API，不 mock）。
 * 页面职责：
 *  - 拉取待第二批交付的订单/发货单列表
 *  - 展示交付准备状态（已审批变更、发货单就绪情况）
 *  - 触发“准备第二批交付”动作（调用 delivery.postShipment）
 */

/**
 * 2026-12-05：`POST /api/delivery/postShipment/prepareSecondDelivery` 实测 **404**
 * （加不加 /tnet 前缀都不存在，后端没有这条路由）。列表是真实数据、可用；
 * 写入口按第九节口径「诚实降级」：按钮置灰 + 页内写明来源缺失。
 * 后端补上该接口后把这里改成 true 即恢复。
 */
export const SECOND_DELIVERY_WRITE_AVAILABLE = false;

/* ------------------------------------------------------------------ */
/* 类型定义                                                            */
/* ------------------------------------------------------------------ */

export interface SecondDeliveryRow {
  orderId: string;
  orderNo: string;
  customerName: string;
  /** 第一批已交付数量 */
  firstDeliveredQty: number;
  /** 第二批待交付数量 */
  pendingQty: number;
  /** 审批变更是否已应用 */
  changeApplied: boolean;
  /** 发货单是否已就绪 */
  shipmentReady: boolean;
  /** 最近更新时间 ISO 字符串 */
  updatedAt: string;
}

export interface SecondDeliveryListResponse {
  rows: SecondDeliveryRow[];
  total: number;
}

export interface PrepareSecondDeliveryRequest {
  orderId: string;
  qty: number;
}

export interface PrepareSecondDeliveryResponse {
  shipmentId: string;
  orderId: string;
  qty: number;
  status: 'PREPARED' | 'REJECTED';
  message?: string;
}

/** 类型化 HTTP 客户端最小接口（由 T-D2-api-client 实现注入） */
export interface ApiClient {
  get<T>(path: string, query?: Record<string, string | number | boolean>): Promise<T>;
  post<T>(path: string, body?: unknown): Promise<T>;
}

export interface OrderSecondDeliveryPageProps {
  /** 注入的类型化 HTTP 客户端 */
  api: ApiClient;
  /** 可选：页面标题覆盖 */
  title?: string;
}

/* ------------------------------------------------------------------ */
/* 错误码                                                              */
/* ------------------------------------------------------------------ */

export type PageErrorCode =
  | 'E_INVALID_QTY'
  | 'E_ROW_NOT_READY'
  | 'E_DUPLICATE_SUBMIT'
  | 'E_API_FAILED';

export interface PageError {
  code: PageErrorCode;
  message: string;
}

/* ------------------------------------------------------------------ */
/* 校验与业务逻辑（纯函数，便于测试）                                    */
/* ------------------------------------------------------------------ */

export function validatePrepareRequest(
  row: SecondDeliveryRow | undefined,
  qty: number,
): PageError | null {
  if (!row) {
    return { code: 'E_ROW_NOT_READY', message: '未找到对应订单行' };
  }
  if (!Number.isInteger(qty) || qty <= 0) {
    return { code: 'E_INVALID_QTY', message: '交付数量必须为正整数' };
  }
  if (qty > row.pendingQty) {
    return { code: 'E_INVALID_QTY', message: `交付数量不能超过待交付数量 ${row.pendingQty}` };
  }
  if (!row.changeApplied) {
    return { code: 'E_ROW_NOT_READY', message: '审批变更尚未应用，无法准备第二批交付' };
  }
  return null;
}

/** 幂等键：同一订单 + 数量视为同一次提交 */
export function buildIdempotencyKey(orderId: string, qty: number): string {
  return `second-delivery:${orderId}:${qty}`;
}

/* ------------------------------------------------------------------ */
/* 页面组件                                                            */
/* ------------------------------------------------------------------ */

export const OrderSecondDeliveryPage: React.FC<OrderSecondDeliveryPageProps> = ({
  api,
  title = '第二批交付准备',
}) => {
  const [rows, setRows] = useState<SecondDeliveryRow[]>([]);
  const [loading, setLoading] = useState<boolean>(false);
  const [error, setError] = useState<PageError | null>(null);
  const [submittingKey, setSubmittingKey] = useState<string | null>(null);
  const [submittedKeys, setSubmittedKeys] = useState<Record<string, true>>({});
  const [notice, setNotice] = useState<string | null>(null);

  const loadRows = useCallback(async (): Promise<void> => {
    setLoading(true);
    setError(null);
    try {
      const resp = await api.get<SecondDeliveryListResponse>(
        '/api/tnet/page/orderSecondDelivery/list',
      );
      setRows(Array.isArray(resp.rows) ? resp.rows : []);
    } catch (e) {
      setError({
        code: 'E_API_FAILED',
        message: e instanceof Error ? e.message : '加载第二批交付列表失败',
      });
    } finally {
      setLoading(false);
    }
  }, [api]);

  useEffect(() => {
    void loadRows();
  }, [loadRows]);

  const handlePrepare = useCallback(
    async (row: SecondDeliveryRow, qty: number): Promise<void> => {
      const validation = validatePrepareRequest(row, qty);
      if (validation) {
        setError(validation);
        return;
      }
      const key = buildIdempotencyKey(row.orderId, qty);
      if (submittedKeys[key] || submittingKey === key) {
        setError({ code: 'E_DUPLICATE_SUBMIT', message: '该交付请求已提交，请勿重复操作' });
        return;
      }
      setSubmittingKey(key);
      setError(null);
      setNotice(null);
      try {
        const body: PrepareSecondDeliveryRequest = { orderId: row.orderId, qty };
        const resp = await api.post<PrepareSecondDeliveryResponse>(
          '/api/delivery/postShipment/prepareSecondDelivery',
          body,
        );
        if (resp.status === 'REJECTED') {
          setError({ code: 'E_API_FAILED', message: resp.message ?? '服务端拒绝该交付请求' });
          return;
        }
        setSubmittedKeys((prev) => ({ ...prev, [key]: true }));
        setNotice(`订单 ${row.orderNo} 第二批交付已准备，发货单 ${resp.shipmentId}`);
        await loadRows();
      } catch (e) {
        setError({
          code: 'E_API_FAILED',
          message: e instanceof Error ? e.message : '准备第二批交付失败',
        });
      } finally {
        setSubmittingKey(null);
      }
    },
    [api, loadRows, submittedKeys, submittingKey],
  );

  const readyCount = useMemo(
    () => rows.filter((r) => r.changeApplied && r.shipmentReady).length,
    [rows],
  );

  return (
    <div className="page-order-second-delivery" data-testid="page-order-second-delivery">
      <ProtoPage
        eyebrow="SO-09 / 第二批交付"
        title={title}
        hint={
          <>
            首批交付之后剩下的量，要等<strong>变更已应用</strong>才能安排第二批。
            这里的「可准备」是按变更与发货单两个条件算的，不是手工勾的。
          </>
        }
        tabs={[
          { label: '第二批交付（本步骤）', path: '/delivery/second-delivery', current: true },
          { label: '订单追踪', path: '/trace/order' },
          { label: '发货', path: '/stock/shipping' },
          { label: '发货风险', path: '/page/delivery-risk' },
        ]}
        stepLabel={{ title: '交付链', note: '接单 → 首批交付 → 变更 → 第二批 → 结算' }}
        steps={[
          { title: '接单', owner: '销售' },
          { title: '首批交付', owner: '仓库' },
          { title: '变更处理', owner: '计划' },
          { title: '第二批交付', owner: '仓库', state: 'current' },
          { title: '结算', owner: '财务' },
        ]}
        status={
          <ProtoStatus
            items={[
              { label: '待二次交付', value: `${rows.length} 条` },
              { label: '可准备', value: `${readyCount} 条`, tone: 'amber' },
              {
                label: '本页变更未应用',
                value: `${rows.filter((r) => !r.changeApplied).length} 条`,
              },
            ]}
          />
        }
      >
      <ProtoSection
        title="待第二批交付清单"
        meta={`共 ${rows.length} 条`}
        lead="「变更已应用」是硬条件：变更没落库就发第二批，发出去的量和客户最终确认的量会对不上。"
      >
      <div className="toolbar">
        <button type="button" onClick={() => void loadRows()} disabled={loading}>
          {loading ? '刷新中…' : '刷新'}
        </button>
      </div>

      {SECOND_DELIVERY_WRITE_AVAILABLE ? null : (
        <div className="notice" data-testid="second-delivery-write-unavailable">
          <span>
            后端未提供「准备第二批交付」接口（`prepareSecondDelivery` 404），因此按钮置灰；
            本页只做清单与条件核对，实际发货请在发货页操作。
          </span>
        </div>
      )}

      {error ? (
        <div className="page-error" role="alert" data-testid="error">
          [{error.code}] {error.message}
        </div>
      ) : null}

      {notice ? (
        <div className="page-notice" data-testid="notice">
          {notice}
        </div>
      ) : null}

      <div className="table-scroll">
      <table className="page-table data-table">
        <thead>
          <tr>
            <th>订单号</th>
            <th>客户</th>
            <th>首批已交付</th>
            <th>第二批待交付</th>
            <th>变更已应用</th>
            <th>发货单就绪</th>
            <th>操作</th>
          </tr>
        </thead>
        <tbody>
          {rows.map((row) => {
            const key = buildIdempotencyKey(row.orderId, row.pendingQty);
            const disabled =
              !row.changeApplied || row.pendingQty <= 0 || submittedKeys[key] === true;
            return (
              <tr key={row.orderId} data-testid={`row-${row.orderId}`}>
                <td>{row.orderNo}</td>
                <td>{row.customerName || '来源缺失'}</td>
                <td>{row.firstDeliveredQty}</td>
                <td>{row.pendingQty}</td>
                <td>{row.changeApplied ? '是' : '否'}</td>
                <td>{row.shipmentReady ? '是' : '否'}</td>
                <td>
                  <button
                    type="button"
                    disabled={!SECOND_DELIVERY_WRITE_AVAILABLE || disabled || submittingKey === key}
                    onClick={() => void handlePrepare(row, row.pendingQty)}
                  >
                    {submittingKey === key ? '提交中…' : '准备第二批交付'}
                  </button>
                </td>
              </tr>
            );
          })}
          {rows.length === 0 && !loading ? (
            <tr>
              <td colSpan={7} className="empty">
                暂无待第二批交付的订单
              </td>
            </tr>
          ) : null}
        </tbody>
      </table>
      </div>
      </ProtoSection>
      </ProtoPage>
    </div>
  );
};

export default OrderSecondDeliveryPage;

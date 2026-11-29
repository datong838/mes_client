import React, { useCallback, useEffect, useMemo, useState } from 'react';

/**
 * T-D-energyMetering
 * API: D.page.energyMetering (module TNET, domain page)
 *
 * 页面职责：表计读数与用量确认。
 * - 展示表计列表（来自真 API）
 * - 录入/确认表计读数
 * - 提交用量确认（幂等：同一 meterId + period 重复提交返回既有确认记录）
 *
 * 分层（同文件内）：
 * - handler: 入参校验 + 编排 + 错误码
 * - service: 业务规则（读数单调递增、用量计算）
 * - repo: 通过类型化 HTTP 客户端访问真 API
 */

// ---------------------------------------------------------------------------
// 错误码
// ---------------------------------------------------------------------------
export const EnergyMeteringErrorCode = {
  INVALID_INPUT: 'E_INVALID_INPUT',
  METER_NOT_FOUND: 'E_METER_NOT_FOUND',
  READING_NOT_MONOTONIC: 'E_READING_NOT_MONOTONIC',
  DUPLICATE_CONFIRMATION: 'E_DUPLICATE_CONFIRMATION',
  NETWORK_ERROR: 'E_NETWORK_ERROR',
} as const;

export type EnergyMeteringErrorCodeType =
  (typeof EnergyMeteringErrorCode)[keyof typeof EnergyMeteringErrorCode];

export class EnergyMeteringError extends Error {
  public readonly code: EnergyMeteringErrorCodeType;
  public readonly details?: unknown;

  constructor(code: EnergyMeteringErrorCodeType, message: string, details?: unknown) {
    super(message);
    this.name = 'EnergyMeteringError';
    this.code = code;
    this.details = details;
  }
}

// ---------------------------------------------------------------------------
// 领域类型
// ---------------------------------------------------------------------------
export interface EnergyMeter {
  id: string;
  name: string;
  unit: string;
  lastReading: number;
  lastReadingAt: string;
}

export interface MeterReading {
  meterId: string;
  period: string;
  reading: number;
  recordedAt: string;
}

export interface UsageConfirmation {
  id: string;
  meterId: string;
  period: string;
  previousReading: number;
  currentReading: number;
  usage: number;
  confirmedAt: string;
}

// ---------------------------------------------------------------------------
// 类型化 HTTP 客户端（真 API，不 mock）
// ---------------------------------------------------------------------------
export interface HttpClient {
  get<T>(path: string): Promise<T>;
  post<T>(path: string, body: unknown): Promise<T>;
}

/**
 * 默认客户端：基于浏览器 fetch，指向真 API 网关。
 * 通过 window.__MES_API_BASE__ 注入网关地址，缺省走同源 /api。
 */
export function createFetchHttpClient(baseUrl?: string): HttpClient {
  const resolveBase = (): string => {
    if (baseUrl && baseUrl.length > 0) return baseUrl;
    const injected = (globalThis as { __MES_API_BASE__?: unknown }).__MES_API_BASE__;
    if (typeof injected === 'string' && injected.length > 0) return injected;
    return '/api';
  };

  const request = async <T,>(method: 'GET' | 'POST', path: string, body?: unknown): Promise<T> => {
    const url = `${resolveBase()}${path}`;
    let response: Response;
    try {
      response = await fetch(url, {
        method,
        headers: { 'Content-Type': 'application/json' },
        body: body === undefined ? undefined : JSON.stringify(body),
      });
    } catch (err) {
      throw new EnergyMeteringError(
        EnergyMeteringErrorCode.NETWORK_ERROR,
        `请求失败: ${method} ${path}`,
        err,
      );
    }
    if (!response.ok) {
      throw new EnergyMeteringError(
        EnergyMeteringErrorCode.NETWORK_ERROR,
        `HTTP ${response.status}: ${method} ${path}`,
        { status: response.status },
      );
    }
    return (await response.json()) as T;
  };

  return {
    get: <T,>(path: string) => request<T>('GET', path),
    post: <T,>(path: string, body: unknown) => request<T>('POST', path, body),
  };
}

// ---------------------------------------------------------------------------
// repo：数据访问
// ---------------------------------------------------------------------------
export interface EnergyMeteringRepo {
  listMeters(): Promise<EnergyMeter[]>;
  getMeter(meterId: string): Promise<EnergyMeter | null>;
  saveReading(reading: MeterReading): Promise<MeterReading>;
  findConfirmation(meterId: string, period: string): Promise<UsageConfirmation | null>;
  saveConfirmation(confirmation: UsageConfirmation): Promise<UsageConfirmation>;
}

export function createEnergyMeteringRepo(http: HttpClient): EnergyMeteringRepo {
  return {
    async listMeters(): Promise<EnergyMeter[]> {
      const res = await http.get<{ items: EnergyMeter[] }>('/tnet/energy/meters');
      return Array.isArray(res.items) ? res.items : [];
    },
    async getMeter(meterId: string): Promise<EnergyMeter | null> {
      const res = await http.get<{ item: EnergyMeter | null }>(
        `/tnet/energy/meters/${encodeURIComponent(meterId)}`,
      );
      return res.item ?? null;
    },
    async saveReading(reading: MeterReading): Promise<MeterReading> {
      const res = await http.post<{ item: MeterReading }>('/tnet/energy/readings', reading);
      return res.item;
    },
    async findConfirmation(meterId: string, period: string): Promise<UsageConfirmation | null> {
      const res = await http.get<{ item: UsageConfirmation | null }>(
        `/tnet/energy/confirmations?meterId=${encodeURIComponent(meterId)}&period=${encodeURIComponent(period)}`,
      );
      return res.item ?? null;
    },
    async saveConfirmation(confirmation: UsageConfirmation): Promise<UsageConfirmation> {
      const res = await http.post<{ item: UsageConfirmation }>(
        '/tnet/energy/confirmations',
        confirmation,
      );
      return res.item;
    },
  };
}

// ---------------------------------------------------------------------------
// service：业务规则
// ---------------------------------------------------------------------------
export interface ConfirmUsageInput {
  meterId: string;
  period: string;
  currentReading: number;
}

export interface ConfirmUsageResult {
  confirmation: UsageConfirmation;
  idempotent: boolean;
}

export interface EnergyMeteringService {
  listMeters(): Promise<EnergyMeter[]>;
  confirmUsage(input: ConfirmUsageInput): Promise<ConfirmUsageResult>;
}

const PERIOD_PATTERN = /^\d{4}-(0[1-9]|1[0-2])$/;

export function createEnergyMeteringService(repo: EnergyMeteringRepo): EnergyMeteringService {
  return {
    async listMeters(): Promise<EnergyMeter[]> {
      return repo.listMeters();
    },

    async confirmUsage(input: ConfirmUsageInput): Promise<ConfirmUsageResult> {
      // 幂等：已存在确认记录直接返回
      const existing = await repo.findConfirmation(input.meterId, input.period);
      if (existing) {
        return { confirmation: existing, idempotent: true };
      }

      const meter = await repo.getMeter(input.meterId);
      if (!meter) {
        throw new EnergyMeteringError(
          EnergyMeteringErrorCode.METER_NOT_FOUND,
          `表计不存在: ${input.meterId}`,
        );
      }

      if (input.currentReading < meter.lastReading) {
        throw new EnergyMeteringError(
          EnergyMeteringErrorCode.READING_NOT_MONOTONIC,
          `读数不得小于上次读数 ${meter.lastReading}`,
          { lastReading: meter.lastReading, currentReading: input.currentReading },
        );
      }

      const usage = roundTo(input.currentReading - meter.lastReading, 3);
      const now = new Date().toISOString();

      await repo.saveReading({
        meterId: meter.id,
        period: input.period,
        reading: input.currentReading,
        recordedAt: now,
      });

      const confirmation: UsageConfirmation = {
        id: `${meter.id}:${input.period}`,
        meterId: meter.id,
        period: input.period,
        previousReading: meter.lastReading,
        currentReading: input.currentReading,
        usage,
        confirmedAt: now,
      };

      const saved = await repo.saveConfirmation(confirmation);
      return { confirmation: saved, idempotent: false };
    },
  };
}

function roundTo(value: number, digits: number): number {
  const factor = Math.pow(10, digits);
  return Math.round(value * factor) / factor;
}

// ---------------------------------------------------------------------------
// handler：入参校验 + 编排
// ---------------------------------------------------------------------------
export interface ConfirmUsageRequest {
  meterId: unknown;
  period: unknown;
  currentReading: unknown;
}

export interface EnergyMeteringHandler {
  listMeters(): Promise<EnergyMeter[]>;
  confirmUsage(request: ConfirmUsageRequest): Promise<ConfirmUsageResult>;
}

export function createEnergyMeteringHandler(service: EnergyMeteringService): EnergyMeteringHandler {
  return {
    async listMeters(): Promise<EnergyMeter[]> {
      return service.listMeters();
    },

    async confirmUsage(request: ConfirmUsageRequest): Promise<ConfirmUsageResult> {
      const meterId = request.meterId;
      if (typeof meterId !== 'string' || meterId.trim().length === 0) {
        throw new EnergyMeteringError(
          EnergyMeteringErrorCode.INVALID_INPUT,
          'meterId 必须为非空字符串',
        );
      }

      const period = request.period;
      if (typeof period !== 'string' || !PERIOD_PATTERN.test(period)) {
        throw new EnergyMeteringError(
          EnergyMeteringErrorCode.INVALID_INPUT,
          'period 必须为 YYYY-MM 格式',
        );
      }

      const currentReading = request.currentReading;
      if (
        typeof currentReading !== 'number' ||
        !Number.isFinite(currentReading) ||
        currentReading < 0
      ) {
        throw new EnergyMeteringError(
          EnergyMeteringErrorCode.INVALID_INPUT,
          'currentReading 必须为非负有限数字',
        );
      }

      return service.confirmUsage({
        meterId: meterId.trim(),
        period,
        currentReading,
      });
    },
  };
}

// ---------------------------------------------------------------------------
// 默认装配（真 API）
// ---------------------------------------------------------------------------
export function createDefaultHandler(): EnergyMeteringHandler {
  const http = createFetchHttpClient();
  const repo = createEnergyMeteringRepo(http);
  const service = createEnergyMeteringService(repo);
  return createEnergyMeteringHandler(service);
}

// ---------------------------------------------------------------------------
// React 页面组件
// ---------------------------------------------------------------------------
export interface EnergyMeteringPageProps {
  handler?: EnergyMeteringHandler;
}

export function EnergyMeteringPage(props: EnergyMeteringPageProps): React.ReactElement {
  const handler = useMemo<EnergyMeteringHandler>(
    () => props.handler ?? createDefaultHandler(),
    [props.handler],
  );

  const [meters, setMeters] = useState<EnergyMeter[]>([]);
  const [loading, setLoading] = useState<boolean>(true);
  const [error, setError] = useState<string | null>(null);
  const [selectedMeterId, setSelectedMeterId] = useState<string>('');
  const [period, setPeriod] = useState<string>(() => currentPeriod());
  const [readingInput, setReadingInput] = useState<string>('');
  const [result, setResult] = useState<ConfirmUsageResult | null>(null);
  const [submitting, setSubmitting] = useState<boolean>(false);

  const loadMeters = useCallback(async (): Promise<void> => {
    setLoading(true);
    setError(null);
    try {
      const items = await handler.listMeters();
      setMeters(items);
      setSelectedMeterId((prev) => (prev.length > 0 ? prev : (items[0]?.id ?? '')));
    } catch (err) {
      setError(toMessage(err));
    } finally {
      setLoading(false);
    }
  }, [handler]);

  useEffect(() => {
    void loadMeters();
  }, [loadMeters]);

  const selectedMeter = useMemo<EnergyMeter | null>(
    () => meters.find((m) => m.id === selectedMeterId) ?? null,
    [meters, selectedMeterId],
  );

  const onSubmit = useCallback(
    async (event: React.FormEvent<HTMLFormElement>): Promise<void> => {
      event.preventDefault();
      setError(null);
      setResult(null);
      setSubmitting(true);
      try {
        const parsed = Number(readingInput);
        const res = await handler.confirmUsage({
          meterId: selectedMeterId,
          period,
          currentReading: readingInput.trim().length === 0 ? Number.NaN : parsed,
        });
        setResult(res);
        await loadMeters();
      } catch (err) {
        setError(toMessage(err));
      } finally {
        setSubmitting(false);
      }
    },
    [handler, readingInput, selectedMeterId, period, loadMeters],
  );

  return (
    <div className="energy-metering-page" data-testid="energy-metering-page">
      <header className="energy-metering-page__header">
        <h1>表计读数与用量确认</h1>
        <button type="button" onClick={() => void loadMeters()} disabled={loading}>
          刷新
        </button>
      </header>

      {loading ? <p data-testid="loading">加载中…</p> : null}
      {error ? (
        <p role="alert" data-testid="error">
          {error}
        </p>
      ) : null}

      <section className="energy-metering-page__meters">
        <h2>表计列表</h2>
        {meters.length === 0 && !loading ? (
          <p data-testid="empty">暂无表计</p>
        ) : (
          <table>
            <thead>
              <tr>
                <th>选择</th>
                <th>名称</th>
                <th>单位</th>
                <th>上次读数</th>
                <th>上次时间</th>
              </tr>
            </thead>
            <tbody>
              {meters.map((meter) => (
                <tr key={meter.id} data-testid={`meter-row-${meter.id}`}>
                  <td>
                    <input
                      type="radio"
                      name="meter"
                      checked={meter.id === selectedMeterId}
                      onChange={() => setSelectedMeterId(meter.id)}
                      aria-label={`选择表计 ${meter.name}`}
                    />
                  </td>
                  <td>{meter.name}</td>
                  <td>{meter.unit}</td>
                  <td>{meter.lastReading}</td>
                  <td>{meter.lastReadingAt}</td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </section>

      <section className="energy-metering-page__confirm">
        <h2>用量确认</h2>
        <form onSubmit={(e) => void onSubmit(e)}>
          <label>
            表计
            <select
              value={selectedMeterId}
              onChange={(e) => setSelectedMeterId(e.target.value)}
              aria-label="表计"
            >
              <option value="">请选择</option>
              {meters.map((meter) => (
                <option key={meter.id} value={meter.id}>
                  {meter.name}
                </option>
              ))}
            </select>
          </label>

          <label>
            期间
            <input
              type="text"
              value={period}
              onChange={(e) => setPeriod(e.target.value)}
              placeholder="YYYY-MM"
              aria-label="期间"
            />
          </label>

          <label>
            本次读数
            <input
              type="number"
              value={readingInput}
              onChange={(e) => setReadingInput(e.target.value)}
              aria-label="本次读数"
              min={0}
              step="any"
            />
          </label>

          <button type="submit" disabled={submitting || selectedMeterId.length === 0}>
            {submitting ? '提交中…' : '确认用量'}
          </button>
        </form>

        {selectedMeter ? (
          <p data-testid="selected-meter-summary">
            当前表计：{selectedMeter.name}（上次读数 {selectedMeter.lastReading} {selectedMeter.unit}）
          </p>
        ) : null}

        {result ? (
          <div data-testid="confirm-result">
            <p>
              确认成功{result.idempotent ? '（幂等命中，已存在确认记录）' : ''}
            </p>
            <ul>
              <li>期间：{result.confirmation.period}</li>
              <li>上次读数：{result.confirmation.previousReading}</li>
              <li>本次读数：{result.confirmation.currentReading}</li>
              <li>用量：{result.confirmation.usage}</li>
              <li>确认时间：{result.confirmation.confirmedAt}</li>
            </ul>
          </div>
        ) : null}
      </section>
    </div>
  );
}

function currentPeriod(): string {
  const now = new Date();
  const month = String(now.getMonth() + 1).padStart(2, '0');
  return `${now.getFullYear()}-${month}`;
}

function toMessage(err: unknown): string {
  if (err instanceof EnergyMeteringError) {
    return `${err.code}: ${err.message}`;
  }
  if (err instanceof Error) {
    return err.message;
  }
  return String(err);
}

export default EnergyMeteringPage;

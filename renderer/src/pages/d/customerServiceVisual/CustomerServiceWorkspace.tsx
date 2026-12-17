import React, { useCallback, useEffect, useRef, useState } from 'react';
import {
  fetchAiStatus,
  fetchCustomerServiceOverview,
  type AiStatusResponse,
  type CustomerServiceOverviewResponse,
} from './customerServiceApi';
import CustomerServiceView, {
  type ContractStatusFilter,
  type DemandStatusFilter,
  type ServiceTab,
} from './CustomerServiceView';
import './customerServiceWorkspace.css';

const DEFAULT_ERROR = '暂时无法读取企业服务与模型额度数据，请稍后重试；若持续失败，请联系管理员检查服务配置。';

export default function CustomerServiceWorkspace() {
  const [tab, setTab] = useState<ServiceTab>('service');
  const [overview, setOverview] = useState<CustomerServiceOverviewResponse | null>(null);
  const [aiStatus, setAiStatus] = useState<AiStatusResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [contractStatus, setContractStatus] = useState<ContractStatusFilter>('all');
  const [demandStatus, setDemandStatus] = useState<DemandStatusFilter>('all');
  const [keyword, setKeyword] = useState('');
  const [overviewPage, setOverviewPage] = useState(1);
  const [drawerOpen, setDrawerOpen] = useState(false);
  const seqRef = useRef(0);

  const loadBase = useCallback(async () => {
    const seq = ++seqRef.current;
    setLoading(true);
    try {
      const [overviewRes, aiRes] = await Promise.all([
        fetchCustomerServiceOverview({ page: 1, pageSize: 20 }),
        fetchAiStatus(),
      ]);
      if (seq !== seqRef.current) return;
      setOverview(overviewRes);
      setAiStatus(aiRes);
      setError(null);
    } catch (err) {
      if (seq !== seqRef.current) return;
      setError((err as Error)?.message || DEFAULT_ERROR);
    } finally {
      if (seq === seqRef.current) setLoading(false);
    }
  }, []);

  useEffect(() => {
    void loadBase();
  }, [loadBase]);

  const handleKeywordChange = useCallback((value: string) => {
    setKeyword(value);
    setOverviewPage(1);
  }, []);

  return (
    <CustomerServiceView
      tab={tab}
      onTabChange={setTab}
      loading={loading}
      error={error}
      onReload={() => void loadBase()}
      overview={overview}
      aiStatus={aiStatus}
      contractStatus={contractStatus}
      onContractStatusChange={setContractStatus}
      demandStatus={demandStatus}
      onDemandStatusChange={setDemandStatus}
      keyword={keyword}
      onKeywordChange={handleKeywordChange}
      overviewPage={overviewPage}
      onOverviewPageChange={setOverviewPage}
      drawerOpen={drawerOpen}
      onDrawerOpenChange={setDrawerOpen}
    />
  );
}

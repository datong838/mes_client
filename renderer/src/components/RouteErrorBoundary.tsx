import React from 'react';

/**
 * 路由级错误边界
 *
 * 现状：371 个页面里仍有一部分未接线/半实现（缺参数、信封键不符、字段 undefined），
 * 一旦 render 抛错，React 18 会把整个 root 卸载 —— 用户看到的是「外壳没了、整屏空白」，
 * 分不清是页面坏了还是系统挂了。这里把错误收敛在内容区：外壳、导航、面包屑继续可用，
 * 页面位置给一张可读的失败卡，并显示错误原文与当前路由，便于定位。
 */

export interface RouteErrorBoundaryProps {
  /** 路由变化时重置错误态（用 path 作 key 也行，这里显式给） */
  resetKey?: string;
  children: React.ReactNode;
}

interface RouteErrorBoundaryState {
  error: Error | null;
}

export class RouteErrorBoundary extends React.Component<RouteErrorBoundaryProps, RouteErrorBoundaryState> {
  constructor(props: RouteErrorBoundaryProps) {
    super(props);
    this.state = { error: null };
  }

  static getDerivedStateFromError(error: Error): RouteErrorBoundaryState {
    return { error };
  }

  componentDidUpdate(prevProps: RouteErrorBoundaryProps): void {
    if (prevProps.resetKey !== this.props.resetKey && this.state.error) {
      this.setState({ error: null });
    }
  }

  componentDidCatch(error: Error): void {
    // 保留控制台可追溯（页面自身的问题仍要能被开发者看到），但不影响其它页面
    console.error('[route-error]', error);
  }

  render(): React.ReactNode {
    const { error } = this.state;
    if (!error) return this.props.children;

    return (
      <section className="route-error" data-testid="route-error">
        <header className="route-error__head">
          <h1>本页暂时打不开</h1>
          <p>
            页面在渲染时出错，其它页面不受影响。可先返回工作台继续办理，或把下面的错误原文交给开发定位。
          </p>
        </header>
        <pre className="route-error__detail">{error.message || String(error)}</pre>
        <div className="route-error__actions">
          <button type="button" onClick={() => this.setState({ error: null })}>
            重试本页
          </button>
          <a className="route-error__link" href="#/workbench">
            返回我的工作
          </a>
        </div>
      </section>
    );
  }
}

export default RouteErrorBoundary;

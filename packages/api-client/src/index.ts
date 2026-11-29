/* ------------------------------------------------------------------ *
 * packages/api-client/src/index.ts —— 再导出层（修复件）
 *
 * 页面 pages/d/quotation 用 `import('../../../../../../packages/api-client/src/index.js')`
 * 引这个路径，而真实实现在 client/shared/api-client/index.ts。
 * 这里只做 re-export，避免出现第二份 HTTP 客户端实现（单一真相）。
 * ------------------------------------------------------------------ */
export {
  createApiClient,
  ApiClientError,
  type ApiClient,
  type ApiClientOptions,
} from '../../../shared/api-client/index.js';

export { default } from '../../../shared/api-client/index.js';

// M1 落地（2026-11-29）：从 ws .toolchain alias 体系切到 pnpm workspace 真实解析。
// 要点：
//  1. 不写 include —— 用 vitest 默认（**/*.{test,spec}.?(c|m)[jt]s?(x)）。
//     ws 旧配置手写两条 glob 曾漏过 6 个 .tsx 测试（评审必炸1，防御性采纳默认值）。
//  2. 不设 environment —— 默认 node；实测 387 个测试零 DOM API（renderToStaticMarkup 方案）。
//  3. 零 alias —— ws 的 11 条 alias 全是绕 .toolchain 特殊安装的，workspace 下不需要。
//  4. 保留 dedupe：防 react 双实例。
export default {
  resolve: {
    dedupe: ["react", "react-dom"],
  },
};

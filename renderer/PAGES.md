# renderer 页面清单（M1 落地 · 2026-11-29）

> **警告（M4 前有效）**：本目录代码对 ws 契约编写，**未经真项目 cloud 验证**；
> M4 联调前不得作为接口依据。差异对照表的输入就是本文件。

## 路由可达页面（routes/manifest.ts，12 条）

| 路由 | id | 域 |
|---|---|---|
| `/` | desktop.home | desktop（shell/工作台） |
| `/login` | desktop.login | desktop |
| `/error` | desktop.error | desktop |
| `/tnet/device` | tnet.device.list | tnet |
| `/tnet/device/:id` | tnet.device.detail | tnet |
| `/tnet/device/dashboard` | tnet.device.dashboard | tnet |
| `/tnet/device/:id/edit` | tnet.device.form | tnet |
| `/mes/order` | mes.order.list | mes |
| `/mes/order/:id` | mes.order.detail | mes |
| `/wms/stock` | wms.stock.list | wms |
| `/qms/inspect` | qms.inspect.list | qms |
| `/sys/user` | sys.user.list | sys |

路由骨架是「六端入口 + 域路由注册」结构（manifest 提供注册/查找/校验/序列化）；
382 个页面组件按域挂在 `src/pages/{d,w,u,n,m}/`，由路由表引用的只是其中骨架级入口。

## 已验事实（M1 完成判据）

- tsc 0 错（renderer 自带 tsconfig，desktop/plugins 零卷入）
- vitest 387 文件 / 3347 用例全绿（与 ws 基线逐项相等）
- 3 页真渲染冒烟 PASS（quotation 动态 import 金丝雀 + orderPreparation + periodClose）
- verify_all `--scope client-real` 全 PASS

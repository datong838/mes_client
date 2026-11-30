# Q2-multi-device（模块 I-ELEC / 域 desktop）

## 目标

在既有 collab 框架（`client/renderer/src/framework/collab/im-client.ts`、`group-store.ts`）之上，
为桌面端提供**多设备会话同步**能力：同一账号在多个设备（桌面 / 移动 / Web）登录时，
消息、已读位点、群成员变更保持一致，并支持断线重连后的本地回放。

本卡**不新建聊天 UI**，只提供配置与协议说明，供 collab 框架消费。

## 依赖

- 上游：`T-Q2-collab-bridge`
  - `im-client.ts`：登录 / 会话 / 群 / 消息封装，断线重连与本地回放
  - `group-store.ts`：群与成员状态存储

## 多设备同步模型

### 设备标识

每台设备在首次登录时生成稳定的 `deviceId`（UUID v4），持久化到本地存储，
随登录请求上报。服务端以 `(accountId, deviceId)` 作为会话主键。

### 同步游标

每个会话维护单调递增的 `seq`（服务端分配）。设备本地保存 `lastSeq`，
重连时以 `lastSeq` 作为 `since` 参数拉取增量消息，实现本地回放。

### 已读位点

已读位点以 `(conversationId, accountId)` 为键，值为 `readSeq`。
多设备间通过 `sync:read` 事件广播，冲突时取 `max(readSeq)`（单调合并，幂等）。

### 群成员变更

群成员变更以事件流形式下发（`group.member.added` / `group.member.removed`），
`group-store.ts` 按 `seq` 顺序应用，重复事件按 `eventId` 去重（幂等）。

## 断线重连与回放

1. 连接断开后按指数退避重连（初始 500ms，上限 30s，带抖动）。
2. 重连成功后发送 `sync:resume { since: lastSeq }`。
3. 服务端返回增量消息与事件；客户端按 `seq` 排序应用，跳过 `seq <= lastSeq` 的重复项。
4. 若服务端返回 `resyncRequired: true`（增量窗口过期），客户端清空本地缓存并全量拉取。

## 幂等与去重

- 消息：以 `messageId` 去重，重复提交返回既有 `seq`，不重复入库。
- 已读位点：单调合并，重复上报无副作用。
- 群事件：以 `eventId` 去重。

## 错误码

| 码 | 含义 |
| --- | --- |
| `IM_INVALID_PARAM` | 入参校验失败（缺字段 / 类型错误） |
| `IM_DEVICE_CONFLICT` | 同一 deviceId 被不同账号占用 |
| `IM_RESYNC_REQUIRED` | 增量窗口过期，需全量重同步 |
| `IM_UNAUTHORIZED` | 会话失效，需重新登录 |

## 验收

- 产物存在且非空：`multidevice.md`、`config.json`。
- 配置可被 collab 框架直接读取（见 `config.json` 字段说明）。

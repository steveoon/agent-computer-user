# Zhipin Recruitment Event Tracking Map

## 结论

当前 zhipin 相关埋点一共覆盖 `message_received`、`message_sent`、`candidate_contacted`、`wechat_exchanged` 四类；`interview_booked` 来自 Duliday 面试预约工具，`candidate_hired` 当前只能由 Open API/人工/外部回调补录。

## 三层架构

```text
zhipin 浏览器工具 / onStepFinish
  -> RecruitmentEventBuilder
  -> app_huajune.recruitment_events

外部项目 / Claude Code / RPA
  -> POST /api/v1/recruitment-events
  -> app_huajune.recruitment_events
```

| 层级 | 当前实现 | 外部接入映射 |
|---|---|---|
| 声明层 | `lib/tools/tool-registry.ts` 注册 `zhipin_*` 工具 | 不调用浏览器工具，只按事件语义调用 Open API |
| 触发层 | 工具内部成功后记录，或 `onStepFinish` 读取工具结果后记录 | 外部系统在同等业务动作完成后主动写事件 |
| 写入层 | `RecruitmentEventBuilder` + `recordAsync()` | `POST /api/v1/recruitment-events` |

## 关键入口

| 类型 | 入口 | 作用 |
|---|---|---|
| Open API 写入端点 | `app/api/v1/recruitment-events/route.ts` | 接收外部招聘事件写入请求 |
| Open API 转换服务 | `lib/services/recruitment-event/open-api.ts` | 校验请求体，转换为 `RecruitmentEventBuilder` 事件 |
| 工具埋点 Builder | `lib/services/recruitment-event/builder.ts` | 统一生成 `candidateKey`、`sessionId`、`eventDetails` |
| 工具直接写入 helper | `lib/services/recruitment-event/tool-helpers.ts` | `message_sent`、`candidate_contacted` 等工具内写入封装 |
| 工具结果处理器 | `lib/services/recruitment-event/step-handlers.ts` | 在 `onStepFinish` 中处理读类工具结果 |
| Web Chat 触发入口 | `app/api/chat/route.ts` | 设置 `apiSource=web` 的招聘上下文，并调用 `processStepToolResults()` |
| Open Chat 触发入口 | `app/api/v1/chat/route.ts` | 设置 `apiSource=open_api` 的招聘上下文，并调用 `processStepToolResults()` |
| zhipin 工具注册 | `lib/tools/tool-registry.ts` | 注册所有可用的 `zhipin_*` 工具 |
| zhipin 工具导出 | `lib/tools/zhipin/index.ts` | 汇总导出 zhipin 浏览器工具全集 |

## 全量工具检查结果

| 工具名 | 是否产生埋点 | 事件类型 | 触发方式 |
|---|---:|---|---|
| `zhipin_get_unread_candidates_improved` | 是 | `message_received` | `onStepFinish` 自动处理工具返回结果 |
| `zhipin_open_candidate_chat_improved` | 否 | - | 只提供候选人打开结果和未读上下文 |
| `zhipin_get_chat_details` | 是 | `wechat_exchanged` | `onStepFinish` 从聊天详情检测微信交换卡片 |
| `zhipin_send_message` | 是 | `message_sent` | 工具点击发送成功后记录 |
| `zhipin_exchange_wechat` | 是 | `wechat_exchanged` | 工具点击换微信并确认成功后记录 |
| `zhipin_say_hello` | 是 | `candidate_contacted` | 每个候选人打招呼按钮点击成功后记录 |
| `zhipin_get_candidate_list` | 否 | - | 只读取推荐候选人列表 |
| `zhipin_open_resume` | 否 | - | 只打开简历弹窗 |
| `zhipin_locate_resume_canvas` | 否 | - | 只定位简历 Canvas |
| `zhipin_close_resume_detail` | 否 | - | 只关闭简历弹窗 |
| `zhipin_get_username` | 否 | - | 只读取当前账号用户名 |
| `zhipin_reply_generator` | 否 | - | 只生成回复内容，不写招聘事件 |
| `duliday_interview_booking` | 是 | `interview_booked` | Duliday 预约接口返回成功后记录；不是 zhipin 浏览器工具 |
| 无当前工具 | 仅 Open API | `candidate_hired` | 当前没有 zhipin 工具自动记录 |

## 通用字段规则

| Open API 字段 | 当前工具侧来源 | 外部接入建议 |
|---|---|---|
| `agentId` | `/api/chat` 请求体 `agentId`，缺省 `AGENT_ID`，再缺省 `default` | 必填，使用实际招聘账号/Agent 标识 |
| `sourcePlatform` | zhipin 工具固定 `zhipin`；Duliday 面试工具固定 `duliday` | zhipin 渠道传 `zhipin`；Duliday 回调传 `duliday` |
| `apiSource` | 工具内为 `web` 或 `/api/v1/chat` 上下文；Open API 固定 `open_api` | 不需要传，接口内部固定为 `open_api` |
| `dataSource` | 工具内固定 `tool_auto` | Open API 默认 `api_callback`；人工后台补录传 `manual` |
| `eventTime` | 工具记录时的服务端当前时间 | 外部有真实发生时间就传 ISO 字符串，建议带 `+08:00` |
| `candidate.name` | 各工具从 DOM 或参数读取 | 必填 |
| `candidate.position` | 见各事件说明 | 影响 `candidateKey`，必须按同一口径传 |
| `job.jobName` | zhipin 中通常是 `communicationPosition` | 用于岗位维度和自动识别 `brandId` |
| `brandId` | 由 `extractBrandIdFromJobName(jobName)` 自动识别 | 已知品牌 ID 时直接传；否则传 `job.jobName` 让服务端识别 |
| `idempotencyKey` | 工具内没有 | 外部必须生成稳定唯一键，避免重复写入 |

## `candidate.position` 口径速查

`candidate.position` 会参与 `candidateKey = sourcePlatform + candidate.name + candidate.position`，外部项目必须按事件保持同一口径。

| 事件 | 当前 zhipin 工具口径 | 外部接入建议 |
|---|---|---|
| `message_received` | 聊天列表 `.source-job`，内部也会作为 `job.jobName` | 没有更可靠岗位时，用列表里的岗位/职位文本 |
| `message_sent` | `jobName`，即 `zhipin_get_chat_details.summary.communicationPosition` | 复制当前口径，传沟通职位/待招岗位 |
| `candidate_contacted` | 推荐卡片里的候选人期望职位 | 若只复刻当前工具，传候选人期望职位；如要补岗位维度，可额外传 `job.jobName` |
| `wechat_exchanged` 主动点击 | `jobName`，即沟通职位/待招岗位 | 传沟通职位/待招岗位 |
| `wechat_exchanged` 聊天检测 | `candidateInfo.position`，即候选人期望职位 | 若要严格复刻当前检测逻辑，传候选人期望职位，同时传 `job.jobName=communicationPosition` |
| `interview_booked` | Duliday 工具入参 `candidatePosition` | 传业务系统里的候选人岗位/职位 |
| `candidate_hired` | 无当前工具口径 | 与上游上岗/入职系统保持一致 |

## 事件 1: `message_received`

### 触发点

| 项目 | 当前实现 |
|---|---|
| 工具 | `zhipin_get_unread_candidates_improved` |
| 处理器 | `processStepToolResults()` -> `handleUnreadCandidatesEvent()` |
| 时机 | AI SDK 每一步工具执行完成后，如果工具返回 `success=true` 且候选人 `hasUnread=true` |
| 去重 | 同一 `sessionId` 当天已存在 `message_received` 时跳过 |

### 数据源

| Open API 字段 | 当前 zhipin 来源 | 说明 |
|---|---|---|
| `candidate.name` | 聊天列表候选人姓名元素 | 必填 |
| `candidate.position` | 聊天列表 `.source-job` | zhipin 这里是列表里展示的职位/岗位文本 |
| `job.jobName` | 当前内部逻辑使用 `candidate.position` | 内部用 `jobId=0`、`jobName=position` |
| `details.unreadCount` | 未读 badge/dot 解析出的 `unreadCount` | 没有数字时按 `1` |
| `details.lastMessagePreview` | 聊天列表预览文本 `preview` | 从列表文本去掉姓名、时间、数字后截断 |

### 记录逻辑

1. 过滤 `hasUnread && name` 的候选人。
2. 用 `sourcePlatform + candidate.name + candidate.position` 生成 `candidateKey`。
3. 用 `agentId + candidateKey + 当天日期` 生成 `sessionId`。
4. 如果同一 `sessionId` 已有 `message_received`，跳过。
5. 写入 `eventDetails.type=message_received`、`unreadCount`、`lastMessagePreview`。

### Open API 示例

```json
{
  "events": [
    {
      "idempotencyKey": "zhipin-unread:<agentId>:<candidateName>:<date>:<sourceMessageId>",
      "agentId": "siwen-zhipin-1",
      "sourcePlatform": "zhipin",
      "eventType": "message_received",
      "eventTime": "2026-05-08T10:00:00+08:00",
      "candidate": {
        "name": "张三",
        "position": "肯德基服务员"
      },
      "job": {
        "jobId": 0,
        "jobName": "肯德基服务员"
      },
      "details": {
        "unreadCount": 2,
        "lastMessagePreview": "您好，我想了解一下这个岗位"
      }
    }
  ]
}
```

## 事件 2: `message_sent`

### 触发点

| 项目 | 当前实现 |
|---|---|
| 工具 | `zhipin_send_message` |
| 时机 | 输入消息、点击“发送”并等待成功后 |
| 写入函数 | `recordMessageSentEvent()` |
| 去重 | 工具内不做幂等；Open API 依赖 `idempotencyKey` |

### 数据源

| Open API 字段 | 当前 zhipin 来源 | 说明 |
|---|---|---|
| `details.content` | 工具入参 `message` | 实际发送内容 |
| `candidate.name` | 工具入参 `candidateName` | 来自 `zhipin_get_chat_details.summary.candidateName` |
| `candidate.position` | 工具内部设置为 `jobName` | 注意：zhipin 发送消息用沟通职位生成 `candidateKey` |
| `candidate.age` | `candidateAge` | 来自 `summary.candidateAge`，如 `21岁` |
| `candidate.education` | `candidateEducation` | 来自 `summary.candidateEducation` |
| `candidate.expectedSalary` | `candidateExpectedSalary` | 来自 `summary.candidateExpectedSalary` |
| `candidate.expectedLocation` | `candidateExpectedLocation` | 来自 `summary.candidateExpectedLocation` |
| `job.jobId` | 工具入参 `jobId` | 可选 |
| `job.jobName` | 工具入参 `jobName` | 来自 `summary.communicationPosition` |
| `details.unreadCountBeforeReply` | `unreadCountBeforeReply` | 优先来自 `zhipin_open_candidate_chat_improved.clickedCandidate.unreadCount` |

### 记录逻辑

1. `jobName` 通过 `extractBrandIdFromJobName()` 识别 `brandId`。
2. `candidate.position` 使用 `jobName`，不是候选人期望职位。
3. `candidate.age`、`candidate.expectedSalary` 会被解析成标准字符串。
4. `unreadCountBeforeReply > 0` 时，`wasUnreadBeforeReply=true`，影响 `unreadReplied` 指标。
5. 通过 `MAX(message_sequence)+1` 生成同会话消息序号。

### Open API 示例

```json
{
  "events": [
    {
      "idempotencyKey": "zhipin-send:<agentId>:<candidateName>:<messageId>",
      "agentId": "siwen-zhipin-1",
      "sourcePlatform": "zhipin",
      "eventType": "message_sent",
      "eventTime": "2026-05-08T10:01:00+08:00",
      "candidate": {
        "name": "张三",
        "position": "肯德基-兼职-全市可安排",
        "age": "21岁",
        "education": "本科",
        "expectedSalary": "3000-4000元",
        "expectedLocation": "上海"
      },
      "job": {
        "jobId": 900001,
        "jobName": "肯德基-兼职-全市可安排"
      },
      "details": {
        "content": "您好，可以沟通一下岗位吗？",
        "isAutoReply": true,
        "unreadCountBeforeReply": 2
      }
    }
  ]
}
```

## 事件 3: `candidate_contacted`

### 触发点

| 项目 | 当前实现 |
|---|---|
| 工具 | `zhipin_say_hello` |
| 时机 | 每个候选人的“打招呼”按钮点击成功后 |
| 写入函数 | `recordCandidateContactedEvent()` |
| 去重 | 工具内不做幂等；Open API 依赖 `idempotencyKey` |

### 数据源

| Open API 字段 | 当前 zhipin 来源 | 说明 |
|---|---|---|
| `candidate.name` | 推荐卡片 `.name` | 找不到时回退 `候选人<index>` |
| `candidate.position` | 推荐卡片期望职位 | 从白领 `.row-flex` 或蓝领 `.timeline-wrap.expect` 提取 |
| `candidate.age` | 推荐卡片 `.base-info` | 例如 `24岁` |
| `candidate.education` | 推荐卡片 `.base-info` | 例如 `大专`、`本科` |
| `candidate.expectedLocation` | 推荐卡片期望城市 | 从期望信息第一段提取 |
| `candidate.expectedSalary` | 推荐卡片 `.salary-wrap` | 例如 `3-5K` |
| `job` | 当前工具不传 | 内部不会写 `jobId/jobName/brandId` |

### 记录逻辑

1. 按 `candidateIndices` 逐个定位推荐卡片。
2. 点击卡片内 `button.btn.btn-greet`。
3. 成功后提取候选人快照。
4. 写入 `eventDetails.type=candidate_contacted`。

### Open API 示例

```json
{
  "events": [
    {
      "idempotencyKey": "zhipin-hello:<agentId>:<candidateName>:<campaignId>",
      "agentId": "siwen-zhipin-1",
      "sourcePlatform": "zhipin",
      "eventType": "candidate_contacted",
      "eventTime": "2026-05-08T10:05:00+08:00",
      "candidate": {
        "name": "李四",
        "position": "服务员",
        "age": "24岁",
        "education": "大专",
        "expectedSalary": "3-5K",
        "expectedLocation": "上海"
      },
      "details": {}
    }
  ]
}
```

## 事件 4: `wechat_exchanged`

### 触发点 A: 主动点击换微信

| 项目 | 当前实现 |
|---|---|
| 工具 | `zhipin_exchange_wechat` |
| 时机 | 点击“换微信”按钮并点击确认成功后 |
| 事件状态 | `details.exchangeType=requested` |
| 去重 | 工具内不查重；Open API 依赖 `idempotencyKey` |

### 数据源 A

| Open API 字段 | 当前 zhipin 来源 | 说明 |
|---|---|---|
| `candidate.name` | 工具入参 `candidateName` | 来自 `zhipin_get_chat_details.summary.candidateName` |
| `candidate.position` | 工具内部设置为 `jobName` | 用沟通职位生成 `candidateKey` |
| `candidate.age` | `candidateAge` | 来自聊天详情 summary |
| `candidate.education` | `candidateEducation` | 来自聊天详情 summary |
| `candidate.expectedSalary` | `candidateExpectedSalary` | 来自聊天详情 summary |
| `candidate.expectedLocation` | `candidateExpectedLocation` | 来自聊天详情 summary |
| `job.jobId` | 工具入参 `jobId` | 可选 |
| `job.jobName` | 工具入参 `jobName` | 来自 `summary.communicationPosition` |
| `details.wechatNumber` | 交换后 DOM 卡片解析 | 可能为空 |
| `details.exchangeType` | 固定 `requested` | 表示我方发起换微信请求 |

### 触发点 B: 聊天详情检测到微信交换卡片

| 项目 | 当前实现 |
|---|---|
| 工具 | `zhipin_get_chat_details` |
| 处理器 | `processStepToolResults()` -> `handleChatDetailsWechatExchange()` |
| 时机 | 工具返回的 `chatMessages` 中存在 `messageType=wechat-exchange` |
| 事件状态 | `details.exchangeType=completed` |
| 去重 | 同一 `sessionId` 已存在 `wechat_exchanged` 时跳过 |

### 数据源 B

| Open API 字段 | 当前 zhipin 来源 | 说明 |
|---|---|---|
| `candidate.name` | `data.candidateInfo.name` | 必填 |
| `candidate.position` | `data.candidateInfo.position` | 候选人期望职位 |
| `candidate.age` | `data.candidateInfo.age` | 会解析年龄 |
| `candidate.education` | `data.candidateInfo.education` | 学历 |
| `candidate.expectedSalary` | `data.candidateInfo.expectedSalary` | 期望薪资 |
| `candidate.expectedLocation` | `data.candidateInfo.expectedLocation` | 期望城市 |
| `job.jobName` | `data.candidateInfo.communicationPosition` | 沟通职位/待招岗位 |
| `details.wechatNumber` | `chatMessages[].content` 正则提取 | 支持 `微信号: xxx` 或纯 ID |
| `details.exchangeType` | 固定 `completed` | 表示聊天记录已确认交换成功 |

### Open API 示例

```json
{
  "events": [
    {
      "idempotencyKey": "zhipin-wechat:<agentId>:<candidateName>:<wechatCardId>",
      "agentId": "siwen-zhipin-1",
      "sourcePlatform": "zhipin",
      "eventType": "wechat_exchanged",
      "eventTime": "2026-05-08T10:10:00+08:00",
      "candidate": {
        "name": "张三",
        "position": "肯德基-兼职-全市可安排",
        "age": "21岁",
        "education": "本科",
        "expectedSalary": "3000-4000元",
        "expectedLocation": "上海"
      },
      "job": {
        "jobId": 900001,
        "jobName": "肯德基-兼职-全市可安排"
      },
      "details": {
        "wechatNumber": "wx_123456",
        "exchangeType": "completed"
      }
    }
  ]
}
```

## 事件 5: `interview_booked`

### 触发点

| 项目 | 当前实现 |
|---|---|
| 工具 | `duliday_interview_booking` |
| 时机 | Duliday 入职/预约 API 返回 `code === 0` |
| 平台 | 内部强制 `sourcePlatform=duliday` |
| 说明 | 不是 zhipin 浏览器工具，但属于招聘统计漏斗 |

### 数据源

| Open API 字段 | 当前来源 | 说明 |
|---|---|---|
| `candidate.name` | 工具入参 `name` | 候选人姓名 |
| `candidate.position` | 工具入参 `candidatePosition` | 候选人岗位/职位 |
| `candidate.age` | 工具入参 `age` | 字符串 |
| `candidate.gender` | `genderId` 映射 | `1=男`，`2=女` |
| `candidate.education` | 工具入参 `education` | 学历 |
| `job.jobId` | 工具入参 `jobId` | Duliday 岗位 ID |
| `job.jobName` | 工具入参 `jobName` | 用于识别品牌 |
| `details.interviewTime` | 工具入参 `interviewTime` | 面试时间 |
| `details.candidatePhone` | 工具入参 `phone` | 候选人手机号 |

### Open API 示例

```json
{
  "events": [
    {
      "idempotencyKey": "duliday-interview:<agentId>:<entryUserId>",
      "agentId": "siwen-zhipin-1",
      "sourcePlatform": "duliday",
      "eventType": "interview_booked",
      "eventTime": "2026-05-08T11:00:00+08:00",
      "candidate": {
        "name": "张三",
        "position": "服务员",
        "age": "21",
        "gender": "男",
        "education": "大专"
      },
      "job": {
        "jobId": 900001,
        "jobName": "肯德基-兼职-全市可安排"
      },
      "details": {
        "interviewTime": "2026-05-09 14:00",
        "candidatePhone": "13800000000"
      }
    }
  ]
}
```

## 事件 6: `candidate_hired`

### 触发点

| 项目 | 当前实现 |
|---|---|
| zhipin 工具 | 无 |
| Duliday 工具 | 无 |
| Open API | 支持 |
| 推荐来源 | 外部回调、人工后台、运营补录 |

### Open API 示例

```json
{
  "events": [
    {
      "idempotencyKey": "hire:<agentId>:<candidateExternalId>",
      "agentId": "siwen-zhipin-1",
      "sourcePlatform": "duliday",
      "dataSource": "manual",
      "eventType": "candidate_hired",
      "eventTime": "2026-05-10T09:00:00+08:00",
      "candidate": {
        "name": "张三",
        "position": "服务员"
      },
      "job": {
        "jobId": 900001,
        "jobName": "肯德基-兼职-全市可安排"
      },
      "details": {
        "hireDate": "2026-05-10",
        "notes": "运营后台补录"
      }
    }
  ]
}
```

## 两阶段流程

### 阶段 1: 外部项目采集业务动作

| 业务动作 | 应写事件 | 必须采集的最小字段 |
|---|---|---|
| 发现候选人有未读消息 | `message_received` | `agentId`、候选人姓名、未读数、最后消息预览 |
| 向候选人发送消息 | `message_sent` | `agentId`、候选人姓名、发送内容、回复前未读数 |
| 主动打招呼 | `candidate_contacted` | `agentId`、候选人姓名 |
| 换微信成功/检测到微信卡片 | `wechat_exchanged` | `agentId`、候选人姓名、交换状态 |
| 面试预约成功 | `interview_booked` | `agentId`、候选人姓名、面试时间 |
| 候选人上岗 | `candidate_hired` | `agentId`、候选人姓名、上岗日期 |

### 阶段 2: 调用 Open API

```bash
curl -sS -X POST "$OPEN_API_BASE_URL/api/v1/recruitment-events" \
  -H "Authorization: Bearer $OPEN_API_TOKEN" \
  -H "Content-Type: application/json" \
  --data @events.json
```

## 边界条件

| 条件 | 当前实现 | 外部接入要求 |
|---|---|---|
| 幂等 | 工具内大多不传 `idempotencyKey` | 外部必须传稳定 `idempotencyKey` |
| 时间 | 工具使用服务端当前时间 | 外部应传真实事件发生时间，不能超过未来 5 分钟或早于 90 天 |
| `candidateKey` | `sourcePlatform + candidate.name + candidate.position` | 同一候选人的 `position` 口径必须稳定 |
| zhipin `message_sent` | `candidate.position=jobName` | 外部复制 zhipin 口径时也应这样传 |
| zhipin `candidate_contacted` | 没有 `jobName/brandId` | 外部如能拿到岗位，应补 `job.jobName`，但会改变维度丰富度 |
| 双写 | zhipin 工具和 Open API 同时写同一动作会重复计数 | 同一 `agentId` 跑 zhipin 工具时，不要再从外部写同渠道 `message_received/message_sent` |
| 微信交换 | 主动点击为 `requested`，聊天记录确认为 `completed` | 外部能确认成功时优先传 `completed` |
| 面试/上岗 | zhipin 页面本身拿不到 | 由 Duliday 或运营系统回调/补录 |

## 检查逻辑

本文件按以下路径核对，避免遗漏：

1. `lib/tools/tool-registry.ts`：确认所有注册的 `zhipin_*` 工具。
2. `lib/tools/zhipin/index.ts`：确认 zhipin 工具导出全集。
3. `lib/services/recruitment-event/tool-helpers.ts`：确认工具内部直接写入函数。
4. `lib/services/recruitment-event/step-handlers.ts`：确认 `onStepFinish` 自动埋点处理器。
5. `lib/tools/zhipin/*.tool.ts`：逐个核对工具是否调用埋点函数。
6. `lib/tools/duliday/duliday-interview-booking-tool.ts`：补充非 zhipin 浏览器工具的面试转化事件。
7. `lib/services/recruitment-event/open-api.ts`：确认 Open API 支持的事件类型和字段。

## 结论

外部项目不需要复刻 zhipin 浏览器自动化，只需要在相同业务时机调用 `POST /api/v1/recruitment-events`；关键是保持 `eventType`、`candidate.position`、`job.jobName`、`unreadCountBeforeReply` 和 `idempotencyKey` 的口径稳定。

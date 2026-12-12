# 跨平台适配细则

目标：同一套 skill 资产，在 WorkBuddy、豆包工作等 Agent 平台上都能用，**不重写内容**。

---

## 1. 底座：Agent Skills 通用标准

绝大多数 Agent 平台认这套结构：

```
<skill-name>/
├── SKILL.md            # 必须有：frontmatter(name, description) + 指令正文
├── references/         # 按需加载的参考文档
├── assets/             # 模板、静态资源
├── scripts/            # 确定性脚本
└── evals/              # 验收用例
```

**frontmatter 最小集**：

```yaml
---
name: hong-3d-courseware
description: <一句话触发场景，含关键词与边界>
---
```

平台差异主要在**额外字段**和**加载机制**，核心结构一致。

---

## 2. WorkBuddy

- 用户级 skill 目录：`~/.workbuddy/skills/`（Windows 下为 `%USERPROFILE%\.workbuddy\skills\`）；项目级目录为工作区内的 `.workbuddy/skills/`。
- frontmatter 支持 `name`、`description`；部分版本支持 `allowed-tools`、`license`、`metadata`。
- `description` 是**触发匹配的唯一依据**，务必写全场景词与边界。
- 加载是**渐进式**：先读 `SKILL.md`，需要时才读 `references/`。

## 3. 豆包工作（及其他平台）

> ⚠️ **诚实声明**：豆包工作的 skill 具体字段规范我尚未逐一核实，以下为通用兼容做法；落地前请对照其官方文档微调 frontmatter，**不要假设字段完全一致**。

通用兼容原则：

1. **只用 `name` + `description` 两个必填字段**，其余作为平台各自扩展——这样任何平台都能先跑起来。
2. **正文不引用平台专属语法**（如某平台的工具调用宏），用自然语言指令描述动作。
3. **脚本只用 Python 标准库 + Node 内置**，不装第三方包。
4. **assets 里的 613KB 库**：若平台对包体有上限，改为"首次运行由脚本生成/下载"的降级方案（会牺牲一次离线能力）。

### 迁移检查清单

| 检查项 | 通过标准 |
|---|---|
| frontmatter 只有 name+description | 任何平台可识别 |
| 正文无平台专属工具名 | 搜索 "mcp__"、"SendMessage" 等应为 0 |
| 路径全部参数化 | 无硬编码 `C:\`、`H:\`、`/home` |
| 脚本零第三方依赖 | `python scripts/build.py --help` 能跑 |
| 相对路径引用正确 | `references/xxx.md` 都能打开 |
| description 含触发词 | 含"3D课件/三维/互动课件"等 |

---

## 4. 双轴验收（架构铁律 2）

跨平台适配 ≠ 只改文件格式。必须同时验收两条轴：

### 轴一：文件格式适配
- frontmatter 字段合法、结构标准、引用完整。

### 轴二：运行时能力适配
- 模型能否读到 `references/`（渐进加载支持？）
- 能否执行 `scripts/`（沙箱允许 Python？）
- 是否有文件写入权限、落点限制
- 工具权限模型是否允许"写文件/跑命令"

**只有两条轴都过，才算"在该平台可用"。** 文件放进去能识别、但跑不了脚本，等于半残。

---

## 5. 最小可运行原则

新平台首次落地，先交付**最小可运行版**：
- `SKILL.md` 一个文件 + `assets/template.html`，
- 不含 scripts，模型手写单文件即可产出。

确认能触发、能出东西后，再补 `references/`、`scripts/`。**先通链路，再加能力。**

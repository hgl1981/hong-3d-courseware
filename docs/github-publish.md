# 发布到 GitHub

这个目录已经是一个**可直接推送的 git 仓库**（已初始化并完成首次提交），
你只需要建远端、改用户名、推上去。

---

## 一、先改掉占位符

README 里有一处 `YOUR_GITHUB_NAME` 占位符（在"快速开始"的 clone 命令里），换成你的 GitHub 用户名：

```bash
# 在仓库根目录执行，把 xxx 换成你的 GitHub 用户名
python - <<'PY'
import io, os, re
name = "xxx"                      # ← 改这里
for fn in ("README.md", "README.en.md"):
    if not os.path.isfile(fn):
        continue
    s = io.open(fn, encoding="utf-8").read()
    s2 = re.sub(r"YOUR_GITHUB_NAME", name, s)
    if s2 != s:
        io.open(fn, "w", encoding="utf-8").write(s2)
        print("updated", fn)
PY
```

顺手检查有没有漏网的占位符与个人路径：

```bash
grep -rn "YOUR_GITHUB_NAME\|H:\\\\workbuddy\|C:\\\\Users" --include="*.md" . | grep -v "^./docs/github-publish.md"
```

---

## 二、在 GitHub 建空仓库

网页操作：右上 `+` → **New repository**

| 字段 | 填什么 |
|---|---|
| Repository name | `hong-3d-courseware` |
| Description | `把任意学科知识点做成一页能拖能点的单文件 3D 互动课件 · Agent Skill` |
| Visibility | Public（要给人用就公开） |
| Initialize this repository with | **什么都不要勾**（README / .gitignore / license 我们都有了，勾了会冲突） |

## 三、推送

```bash
# 二选一：HTTPS（要 Personal Access Token）或 SSH
git remote add origin https://github.com/xxx/hong-3d-courseware.git
# git remote add origin git@github.com:xxx/hong-3d-courseware.git

git branch -M main
git push -u origin main
```

若提示身份未配置：

```bash
git config user.name  "你的名字"
git config user.email "你的邮箱"
```

## 四、补齐仓库信息（决定别人能不能搜到）

仓库页右上 **About** 的齿轮里填：

**Topics**（每个都是搜索入口，建议全填）：

```
three.js  agent-skills  ai-skill  education  edtech  courseware
html5  single-file  offline  webgl  3d  k12  teacher-tools
chinese  skill  claude-skills
```

**About 描述**用上面那句一行话，并勾上 **Use your repository description**。

## 五、确认 CI 跑通

推送后进 **Actions** 标签页，`validate` 工作流应自动跑完，四步全绿：

1. Python 脚本语法
2. 示例源码 JS 语法（`node --check`）
3. 已提交成品结构校验（`scripts/check.py`）
4. 从源码重建（证明 `build.py` 仍能拼出合法成品）
5. 文档链接自检（相对链接不得断）

有红叉就先在本地跑同名命令复现，别忽略——这三个示例是这个包的"证据链"，
它们挂了等于宣称的能力没人能验证。

## 六、打第一个 Release

```bash
git tag -a v1.5.0 -m "v1.5.0：拖拽手感修复 + 全屏闯关"
git push origin v1.5.0
```

然后在 **Releases → Draft a new release** 里选 `v1.5.0`，标题填 `v1.5.0 — 拖拽手感 + 闯关`，
正文直接贴 `CHANGELOG.md` 里对应的一段。附件可以传一份 zip（见下）。

生成干净的 zip（排除自测产物）：

```bash
cd ..
git -C hong-3d-courseware archive --format=zip \
    --prefix=hong-3d-courseware/ \
    -o hong-3d-courseware-v1.5.0.zip HEAD
```

## 七、之后每次改动

```bash
git add -A
git commit -m "fix(interactions): 拖拽改像素增量映射，修触屏断流"
git push
```

`CHANGELOG.md` 补一段，`evals/evals.json` 的 `version` 同步。
如果改动涉及交互或渲染，**先把第 6 步实测做完再推**——这个仓库唯一会被人质疑的地方，
就是"说的能力有没有真的验过"。

---

## 附：仓库设置建议

| 设置 | 位置 | 建议值 |
|---|---|---|
| Issues | Settings → General → Features | 开启（踩坑记录靠它收集） |
| Discussions | 同上 | 可选；有问答需求再开 |
| Wiki | 同上 | 关闭（文档都在 `docs/`） |
| Actions 权限 | Settings → Actions → General | 默认即可（工作流只用 checkout / setup-python / setup-node） |
| 分支保护 | Settings → Branches | 若多人协作，`main` 要求 PR + CI 通过 |
| License 识别 | 仓库首页右侧 | 已放 MIT，GitHub 会自动识别 |

## 附：不想用命令行

GitHub 网页版支持直接拖拽上传文件，但**不要用**这种方式上传这个仓库：

- 网页上传会丢掉 `.gitattributes` 导致的换行处理，可能把 613 KB 的单行 Three.js 库截断；
- 空目录（无文件的 `docs/` 之类）不会被保留；
- 无法体现"从源码重建 → 校验"这条证据链。

用 `git push`。真要用图形界面，用 GitHub Desktop 打开这个目录再 Publish。

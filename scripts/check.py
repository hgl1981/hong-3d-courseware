# -*- coding: utf-8 -*-
"""hong-3d-courseware · 成品单文件校验器

用法：
    python check.py <成品.html>

退出码：0 = 通过；1 = 有致命问题；2 = 仅有警告。
"""
import io, re, sys, os

# 真占位符（与 build.py 一致）。注意：Three.js 库内含 window.__THREE__ 属合法串，
# 所以这里只匹配带注释包裹的完整占位符，避免假警报。
PLACEHOLDERS = ["/*__CSS__*/", "/*__THREE__*/", "/*__SCENE__*/", "/*__UI__*/"]

EXPECTED_IDS = ["stage", "tabs", "textBody"]
MIN_KB, MAX_KB = 300, 1200


def main():
    if len(sys.argv) < 2:
        sys.exit("用法: python check.py <成品.html>")
    path = sys.argv[1]
    if not os.path.isfile(path):
        sys.exit("[ERR] 文件不存在: %s" % path)

    with io.open(path, "r", encoding="utf-8", errors="replace") as f:
        html = f.read()

    fatal, warn = [], []

    # 1) 占位符残留
    for ph in PLACEHOLDERS:
        if ph in html:
            fatal.append("占位符残留: %s" % ph)

    # 2) script 标签配对
    open_tags = len(re.findall(r"<script[^>]*>", html))
    close_tags = html.count("</script>")
    if open_tags != close_tags:
        fatal.append("script 标签不配对: %d 开 / %d 闭" % (open_tags, close_tags))

    # 3) 关键 DOM id
    for eid in EXPECTED_IDS:
        if ('id="%s"' % eid) not in html and ("id='%s'" % eid) not in html:
            warn.append("缺少关键 DOM id: %s" % eid)

    # 4) 体积
    kb = os.path.getsize(path) / 1024.0
    if kb < MIN_KB:
        fatal.append("体积偏小 %.0fKB < %dKB，three 可能没拼进去" % (kb, MIN_KB))
    elif kb > MAX_KB:
        warn.append("体积偏大 %.0fKB > %dKB，检查是否重复内嵌" % (kb, MAX_KB))

    # 5) three 是否真的在
    if "THREE" not in html:
        fatal.append("未检测到 THREE，渲染库可能缺失")

    # 6) 外部依赖扫描（铁律 1/2）
    if re.search(r"<script[^>]+src=['\"]https?://", html):
        fatal.append("检测到外部 <script src=http...>，违反离线铁律")
    if re.search(r"url\(\s*['\"]?https?://", html):
        warn.append("检测到 url(http...) 外链资源，断网可能破图")

    print("=" * 46)
    print("校验: %s (%.0f KB)" % (os.path.basename(path), kb))
    print("=" * 46)
    for x in fatal:
        print("[FAIL] " + x)
    for x in warn:
        print("[WARN] " + x)
    if not fatal and not warn:
        print("[PASS] 全部检查通过")

    if fatal:
        print("\n结论: 不通过（存在致命问题）")
        sys.exit(1)
    if warn:
        print("\n结论: 通过，但有警告")
        sys.exit(2)
    print("\n结论: 通过")
    sys.exit(0)


if __name__ == "__main__":
    main()

# -*- coding: utf-8 -*-
"""hong-3d-courseware · 单文件课件拼装器

用法：
    python build.py --src <源码目录> --out <成品.html> [--three <three.min.js 路径>]

约定源码目录结构：
    <src>/template.html   # 含 /*__CSS__*/ /*__THREE__*/ /*__SCENE__*/ /*__UI__*/ 占位符
    <src>/style.css
    <src>/scene.js
    <src>/ui.js
    <src>/three.min.js    # 可选；缺省时到 --three 或上级目录找 three*.js
"""
import argparse, io, os, sys, glob

PLACEHOLDERS = ["/*__CSS__*/", "/*__THREE__*/", "/*__SCENE__*/", "/*__UI__*/"]


def read(path):
    with io.open(path, "r", encoding="utf-8") as f:
        return f.read()


def find_three(src, explicit):
    if explicit:
        if not os.path.isfile(explicit):
            sys.exit("[ERR] --three 指定的文件不存在: %s" % explicit)
        return explicit
    for cand in [os.path.join(src, "three.min.js"),
                 os.path.join(os.path.dirname(src), "_three.min.js")]:
        if os.path.isfile(cand):
            return cand
    for pattern in ["three*.js", "_three*.js"]:
        for cand in glob.glob(os.path.join(src, pattern)) + \
                    glob.glob(os.path.join(os.path.dirname(src), pattern)):
            return cand
    sys.exit("[ERR] 找不到 three.min.js，请用 --three 显式指定")


def main():
    ap = argparse.ArgumentParser(description="把源码拼成单文件 3D 课件")
    ap.add_argument("--src", required=True, help="源码目录")
    ap.add_argument("--out", required=True, help="成品 html 路径")
    ap.add_argument("--three", default=None, help="three.min.js 路径（可选）")
    args = ap.parse_args()

    src = os.path.abspath(args.src)
    for need in ["template.html", "style.css", "scene.js", "ui.js"]:
        p = os.path.join(src, need)
        if not os.path.isfile(p):
            sys.exit("[ERR] 缺少源码文件: %s" % p)

    three = find_three(src, args.three)

    tpl  = read(os.path.join(src, "template.html"))
    css  = read(os.path.join(src, "style.css"))
    three_js = read(three)
    scene = read(os.path.join(src, "scene.js"))
    ui    = read(os.path.join(src, "ui.js"))

    missing = [ph for ph in PLACEHOLDERS if ph not in tpl]
    if missing:
        sys.exit("[ERR] template.html 缺少占位符: %s" % ", ".join(missing))

    html = (tpl.replace("/*__CSS__*/", css)
               .replace("/*__THREE__*/", three_js)
               .replace("/*__SCENE__*/", scene)
               .replace("/*__UI__*/", ui))

    out = os.path.abspath(args.out)
    os.makedirs(os.path.dirname(out) or ".", exist_ok=True)
    with io.open(out, "w", encoding="utf-8") as f:
        f.write(html)

    size = os.path.getsize(out)
    print("[OK] -> %s" % out)
    print("[OK] size: %d bytes (%.0f KB)" % (size, size / 1024.0))
    print("[OK] three: %s" % three)
    if size < 300 * 1024:
        print("[WARN] 成品 < 300KB，three 库可能没拼进去，请核对")


if __name__ == "__main__":
    main()

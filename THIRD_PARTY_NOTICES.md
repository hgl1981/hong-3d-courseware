# 第三方组件声明

本仓库的运行时只依赖一个第三方库：Three.js。它被**整库内嵌**在
`assets/three.r150.min.js`，并由 `scripts/build.py` 拼进每个成品课件，
以 `file://` 双击方式离线运行（这是学校内网环境的硬约束）。

## Three.js r150

- 项目主页：https://threejs.org
- 仓库：https://github.com/mrdoob/three.js
- 版本：r150（0.150.1），见文件首行 `three.js r150` 标识
- 许可：MIT License，Copyright © 2010-2023 three.js authors
- 本仓库改动：**无**。原样内嵌，未做裁剪、未做混淆。
- 为什么锁在 r150：r152 起引入 `outputColorSpace`（color management 重写），
  r150 只认 `renderer.outputEncoding = THREE.sRGBEncoding`。升版会造成成品
  颜色漂移，所有已交付课件需要回归验证，因此暂不跟版。

```
The MIT License

Copyright © 2010-2023 three.js authors

Permission is hereby granted, free of charge, to any person obtaining a copy
of this software and associated documentation files (the "Software"), to deal
in the Software without restriction, including without limitation the rights
to use, copy, modify, merge, publish, distribute, sublicense, and/or sell
copies of the Software, and to permit persons to whom the Software is
furnished to do so, subject to the following conditions:

The above copyright notice and this permission notice shall be included in
all copies or substantial portions of the Software.

THE SOFTWARE IS PROVIDED "AS IS", WITHOUT WARRANTY OF ANY KIND, EXPRESS OR
IMPLIED, INCLUDING BUT NOT LIMITED TO THE WARRANTIES OF MERCHANTABILITY,
FITNESS FOR A PARTICULAR PURPOSE AND NONINFRINGEMENT. IN NO EVENT SHALL THE
AUTHORS OR COPYRIGHT HOLDERS BE LIABLE FOR ANY CLAIM, DAMAGES OR OTHER
LIABILITY, WHETHER IN AN ACTION OF CONTRACT, TORT OR OTHERWISE, ARISING FROM,
OUT OF OR IN CONNECTION WITH THE SOFTWARE OR THE USE OR OTHER DEALINGS IN
THE SOFTWARE.
```

## 其余依赖

- 拼装与校验脚本：Python 3 标准库（`argparse` / `io` / `os` / `re` / `glob` / `sys` 与 `hashlib`），无 pip 安装项。
- 前端：原生 JavaScript（ES5/ES6 语法，无框架、无构建工具、无 npm）。
- 字体：使用系统字体栈（Windows 为微软雅黑 / 楷体 / 思源黑体等），不内嵌字体文件。

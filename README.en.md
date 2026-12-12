<p align="center">
  <img src="docs/images/hero.svg" alt="hong-3d-courseware" width="100%">
</p>

<h1 align="center">hong-3d-courseware</h1>

<p align="center">
  <b>An Agent Skill that turns one lesson topic into a single-file, offline, drag-and-drop 3D courseware page.</b><br>
  <sub>Any school subject · Three.js embedded · ~650 KB · double-click and teach</sub>
</p>

> 中文说明见 [README.md](README.md)。This is a condensed English overview of a documentation-first,
> Chinese-authored skill. All instructions inside the skill are written in Chinese.

## What it is

Not a library, not a generator binary — a **craft specification for an AI agent**.
Install the folder into any platform that understands `SKILL.md` (WorkBuddy, Claude Code, Codex, etc.),
then ask: *"Make a 3D courseware for the convex lens imaging rules."*
The agent follows the seven-step workflow and emits one `.html` file.

Every output is a **single self-contained HTML** (~650 KB) with Three.js r150 inlined:
no CDN, no network, no build step for the end user. Works from `file://` on a school intranet.

## The four things it optimizes for

1. **Opens and works** — no blank screen offline, no console errors.
2. **Legible at a glance** — the default camera shows the subject, not fog.
3. **Interaction that serves teaching** — switching a module must change the *model*, not just the camera;
   draggable objects must actually drag and write back to the numbers.
4. **Correct subject matter** — a wrong formula on a projector is a teaching accident, worse than ugly graphics.

## What's inside

| Path | Contents |
|---|---|
| `SKILL.md` | 4 success criteria + **15 hard rules** (each with the failure it prevents) + 7-step workflow |
| `references/spec.md` | Design rationale and delivery requirements |
| `references/components.md` | 36 drop-in code sections: terrain, lab glassware, lenses, circuits, cells, DNA, solids, maps… |
| `references/interactions.md` | 15 sections: orbit, raycast picking, timelines, state machines, direct 3D dragging, param-linked labels, full-screen quiz |
| `references/subjects.md` | 8 subjects × 5 scene templates, plus per-subject pitfalls |
| `references/accuracy.md` | Accuracy checklist per subject — mandatory before delivery |
| `references/pitfalls.md` | 30 real post-mortems, each with symptom / root cause / fix |
| `references/platform-portability.md` | Cross-platform field differences and fallbacks |
| `scripts/build.py` | Deterministic assembler: template + CSS + inlined Three.js + scene + UI → one HTML |
| `scripts/check.py` | Structural validator (placeholders, script pairing, DOM ids, size, external deps) |
| `examples/` | Three finished courseware files **with their `_build/` sources** |

## Try it without an agent

```bash
python scripts/build.py --src examples/physics-convex-lens/_build --out /tmp/lens.html
python scripts/check.py /tmp/lens.html
```

Python 3 standard library only. Exit codes: `0` pass / `1` fatal / `2` warnings.

## Examples

| Example | Size | Interaction actually verified in a browser |
|---|---|---|
| Physics · convex lens | 666 KB | Drag the candle to change object distance; image distance, magnification and image nature recompute live; full-screen solo/duo quiz |
| Math · quadratic function | 644 KB | Drag the vertex to back-solve `b` and `c`; drag an x-intercept to back-solve `c`; axis/vertex labels follow |
| Civics · the Constitution | 643 KB | Drag a lower-tier block upward — it springs back and explains "lower law may not contradict higher law" |

<p align="center">
  <img src="docs/images/math-quadratic.png" width="49%" alt="Math: quadratic surface with live parameter panel">
  <img src="docs/images/physics-lens.png" width="49%" alt="Physics: convex lens ray diagram with live readouts">
</p>

Every screenshot shares the same layout: **teaching text on the left, live parameter
readouts on the right, the 3D scene in the middle.** Not a full-bleed 3D toy with the
knowledge hidden in a tooltip.

## Known limits

Procedural terrain is impressionistic, not survey-accurate. Characters/organs are assembled from
primitives — no skeletal animation. Subject accuracy is enforced by checklist and self-review, not by a
compiler. School-map rules: hand-drawn national borders are forbidden (legal issue, not aesthetics).

## License

MIT © 2026 hong — including the example courseware. Three.js r150 is MIT, see
[THIRD_PARTY_NOTICES.md](THIRD_PARTY_NOTICES.md).

# SECTION 9 // OPTIC-X09 CYBERNETIC EYE PROMO (Remotion)

基于分镜 JSON 完整构建的 **Remotion（React + TypeScript）** 视频工程，精准对齐 `1080x1080`、`30fps`、`33.0s`（`990 frames`）、`120 BPM`（每拍 `15 frames`），并内置全部 8 个段落、36 个镜头与 4 大超现实反转视觉。

## 快速开始

```bash
npm install
npm run dev
```

在打开的 **Remotion Studio** 中，你可以直接预览主合成 `OpticX09Promo`，或在左侧 `Section-Previews` 文件夹中单独调试任意段落；勾选 `showDirectorHud: true` 即可在画面左上角实时对照当前镜头 ID 与音效提示（直接读取 `src/storyboard.json`）。

## 导出视频

```bash
# 导出高质量 H.264 MP4
npm run render

# 导出带透明通道的 ProRes 4444（便于进 AE/DaVinci 进一步调色合成）
npm run render:prores

# 导出关键帧静帧检查构图
npm run still:hook
npm run still:exploded
npm run still:quad
npm run still:dreamscape
```

## 替换 3D / AI 渲染主体素材与音轨

1. **开箱即用程序化主体**：`src/components/OpticEyeSVG.tsx` 内置 12 种形态的程序化矢量义眼（标准钛合金、战术镜筒、神经微针、热成像/线框/夜视四宫格、巴特战术/宋代金缮罗盘/Y2K 软糖 LCD/琥珀菌丝等），无需外部素材即可直接渲染成片。
2. **接入 Blender / C4D / AI 视频序列**：将透明背景 PNG/WebP 放入 `public/assets/`，向 `<OpticEyeSVG assetSrc={staticFile('assets/your_eye.png')} />` 传入路径即可无缝保留所有底层巨字遮挡、半调波点、旋转圆标、动态警戒带、斜切四宫格与 `spring()` 动效。
3. **接入 120 BPM 音轨**：将母带音频放至 `public/audio/bgm_120bpm.wav`，取消 `src/Composition.tsx` 中 `<Audio>` 注释即可与 15 帧/拍的波点呼吸、快切与转瞳时刻精确卡拍。

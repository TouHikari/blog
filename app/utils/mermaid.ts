import type { Mermaid } from "mermaid";

/**
 * Mermaid 渲染工具。
 *
 * 在模块作用域内维护单例的 mermaid 实例、唯一图表 ID 与串行渲染队列，
 * 保证页面中存在多个图表的并发渲染不会互相干扰。
 */

const THEME_VARIABLES = {
  darkMode: true,
  background: "transparent",

  // 通用文本与标题
  fontFamily: '"JetBrains Mono", "Noto Sans SC", "Microsoft YaHei", monospace',
  fontSize: "15px",
  textColor: "#fafaf3",
  titleColor: "#d1ff39",

  // 节点（流程/状态图）
  primaryColor: "rgba(209, 255, 57, 0.1)",
  primaryTextColor: "#fafaf3",
  primaryBorderColor: "#d1ff39",
  secondaryColor: "rgba(185, 183, 255, 0.1)",
  secondaryTextColor: "#fafaf3",
  secondaryBorderColor: "#b9b7ff",
  tertiaryColor: "rgba(255, 209, 106, 0.1)",
  tertiaryTextColor: "#fafaf3",
  tertiaryBorderColor: "#ffd16a",
  mainBkg: "rgba(209, 255, 57, 0.1)",
  nodeBorder: "#d1ff39",
  nodeTextColor: "#fafaf3",

  // 连线
  lineColor: "#b9b7ff",
  defaultLinkColor: "#b9b7ff",
  arrowheadColor: "#b9b7ff",
  edgeLabelBackground: "rgba(12, 13, 12, 0.85)",

  // 子图（subgraph / cluster）
  clusterBkg: "rgba(209, 255, 57, 0.05)",
  clusterBorder: "rgba(209, 255, 57, 0.45)",

  // 状态图
  labelBackgroundColor: "rgba(12, 13, 12, 0.85)",

  // 甘特图的批注和时间轴需要兼顾亮色任务条和深色画布。
  sectionBkgColor: "rgba(209, 255, 57, 0.04)",
  sectionBkgColor2: "rgba(209, 255, 57, 0.04)",
  altSectionBkgColor: "rgba(185, 183, 255, 0.04)",
  gridColor: "rgba(209, 255, 57, 0.14)",
  taskBkgColor: "rgba(209, 255, 57, 0.6)",
  taskBorderColor: "#d1ff39",
  taskTextColor: "#0c0d0c",
  taskTextLightColor: "#fafaf3",
  taskTextDarkColor: "#0c0d0c",
  taskTextOutsideColor: "#ffe9c4",
  taskTextClickableColor: "#d1ff39",
  activeTaskBkgColor: "rgba(209, 255, 57, 0.8)",
  activeTaskBorderColor: "#d1ff39",
  doneTaskBkgColor: "rgba(255, 209, 106, 0.7)",
  doneTaskBorderColor: "#ffd16a",
  critBkgColor: "rgba(255, 137, 125, 0.8)",
  critBorderColor: "#ff897d",
  todayLineColor: "#d1ff39",
};

let mermaidPromise: Promise<Mermaid> | null = null;
let uidCounter = 0;
let renderQueue: Promise<unknown> = Promise.resolve();

function loadMermaid(): Promise<Mermaid> {
  if (!mermaidPromise) {
    mermaidPromise = import("mermaid").then(({ default: mermaid }) => {
      mermaid.initialize({
        startOnLoad: false,
        securityLevel: "antiscript", // 允许 <br/> 等标签，同时过滤脚本
        theme: "base",
        themeVariables: THEME_VARIABLES,
        themeCSS: `
          text.taskTextOutsideLeft, text.taskTextOutsideRight {
            fill: ${THEME_VARIABLES.taskTextOutsideColor} !important;
            stroke: ${THEME_VARIABLES.taskTextDarkColor};
            stroke-width: 2px;
            paint-order: stroke;
            stroke-linejoin: round;
          }
        `,
        flowchart: {
          useMaxWidth: true,
          htmlLabels: true,
          curve: "basis",
          padding: 12,
          nodeSpacing: 40,
          rankSpacing: 44,
        },
        gantt: {
          useMaxWidth: true,
          // 默认按浏览器宽度排时间轴，窄屏下长标题会被裁掉、短任务标签会重叠。
          useWidth: 720,
          barHeight: 22,
          barGap: 5,
          topPadding: 50,
          leftPadding: 124,
          fontSize: 13,
          sectionFontSize: 14,
        },
        state: {
          useMaxWidth: true,
          nodeSpacing: 40,
          rankSpacing: 44,
        },
      });
      return mermaid;
    });
  }
  return mermaidPromise;
}

/**
 * 将一段 Mermaid 图表定义渲染为 SVG 字符串。
 *
 * 所有渲染任务在模块级队列中串行执行（对应 mermaid 官方对 render
 * 调用串行化的要求），并为每次渲染分配全局唯一 ID，避免多图并发时
 * 内部临时容器互相覆盖。
 */
export function renderMermaid(code: string): Promise<string> {
  const task = renderQueue.then(async () => {
    const mermaid = await loadMermaid();
    await mermaid.parse(code); // 预校验语法，避免 render 失败时的 DOM 残留
    const { svg } = await mermaid.render(`mermaid-diagram-${++uidCounter}`, code);
    return svg;
  });

  // 无论成功与否都继续处理队列中的后续任务
  renderQueue = task.then(
    () => undefined,
    () => undefined,
  );
  return task;
}

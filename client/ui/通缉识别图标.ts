import type { 识别类别 } from '../../shared/domain/通缉领域.js';

const 命名空间 = 'http://www.w3.org/2000/svg';

export const 识别图标尺寸 = 25;

type 图标定义 = { 描边: readonly string[]; 填充: readonly string[] };

export const 识别图标定义: Readonly<Record<识别类别, 图标定义>> = Object.freeze({
  外貌: Object.freeze({
    描边: Object.freeze([
      'M12 3.4a4.1 4.1 0 1 0 0 8.2 4.1 4.1 0 0 0 0-8.2Z',
      'M10.3 7.1h.01M13.7 7.1h.01',
      'M10.5 9.4c.9.7 2.1.7 3 0',
      'M4.8 20.6c0-3.3 3.2-5.4 7.2-5.4s7.2 2.1 7.2 5.4'
    ]),
    填充: Object.freeze([])
  }),
  车辆: Object.freeze({
    描边: Object.freeze([
      'M3 16.2v-2.4l2.1-.6 2.3-4.2h9.2l2.3 4.2 2.1.6v2.4',
      'M8.8 9.6h6.4',
      'M12 16.2h2.6'
    ]),
    填充: Object.freeze([
      'M7 14.4a1.9 1.9 0 1 0 0 3.8 1.9 1.9 0 0 0 0-3.8Z',
      'M17 14.4a1.9 1.9 0 1 0 0 3.8 1.9 1.9 0 0 0 0-3.8Z'
    ])
  }),
  武器: Object.freeze({
    描边: Object.freeze([
      'M3.6 8.4h11.8v3.1h-4.2l-1.1 2.2H7.9l-1-2.2H3.6Z',
      'M8.2 13.7 7.4 20'
    ]),
    填充: Object.freeze([])
  }),
  同伙: Object.freeze({
    描边: Object.freeze([
      'M8.4 4.6a2.6 2.6 0 1 0 0 5.2 2.6 2.6 0 0 0 0-5.2Z',
      'M16.6 6.2a2.1 2.1 0 1 0 0 4.2 2.1 2.1 0 0 0 0-4.2Z',
      'M3.6 20.4c0-3.1 2.1-5 4.8-5s4.8 1.9 4.8 5',
      'M13.4 20.4c0-2.6 1.4-4.1 3.2-4.1s3.2 1.5 3.2 4.1'
    ]),
    填充: Object.freeze([])
  }),
  监控: Object.freeze({
    描边: Object.freeze([
      'M5.2 6.6h9.4l4.4 1.5-1.1 3.4-12.7-4Z',
      'M8.2 8.6h2.6',
      'M5.2 6.6V4.2',
      'M2.8 4.2h4.8',
      'M6.4 12.1v4.4',
      'M3.8 18.4h5.2'
    ]),
    填充: Object.freeze([])
  }),
  云监控: Object.freeze({
    描边: Object.freeze([
      'M7.4 17.6a4 4 0 0 1 .5-8 5.4 5.4 0 0 1 10.3 1.5 3.3 3.3 0 0 1-.5 6.5',
      'M4 20.4h16'
    ]),
    填充: Object.freeze(['M9.7 12.4h4.6v3.2H9.7Z', 'M13.4 13.4h2.1v1.2h-2.1Z'])
  })
});

export function 识别图标(类别: 识别类别, 标题 = ''): SVGSVGElement {
  const 图标 = document.createElementNS(命名空间, 'svg');
  图标.setAttribute('viewBox', '0 0 24 24');
  图标.setAttribute('width', String(识别图标尺寸));
  图标.setAttribute('height', String(识别图标尺寸));
  图标.setAttribute('focusable', 'false');
  图标.classList.add('wanted-heat-icon', `wanted-heat-${类别}`);
  if (标题) {
    图标.setAttribute('role', 'img');
    图标.setAttribute('aria-label', 标题);
    图标.appendChild(标题节点(类别, 标题));
  } else {
    图标.setAttribute('aria-hidden', 'true');
  }
  const 定义 = 识别图标定义[类别];
  for (const 路径 of 定义.描边) {
    const 节点 = document.createElementNS(命名空间, 'path');
    节点.setAttribute('d', 路径);
    节点.setAttribute('fill', 'none');
    节点.setAttribute('stroke', 'currentColor');
    节点.setAttribute('stroke-width', '1.5');
    节点.setAttribute('stroke-linecap', 'round');
    节点.setAttribute('stroke-linejoin', 'round');
    图标.appendChild(节点);
  }
  for (const 路径 of 定义.填充) {
    const 节点 = document.createElementNS(命名空间, 'path');
    节点.setAttribute('d', 路径);
    节点.setAttribute('fill', 'currentColor');
    图标.appendChild(节点);
  }
  return 图标;
}

function 标题节点(类别: 识别类别, 标题: string): SVGElement {
  const 文本 = document.createElementNS(命名空间, 'title');
  文本.setAttribute('data-识别', 类别);
  文本.textContent = 标题;
  return 文本;
}

export function 识别图标列表(类别们: readonly 识别类别[], 标题表: Partial<Record<识别类别, string>> = {}): SVGSVGElement[] {
  return 类别们.map(类别 => 识别图标(类别, 标题表[类别] ?? ''));
}

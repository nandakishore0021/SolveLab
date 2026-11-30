import { stages } from './lesson.js';

const colours = ['#346955', '#9f533e', '#57558a'];

function triangle(id, x, y, width, height, sides, highlight, animate) {
  const pts = [[x, y], [x + width, y], [x, y - height]];
  const [[ax, ay], [bx, by], [cx, cy]] = pts;
  const strokes = [
    [ax, ay, cx, cy, x - 29, y - height / 2 + 8],
    [ax, ay, bx, by, x + width / 2, y + 31],
    [bx, by, cx, cy, x + width / 2 + 14, y - height / 2 - 17],
  ];
  const sideTags = strokes.map(([x1, y1, x2, y2, tx, ty], i) => {
    const emphasis = highlight === 'all' || (highlight === 'first' && i === 0);
    return `<line class="side-line" x1="${x1}" y1="${y1}" x2="${x2}" y2="${y2}" stroke="${colours[i]}" opacity="${emphasis ? 1 : .52}"/>
      <text class="shape-label" x="${tx}" y="${ty}" text-anchor="middle">${sides[i]}</text>`;
  }).join('');
  return `<g${animate ? ' class="growing-shape"' : ''}>
    <polygon class="triangle" points="${pts.map((point) => point.join(',')).join(' ')}" fill="${id === 'A' ? '#e1efe4' : '#f8e5dc'}" fill-opacity=".83" stroke="#59645b"/>
    ${sideTags}
    <path d="M ${x + 16},${y} v -16 h -16" fill="none" stroke="#386853" stroke-width="2"/>
    <path d="M ${x + width - 25},${y} q 0,-9 5,-15" fill="none" stroke="#8e5043" stroke-width="2"/>
    <text class="shape-caption" x="${x + width / 2}" y="301" text-anchor="middle">Triangle ${id}</text>
  </g>`;
}

export function drawBoard(diagram, step, effect) {
  const stage = stages[step];
  const isPractice = step === 2;
  const [aw, ah] = isPractice ? [76, 31.67] : [114, 85.5];
  const [bw, bh] = isPractice ? [228, 95] : [228, 171];
  const highlight = ['size', 'sides', 'correct', 'compare'].includes(effect)
    ? 'all'
    : ['why', 'tryAgain'].includes(effect) ? 'first' : 'none';
  const ratio = ['size', 'compare'].includes(effect) ? '×2' : effect === 'correct' ? '×3' : '';
  diagram.innerHTML = `<title id="diagram-title">Triangle A has sides ${stage.sides.a.join(', ')}. Triangle B has sides ${stage.sides.b.join(', ')}.</title>
    <defs>
      <pattern id="dots" width="18" height="18" patternUnits="userSpaceOnUse">
        <circle cx="1.5" cy="1.5" r="1" fill="#dddcd2"/>
      </pattern>
    </defs>
    <rect x="14" y="18" width="652" height="289" rx="12" fill="url(#dots)" />
    ${triangle('A', 76, 246, aw, ah, stage.sides.a, highlight, false)}
    ${triangle('B', 399, 246, bw, bh, stage.sides.b, highlight, effect === 'size')}
    ${ratio ? `<text class="scale-label" x="295" y="176">${ratio}</text>` : ''}
  `;
}

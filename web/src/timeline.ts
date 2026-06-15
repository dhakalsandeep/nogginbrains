/**
 * Lightweight chart renderers. Pure Canvas / SVG, no dependencies.
 * Three things: line chart, category bars, calendar heatmap.
 */

export interface Point { x: number; y: number; label: string; }

export function renderLineChart(
  container: HTMLElement,
  points: Array<{ date: string; iq: number }>,
  options: { height?: number; min?: number; max?: number } = {},
): void {
  container.innerHTML = '';
  const W = container.clientWidth || 600;
  const H = options.height ?? 200;
  const padL = 36;
  const padR = 12;
  const padT = 16;
  const padB = 24;
  const min = options.min ?? 70;
  const max = options.max ?? 145;

  const svg = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
  svg.setAttribute('viewBox', `0 0 ${W} ${H}`);
  svg.setAttribute('width', String(W));
  svg.setAttribute('height', String(H));
  svg.classList.add('chart-svg');

  // Grid
  for (let i = 0; i <= 3; i++) {
    const y = padT + ((H - padT - padB) * i) / 3;
    const line = document.createElementNS('http://www.w3.org/2000/svg', 'line');
    line.setAttribute('x1', String(padL));
    line.setAttribute('x2', String(W - padR));
    line.setAttribute('y1', String(y));
    line.setAttribute('y2', String(y));
    line.setAttribute('stroke', 'rgba(28,25,23,0.1)');
    line.setAttribute('stroke-dasharray', '3 3');
    svg.appendChild(line);

    const iqVal = Math.round(max - ((max - min) * i) / 3);
    const text = document.createElementNS('http://www.w3.org/2000/svg', 'text');
    text.setAttribute('x', '4');
    text.setAttribute('y', String(y + 4));
    text.setAttribute('font-size', '10');
    text.setAttribute('fill', '#78716c');
    text.textContent = String(iqVal);
    svg.appendChild(text);
  }

  if (points.length === 0) {
    const text = document.createElementNS('http://www.w3.org/2000/svg', 'text');
    text.setAttribute('x', String(W / 2));
    text.setAttribute('y', String(H / 2));
    text.setAttribute('text-anchor', 'middle');
    text.setAttribute('fill', '#78716c');
    text.setAttribute('font-size', '14');
    text.textContent = 'Take a test to start your timeline';
    svg.appendChild(text);
    container.appendChild(svg);
    return;
  }

  // X spacing
  const innerW = W - padL - padR;
  const innerH = H - padT - padB;
  const step = points.length > 1 ? innerW / (points.length - 1) : 0;
  const xy = points.map((p, i) => ({
    x: padL + i * step,
    y: padT + innerH - ((p.iq - min) / (max - min)) * innerH,
  }));

  // Area
  const area = document.createElementNS('http://www.w3.org/2000/svg', 'path');
  let path = `M ${xy[0]!.x} ${padT + innerH} `;
  for (const p of xy) path += `L ${p.x} ${p.y} `;
  path += `L ${xy[xy.length - 1]!.x} ${padT + innerH} Z`;
  area.setAttribute('d', path);
  area.setAttribute('fill', 'rgba(251, 113, 133, 0.15)');
  svg.appendChild(area);

  // Line
  const line = document.createElementNS('http://www.w3.org/2000/svg', 'path');
  let linePath = '';
  xy.forEach((p, i) => {
    linePath += i === 0 ? `M ${p.x} ${p.y} ` : `L ${p.x} ${p.y} `;
  });
  line.setAttribute('d', linePath);
  line.setAttribute('fill', 'none');
  line.setAttribute('stroke', '#fb7185');
  line.setAttribute('stroke-width', '2.5');
  line.setAttribute('stroke-linecap', 'round');
  line.setAttribute('stroke-linejoin', 'round');
  svg.appendChild(line);

  // Points
  for (const p of xy) {
    const c = document.createElementNS('http://www.w3.org/2000/svg', 'circle');
    c.setAttribute('cx', String(p.x));
    c.setAttribute('cy', String(p.y));
    c.setAttribute('r', '4');
    c.setAttribute('fill', '#fff');
    c.setAttribute('stroke', '#fb7185');
    c.setAttribute('stroke-width', '2');
    svg.appendChild(c);
  }

  container.appendChild(svg);
}

export function renderCategoryBars(
  container: HTMLElement,
  data: Record<string, { percent: number; correct: number; total: number }>,
  colors: Record<string, string>,
  labels: Record<string, string>,
): void {
  container.innerHTML = '';
  const cats = Object.keys(data);
  cats.forEach((cat) => {
    const v = data[cat]!;
    const row = document.createElement('div');
    row.className = 'cat-row';
    row.innerHTML = `
      <div class="cat-name">${labels[cat] ?? cat}</div>
      <div class="cat-bar"><div class="cat-fill" style="width:${v.percent}%; background:${colors[cat] ?? '#a78bfa'}"></div></div>
      <div class="cat-score">${v.correct}/${v.total}</div>
    `;
    container.appendChild(row);
  });
}

export function renderCalendar(
  container: HTMLElement,
  days: Array<{ date: string; count: number }>,
): void {
  container.innerHTML = '';
  const grid = document.createElement('div');
  grid.className = 'calendar-grid';
  // Show 53 weeks × 7 days = 371, fitting a year (365).
  for (const day of days.slice(-371)) {
    const cell = document.createElement('div');
    cell.className = 'calendar-cell';
    const level =
      day.count === 0 ? 0 : day.count === 1 ? 1 : day.count === 2 ? 2 : day.count === 3 ? 3 : 4;
    cell.dataset.level = String(level);
    cell.title = `${day.date}: ${day.count} test${day.count === 1 ? '' : 's'}`;
    grid.appendChild(cell);
  }
  container.appendChild(grid);
}

/**
 * Tiny DOM helpers. No JSX — we render innerHTML for static structure
 * and add listeners after the fact. Keeps the bundle small and works
 * with the existing hand-drawn CSS.
 */

export function el(html: string): HTMLElement {
  const t = document.createElement('template');
  t.innerHTML = html.trim();
  return t.content.firstElementChild as HTMLElement;
}

export function frag(...nodes: (Node | string | null | undefined | false)[]): DocumentFragment {
  const f = document.createDocumentFragment();
  for (const n of nodes) {
    if (n == null || n === false) continue;
    f.append(n instanceof Node ? n : document.createTextNode(n));
  }
  return f;
}

export function clear(node: HTMLElement): void {
  while (node.firstChild) node.removeChild(node.firstChild);
}

export function showToast(message: string, ms = 1800): void {
  const t = document.getElementById('toast');
  if (!t) return;
  t.textContent = message;
  t.classList.add('show');
  window.setTimeout(() => t.classList.remove('show'), ms);
}

export function go(route: string): void {
  if (location.hash !== '#' + route) location.hash = '#' + route;
}

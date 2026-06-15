import { clear, el, go } from './render.js';
// Vite turns these into the raw markdown strings at build time. We also
// copy the same files into public/legal/ so direct fetches work (e.g.
// the service worker, or a user opening /legal/privacy.md in a new tab).
import privacyMd from './legal/privacy.md?raw';
import termsMd from './legal/terms.md?raw';
import disclaimerMd from './legal/disclaimer.md?raw';

type Kind = 'privacy' | 'terms' | 'disclaimer';

const TITLES: Record<Kind, string> = {
  privacy: 'Privacy Policy',
  terms: 'Terms of Service',
  disclaimer: 'For fun and curiosity only',
};

const MARKDOWN: Record<Kind, string> = {
  privacy: privacyMd,
  terms: termsMd,
  disclaimer: disclaimerMd,
};

export function renderLegalScreen(root: HTMLElement, kind: Kind): void {
  clear(root);
  root.append(
    el(`
    <section class="screen active">
      <div class="paper-bg"></div>
      <div class="legal-header">
        <button id="back-btn" class="btn-pill">← Back</button>
        <h1>${escapeHtml(TITLES[kind])}</h1>
      </div>
      <article class="legal-body">${mdToHtml(MARKDOWN[kind])}</article>
    </section>
  `),
  );
  root.querySelector('#back-btn')?.addEventListener('click', () => {
    if (history.length > 1) history.back();
    else go('/');
  });
}

// Tiny markdown for the limited subset our legal pages use: # / ##
// headings, **bold**, blank-line paragraphs, and - bullet lists. Anything
// more elaborate should use a real library; we don't need one here.
function mdToHtml(md: string): string {
  return md
    .trim()
    .split(/\n{2,}/)
    .map((block) => {
      const lines = block.split('\n');
      if (lines[0]?.startsWith('# ')) {
        return `<h2>${inline(escapeHtml(lines[0].slice(2)))}</h2>` +
          lines.slice(1).map((l) => `<p>${inline(escapeHtml(l))}</p>`).join('');
      }
      if (lines[0]?.startsWith('## ')) {
        return `<h3>${inline(escapeHtml(lines[0].slice(3)))}</h3>` +
          lines.slice(1).map((l) => `<p>${inline(escapeHtml(l))}</p>`).join('');
      }
      if (lines.every((l) => l.startsWith('- '))) {
        return '<ul>' +
          lines.map((l) => `<li>${inline(escapeHtml(l.slice(2)))}</li>`).join('') +
          '</ul>';
      }
      return lines.map((l) => `<p>${inline(escapeHtml(l))}</p>`).join('');
    })
    .join('\n');
}

function inline(s: string): string {
  return s.replace(/\*\*(.+?)\*\*/g, '<strong>$1</strong>');
}

function escapeHtml(s: string): string {
  return s.replace(/[&<>"']/g, (c) => ({
    '&': '&amp;',
    '<': '&lt;',
    '>': '&gt;',
    '"': '&quot;',
    "'": '&#39;',
  }[c]!));
}

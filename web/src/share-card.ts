/**
 * 1080x1080 share card generator. Renders to a canvas, exports as PNG,
 * and offers the Web Share API (where available) or a download fallback.
 */

interface ShareCardInput {
  iq: number;
  label: string;
  emoji: string;
  byCategory: Array<{ cat: string; percent: number; correct: number; total: number }>;
  topQuestion: string | null;
}

const W = 1080;
const H = 1080;
const COLORS: Record<string, string> = {
  P: '#fb7185',
  L: '#a78bfa',
  M: '#06b6d4',
  V: '#fbbf24',
  S: '#34d399',
};
const CATEGORY_LABEL: Record<string, string> = {
  P: 'Pattern',
  L: 'Logic',
  M: 'Math',
  V: 'Verbal',
  S: 'Spatial',
};

export async function renderShareCard(input: ShareCardInput): Promise<void> {
  const canvas = document.createElement('canvas');
  canvas.width = W;
  canvas.height = H;
  const ctx = canvas.getContext('2d')!;

  // Paper background
  const grad = ctx.createLinearGradient(0, 0, 0, H);
  grad.addColorStop(0, '#fef3c7');
  grad.addColorStop(1, '#fde68a');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, W, H);

  // Doodles
  ctx.globalAlpha = 0.3;
  ctx.fillStyle = '#fb7185';
  ctx.beginPath();
  ctx.arc(120, 140, 80, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#06b6d4';
  ctx.beginPath();
  ctx.arc(W - 140, 120, 60, 0, Math.PI * 2);
  ctx.fill();
  ctx.globalAlpha = 1;

  // Brand row
  ctx.fillStyle = '#1c1917';
  ctx.font = 'bold 36px "Patrick Hand", cursive, sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText('🧠 NogginBrains 🧠', W / 2, 100);

  // Big IQ number
  ctx.font = 'bold 360px "Kalam", cursive, sans-serif';
  ctx.fillStyle = '#fb7185';
  ctx.fillText(String(input.iq), W / 2, 460);

  // Label
  ctx.font = 'bold 56px "Patrick Hand", cursive, sans-serif';
  ctx.fillStyle = '#1c1917';
  ctx.fillText(`${input.emoji}  ${input.label}  ${input.emoji}`, W / 2, 540);

  // Subtitle
  ctx.font = '32px "Patrick Hand", cursive, sans-serif';
  ctx.fillStyle = '#57534e';
  ctx.fillText('My noggin score from two little brains', W / 2, 590);

  // Category bars
  const rows = input.byCategory.slice(0, 5);
  const rowH = 64;
  const startY = 660;
  const padX = 90;
  const labelW = 140;
  const barW = W - padX * 2 - labelW - 80;
  rows.forEach((c, i) => {
    const y = startY + i * (rowH + 18);
    ctx.fillStyle = '#1c1917';
    ctx.font = 'bold 32px "Kalam", cursive, sans-serif';
    ctx.textAlign = 'left';
    ctx.fillText(CATEGORY_LABEL[c.cat] ?? c.cat, padX, y + 40);
    // bar bg
    ctx.fillStyle = 'rgba(28, 25, 23, 0.1)';
    roundRect(ctx, padX + labelW, y + 18, barW, 32, 16);
    ctx.fill();
    // bar fill
    ctx.fillStyle = COLORS[c.cat] ?? '#a78bfa';
    roundRect(ctx, padX + labelW, y + 18, (barW * c.percent) / 100, 32, 16);
    ctx.fill();
    // text
    ctx.fillStyle = '#1c1917';
    ctx.font = 'bold 28px "Kalam", cursive, sans-serif';
    ctx.textAlign = 'right';
    ctx.fillText(`${Math.round(c.percent)}%`, W - padX, y + 42);
  });

  // Footer
  ctx.font = '28px "Patrick Hand", cursive, sans-serif';
  ctx.fillStyle = '#78716c';
  ctx.textAlign = 'center';
  ctx.fillText('Take yours at nogginbrains.com  ·  For fun, not a clinical test', W / 2, H - 60);

  // Convert and share/download
  const blob = await new Promise<Blob | null>((res) => canvas.toBlob(res, 'image/png'));
  if (!blob) throw new Error('Failed to render share card');
  const file = new File([blob], `nogginbrains-${input.iq}.png`, { type: 'image/png' });

  if (navigator.canShare && navigator.canShare({ files: [file] })) {
    try {
      await navigator.share({ files: [file], title: `My noggin score: ${input.iq}`, text: input.label });
      return;
    } catch (err) {
      if ((err as DOMException).name === 'AbortError') return;
      // fall through to download
    }
  }
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = `nogginbrains-${input.iq}.png`;
  a.click();
  setTimeout(() => URL.revokeObjectURL(url), 30_000);
}

function roundRect(ctx: CanvasRenderingContext2D, x: number, y: number, w: number, h: number, r: number): void {
  const rr = Math.min(r, w / 2, h / 2);
  ctx.beginPath();
  ctx.moveTo(x + rr, y);
  ctx.arcTo(x + w, y, x + w, y + h, rr);
  ctx.arcTo(x + w, y + h, x, y + h, rr);
  ctx.arcTo(x, y + h, x, y, rr);
  ctx.arcTo(x, y, x + w, y, rr);
  ctx.closePath();
}

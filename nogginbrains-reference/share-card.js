// ===== Shareable Result Card Generator =====
// Uses Canvas API to generate a beautiful 1080x1080 PNG card

const ShareCard = {
  // Generate and trigger download
  async generate(data) {
    const canvas = document.createElement('canvas');
    canvas.width = 1080;
    canvas.height = 1080;
    const ctx = canvas.getContext('2d');

    // ===== Background: warm paper-style gradient =====
    const gradient = ctx.createLinearGradient(0, 0, 1080, 1080);
    gradient.addColorStop(0, '#fef3c7');
    gradient.addColorStop(0.5, '#fed7aa');
    gradient.addColorStop(1, '#fef3c7');
    ctx.fillStyle = gradient;
    ctx.fillRect(0, 0, 1080, 1080);

    // Decorative orbs in warm colors
    this.drawOrb(ctx, 200, 200, 300, '#fb7185', 0.25);
    this.drawOrb(ctx, 900, 850, 250, '#fbbf24', 0.3);
    this.drawOrb(ctx, 850, 200, 200, '#06b6d4', 0.2);

    // ===== Card frame: cream background with bold border =====
    const cardX = 80, cardY = 80, cardW = 920, cardH = 920;
    ctx.fillStyle = '#fffbeb';
    this.roundRect(ctx, cardX, cardY, cardW, cardH, 40);
    ctx.fill();

    // Solid bold border
    ctx.strokeStyle = '#1c1917';
    ctx.lineWidth = 6;
    this.roundRect(ctx, cardX, cardY, cardW, cardH, 40);
    ctx.stroke();

    // ===== Header: Brand =====
    ctx.font = '700 72px "Kalam", "Caveat", cursive';
    ctx.textAlign = 'center';
    ctx.fillStyle = '#1c1917';
    ctx.fillText('NogginBrains', 540, 180);

    ctx.font = '500 28px "Patrick Hand", cursive';
    ctx.fillStyle = '#57534e';
    ctx.fillText('Two little brains. One big test.', 540, 225);

    // ===== Result label =====
    const cat = data.category || { label: 'Above Average', emoji: '✨', color: '#fb7185' };
    ctx.font = '700 44px "Kalam", cursive';
    ctx.fillStyle = cat.color;
    ctx.fillText(`${cat.emoji} ${cat.label.toUpperCase()}`, 540, 320);

    // ===== Big IQ number =====
    ctx.font = '900 320px "Kalam", cursive';
    ctx.fillStyle = '#1c1917';
    // Yellow offset shadow
    ctx.fillText(String(data.iq), 548, 660);
    ctx.fillStyle = '#fb7185';
    ctx.fillText(String(data.iq), 540, 652);

    // ===== IQ label =====
    ctx.font = '700 30px "Caveat", cursive';
    ctx.fillStyle = '#44403c';
    ctx.fillText('my noggin score', 540, 720);

    // ===== Percentile bar =====
    const barX = 240, barY = 770, barW = 600, barH = 18;
    ctx.fillStyle = 'rgba(120, 53, 15, 0.1)';
    this.roundRect(ctx, barX, barY, barW, barH, 9);
    ctx.fill();
    ctx.strokeStyle = '#1c1917';
    ctx.lineWidth = 2;
    this.roundRect(ctx, barX, barY, barW, barH, 9);
    ctx.stroke();

    // Gradient bar
    const barGrad = ctx.createLinearGradient(barX, 0, barX + barW, 0);
    barGrad.addColorStop(0, '#ef4444');
    barGrad.addColorStop(0.25, '#f59e0b');
    barGrad.addColorStop(0.5, '#a8a29e');
    barGrad.addColorStop(0.8, '#06b6d4');
    barGrad.addColorStop(1, '#a855f7');
    ctx.fillStyle = barGrad;
    this.roundRect(ctx, barX, barY, barW, barH, 9);
    ctx.fill();

    // Marker for current position
    const pct = Math.max(0, Math.min(100, ((data.iq - 70) / 75) * 100));
    const markerX = barX + (pct / 100) * barW;
    ctx.fillStyle = '#fb7185';
    ctx.beginPath();
    ctx.arc(markerX, barY + barH/2, 18, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = '#1c1917';
    ctx.lineWidth = 3;
    ctx.stroke();

    // Percentile text
    ctx.font = '700 34px "Kalam", cursive';
    ctx.fillStyle = '#1c1917';
    const percentile = data.percentile || 50;
    ctx.fillText(`Top ${(100 - percentile).toFixed(1)}%  ·  ${percentile}th percentile`, 540, 850);

    // ===== Footer =====
    ctx.font = '500 26px "Patrick Hand", cursive';
    ctx.fillStyle = '#57534e';
    const date = new Date().toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' });
    ctx.fillText(`nogginbrains.com  ·  ${date}`, 540, 990);

    // ===== Convert to blob and download/share =====
    return new Promise((resolve) => {
      canvas.toBlob((blob) => {
        resolve(blob);
      }, 'image/png', 0.95);
    });
  },

  drawOrb(ctx, x, y, r, color, alpha) {
    const grad = ctx.createRadialGradient(x, y, 0, x, y, r);
    grad.addColorStop(0, color + Math.round(alpha * 255).toString(16).padStart(2, '0'));
    grad.addColorStop(1, color + '00');
    ctx.fillStyle = grad;
    ctx.beginPath();
    ctx.arc(x, y, r, 0, Math.PI * 2);
    ctx.fill();
  },

  roundRect(ctx, x, y, w, h, r) {
    ctx.beginPath();
    ctx.moveTo(x + r, y);
    ctx.lineTo(x + w - r, y);
    ctx.quadraticCurveTo(x + w, y, x + w, y + r);
    ctx.lineTo(x + w, y + h - r);
    ctx.quadraticCurveTo(x + w, y + h, x + w - r, y + h);
    ctx.lineTo(x + r, y + h);
    ctx.quadraticCurveTo(x, y + h, x, y + h - r);
    ctx.lineTo(x, y + r);
    ctx.quadraticCurveTo(x, y, x + r, y);
    ctx.closePath();
  },

  async download(data) {
    const blob = await this.generate(data);
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `nogginbrains-iq-${data.iq}.png`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    setTimeout(() => URL.revokeObjectURL(url), 1000);
    return blob;
  },

  async share(data) {
    const blob = await this.generate(data);
    const file = new File([blob], `nogginbrains-iq-${data.iq}.png`, { type: 'image/png' });
    if (navigator.canShare && navigator.canShare({ files: [file] })) {
      try {
        await navigator.share({
          title: 'My NogginBrains Result',
          text: `I scored ${data.iq} on NogginBrains! ${data.category.emoji} ${data.category.label}. Think you can beat me? 🧠✨`,
          files: [file]
        });
        return 'shared';
      } catch (e) {
        if (e.name === 'AbortError') return 'cancelled';
      }
    }
    // Fallback to download
    await this.download(data);
    return 'downloaded';
  }
};

if (typeof window !== 'undefined') window.ShareCard = ShareCard;
if (typeof module !== 'undefined') module.exports = ShareCard;

# NogginBrains 🧠

**Two little brains. One big test.**

A free, friendly, hand-drawn IQ-style brain-teaser PWA. 30 questions across 5 cognitive categories, adaptive tiebreakers, shareable result cards, and personal history leaderboard. Works offline, installable on phones.

> ⚠️ For fun and curiosity only. Not a clinical assessment.

---

## 📦 What's in this folder

This is the **complete production build** — only the files needed to run the app. Drop this entire folder onto any static web host and you're live.

| File | Purpose |
|---|---|
| `index.html` | Main entry point, all UI markup |
| `style.css` | All styling (hand-drawn, warm, paper theme) |
| `app.js` | App logic, screen management, scoring |
| `questions.js` | 110 verified questions across 5 categories |
| `leaderboard.js` | Local history tracking (localStorage) |
| `share-card.js` | 1080×1080 share image generator (Canvas API) |
| `sw.js` | Service worker (offline support, PWA install) |
| `manifest.json` | PWA manifest (name, icons, theme color) |
| `icon-192.png` | PWA icon (small) |
| `icon-512.png` | PWA icon (large) |
| `mascot-celebrate.png` | Pink brain mascot (Nog), celebrating |
| `mascot-thinking.png` | Teal brain mascot (Brains), thinking |

**Total size:** ~6 MB (mostly the high-quality mascot PNGs). Strip the mascot files if you want a smaller build — they're decorative.

---

## 🚀 Hosting options

### Option A: Free static hosts (recommended for getting started)

These take literally 2 minutes and cost $0.

#### **Netlify Drop** (easiest)
1. Go to https://app.netlify.com/drop
2. Drag this entire folder onto the page
3. Done — you get a `random-name.netlify.app` URL
4. Add custom domain in Netlify settings (free)

#### **Vercel**
```bash
npm i -g vercel
cd nogginbrains-release
vercel
```
Follow prompts, done.

#### **Cloudflare Pages**
1. Go to https://pages.cloudflare.com
2. Connect a GitHub repo (or upload directly)
3. Build command: *(none)*, Output directory: `.` *(this folder)*
4. Done

#### **GitHub Pages**
1. Push this folder to a GitHub repo
2. Settings → Pages → Source: `main` branch, root
3. Your app is live at `yourusername.github.io/repo-name`

---

### Option B: Your own server (VPS / dedicated)

Any web server that can serve static files works. You need:
- A server with a public IP or domain
- HTTP server software (Nginx, Apache, Caddy, etc.)
- HTTPS certificate (Let's Encrypt is free)

#### **Quick Nginx setup**

1. Copy this folder to your server:
   ```bash
   scp -r nogginbrains-release/ user@yourserver:/var/www/
   ```

2. SSH in and create an Nginx config:
   ```bash
   sudo nano /etc/nginx/sites-available/nogginbrains
   ```
   Paste this:
   ```nginx
   server {
       listen 80;
       server_name nogginbrains.com www.nogginbrains.com;
       root /var/www/nogginbrains-release;
       index index.html;
       
       # Cache static assets
       location ~* \.(js|css|png|jpg|svg|ico)$ {
           expires 1y;
           add_header Cache-Control "public, immutable";
       }
       
       # Service worker must not be cached
       location = /sw.js {
           add_header Cache-Control "no-cache";
       }
       
       # SPA-style fallback
       location / {
           try_files $uri $uri/ =404;
       }
   }
   ```

3. Enable and reload:
   ```bash
   sudo ln -s /etc/nginx/sites-available/nogginbrains /etc/nginx/sites-enabled/
   sudo nginx -t
   sudo systemctl reload nginx
   ```

4. Add HTTPS with Let's Encrypt:
   ```bash
   sudo apt install certbot python3-certbot-nginx
   sudo certbot --nginx -d nogginbrains.com -d www.nogginbrains.com
   ```

---

### Option C: Run locally for testing

If you just want to test on your own machine:

```bash
# Using Python (no install needed if you have Python 3)
cd nogginbrains-release
python3 -m http.server 8080

# Or using Node.js
npx serve .

# Then open http://localhost:8080 in your browser
```

**Don't open `index.html` directly with `file://`** — the service worker and some features won't work. You need a real HTTP server.

---

## 🌐 Pointing your domain

Once you have hosting, point `nogginbrains.com` to it:

1. Go to your domain registrar (Namecheap, Cloudflare, GoDaddy, etc.)
2. DNS settings, add these records:

| Type | Name | Value |
|---|---|---|
| A | `@` | `<your server IP>` or `<host IP>` |
| A | `www` | `<your server IP>` or `<host IP>` |
| CNAME | `www` | `<your-app>.netlify.app` *(if using Netlify)* |

3. Wait 5-30 min for DNS to propagate
4. Test: visit `http://nogginbrains.com` — should show the app

For HTTPS (you want this), use Let's Encrypt (free) or your host's built-in SSL (Netlify/Vercel do this automatically).

---

## ⚙️ Configuration

### Point to your domain
In `app.js`, the challenge URL generation uses `window.location.origin`, so it'll automatically use whatever domain the app is served from. No config needed.

### Change the cache name
In `sw.js`, change `CACHE = 'nogginbrains-v1'` to bump version when you deploy updates (forces all users to get the new version):
```js
const CACHE = 'nogginbrains-v2';
```

### Customize the brand
- **Colors:** Edit the CSS custom values at the top of `style.css`
- **Mascots:** Replace the PNG files with your own (keep filenames the same)
- **Copy:** All user-facing text is in `index.html` and `app.js`
- **Questions:** Edit `questions.js` (each entry is `{ id, cat, diff, q, options, answer, weight, explanation }`)

### Add more questions
Each question in `questions.js` follows this schema:
```js
{
  id: 111,  // unique number
  cat: "P",  // P=Pattern, L=Logic, M=Math, V=Verbal, S=Spatial
  diff: 2,   // 1=Easy, 2=Medium, 3=Hard
  q: "What comes next?  1, 4, 9, ___",
  options: ["12", "16", "18", "20"],
  answer: 1,  // 0-3 (index of correct option)
  weight: 1.0,
  explanation: "Perfect squares: 1², 2², 3², 4²=16."
}
```

The app randomly picks 27 of the 110 questions for each test, then adds 3 adaptive tiebreakers based on performance. The larger the bank, the less repetition users see.

---

## 🐛 Troubleshooting

**App shows but the test doesn't work**
- Make sure you're serving over HTTP(S), not `file://`
- Check the browser console for errors (F12)
- Verify all files are in the same directory

**Service worker not registering**
- Service workers require HTTPS (or localhost)
- If you see `Mixed content` errors, fix your SSL setup

**Share card looks pixelated**
- The Canvas-based share card renders at 1080×1080 — that's the source
- On mobile, the share sheet will use this PNG, which is high-res

**Local leaderboard disappeared**
- It's stored in localStorage, which is per-domain and per-browser
- Clearing browser data wipes it (expected behavior)
- Each device has its own leaderboard — there's no cloud sync (intentional, privacy)

---

## 📊 Analytics (optional)

If you want to add usage tracking later, the easiest path is:
1. Sign up for Plausible (privacy-friendly, $9/mo) or Umami (free, self-host)
2. Add their JS snippet to the `<head>` of `index.html`
3. Restart counting from your real domain

No changes to app logic needed.

---

## 📝 License

This codebase is yours. Do whatever you want with it.
The question content was written by hand and verified; the mascot images were generated by an AI image model — feel free to regenerate them in your own style.

---

## 💬 Support

If you hit issues:
- Check the troubleshooting section above
- Look at browser DevTools console for errors
- Verify all files are uploaded (12 files total)

Built with curiosity, two cartoon brains, and zero venture capital. 🧠💜

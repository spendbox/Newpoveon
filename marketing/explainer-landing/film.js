// Films ad.html frame by frame. Usage: node film.js [fps] [only times, comma separated, for stills]
const { chromium } = require('playwright');
const fs = require('fs');
(async () => {
  const fps = +(process.argv[2] || 30);
  const stills = process.argv[3] ? process.argv[3].split(',').map(Number) : null;
  const tl = JSON.parse(fs.readFileSync(__dirname + '/timeline.json'));
  const b = await chromium.launch();
  const p = await b.newPage({ viewport: { width: 1920, height: 1080 } });
  await p.goto('file://' + __dirname + '/explainer.html');
  await p.evaluate(() => document.fonts.ready);
  await p.waitForTimeout(1500);
  const seek = (t) => p.evaluate((ms) => { for (const a of document.getAnimations()) { a.pause(); a.currentTime = ms; } }, t * 1000);
  if (stills) {
    for (const t of stills) { await seek(t); await p.screenshot({ path: `${__dirname}/still-${t}.png`, scale: 'css' }); }
  } else {
    fs.mkdirSync(__dirname + '/frames', { recursive: true });
    const n = Math.round(tl.total * fps);
    for (let i = +(process.env.FROM || 0); i < Math.min(n, +(process.env.TO || n)); i++) {
      await seek(i / fps);
      await p.screenshot({ path: `${__dirname}/frames/${String(i).padStart(5, '0')}.jpg`, type: 'jpeg', quality: 92 });
      if (i % 150 === 0) console.log('frame', i, 'of', n);
    }
  }
  await b.close();
})();

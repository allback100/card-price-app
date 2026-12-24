// 스토어 배너(1024x500)와 링크 미리보기(og.jpg 1200x630)를 만들어요: NODE_PATH=$(npm root -g) node design/store/banner.js
const { chromium } = require('playwright'), fs = require('fs'), path = require('path'); const R = path.join(__dirname, '..', '..');
// 저울 그림은 앱에 들어 있는 것(index.html의 .p-compare)을 그대로 써요
const scale = /\.p-compare\{background-image:url\(([^)]+)\)/.exec(fs.readFileSync(path.join(R, 'index.html'), 'utf8'))[1];
const page = (w, h) => `<link href="https://fonts.googleapis.com/css2?family=Jua&family=Gothic+A1:wght@700&display=swap" rel="stylesheet"><style>*{margin:0}body{width:${w}px;height:${h}px;overflow:hidden;background:#FEEFD7;color:#16233F;font-family:Jua;text-align:center;position:relative}img{position:absolute;left:${w / 2 - 170}px;top:${h / 2 - 264}px;width:340px}h1{position:absolute;width:100%;top:${h / 2 + 88}px;font:400 54px/1.18 Jua}p{position:absolute;width:100%;top:${h / 2 + 156}px;font:700 27px/1.5 "Gothic A1"}b{font-weight:400;color:#0A54C4}</style><body><img src="${scale}"><h1>결제 전에 <b>최저픽</b></h1><p>어떤 카드가 더 이득인지 견줘 드려요</p>`;
(async () => { const b = await chromium.launch(), p = await b.newPage();
  for (const [w, h, out, o] of [[1024, 500, path.join(__dirname, 'feature-1024x500.png'), {}], [1200, 630, path.join(R, 'og.jpg'), { type: 'jpeg', quality: 88 }]]) { await p.setViewportSize({ width: w, height: h }); await p.setContent(page(w, h)); await p.evaluate(() => document.fonts.ready); await p.waitForTimeout(800); await p.screenshot({ path: out, ...o }); }
  await b.close(); })();

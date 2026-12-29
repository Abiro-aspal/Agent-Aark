const fs = require('fs');
const path = require('path');
const puppeteer = require('puppeteer-core');

const DIAGRAMS = [
  { svg: 'agent-aark-architecture.svg', png: 'agent-aark-architecture.png' },
  { svg: 'agent-aark-simple-architecture.svg', png: 'agent-aark-simple-architecture.png' },
  { svg: 'agent-aark-simple-workflow.svg', png: 'agent-aark-simple-workflow.png' },
  { svg: 'agent-aark-simple-workflow.svg', png: 'agent-aark-workflow.png' },
];

async function render() {
  const browser = await puppeteer.launch({
    executablePath: 'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe',
    headless: 'new',
    args: ['--no-sandbox', '--disable-setuid-sandbox']
  });

  for (const item of DIAGRAMS) {
    const page = await browser.newPage();
    await page.setViewport({ width: 3840, height: 2160, deviceScaleFactor: 1 });
    const svgPath = path.resolve(__dirname, item.svg);
    if (!fs.existsSync(svgPath)) {
      console.warn('SVG does not exist: ' + svgPath);
      await page.close();
      continue;
    }
    await page.goto('file:///' + svgPath.replace(/\\/g, '/'), { waitUntil: 'networkidle0' });
    const outputPath = path.resolve(__dirname, item.png);
    await page.screenshot({ path: outputPath, type: 'png' });
    await page.close();
    console.log(item.png + ' rendered successfully at ' + outputPath);
  }

  await browser.close();
}

render().catch(err => {
  console.error(err);
  process.exit(1);
});

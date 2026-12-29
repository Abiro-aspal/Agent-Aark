import puppeteer from 'puppeteer-core';
import fs from 'fs';

async function test() {
  const instanceUrl = (process.env.SERVICENOW_INSTANCE_URL || 'https://dev336990.service-now.com').replace(/\/+$/, '');
  const user = process.env.SERVICENOW_USERNAME || 'admin';
  const pass = process.env.SERVICENOW_PASSWORD || '';

  const edgePath = 'C:\\Program Files (x86)\\Microsoft\\Edge\\Application\\msedge.exe';
  console.log('Edge exists:', fs.existsSync(edgePath));

  const browser = await puppeteer.launch({
    executablePath: edgePath,
    headless: true,
    args: ['--no-sandbox', '--disable-setuid-sandbox', '--disable-dev-shm-usage', '--disable-gpu'],
  });

  try {
    const page = await browser.newPage();
    console.log('Navigating to login.do...');
    await page.goto(`${instanceUrl}/login.do`, { waitUntil: 'networkidle2', timeout: 30000 });
    console.log('Typing credentials...');
    await page.type('#user_name', user);
    await page.type('#user_password', pass);
    await Promise.all([
      page.waitForNavigation({ waitUntil: 'networkidle2', timeout: 30000 }),
      page.click('#sysverb_login'),
    ]);
    const cookies = await page.cookies();
    console.log('Success! Cookies count:', cookies.length);
  } finally {
    await browser.close();
  }
}

test().catch(console.error);

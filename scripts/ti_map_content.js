const puppeteer = require('puppeteer');
const fs = require('fs');

(async () => {
    const browser = await puppeteer.launch({
        headless: true,
        args: ['--no-sandbox', '--disable-setuid-sandbox']
    });
    const page = await browser.newPage();
    await page.setViewport({ width: 1280, height: 800 });

    // Load cookies
    if (fs.existsSync('ti_cookies.json')) {
        const cookies = JSON.parse(fs.readFileSync('ti_cookies.json'));
        await page.setCookie(...cookies);
    }

    console.log('Navigating to Interview Questions...');
    await page.goto('https://www.tradinginterview.com/interview-questions/', { waitUntil: 'networkidle2' });
    await page.screenshot({ path: 'ti_questions_page.png' });
    fs.writeFileSync('ti_questions_page.html', await page.content());

    console.log('Navigating to Practice Resources...');
    await page.goto('https://www.tradinginterview.com/trading-interview-resources/', { waitUntil: 'networkidle2' });
    await page.screenshot({ path: 'ti_resources_page.png' });
    fs.writeFileSync('ti_resources_page.html', await page.content());

    await browser.close();
})();

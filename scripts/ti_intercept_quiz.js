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

    const quizUrl = 'https://www.tradinginterview.com/courses/mental-arithmetic/quizzes/flow-traders-math-test/';
    console.log(`Navigating to ${quizUrl}...`);
    
    // Enable request interception
    await page.setRequestInterception(true);
    
    page.on('request', request => {
        request.continue();
    });

    page.on('response', async response => {
        const url = response.url();
        const type = response.request().resourceType();
        
        if (type === 'xhr' || type === 'fetch') {
            // console.log(`[${type}] ${url}`);
            if (url.includes('admin-ajax.php')) {
                console.log(`[AJAX] Captured response from ${url}`);
                try {
                    const buffer = await response.buffer();
                    const text = buffer.toString('utf8');
                    fs.appendFileSync('ti_ajax_log.json', `\n\n--- AJAX RESPONSE ---\n${text}`);
                } catch (e) {
                    console.log('Error reading buffer:', e.message);
                }
            }
        }
    });

    await page.goto(quizUrl, { waitUntil: 'networkidle2' });

    // Find and click start button
    try {
        await page.waitForSelector('.time-option', { timeout: 5000 });
        const startBtns = await page.$$('.time-option');
        if (startBtns.length > 0) {
            console.log(`Found ${startBtns.length} time options. Clicking the first one...`);
            await startBtns[0].click();
            
            // Wait for network activity
            await new Promise(r => setTimeout(r, 5000));
            
            await page.screenshot({ path: 'ti_quiz_intercepted.png' });
        } else {
            console.log('No time options found.');
        }
    } catch (e) {
        console.log('Error interaction:', e.message);
    }

    await browser.close();
})();

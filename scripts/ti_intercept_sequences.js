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

    const quizUrl = 'https://www.tradinginterview.com/courses/sequences/quizzes/flow-traders-sequences/';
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
            if (url.includes('admin-ajax.php')) {
                console.log(`[AJAX] Captured response from ${url}`);
                try {
                    const buffer = await response.buffer();
                    const text = buffer.toString('utf8');
                    fs.appendFileSync('ti_sequences_ajax_log.json', `\n\n--- AJAX RESPONSE ---\n${text}`);
                } catch (e) {
                    console.log('Error reading buffer:', e.message);
                }
            }
        }
    });

    await page.goto(quizUrl, { waitUntil: 'networkidle2' });

    // Attempt to click the "Full Practice" or any time option button
    // Based on previous experience, it's likely a .time-option button
    try {
        // Wait for potential start buttons
        // Sometimes the selector might differ for sequences, let's try broadly
        await page.waitForSelector('.time-option', { timeout: 5000 }).catch(() => console.log('No .time-option found initially'));
        
        const startBtns = await page.$$('.time-option');
        if (startBtns.length > 0) {
            console.log(`Found ${startBtns.length} time options. Clicking the first one...`);
            await startBtns[0].click();
            
            // Wait for network activity
            await new Promise(r => setTimeout(r, 5000));
            
            await page.screenshot({ path: 'ti_sequences_intercepted.png' });
        } else {
            console.log('No time options found. Checking for generic start button...');
            const buttons = await page.$$('button, input[type="button"], input[type="submit"]');
            for (const btn of buttons) {
                const text = await page.evaluate(el => el.value || el.innerText, btn);
                if (text && (text.toLowerCase().includes('start') || text.toLowerCase().includes('begin'))) {
                    console.log(`Found potential start button: "${text}". Clicking...`);
                    await btn.click();
                    await new Promise(r => setTimeout(r, 5000));
                    await page.screenshot({ path: 'ti_sequences_generic_intercepted.png' });
                    break;
                }
            }
        }
    } catch (e) {
        console.log('Error interaction:', e.message);
    }

    await browser.close();
})();

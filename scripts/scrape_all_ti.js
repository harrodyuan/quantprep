const puppeteer = require('puppeteer');
const fs = require('fs');

const mathUrls = [
    'https://www.tradinginterview.com/courses/mental-arithmetic/quizzes/akuna-capital-math-test/',
    'https://www.tradinginterview.com/courses/mental-arithmetic/quizzes/all-options-math-test/',
    'https://www.tradinginterview.com/courses/mental-arithmetic/quizzes/maven-securities-math-test/',
    'https://www.tradinginterview.com/courses/mental-arithmetic/quizzes/flow-traders-math-test-hong-kong-new-york/'
];

const sequenceUrls = [
    'https://www.tradinginterview.com/courses/sequences/quizzes/akuna-capital-sequences-test/',
    'https://www.tradinginterview.com/courses/sequences/quizzes/all-options-sequences-test/',
    'https://www.tradinginterview.com/courses/sequences/quizzes/maven-securities-sequences-test/'
];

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

    // Enable request interception
    await page.setRequestInterception(true);
    page.on('request', request => request.continue());

    // Setup listener variable so we can change the target log file
    let currentLogFile = '';

    page.on('response', async response => {
        const url = response.url();
        const type = response.request().resourceType();
        
        if (type === 'xhr' || type === 'fetch') {
            if (url.includes('admin-ajax.php') && currentLogFile) {
                // console.log(`[AJAX] Captured response from ${url}`);
                try {
                    const buffer = await response.buffer();
                    const text = buffer.toString('utf8');
                    // Basic validation to ensure it looks like questions
                    if (text.includes('"question"')) {
                        console.log(`   -> Captured questions data!`);
                        fs.appendFileSync(currentLogFile, `\n\n--- AJAX RESPONSE (${new Date().toISOString()}) ---\n${text}`);
                    }
                } catch (e) {
                    // console.log('Error reading buffer:', e.message);
                }
            }
        }
    });

    async function scrapeUrl(url, logFile) {
        console.log(`\nNavigating to ${url}...`);
        currentLogFile = logFile;
        
        try {
            await page.goto(url, { waitUntil: 'networkidle2', timeout: 60000 });
            
            // Find and click start button
            try {
                await page.waitForSelector('.time-option', { timeout: 5000 });
                const startBtns = await page.$$('.time-option');
                if (startBtns.length > 0) {
                    console.log(`   Found ${startBtns.length} time options. Clicking the first one...`);
                    await startBtns[0].click();
                    
                    // Wait for network activity and potential quiz load
                    await new Promise(r => setTimeout(r, 5000));
                } else {
                    console.log('   No .time-option found. Trying generic start...');
                    // Fallback
                    const buttons = await page.$$('button, input[type="button"], input[type="submit"]');
                    let clicked = false;
                    for (const btn of buttons) {
                        const text = await page.evaluate(el => el.value || el.innerText, btn);
                        if (text && (text.toLowerCase().includes('start') || text.toLowerCase().includes('begin'))) {
                            console.log(`   Found potential start button: "${text}". Clicking...`);
                            await btn.click();
                            clicked = true;
                            await new Promise(r => setTimeout(r, 5000));
                            break;
                        }
                    }
                    if (!clicked) console.log('   Could not find a start button.');
                }
            } catch (e) {
                console.log('   Error interaction:', e.message);
            }
        } catch (e) {
            console.log(`   Error navigating to ${url}:`, e.message);
        }
    }

    console.log('--- STARTING MATH QUIZ SCRAPE ---');
    for (const url of mathUrls) {
        await scrapeUrl(url, 'ti_ajax_log.json');
        await new Promise(r => setTimeout(r, 2000)); // Pause between quizzes
    }

    console.log('\n--- STARTING SEQUENCES QUIZ SCRAPE ---');
    for (const url of sequenceUrls) {
        await scrapeUrl(url, 'ti_sequences_ajax_log.json');
        await new Promise(r => setTimeout(r, 2000)); // Pause between quizzes
    }

    console.log('\nAll done.');
    await browser.close();
})();

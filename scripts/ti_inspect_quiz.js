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
    await page.goto(quizUrl, { waitUntil: 'networkidle2' });
    
    await page.screenshot({ path: 'ti_quiz_start.png' });
    fs.writeFileSync('ti_quiz_start.html', await page.content());

    // Check for "Start Quiz" button
    // LearnDash often uses .wpProQuiz_button or similar
    // We'll dump the content to analyze selectors, but let's also try to click if we see a generic start button
    
    // Attempt to click the "Full Practice" or any time option button
    try {
        await page.waitForSelector('.time-option', { timeout: 5000 });
        const startBtns = await page.$$('.time-option');
        if (startBtns.length > 0) {
            console.log(`Found ${startBtns.length} time options. Clicking the first one...`);
            await startBtns[0].click();
            
            // Wait for quiz to initialize (often overlays or AJAX)
            await new Promise(r => setTimeout(r, 3000));
            
            await page.screenshot({ path: 'ti_quiz_active.png' });
            fs.writeFileSync('ti_quiz_active.html', await page.content());
            console.log('Quiz started and captured.');
        } else {
            console.log('No time options found.');
        }
    } catch (e) {
        console.log('Error finding/clicking start button:', e.message);
    }

    await browser.close();
})();

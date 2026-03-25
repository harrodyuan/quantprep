const puppeteer = require('puppeteer');
const fs = require('fs');

const tmExtras = JSON.parse(fs.readFileSync('sources/tm_extras.json', 'utf8'));
const fermiUrls = tmExtras.fermi;

(async () => {
    const browser = await puppeteer.launch({
        headless: 'new',
        args: ['--no-sandbox', '--disable-setuid-sandbox']
    });
    const page = await browser.newPage();
    await page.setDefaultNavigationTimeout(120000); // 2 minute timeout
    await page.setViewport({ width: 1280, height: 800 });

    // Login with longer waits
    console.log('Logging in to TraderMath (extended timeout)...');
    try {
        await page.goto('https://www.tradermath.org/login', { waitUntil: 'domcontentloaded' });
        await new Promise(r => setTimeout(r, 3000));
        
        // Wait for form
        await page.waitForSelector('#email', { timeout: 30000 });
        await page.type('#email', 'jhuan35@illinois.edu', { delay: 50 });
        await page.type('#password', '63O\'Xn3L2`Yq', { delay: 50 });
        
        await new Promise(r => setTimeout(r, 1000));
        await page.click('button[type="submit"]');
        await new Promise(r => setTimeout(r, 5000));
        
        // Check if logged in
        const url = page.url();
        console.log(`Current URL after login: ${url}`);
        
        if (url.includes('login')) {
            console.log('Still on login page - checking for errors...');
            const error = await page.evaluate(() => {
                const err = document.querySelector('.error, .alert, [role="alert"]');
                return err ? err.innerText : null;
            });
            if (error) console.log(`Login error: ${error}`);
        } else {
            console.log('Login successful!\n');
        }
    } catch (e) {
        console.log('Login step error:', e.message);
    }

    const fermiQuestions = [];

    // Scrape first 5 Fermi pages as test
    for (const fermi of fermiUrls.slice(0, 5)) {
        console.log(`\nScraping: ${fermi.title}`);
        
        try {
            await page.goto(fermi.url, { waitUntil: 'domcontentloaded' });
            await new Promise(r => setTimeout(r, 3000));
            
            const content = await page.evaluate(() => {
                const h1 = document.querySelector('h1');
                const title = h1 ? h1.innerText.trim() : '';
                
                // Get all visible text
                const bodyText = document.body.innerText;
                const lines = bodyText.split('\n').filter(l => l.trim().length > 20);
                
                // Find question-like lines
                let question = '';
                let explanation = '';
                
                for (const line of lines) {
                    const l = line.trim();
                    if (!question && (l.includes('?') || l.toLowerCase().includes('how many') || 
                        l.toLowerCase().includes('estimate'))) {
                        if (!l.includes('Looking to post') && !l.includes('cookie')) {
                            question = l;
                        }
                    } else if (question && l.length > 50 && !l.includes('Looking to post')) {
                        explanation += l + '\n';
                    }
                }
                
                return { title, question, explanation: explanation.substring(0, 1000), bodyPreview: bodyText.substring(0, 500) };
            });
            
            console.log(`  Title: ${content.title}`);
            console.log(`  Question: ${content.question ? content.question.substring(0, 80) : '(none found)'}`);
            console.log(`  Body preview: ${content.bodyPreview.substring(0, 200)}...`);
            
            fermiQuestions.push({
                title: content.title || fermi.title,
                question: content.question,
                explanation: content.explanation,
                category: 'Fermi Estimation',
                source: 'TraderMath',
                url: fermi.url
            });
            
        } catch (e) {
            console.log(`  Error: ${e.message}`);
        }
    }

    console.log(`\n=== Scraped ${fermiQuestions.length} Fermi questions ===`);
    fs.writeFileSync('sources/tm_fermi_retry.json', JSON.stringify(fermiQuestions, null, 2));
    console.log('Saved to sources/tm_fermi_retry.json');

    await browser.close();
})();

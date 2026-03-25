const puppeteer = require('puppeteer');
const fs = require('fs');

(async () => {
    const browser = await puppeteer.launch({
        headless: 'new',
        args: ['--no-sandbox', '--disable-setuid-sandbox']
    });
    const page = await browser.newPage();
    await page.setDefaultNavigationTimeout(60000);

    // Login
    console.log('Logging in to TradingInterview...');
    await page.goto('https://www.tradinginterview.com/my-account/', { waitUntil: 'networkidle2' });
    await page.type('#username', 'jthuang@andrew.cmu.edu');
    await page.type('#password', 'Turtyisfat437???');
    await Promise.all([
        page.click('button[name="login"]'),
        page.waitForNavigation({ waitUntil: 'networkidle2' })
    ]);
    console.log('Logged in!\n');

    // Intercept AJAX responses
    const capturedData = [];
    page.on('response', async response => {
        const url = response.url();
        if (url.includes('admin-ajax.php') || url.includes('api') || url.includes('question')) {
            try {
                const text = await response.text();
                if (text.includes('question') || text.includes('answer')) {
                    console.log(`Captured AJAX from: ${url.substring(0, 80)}...`);
                    capturedData.push({ url, data: text });
                }
            } catch (e) {}
        }
    });

    // Try different question URLs
    const urls = [
        'https://www.tradinginterview.com/courses/brainteasers/lessons/brain-teaser-questions/',
        'https://www.tradinginterview.com/study-plans/quant-guide/',
        'https://www.tradinginterview.com/courses/probability-theory/lessons/probability-and-statistics-questions/',
        'https://www.tradinginterview.com/courses/derivatives-theory/lessons/derivatives-questions/',
        'https://www.tradinginterview.com/courses/linear-algebra/lessons/linear-algebra-questions/',
        'https://www.tradinginterview.com/courses/asset-pricing/lessons/asset-pricing-questions/'
    ];

    for (const url of urls) {
        console.log(`\n=== Visiting: ${url} ===`);
        try {
            await page.goto(url, { waitUntil: 'networkidle2' });
            await new Promise(r => setTimeout(r, 3000));
            
            // Get page content
            const content = await page.evaluate(() => {
                const main = document.querySelector('.entry-content, main, article, .lesson-content');
                if (!main) return { text: document.body.innerText.substring(0, 2000), html: '' };
                
                // Look for question elements
                const questions = [];
                const headings = main.querySelectorAll('h2, h3, h4, .question-title');
                headings.forEach(h => {
                    const text = h.innerText.trim();
                    if (text && !text.includes('Related') && text.length > 5) {
                        questions.push(text);
                    }
                });
                
                return {
                    text: main.innerText.substring(0, 2000),
                    questions: questions
                };
            });
            
            console.log(`Found ${content.questions?.length || 0} potential questions`);
            if (content.questions?.length > 0) {
                content.questions.slice(0, 5).forEach(q => console.log(`  - ${q.substring(0, 60)}...`));
            }
            
        } catch (e) {
            console.log(`Error: ${e.message}`);
        }
    }

    // Save captured AJAX data
    if (capturedData.length > 0) {
        fs.writeFileSync('sources/ti_ajax_captured.json', JSON.stringify(capturedData, null, 2));
        console.log(`\nSaved ${capturedData.length} AJAX responses`);
    }

    await browser.close();
})();

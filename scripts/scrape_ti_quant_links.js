const puppeteer = require('puppeteer');
const fs = require('fs');

(async () => {
    const browser = await puppeteer.launch({
        headless: "new",
        args: ['--no-sandbox', '--disable-setuid-sandbox']
    });
    const page = await browser.newPage();

    try {
        console.log('Logging in...');
        await page.goto('https://www.tradinginterview.com/my-account/', { waitUntil: 'networkidle2' });
        await page.type('#username', 'jthuang@andrew.cmu.edu');
        await page.type('#password', 'Turtyisfat437???');
        await Promise.all([
            page.click('button[name="login"]'),
            page.waitForNavigation({ waitUntil: 'networkidle2' })
        ]);

        const targetUrls = [
            'https://www.tradinginterview.com/interview-questions/?course_id=3', // Probability
            'https://www.tradinginterview.com/interview-questions/?course_id=1'  // Brainteasers
        ];

        let allQuestions = [];

        for (const url of targetUrls) {
            console.log(`Navigating to: ${url}`);
            await page.goto(url, { waitUntil: 'networkidle2' });
            
            // Wait for questions to load
            try {
                await page.waitForSelector('.ld-item-list-item', { timeout: 5000 });
            } catch (e) {
                console.log('No standard list items found, dumping HTML...');
                fs.writeFileSync('ti_quant_debug.html', await page.content());
            }

            // Extract questions
            // Note: The structure might be a list of links to individual question pages or a list of questions directly.
            // Let's assume it might be a list of links first, based on typical LMS structure.
            
            const content = await page.evaluate(() => {
                const items = Array.from(document.querySelectorAll('.ld-item-list-item a, .ld-lesson-item a, .ld-topic-item a'));
                return items.map(item => ({
                    title: item.innerText.trim(),
                    url: item.href
                }));
            });

            console.log(`Found ${content.length} items on ${url}`);
            allQuestions.push({ source: url, items: content });
        }

        console.log('Scraped overview:', JSON.stringify(allQuestions, null, 2));
        fs.writeFileSync('ti_quant_links.json', JSON.stringify(allQuestions, null, 2));

    } catch (error) {
        console.error('Error:', error);
    } finally {
        await browser.close();
    }
})();

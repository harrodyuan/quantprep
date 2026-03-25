const puppeteer = require('puppeteer');
const fs = require('fs');

(async () => {
    const browser = await puppeteer.launch({
        headless: "new",
        args: ['--no-sandbox', '--disable-setuid-sandbox']
    });
    const page = await browser.newPage();

    try {
        console.log('Logging in to TI...');
        await page.goto('https://www.tradinginterview.com/my-account/', { waitUntil: 'networkidle2' });
        await page.type('#username', 'jthuang@andrew.cmu.edu');
        await page.type('#password', 'Turtyisfat437???');
        await Promise.all([
            page.click('button[name="login"]'),
            page.waitForNavigation({ waitUntil: 'networkidle2' })
        ]);

        const targetUrl = 'https://www.tradinginterview.com/study-plans/quant-guide';
        console.log(`Navigating to ${targetUrl}...`);
        await page.goto(targetUrl, { waitUntil: 'networkidle2' });

        // Wait for potential dynamic content
        try {
            await page.waitForSelector('.btq-question-card, .question-item, .entry-content', { timeout: 5000 });
        } catch (e) {
            console.log('Timeout waiting for specific content.');
        }

        // Dump content for analysis
        const content = await page.content();
        fs.writeFileSync('ti_quant_guide_page.html', content);

        // Try to extract links or questions
        const links = await page.evaluate(() => {
            const anchors = Array.from(document.querySelectorAll('a'));
            return anchors.map(a => ({
                text: a.innerText.trim(),
                href: a.href
            })).filter(l => l.href.includes('interview-questions') || l.href.includes('question'));
        });

        console.log(`Found ${links.length} potential question links.`);
        fs.writeFileSync('ti_quant_guide_links.json', JSON.stringify(links, null, 2));

    } catch (error) {
        console.error('Error:', error);
    } finally {
        await browser.close();
    }
})();

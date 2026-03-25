const puppeteer = require('puppeteer');
const fs = require('fs');

(async () => {
    const browser = await puppeteer.launch({
        headless: "new",
        args: ['--no-sandbox', '--disable-setuid-sandbox']
    });
    const page = await browser.newPage();

    try {
        console.log('Navigating to TradingInterview login...');
        await page.goto('https://www.tradinginterview.com/my-account/', { waitUntil: 'networkidle2' });

        console.log('Logging in...');
        await page.type('#username', 'jthuang@andrew.cmu.edu');
        await page.type('#password', 'Turtyisfat437???');
        
        await Promise.all([
            page.click('button[name="login"]'),
            page.waitForNavigation({ waitUntil: 'networkidle2' })
        ]);

        console.log('Login successful. Extracting menu links...');

        // Extract all links from the dashboard/nav to find Quant/Greenbook sections
        const links = await page.evaluate(() => {
            const anchors = Array.from(document.querySelectorAll('a'));
            return anchors.map(a => ({
                text: a.innerText.trim(),
                href: a.href
            })).filter(link => link.text.length > 0 && link.href.includes('tradinginterview.com'));
        });

        console.log('Found links:', links.length);
        
        // Filter for interesting keywords
        const keywords = ['quant', 'green', 'book', 'probability', 'statistics', 'brain', 'teaser', 'math', 'problem'];
        const interestingLinks = links.filter(link => 
            keywords.some(k => link.text.toLowerCase().includes(k)) || 
            keywords.some(k => link.href.toLowerCase().includes(k))
        );

        console.log('Interesting Links found:', JSON.stringify(interestingLinks, null, 2));
        
        fs.writeFileSync('ti_links.json', JSON.stringify(interestingLinks, null, 2));

        // Also take a screenshot of the dashboard to visually verify
        await page.screenshot({ path: 'ti_dashboard_new.png' });

    } catch (error) {
        console.error('Error:', error);
    } finally {
        await browser.close();
    }
})();

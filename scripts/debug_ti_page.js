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
    console.log('Logging in...');
    await page.goto('https://www.tradinginterview.com/my-account/', { waitUntil: 'networkidle2' });
    await page.type('#username', 'jthuang@andrew.cmu.edu');
    await page.type('#password', 'Turtyisfat437???');
    await Promise.all([
        page.click('button[name="login"]'),
        page.waitForNavigation({ waitUntil: 'networkidle2' })
    ]);
    console.log('Logged in!');

    // Go to a theory page
    const url = 'https://www.tradinginterview.com/lessons/derivatives-questions/';
    console.log(`\nVisiting: ${url}`);
    await page.goto(url, { waitUntil: 'networkidle2' });
    await new Promise(r => setTimeout(r, 3000));

    // Save HTML for analysis
    const html = await page.content();
    fs.writeFileSync('debug_ti_page.html', html);
    console.log('Saved HTML to debug_ti_page.html');

    // Get visible text
    const text = await page.evaluate(() => {
        // Remove nav/footer
        const nav = document.querySelector('nav, header, footer');
        if (nav) nav.remove();
        
        const main = document.querySelector('main, .entry-content, article, .content');
        return main ? main.innerText : document.body.innerText;
    });
    
    console.log('\n=== Page Content (first 3000 chars) ===\n');
    console.log(text.substring(0, 3000));

    await browser.close();
})();

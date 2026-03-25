const puppeteer = require('puppeteer');
const fs = require('fs');

(async () => {
    const browser = await puppeteer.launch({
        headless: "new",
        args: ['--no-sandbox', '--disable-setuid-sandbox']
    });
    const page = await browser.newPage();

    // Login
    try {
        console.log('Logging in to TraderMath...');
        await page.goto('https://www.tradermath.org/login', { waitUntil: 'networkidle2' });
        await page.type('#email', 'jthuang@andrew.cmu.edu');
        await page.type('#password', 'Turtyisfat437???');
        await Promise.all([
            page.click('button[type="submit"]'),
            page.waitForNavigation({ waitUntil: 'networkidle2' })
        ]);
        console.log('Logged in.');

        const data = {
            fermi: [],
            knowledgeBase: [],
            games: [],
            assessments: []
        };

        page.on('console', msg => console.log('PAGE LOG:', msg.text()));

        // 1. Scrape Fermi Questions
        console.log('Scraping Fermi Questions...');
        await page.goto('https://www.tradermath.org/fermi-questions', { waitUntil: 'networkidle0' });
        
        data.fermi = await page.evaluate(() => {
            const results = [];
            
            // Method A: JSON-LD
            try {
                const scripts = Array.from(document.querySelectorAll('script[type="application/ld+json"]'));
                for (const script of scripts) {
                    try {
                        const json = JSON.parse(script.innerText);
                        // Case 1: Direct ItemList
                        if (json['@type'] === 'ItemList' && json.itemListElement) {
                            json.itemListElement.forEach(item => results.push({ url: item.url, title: item.url.split('/').pop().replace(/-/g, ' ') }));
                        }
                        // Case 2: CollectionPage with about ItemList
                        if (json.about && json.about['@type'] === 'ItemList' && json.about.itemListElement) {
                             json.about.itemListElement.forEach(item => results.push({ url: item.url, title: item.url.split('/').pop().replace(/-/g, ' ') }));
                        }
                    } catch (e) {}
                }
            } catch (e) {}

            if (results.length > 0) return results;

            // Method B: Link scraping (Visual)
            // Look for links that contain /fermi-questions/ but are not the main page
            const links = Array.from(document.querySelectorAll('a[href^="https://www.tradermath.org/fermi-questions/"], a[href^="/fermi-questions/"]'));
            return links
                .map(l => ({ title: l.innerText.trim(), url: l.href }))
                .filter(i => i.title && i.title !== 'Fermi Questions' && !i.url.endsWith('/fermi-questions'));
        });

        console.log(`Found ${data.fermi.length} Fermi questions.`);

        // 2. Scrape Knowledge Base
        console.log('Scraping Knowledge Base...');
        await page.goto('https://www.tradermath.org/knowledge-base', { waitUntil: 'networkidle0' });
        
        const kbLinks = await page.evaluate(() => {
            const links = Array.from(document.querySelectorAll('a[href^="/knowledge-base/"], a[href^="https://www.tradermath.org/knowledge-base/"]'));
            return links.map(l => ({ href: l.href, title: l.innerText.trim() }))
                        .filter(l => l.title && 
                                     !l.href.endsWith('/knowledge-base') && 
                                     !l.href.endsWith('/knowledge-base/') &&
                                     l.title !== 'Knowledge Base' &&
                                     l.title !== 'Articles' &&
                                     l.title !== 'Home');
        });
        
        const uniqueKbLinks = [...new Map(kbLinks.map(item => [item.href, item])).values()];
        console.log(`Found ${uniqueKbLinks.length} KB articles.`);

        for (const link of uniqueKbLinks) {
            console.log(`Scraping Article: ${link.title}`);
            try {
                await page.goto(link.href, { waitUntil: 'networkidle0' });
                const content = await page.evaluate(() => {
                    const banner = document.querySelector('#cmplz-cookiebanner-container');
                    if (banner) banner.remove();
                    
                    // Priority list of selectors for content
                    const selectors = [
                        'article',
                        '.blog-post',
                        '.post-content',
                        '.entry-content',
                        'main',
                        'div[class*="content"]',
                        'div[class*="body"]'
                    ];

                    for (const sel of selectors) {
                        const el = document.querySelector(sel);
                        if (el && el.innerText.length > 100) {
                            return el.innerText.trim();
                        }
                    }
                    return document.body.innerText.trim(); // Fallback
                });
                data.knowledgeBase.push({
                    title: link.title,
                    url: link.href,
                    content: content
                });
            } catch (e) {
                console.log(`Failed to scrape KB article ${link.url}: ${e.message}`);
            }
        }

        // 3. Scrape Games Info
        console.log('Scraping Games Info...');
        const gameUrls = [
            'https://www.tradermath.org/market-games/market-making-dice-game/settings',
            'https://www.tradermath.org/market-games/market-taking-game/lobby',
            'https://www.tradermath.org/market-games/trading-game/lobby'
        ];

        for (const url of gameUrls) {
            console.log(`Visiting Game: ${url}`);
            await page.goto(url, { waitUntil: 'networkidle2' });
            const gameInfo = await page.evaluate(() => {
                // Grab visible text describing the game
                const title = document.querySelector('h1')?.innerText.trim() || 'Unknown Game';
                const description = document.querySelector('.description, .intro, .rules, p')?.innerText.trim() || '';
                return { title, description };
            });
            data.games.push({ ...gameInfo, url });
        }

        // 4. Scrape Assessments Info
        console.log('Scraping Assessments Info...');
        const assessmentUrls = [
            'https://www.tradermath.org/online-assessments/da-vinci-derivatives/numerical-quiz/dashboard',
            'https://www.tradermath.org/online-assessments/susquehanna-international-group/sig-quantitative-evaluation/dashboard'
        ];

        for (const url of assessmentUrls) {
            console.log(`Visiting Assessment: ${url}`);
            await page.goto(url, { waitUntil: 'networkidle2' });
            const info = await page.evaluate(() => {
                const title = document.querySelector('h1')?.innerText.trim() || 'Unknown Assessment';
                const instructions = document.body.innerText.split('\n').slice(0, 20).join('\n'); // Grab first 20 lines as intro
                return { title, instructions };
            });
            data.assessments.push({ ...info, url });
        }

        fs.writeFileSync('sources/tm_extras.json', JSON.stringify(data, null, 2));
        console.log('Done scraping TM extras.');

    } catch (e) {
        console.error('Error:', e);
    } finally {
        await browser.close();
    }
})();

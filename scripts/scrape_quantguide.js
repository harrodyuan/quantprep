const puppeteer = require('puppeteer');
const fs = require('fs');

// Free question URLs from QuantGuide
const questionUrls = [
    'https://www.quantguide.io/questions/place-or-take',
    'https://www.quantguide.io/questions/collecting-toys-ii',
    'https://www.quantguide.io/questions/chess-tournament-i',
    'https://www.quantguide.io/questions/poker-hands-i',
    'https://www.quantguide.io/questions/free-sundae',
    'https://www.quantguide.io/questions/river-length',
    'https://www.quantguide.io/questions/heaven-37',
    'https://www.quantguide.io/questions/basketball-practice-ii',
    'https://www.quantguide.io/questions/consecutive-tails',
    'https://www.quantguide.io/questions/specific-card-pull-ii',
    'https://www.quantguide.io/questions/cheese-lover-ii',
    'https://www.quantguide.io/questions/consecutive-children',
    'https://www.quantguide.io/questions/fleeing-flea',
    'https://www.quantguide.io/questions/coin-on-chess-board',
    'https://www.quantguide.io/questions/shattering-orbs',
    'https://www.quantguide.io/questions/consecutive-pairs',
    'https://www.quantguide.io/questions/thick-coin',
    'https://www.quantguide.io/questions/intersecting-chords',
    'https://www.quantguide.io/questions/particle-reach-i',
    'https://www.quantguide.io/questions/silly-sde',
    'https://www.quantguide.io/questions/petersburg-paradox',
    'https://www.quantguide.io/questions/coefficient-swap',
    'https://www.quantguide.io/questions/colorful-socks-i',
    'https://www.quantguide.io/questions/slippery-ladder-ii',
    'https://www.quantguide.io/questions/limiting-values-i',
    'https://www.quantguide.io/questions/absolute-difference',
    'https://www.quantguide.io/questions/horse-arbitrage',
    'https://www.quantguide.io/questions/ants-on-a-triangle'
];

(async () => {
    const browser = await puppeteer.launch({
        headless: 'new',
        args: ['--no-sandbox', '--disable-setuid-sandbox']
    });
    const page = await browser.newPage();
    await page.setDefaultNavigationTimeout(60000);
    await page.setViewport({ width: 1280, height: 800 });

    const questions = [];

    for (const url of questionUrls) {
        console.log(`Scraping: ${url}`);
        
        try {
            await page.goto(url, { waitUntil: 'networkidle2' });
            await new Promise(r => setTimeout(r, 3000));
            
            const content = await page.evaluate(() => {
                // Get title from various selectors
                let title = '';
                const h1 = document.querySelector('h1');
                const h2 = document.querySelector('h2');
                const titleEl = document.querySelector('[class*="title"], [class*="Title"]');
                title = h1?.innerText?.trim() || h2?.innerText?.trim() || titleEl?.innerText?.trim() || '';
                
                // Get difficulty and topic badges
                const badges = Array.from(document.querySelectorAll('.badge, [class*="tag"], [class*="chip"]'))
                    .map(b => b.innerText.trim());
                
                // Get question text - usually in a prominent paragraph or div
                const bodyText = document.body.innerText;
                const lines = bodyText.split('\n').map(l => l.trim()).filter(l => l.length > 0);
                
                // Find the question (usually after title, contains ?)
                let question = '';
                let foundTitle = false;
                for (const line of lines) {
                    if (line === title) {
                        foundTitle = true;
                        continue;
                    }
                    if (foundTitle && line.length > 20 && !line.includes('Premium') && 
                        !line.includes('Log In') && !line.includes('Sign Up')) {
                        question = line;
                        break;
                    }
                }
                
                // Try to get hints
                const hints = [];
                const hintElements = document.querySelectorAll('[class*="hint"]');
                hintElements.forEach(h => {
                    if (h.innerText.trim().length > 10) hints.push(h.innerText.trim());
                });
                
                return {
                    title,
                    question,
                    hints,
                    badges,
                    bodyPreview: bodyText.substring(0, 800)
                };
            });
            
            console.log(`  Title: ${content.title}`);
            console.log(`  Question: ${content.question ? content.question.substring(0, 60) + '...' : '(extracting from page)'}`);
            
            if (content.title) {
                questions.push({
                    title: content.title,
                    question: content.question || content.bodyPreview.substring(0, 300),
                    category: content.badges.find(b => ['Probability', 'Brainteasers', 'Statistics', 'Finance', 'Pure Math'].includes(b)) || 'QuantGuide',
                    difficulty: content.badges.find(b => ['Easy', 'Medium', 'Hard'].includes(b)) || 'Medium',
                    hints: content.hints,
                    source: 'QuantGuide',
                    url: url
                });
            }
            
        } catch (e) {
            console.log(`  Error: ${e.message}`);
        }
    }

    console.log(`\n=== Scraped ${questions.length} QuantGuide questions ===`);
    fs.writeFileSync('sources/quantguide_questions.json', JSON.stringify(questions, null, 2));
    console.log('Saved to sources/quantguide_questions.json');

    await browser.close();
})();

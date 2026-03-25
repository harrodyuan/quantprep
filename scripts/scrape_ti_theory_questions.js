const puppeteer = require('puppeteer');
const fs = require('fs');

// Theory sections that might have quiz questions
const theoryUrls = [
    { name: 'Derivatives Questions', url: 'https://www.tradinginterview.com/lessons/derivatives-questions/' },
    { name: 'Probability Questions', url: 'https://www.tradinginterview.com/lessons/probability-and-statistics-questions/' },
    { name: 'Linear Algebra Questions', url: 'https://www.tradinginterview.com/lessons/linear-algebra-questions/' },
    { name: 'Asset Pricing Questions', url: 'https://www.tradinginterview.com/lessons/asset-pricing-questions/' },
    { name: 'Energy Trading Questions', url: 'https://www.tradinginterview.com/lessons/energy-trading-questions/' },
    { name: 'Digital Assets Questions', url: 'https://www.tradinginterview.com/lessons/digital-assets-questions/' },
    { name: 'Math Interview Questions', url: 'https://www.tradinginterview.com/lessons/math-interview-questions/' }
];

(async () => {
    const browser = await puppeteer.launch({
        headless: 'new',
        args: ['--no-sandbox', '--disable-setuid-sandbox']
    });
    const page = await browser.newPage();
    await page.setViewport({ width: 1280, height: 800 });

    // Load cookies if available
    if (fs.existsSync('ti_cookies.json')) {
        const cookies = JSON.parse(fs.readFileSync('ti_cookies.json'));
        await page.setCookie(...cookies);
        console.log('Loaded TI cookies');
    }

    const allQuestions = [];

    for (const section of theoryUrls) {
        console.log(`\nScraping: ${section.name}`);
        console.log(`URL: ${section.url}`);
        
        try {
            await page.goto(section.url, { waitUntil: 'networkidle2', timeout: 30000 });
            
            // Extract questions from the page
            const questions = await page.evaluate((sectionName) => {
                const results = [];
                
                // Look for accordion items or question blocks
                const accordions = document.querySelectorAll('.ld-accordion, .wp-block-heading, .elementor-accordion-item, h3, h4');
                
                accordions.forEach(el => {
                    const text = el.innerText.trim();
                    // Filter for actual questions (often start with numbers or contain ?)
                    if (text && (text.match(/^\d+\./) || text.includes('?') || text.length > 20)) {
                        // Try to get the answer from the next sibling
                        let answer = '';
                        let sibling = el.nextElementSibling;
                        while (sibling && !sibling.matches('h3, h4, .ld-accordion, .wp-block-heading')) {
                            answer += sibling.innerText.trim() + '\n';
                            sibling = sibling.nextElementSibling;
                        }
                        
                        if (text.length > 10) {
                            results.push({
                                title: text.substring(0, 100),
                                question: text,
                                answer: answer.trim(),
                                category: sectionName
                            });
                        }
                    }
                });
                
                // Also look for list items that might be questions
                const listItems = document.querySelectorAll('ol > li, .ld-lesson-list li');
                listItems.forEach(li => {
                    const text = li.innerText.trim();
                    if (text && text.includes('?') && text.length > 20) {
                        results.push({
                            title: text.substring(0, 100),
                            question: text,
                            answer: '',
                            category: sectionName
                        });
                    }
                });
                
                return results;
            }, section.name);
            
            console.log(`  Found ${questions.length} potential questions`);
            allQuestions.push(...questions);
            
        } catch (e) {
            console.log(`  Error: ${e.message}`);
        }
        
        await new Promise(r => setTimeout(r, 1000));
    }

    // Also check the main brainteaser page for any we might have missed
    console.log('\nChecking brainteasers page...');
    try {
        await page.goto('https://www.tradinginterview.com/lessons/brain-teaser-questions/', { waitUntil: 'networkidle2', timeout: 30000 });
        
        const brainteaserCount = await page.evaluate(() => {
            const links = document.querySelectorAll('a[href*="quant-guide"]');
            return links.length;
        });
        console.log(`  Found ${brainteaserCount} brainteaser links on page`);
        
    } catch (e) {
        console.log(`  Error: ${e.message}`);
    }

    console.log(`\n=== TOTAL: ${allQuestions.length} questions found ===`);
    
    // Save results
    fs.writeFileSync('sources/ti_theory_questions.json', JSON.stringify(allQuestions, null, 2));
    console.log('Saved to sources/ti_theory_questions.json');

    await browser.close();
})();

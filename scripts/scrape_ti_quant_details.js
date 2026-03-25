const puppeteer = require('puppeteer');
const fs = require('fs');

(async () => {
    // Load the links
    const links = JSON.parse(fs.readFileSync('ti_quant_guide_links.json', 'utf8'));
    // Filter out general links
    const questionLinks = links.filter(l => 
        l.href.includes('/interview-questions/') && 
        !l.href.endsWith('/interview-questions/') &&
        l.text !== 'Questions' && 
        l.text !== 'Interview Questions'
    );

    console.log(`Found ${questionLinks.length} specific questions to scrape.`);

    const browser = await puppeteer.launch({
        headless: "new",
        args: ['--no-sandbox', '--disable-setuid-sandbox']
    });
    const page = await browser.newPage();

    // Login
    try {
        console.log('Logging in to TI...');
        await page.goto('https://www.tradinginterview.com/my-account/', { waitUntil: 'networkidle2' });
        await page.type('#username', 'jthuang@andrew.cmu.edu');
        await page.type('#password', 'Turtyisfat437???');
        await Promise.all([
            page.click('button[name="login"]'),
            page.waitForNavigation({ waitUntil: 'networkidle2' })
        ]);

        const scrapedQuestions = [];
        const BATCH_SIZE = 10; // Save periodically

        for (let i = 0; i < questionLinks.length; i++) {
            const link = questionLinks[i];
            console.log(`[${i+1}/${questionLinks.length}] Scraping: ${link.text}`);
            
            try {
                await page.goto(link.href, { waitUntil: 'domcontentloaded' });
                
                // Wait for the specific question container
                await page.waitForSelector('#br-question', { timeout: 10000 });

                const questionData = await page.evaluate(() => {
                    // Title usually in h1 or h2
                    const title = document.querySelector('h1')?.innerText.trim() || 
                                  document.querySelector('.site-content-page-title')?.innerText.trim();
                    
                    // Question text
                    const contentElement = document.querySelector('#br-question');
                    const content = contentElement ? contentElement.innerHTML.trim() : '';
                    
                    // Hint
                    const hintElement = document.querySelector('#btq-hint-content');
                    const hint = hintElement ? hintElement.innerText.trim() : '';

                    // Solution
                    // The solution tab content might be hidden, but existing in DOM
                    const solutionElement = document.querySelector('#tab-solution .btq-tab-content-inner');
                    const solution = solutionElement ? solutionElement.innerHTML.trim() : '';

                    // Categories/Tags
                    const tags = Array.from(document.querySelectorAll('.question-category-tag')).map(t => t.innerText.trim());

                    return {
                        title,
                        content,
                        solution,
                        hint,
                        tags
                    };
                });

                scrapedQuestions.push({
                    url: link.href,
                    originalTitle: link.text,
                    ...questionData
                });

                // Random delay
                await new Promise(r => setTimeout(r, 500 + Math.random() * 500));

            } catch (e) {
                console.log(`Failed to scrape ${link.href}: ${e.message}`);
                // Try to dump if failed for first few to debug
                if (i < 3) {
                     // fs.writeFileSync(`debug_fail_${i}.html`, await page.content());
                }
                scrapedQuestions.push({
                    url: link.href,
                    originalTitle: link.text,
                    error: e.message
                });
            }

            if ((i + 1) % BATCH_SIZE === 0) {
                fs.writeFileSync('ti_quant_questions_details.json', JSON.stringify(scrapedQuestions, null, 2));
                console.log(`Saved progress (${i + 1} questions)`);
            }
        }

        fs.writeFileSync('ti_quant_questions_details.json', JSON.stringify(scrapedQuestions, null, 2));
        console.log('Done scraping all questions.');

    } catch (error) {
        console.error('Error:', error);
    } finally {
        await browser.close();
    }
})();

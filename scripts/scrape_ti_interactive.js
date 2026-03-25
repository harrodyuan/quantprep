const puppeteer = require('puppeteer');
const fs = require('fs');

(async () => {
    const browser = await puppeteer.launch({
        headless: "new",
        args: ['--no-sandbox', '--disable-setuid-sandbox']
    });
    const page = await browser.newPage();

    // Set viewport to be large enough
    await page.setViewport({ width: 1280, height: 800 });

    try {
        console.log('Logging in to TI...');
        await page.goto('https://www.tradinginterview.com/my-account/', { waitUntil: 'networkidle2' });
        await page.type('#username', 'jthuang@andrew.cmu.edu');
        await page.type('#password', 'Turtyisfat437???');
        await Promise.all([
            page.click('button[name="login"]'),
            page.waitForNavigation({ waitUntil: 'networkidle2' })
        ]);

        console.log('Navigating to Questions page...');
        await page.goto('https://www.tradinginterview.com/interview-questions/', { waitUntil: 'networkidle2' });

        // Wait for filters to be available
        await page.waitForSelector('#btq-filter-game-type-button');

        // Categories to scrape (ids from the HTML dump)
        // 1: Brain Teasers, 3: Probability, 30: Math, 19: Asset Pricing, 2: Derivatives, 4: Linear Algebra
        const categoryIds = ['1', '3', '30', '19', '2', '4']; 
        let allQuestions = [];

        for (const catId of categoryIds) {
            console.log(`\nSelecting Category ID: ${catId}`);
            
            // Open the category dropdown
            await page.click('#btq-filter-game-type-button');
            await page.waitForSelector('#btq-filter-game-type-dropdown', { visible: true });
            
            // Click the specific category item
            // The items have data-value attribute matching the ID
            const selector = `.btq-dropdown-item[data-value="${catId}"]`;
            
            // Check if element exists before clicking
            const exists = await page.$(selector);
            if (!exists) {
                console.log(`Category ${catId} not found in dropdown.`);
                continue;
            }

            await page.click(selector);
            
            // Close dropdown (optional, but good practice if it covers things) or just wait for update
            // Usually clicking an item triggers an AJAX reload. We need to wait for the questions to update.
            // We can wait for a loading spinner to disappear or just wait a bit.
            // Let's assume there's a delay.
            await new Promise(r => setTimeout(r, 2000));

            // Now scrape the questions visible
            // We need to identify the container for questions. 
            // Based on typical implementations, they might be in a list or grid.
            // Let's look for common classes or just links that look like question pages.
            
            // Wait for some content to load
            try {
                // Try to find question links or containers. 
                // From the HTML dump, I didn't see the question list itself, just the filters. 
                // It might be dynamically loaded into a div.
                // Let's grab all links that look like questions.
                // Often they are in a specific container.
                
                await page.waitForSelector('.btq-question-card, .question-item, article, .entry-title a', { timeout: 5000 });
            } catch (e) {
                console.log('Timeout waiting for questions to load. Dumping page content to debug...');
                fs.writeFileSync(`ti_cat_${catId}_debug.html`, await page.content());
                // We'll try to scrape whatever links are there
            }

            const questions = await page.evaluate((catId) => {
                // Try multiple potential selectors for question items
                const items = Array.from(document.querySelectorAll('.btq-question-card, .ti-question-item, .entry-title a'));
                return items.map(item => {
                    const link = item.tagName === 'A' ? item : item.querySelector('a');
                    return {
                        category_id: catId,
                        title: item.innerText.trim(),
                        url: link ? link.href : null,
                        html: item.outerHTML
                    };
                }).filter(q => q.url && !q.url.includes('#'));
            }, catId);

            console.log(`Found ${questions.length} questions for category ${catId}`);
            allQuestions = allQuestions.concat(questions);
        }

        console.log(`Total questions found: ${allQuestions.length}`);
        fs.writeFileSync('ti_quant_questions_raw.json', JSON.stringify(allQuestions, null, 2));

    } catch (error) {
        console.error('Error:', error);
    } finally {
        await browser.close();
    }
})();

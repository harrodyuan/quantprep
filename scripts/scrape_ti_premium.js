const puppeteer = require('puppeteer');
const fs = require('fs');

const theoryPages = [
    { name: 'Derivatives Questions', url: 'https://www.tradinginterview.com/lessons/derivatives-questions/' },
    { name: 'Probability Questions', url: 'https://www.tradinginterview.com/lessons/probability-questions/' },
    { name: 'Trading Questions', url: 'https://www.tradinginterview.com/lessons/trading-questions/' },
    { name: 'Options Questions', url: 'https://www.tradinginterview.com/lessons/options-questions/' },
    { name: 'Brain Teasers', url: 'https://www.tradinginterview.com/lessons/brain-teasers/' },
    { name: 'Mental Math Questions', url: 'https://www.tradinginterview.com/lessons/mental-math-questions/' }
];

(async () => {
    const browser = await puppeteer.launch({
        headless: 'new',
        args: ['--no-sandbox', '--disable-setuid-sandbox']
    });
    const page = await browser.newPage();
    await page.setDefaultNavigationTimeout(60000);

    // Login to TradingInterview
    console.log('Logging in to TradingInterview...');
    try {
        await page.goto('https://www.tradinginterview.com/my-account/', { waitUntil: 'networkidle2' });
        await page.type('#username', 'jthuang@andrew.cmu.edu');
        await page.type('#password', 'Turtyisfat437???');
        await Promise.all([
            page.click('button[name="login"]'),
            page.waitForNavigation({ waitUntil: 'networkidle2', timeout: 60000 })
        ]);
        console.log('Logged in!\n');
    } catch (e) {
        console.log('Login error:', e.message);
        await browser.close();
        return;
    }

    const allQuestions = [];

    for (const theory of theoryPages) {
        console.log(`\n=== Scraping: ${theory.name} ===`);
        
        try {
            await page.goto(theory.url, { waitUntil: 'networkidle2' });
            await new Promise(r => setTimeout(r, 2000));
            
            const questions = await page.evaluate((categoryName) => {
                const results = [];
                
                // Look for question containers
                const containers = document.querySelectorAll('.btq-question-card, .question-item, .entry-content .question, article');
                
                containers.forEach((container, idx) => {
                    const titleEl = container.querySelector('h2, h3, h4, .question-title');
                    const questionEl = container.querySelector('.question-text, .question-content, p');
                    const answerEl = container.querySelector('.answer, .solution, .answer-content');
                    
                    if (titleEl || questionEl) {
                        results.push({
                            title: titleEl ? titleEl.innerText.trim() : `Question ${idx + 1}`,
                            question: questionEl ? questionEl.innerText.trim() : '',
                            answer: answerEl ? answerEl.innerText.trim() : '',
                            category: categoryName
                        });
                    }
                });
                
                // Also try finding questions in the main content
                if (results.length === 0) {
                    const content = document.querySelector('.entry-content, main, article');
                    if (content) {
                        const headings = content.querySelectorAll('h2, h3, h4');
                        headings.forEach(h => {
                            const title = h.innerText.trim();
                            if (title && !title.includes('Related') && !title.includes('Share')) {
                                let nextEl = h.nextElementSibling;
                                let question = '';
                                let answer = '';
                                
                                while (nextEl && !['H2', 'H3', 'H4'].includes(nextEl.tagName)) {
                                    const text = nextEl.innerText.trim();
                                    if (text.includes('Answer:') || text.includes('Solution:')) {
                                        answer = text;
                                    } else if (text.length > 20) {
                                        question += text + ' ';
                                    }
                                    nextEl = nextEl.nextElementSibling;
                                }
                                
                                if (question) {
                                    results.push({ title, question: question.trim(), answer, category: categoryName });
                                }
                            }
                        });
                    }
                }
                
                return results;
            }, theory.name);
            
            console.log(`Found ${questions.length} questions`);
            questions.forEach(q => console.log(`  - ${q.title.substring(0, 50)}...`));
            allQuestions.push(...questions);
            
        } catch (e) {
            console.log(`Error: ${e.message}`);
        }
        
        await new Promise(r => setTimeout(r, 1000));
    }

    console.log(`\n=== Total: ${allQuestions.length} questions scraped ===`);
    fs.writeFileSync('sources/ti_premium_questions.json', JSON.stringify(allQuestions, null, 2));
    console.log('Saved to sources/ti_premium_questions.json');

    await browser.close();
})();

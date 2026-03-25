const puppeteer = require('puppeteer');
const fs = require('fs');

const tmExtras = JSON.parse(fs.readFileSync('sources/tm_extras.json', 'utf8'));
const fermiUrls = tmExtras.fermi;

(async () => {
    const browser = await puppeteer.launch({
        headless: 'new',
        args: ['--no-sandbox', '--disable-setuid-sandbox']
    });
    const page = await browser.newPage();
    await page.setViewport({ width: 1280, height: 800 });

    // Login first
    console.log('Logging in to TraderMath...');
    try {
        await page.goto('https://www.tradermath.org/login', { waitUntil: 'networkidle2' });
        await page.type('#email', 'jthuang@andrew.cmu.edu');
        await page.type('#password', 'Turtyisfat437???');
        await Promise.all([
            page.click('button[type="submit"]'),
            page.waitForNavigation({ waitUntil: 'networkidle2' })
        ]);
        console.log('Logged in successfully!\n');
    } catch (e) {
        console.log('Login failed:', e.message);
        await browser.close();
        return;
    }

    const fermiQuestions = [];

    for (const fermi of fermiUrls) {
        console.log(`Scraping: ${fermi.title}`);
        
        try {
            await page.goto(fermi.url, { waitUntil: 'networkidle0', timeout: 30000 });
            await new Promise(r => setTimeout(r, 2000));
            
            const content = await page.evaluate(() => {
                const h1 = document.querySelector('h1');
                const title = h1 ? h1.innerText.trim() : '';
                
                // Get all text content from the page
                const bodyText = document.body.innerText;
                
                // Look for question pattern
                let question = '';
                let answer = '';
                
                // Try to find the main question - usually starts with "How many" or "Estimate"
                const paras = Array.from(document.querySelectorAll('p, .prose p, article p, main p, div p'));
                
                for (const p of paras) {
                    const text = p.innerText.trim();
                    if (text.length > 30 && !question) {
                        if (text.includes('?') || 
                            text.toLowerCase().includes('how many') ||
                            text.toLowerCase().includes('estimate') ||
                            text.toLowerCase().includes('what is')) {
                            question = text;
                        }
                    } else if (question && text.length > 50 && !text.includes('Looking to post')) {
                        answer += text + '\n\n';
                    }
                }
                
                // Also try getting from structured data
                const allText = bodyText.split('\n').filter(l => l.trim().length > 20);
                if (!question) {
                    for (const line of allText) {
                        if ((line.includes('?') || line.toLowerCase().includes('how many')) && 
                            !line.includes('Looking to post')) {
                            question = line.trim();
                            break;
                        }
                    }
                }
                
                return { title, question, answer: answer.trim(), fullText: bodyText.substring(0, 2000) };
            });
            
            console.log(`  Title: ${content.title}`);
            console.log(`  Question: ${content.question ? content.question.substring(0, 80) + '...' : '(checking full text)'}`);
            
            fermiQuestions.push({
                title: content.title || `Fermi: ${fermi.title}`,
                question: content.question || `Estimate: ${fermi.title}`,
                answer: content.answer,
                fullText: content.fullText,
                category: 'Fermi Estimation',
                source: 'TraderMath',
                url: fermi.url
            });
            
        } catch (e) {
            console.log(`  Error: ${e.message}`);
        }
        
        await new Promise(r => setTimeout(r, 500));
    }

    console.log(`\n=== Scraped ${fermiQuestions.length} Fermi questions ===`);
    fs.writeFileSync('sources/fermi_questions_full.json', JSON.stringify(fermiQuestions, null, 2));
    console.log('Saved to sources/fermi_questions_full.json');

    await browser.close();
})();

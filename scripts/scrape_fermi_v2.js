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

    const fermiQuestions = [];

    for (const fermi of fermiUrls) {
        console.log(`\nScraping: ${fermi.title}`);
        
        try {
            await page.goto(fermi.url, { waitUntil: 'networkidle0', timeout: 30000 });
            
            // Wait for content to load
            await new Promise(r => setTimeout(r, 2000));
            
            const content = await page.evaluate(() => {
                // Get all text content
                const body = document.body.innerText;
                
                // Try to find the question - usually in a heading or prominent text
                const h1 = document.querySelector('h1');
                const title = h1 ? h1.innerText.trim() : '';
                
                // Get all paragraphs
                const paras = Array.from(document.querySelectorAll('p, .prose p, article p, main p'));
                let question = '';
                let answer = '';
                
                paras.forEach(p => {
                    const text = p.innerText.trim();
                    if (text.length > 20) {
                        // First substantial paragraph is usually the question
                        if (!question && (text.includes('?') || text.includes('How many') || text.includes('Estimate'))) {
                            question = text;
                        } else if (question && text.length > 50) {
                            answer += text + '\n\n';
                        }
                    }
                });
                
                // If no question found, look for specific patterns
                if (!question) {
                    const allText = document.body.innerText;
                    const lines = allText.split('\n').filter(l => l.trim().length > 20);
                    for (const line of lines) {
                        if (line.includes('?') || line.toLowerCase().includes('how many') || 
                            line.toLowerCase().includes('estimate') || line.toLowerCase().includes('what is')) {
                            question = line.trim();
                            break;
                        }
                    }
                }
                
                // Get meta description as fallback
                const meta = document.querySelector('meta[name="description"]');
                if (!question && meta) {
                    question = meta.content;
                }
                
                return { title, question, answer: answer.trim() };
            });
            
            console.log(`  Title: ${content.title}`);
            console.log(`  Question: ${content.question ? content.question.substring(0, 100) + '...' : '(empty)'}`);
            
            fermiQuestions.push({
                title: content.title || `Fermi: ${fermi.title}`,
                question: content.question || `Estimate: ${fermi.title}`,
                answer: content.answer,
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

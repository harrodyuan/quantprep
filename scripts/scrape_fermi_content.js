const puppeteer = require('puppeteer');
const fs = require('fs');

// Load existing Fermi URLs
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
        console.log(`Scraping: ${fermi.title} (${fermi.url})`);
        
        try {
            await page.goto(fermi.url, { waitUntil: 'networkidle2', timeout: 30000 });
            
            const content = await page.evaluate(() => {
                // Get the main question/title
                const h1 = document.querySelector('h1');
                const title = h1 ? h1.innerText.trim() : '';
                
                // Get the question description
                const articleBody = document.querySelector('article, .prose, main');
                let description = '';
                let answer = '';
                
                if (articleBody) {
                    const paragraphs = articleBody.querySelectorAll('p');
                    paragraphs.forEach((p, idx) => {
                        const text = p.innerText.trim();
                        if (idx === 0 || text.includes('?')) {
                            description += text + ' ';
                        } else if (text.length > 50) {
                            answer += text + '\n';
                        }
                    });
                }
                
                // Look for structured data
                const scripts = document.querySelectorAll('script[type="application/ld+json"]');
                scripts.forEach(script => {
                    try {
                        const json = JSON.parse(script.innerText);
                        if (json.description) description = json.description;
                        if (json.acceptedAnswer && json.acceptedAnswer.text) {
                            answer = json.acceptedAnswer.text;
                        }
                    } catch(e) {}
                });
                
                return { title, description: description.trim(), answer: answer.trim() };
            });
            
            if (content.title || content.description) {
                fermiQuestions.push({
                    title: content.title || fermi.title,
                    question: content.description,
                    answer: content.answer,
                    category: 'Fermi Estimation',
                    source: 'TraderMath',
                    url: fermi.url
                });
                console.log(`  ✓ Got: ${content.title.substring(0, 50)}...`);
            }
            
        } catch (e) {
            console.log(`  ✗ Error: ${e.message}`);
        }
        
        await new Promise(r => setTimeout(r, 500));
    }

    console.log(`\n=== Scraped ${fermiQuestions.length} Fermi questions ===`);
    
    // Save results
    fs.writeFileSync('sources/fermi_questions_full.json', JSON.stringify(fermiQuestions, null, 2));
    console.log('Saved to sources/fermi_questions_full.json');

    await browser.close();
})();

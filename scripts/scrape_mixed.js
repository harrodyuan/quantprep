const https = require('https');
const fs = require('fs');
const path = require('path');

const baseUrl = 'https://tradermath.org/questions/getQuestion';
const rawFile = path.join(__dirname, '../sources/mixed_raw.json');

// Configurations to scrape
const configs = [
    { section: 1, type: 'optiver', max: 1000 }, // Found 194/200 last time, likely more
    { section: 1, type: 'flowTraders', max: 200 }, // Try this one too if accessible
];

async function fetchQuestion(section, type, count) {
    return new Promise((resolve) => {
        const url = `${baseUrl}?section=${section}&questionType=${type}&questionCount=${count}`;
        
        https.get(url, (res) => {
            let data = '';
            res.on('data', chunk => data += chunk);
            res.on('end', () => {
                try {
                    if (res.statusCode === 200 && data && data !== '{}') {
                        const json = JSON.parse(data);
                        if (json && (json.id || json.label)) {
                            json._sourceType = type;
                            json._section = section;
                            resolve(json);
                        } else {
                            resolve(null);
                        }
                    } else {
                        resolve(null);
                    }
                } catch (e) {
                    resolve(null);
                }
            });
        }).on('error', () => resolve(null));
    });
}

async function run() {
    console.log('Scraping mixed types to find sequences...');
    
    let allQuestions = [];
    if (fs.existsSync(rawFile)) {
        allQuestions = JSON.parse(fs.readFileSync(rawFile, 'utf8'));
    }

    for (const config of configs) {
        console.log(`\nScraping [Section ${config.section}, Type: ${config.type}] (1-${config.max})...`);
        let found = 0;
        
        for (let i = 1; i <= config.max; i++) {
            const q = await fetchQuestion(config.section, config.type, i);
            if (q) {
                // Check if we already have it
                const exists = allQuestions.some(existing => existing.id === q.id && existing.label === q.label);
                if (!exists) {
                    allQuestions.push(q);
                    found++;
                    if (found % 10 === 0) process.stdout.write('+');
                }
            } else {
                if (i % 20 === 0) process.stdout.write('.');
            }
            
            // Rate limit
            await new Promise(r => setTimeout(r, 100));
        }
        console.log(` Found ${found} new questions.`);
    }
    
    fs.writeFileSync(rawFile, JSON.stringify(allQuestions, null, 2));
    console.log(`\nTotal questions in mixed_raw.json: ${allQuestions.length}`);
}

run();

const https = require('https');
const fs = require('fs');
const path = require('path');

const rawFile = path.join(__dirname, '../sources/new_sequences_raw.json');
const providers = [
    'akuna-capital',
    'flow-traders',
    'optiver',
    'maven-securities',
    'imc',
    'susquehanna'
];
const maxId = 1000;

function fetchQuestion(provider, id) {
    return new Promise((resolve) => {
        const url = `https://tradermath.org/api/sequences/${provider}/${id}`;
        
        https.get(url, (res) => {
            let data = '';
            res.on('data', chunk => data += chunk);
            res.on('end', () => {
                if (res.statusCode === 200) {
                    try {
                        const json = JSON.parse(data);
                        if (json && (json.label || json.question)) {
                            // Tag with provider for reference
                            json._provider = provider;
                            resolve(json);
                        } else {
                            resolve(null);
                        }
                    } catch (e) {
                        resolve(null);
                    }
                } else {
                    resolve(null);
                }
            });
        }).on('error', () => resolve(null));
    });
}

async function scrapeAndSave() {
    console.log(`Scraping TraderMath sequences across providers to raw file...`);
    
    let allQuestions = [];
    // Load existing if available to avoid full re-scrape if not needed, 
    // but here we want to ensure we get everything, so let's start fresh or append.
    // Let's just gather new ones.
    
    for (const provider of providers) {
        console.log(`\nChecking provider: ${provider} (IDs 1-${maxId})...`);
        let count = 0;
        
        for (let i = 1; i <= maxId; i++) {
            const q = await fetchQuestion(provider, i);
            if (q) {
                allQuestions.push(q);
                count++;
                // console.log(`[${provider}] Found ID ${i}`);
            }
            if (i % 20 === 0) process.stdout.write('.');
        }
        console.log(` Found ${count} questions.`);
    }
    
    console.log('\n');
    
    if (allQuestions.length > 0) {
        fs.writeFileSync(rawFile, JSON.stringify(allQuestions, null, 2));
        console.log(`Saved ${allQuestions.length} raw sequence questions to ${rawFile}`);
    } else {
        console.log('No questions found.');
    }
}

scrapeAndSave();

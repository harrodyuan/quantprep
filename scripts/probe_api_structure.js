const https = require('https');

const endpoints = [
    // Existing known good pattern
    { url: 'https://tradermath.org/api/sequences/akuna-capital/1', method: 'GET' },
    
    // Guessing other patterns
    { url: 'https://tradermath.org/api/mental-math/akuna-capital/1', method: 'GET' },
    { url: 'https://tradermath.org/api/mental/akuna-capital/1', method: 'GET' },
    { url: 'https://tradermath.org/api/questions/1', method: 'GET' },
    { url: 'https://tradermath.org/api/estimation/1', method: 'GET' },
    { url: 'https://tradermath.org/api/fermi/1', method: 'GET' },
    
    // The getQuestion endpoint - trying different methods/params
    { url: 'https://tradermath.org/questions/getQuestion?section=1&questionType=sequences&questionCount=1', method: 'GET' },
    { url: 'https://tradermath.org/questions/getQuestion', method: 'POST', body: JSON.stringify({ section: 1, questionType: 'sequences', questionCount: 1 }) },
];

function check(config) {
    return new Promise(resolve => {
        const urlObj = new URL(config.url);
        const options = {
            hostname: urlObj.hostname,
            path: urlObj.pathname + urlObj.search,
            method: config.method,
            headers: {
                'User-Agent': 'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/91.0.4472.114 Safari/537.36',
                'Accept': 'application/json, text/plain, */*',
                'Content-Type': 'application/json'
            }
        };

        const req = https.request(options, res => {
            let body = '';
            res.on('data', c => body += c);
            res.on('end', () => {
                const preview = body.length > 100 ? body.substring(0, 100) + '...' : body;
                console.log(`[${config.method}] ${config.url}\nStatus: ${res.statusCode}\nBody: ${preview}\n`);
                resolve();
            });
        });

        req.on('error', e => {
            console.log(`Error checking ${config.url}: ${e.message}`);
            resolve();
        });

        if (config.body) {
            req.write(config.body);
        }
        req.end();
    });
}

async function run() {
    console.log('Probing endpoints...');
    for (const config of endpoints) {
        await check(config);
        await new Promise(r => setTimeout(r, 500));
    }
}

run();

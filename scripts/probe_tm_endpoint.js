const https = require('https');

const baseUrl = 'https://tradermath.org/questions/getQuestion';

// Try different sections and types that might hold sequences
const configs = [
    { section: 4, type: 'sequences' },
    { section: 4, type: 'numberSequences' },
    { section: 4, type: 'flowTraders' },
    { section: 1, type: 'estimation' },
    { section: 2, type: 'estimation' },
    { section: 2, type: 'fermi' },
    { section: 2, type: 'guesstimation' },
    { section: 2, type: 'marketMaking' },
    // Try generic types
    { section: 4, type: 'mental' }, 
    { section: 4, type: 'standard' }
];

function check(section, type) {
    return new Promise(resolve => {
        const url = `${baseUrl}?section=${section}&questionType=${type}&questionCount=1`;
        console.log(`Checking: ${url}`);
        
        https.get(url, res => {
            let body = '';
            res.on('data', c => body += c);
            res.on('end', () => {
                const preview = body.length > 100 ? body.substring(0, 100) + '...' : body;
                console.log(`[${section}/${type}] Status: ${res.statusCode}, Body: ${preview}`);
                resolve();
            });
        }).on('error', e => {
            console.log(`[${section}/${type}] Error: ${e.message}`);
            resolve();
        });
    });
}

async function run() {
    for (const c of configs) {
        await check(c.section, c.type);
        await new Promise(r => setTimeout(r, 500));
    }
}

run();

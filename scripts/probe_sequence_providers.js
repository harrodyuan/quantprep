const https = require('https');
const fs = require('fs');

const providers = [
    'optiver', 
    'imc', 
    'flow-traders', 
    'sig', 
    'susquehanna', 
    'citadel', 
    'drw', 
    'jane-street', 
    'hrt', 
    'hudson-river-trading', 
    'worldquant', 
    'tower-research',
    'akuna-capital', // Control
    'general',
    'sequences'
];

const foundQuestions = [];

function fetchQuestion(provider, id) {
    return new Promise((resolve) => {
        const url = `https://tradermath.org/api/sequences/${provider}/${id}`;
        
        https.get(url, (res) => {
            let data = '';
            
            res.on('data', (chunk) => {
                data += chunk;
            });
            
            res.on('end', () => {
                if (res.statusCode === 200) {
                    try {
                        const json = JSON.parse(data);
                        if (json && (json.label || json.question)) {
                            console.log(`[SUCCESS] Found question for ${provider} ID ${id}`);
                            resolve({ provider, id, data: json });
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
            
        }).on('error', (err) => {
            resolve(null);
        });
    });
}

async function probe() {
    console.log('Probing sequence providers...');
    
    for (const provider of providers) {
        console.log(`Testing provider: ${provider}`);
        // Test first 5 IDs for each provider to see if it exists
        for (let i = 1; i <= 5; i++) {
            const result = await fetchQuestion(provider, i);
            if (result) {
                foundQuestions.push(result);
            }
            // Small delay to be polite
            await new Promise(r => setTimeout(r, 100));
        }
    }
    
    console.log(`\nTotal questions found: ${foundQuestions.length}`);
    fs.writeFileSync('sources/sequence_probe_results.json', JSON.stringify(foundQuestions, null, 2));
}

probe();

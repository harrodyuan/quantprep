const https = require('https');
const fs = require('fs');
const path = require('path');

const processedFile = path.join(__dirname, '../sources/processed_extra_questions.json');
const providers = ['optiver', 'flow-traders', 'sig'];
const startId = 6; // We already checked 1-5
const endId = 60;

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

function cleanLatex(text) {
    if (text === null || text === undefined) return '';
    const str = String(text);
    return str.replace(/\\\[/g, '').replace(/\\\]/g, '').replace(/\\\(/g, '').replace(/\\\)/g, '').trim();
}

async function deepProbe() {
    console.log(`Deep probing sequences (IDs ${startId}-${endId})...`);
    
    let existingData = { mental: [], sequences: [] };
    if (fs.existsSync(processedFile)) {
        existingData = JSON.parse(fs.readFileSync(processedFile, 'utf8'));
    }

    const newQuestions = [];
    let addedCount = 0;

    for (const provider of providers) {
        console.log(`Scanning ${provider}...`);
        for (let i = startId; i <= endId; i++) {
            const result = await fetchQuestion(provider, i);
            if (result) {
                const q = result.data;
                const label = cleanLatex(q.label);
                const answer = cleanLatex(q.answer);
                
                let formattedQ = label;
                if (!formattedQ.startsWith('Find the next')) {
                    formattedQ = `Find the next: ${formattedQ}`;
                }
                
                const fullString = `${formattedQ} (${answer})`;
                
                // Simple duplicate check against current memory
                const isDuplicate = existingData.sequences.some(ex => ex.includes(label)) || 
                                    newQuestions.some(nq => nq.includes(label));
                
                if (!isDuplicate) {
                    newQuestions.push(fullString);
                    addedCount++;
                    console.log(`[NEW] ${provider} ID ${i}: ${fullString}`);
                }
            }
            // Rate limit
            if (i % 10 === 0) await new Promise(r => setTimeout(r, 100));
        }
    }
    
    console.log('\n');
    
    if (addedCount > 0) {
        existingData.sequences.push(...newQuestions);
        fs.writeFileSync(processedFile, JSON.stringify(existingData, null, 2));
        console.log(`Successfully merged ${addedCount} new questions.`);
        console.log(`Total sequences: ${existingData.sequences.length}`);
    } else {
        console.log('No new unique questions found.');
    }
}

deepProbe();

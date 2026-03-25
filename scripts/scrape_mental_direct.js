const https = require('https');
const fs = require('fs');

const baseUrl = 'https://tradermath.org/questions/getQuestion';
const section = 1;
const count = 1000;

async function fetchMentalMath() {
    console.log('Fetching Mental Math questions...');
    const questions = [];

    for (let i = 1; i <= count; i++) {
        const url = `${baseUrl}?section=${section}&questionType=flowTraders&questionCount=${i}`;
        
        try {
            const data = await new Promise((resolve, reject) => {
                https.get(url, (res) => {
                    let body = '';
                    res.on('data', chunk => body += chunk);
                    res.on('end', () => {
                        try {
                            resolve(JSON.parse(body));
                        } catch (e) {
                            reject(e);
                        }
                    });
                }).on('error', reject);
            });

            if (data && data.id) {
                console.log(`[${i}] Got question ID: ${data.id}`);
                questions.push(data);
            }
            
            // Be nice to the server
            await new Promise(r => setTimeout(r, 200));

        } catch (e) {
            console.error(`[${i}] Error: ${e.message}`);
        }
    }

    fs.writeFileSync('sources/new_mental_raw.json', JSON.stringify(questions, null, 2));
    console.log(`Saved ${questions.length} mental math questions to sources/new_mental_raw.json`);
}

fetchMentalMath();

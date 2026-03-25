const fs = require('fs');
const path = require('path');

const logFile = 'ti_sequences_ajax_log.json';
const outputFile = 'sources/new_sequences_ti_raw.json';

try {
    const logContent = fs.readFileSync(logFile, 'utf8');
    // Split by the separator, handling optional timestamp
    const parts = logContent.split(/--- AJAX RESPONSE.*?---/);
    
    let allQuestions = [];

    parts.forEach(part => {
        const cleanPart = part.trim();
        if (cleanPart.startsWith('[') && cleanPart.endsWith(']')) {
            try {
                const json = JSON.parse(cleanPart);
                if (Array.isArray(json) && json.length > 0 && json[0].question) {
                    console.log(`Found batch of ${json.length} questions.`);
                    allQuestions = allQuestions.concat(json);
                }
            } catch (e) {
                // ignore parse errors for non-json parts
            }
        }
    });

    // Deduplicate based on question text
    const uniqueQuestions = [];
    const seen = new Set();
    
    allQuestions.forEach(q => {
        if (!seen.has(q.question)) {
            seen.add(q.question);
            uniqueQuestions.push(q);
        }
    });

    console.log(`Total unique sequence questions found: ${uniqueQuestions.length}`);
    fs.writeFileSync(outputFile, JSON.stringify(uniqueQuestions, null, 2));

} catch (e) {
    console.error('Error processing log:', e.message);
}

const fs = require('fs');
const path = require('path');

const processedFile = path.join(__dirname, '../sources/processed_extra_questions.json');

function normalize(text) {
    // Remove "Find the next:", "...", "(Answer)", spaces, commas, LaTeX spacing, question marks
    return text.replace(/^Find the next:\s*/, '')
               .replace(/\(.*\)$/, '')
               .replace(/\\enspace/g, '')
               .replace(/,/g, '')
               .replace(/\s+/g, '')
               .replace(/\.\.\.$/, '')
               .replace(/\?$/, '')
               .toLowerCase();
}

try {
    const data = JSON.parse(fs.readFileSync(processedFile, 'utf8'));
    console.log(`Initial sequences count: ${data.sequences.length}`);

    const uniqueMap = new Map();
    const cleanSequences = [];

    data.sequences.forEach(seq => {
        // We prefer the cleaner version (without \enspace) if possible
        const norm = normalize(seq);
        
        if (!uniqueMap.has(norm)) {
            uniqueMap.set(norm, seq);
            cleanSequences.push(seq);
        } else {
            // If the current one is "cleaner" (shorter/no backslashes), replace the existing one
            const existing = uniqueMap.get(norm);
            if (seq.length < existing.length && !seq.includes('\\')) {
                uniqueMap.set(norm, seq);
                // Find index and replace
                const idx = cleanSequences.indexOf(existing);
                if (idx !== -1) {
                    cleanSequences[idx] = seq;
                }
            }
        }
    });

    console.log(`Final sequences count: ${cleanSequences.length}`);
    
    data.sequences = cleanSequences;
    fs.writeFileSync(processedFile, JSON.stringify(data, null, 2));
    console.log('Deduplication complete.');

} catch (e) {
    console.error('Error:', e.message);
}

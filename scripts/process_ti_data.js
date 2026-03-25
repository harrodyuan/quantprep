const fs = require('fs');
const path = require('path');

const mentalRawFile = 'sources/new_mental_ti_raw.json';
const sequencesRawFile = 'sources/new_sequences_ti_raw.json';
const targetFile = 'sources/processed_ti_questions.json';

function cleanSequence(text) {
    // Replace sequences of &nbsp; with comma+space
    let cleaned = text.replace(/(&nbsp;)+/g, ', ');
    // Remove HTML tags
    cleaned = cleaned.replace(/<[^>]*>/g, '');
    
    // Replace multiple spaces with comma+space, but preserve single spaces (for mixed fractions)
    cleaned = cleaned.replace(/\s{2,}/g, ', ');
    
    // Clean up edges
    cleaned = cleaned.trim();
    cleaned = cleaned.replace(/^,\s*/, '').replace(/,\s*$/, '');
    
    // Remove trailing " ?" or "?" and comma
    cleaned = cleaned.replace(/,\s*\?$/, '').replace(/\?$/, '');
    
    return cleaned;
}

function processData() {
    let existingData = { mental: [], sequences: [] };
    
    console.log(`Processing TradingInterview data...`);

    // Process Mental Math
    if (fs.existsSync(mentalRawFile)) {
        const mentalRaw = JSON.parse(fs.readFileSync(mentalRawFile, 'utf8'));
        let addedMental = 0;
        
        mentalRaw.forEach(q => {
            let qText = q.question.trim();
            qText = qText.replace(/\s*([\+\-\*\/x=])\s*/g, ' $1 ');
            const formatted = `Calculate: ${qText} (= ${q.answer})`;
            
            if (!existingData.mental.includes(formatted)) {
                existingData.mental.push(formatted);
                addedMental++;
            }
        });
        console.log(`Processed ${addedMental} Mental Math questions from TradingInterview.`);
    }

    // Process Sequences
    if (fs.existsSync(sequencesRawFile)) {
        const seqRaw = JSON.parse(fs.readFileSync(sequencesRawFile, 'utf8'));
        let addedSeq = 0;
        
        seqRaw.forEach(q => {
            const seqText = cleanSequence(q.question);
            const formatted = `Find the next: ${seqText}, ? (${q.answer})`;
            
            const isDuplicate = existingData.sequences.some(ex => ex.includes(seqText));
            
            if (!isDuplicate) {
                existingData.sequences.push(formatted);
                addedSeq++;
            }
        });
        console.log(`Processed ${addedSeq} Sequence questions from TradingInterview.`);
    }

    fs.writeFileSync(targetFile, JSON.stringify(existingData, null, 2));
    console.log(`Saved TI data to ${targetFile}`);
}

processData();

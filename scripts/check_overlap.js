const fs = require('fs');
const path = require('path');

const mixedPath = 'sources/mixed_raw.json';
const mentalPath = 'sources/new_mental_raw.json';
const sequencePath = 'sources/new_sequences_raw.json';

const mixed = JSON.parse(fs.readFileSync(mixedPath, 'utf8'));
let mental = fs.existsSync(mentalPath) ? JSON.parse(fs.readFileSync(mentalPath, 'utf8')) : [];
let sequences = fs.existsSync(sequencePath) ? JSON.parse(fs.readFileSync(sequencePath, 'utf8')) : [];

console.log(`Initial Mental: ${mental.length}`);
console.log(`Initial Sequences: ${sequences.length}`);
console.log(`Mixed Source: ${mixed.length}`);

// Helper to check if a question is likely a sequence
function isSequence(q) {
    if (!q.label) return false;
    // Check for sequence indicators: multiple commas, "next", or "..."
    // But be careful not to catch simple lists or mental math with commas (though mental math usually doesn't have many commas unless it's a sequence)
    // TraderMath sequences often look like "$$1, 2, 3, ...$$"
    if (q.label.includes('next') || q.label.includes('...')) return true;
    
    // Count commas
    const commas = (q.label.match(/,/g) || []).length;
    if (commas >= 2) return true; // 3 or more numbers usually implies a sequence
    
    return false;
}

// Create Sets for O(1) lookup of existing content
// We use a normalized string for comparison
const normalize = (str) => String(str).replace(/\s+/g, '').replace(/\\text/g, '').trim();

const mentalSet = new Set(mental.map(q => normalize(q.label)));
const sequenceSet = new Set(sequences.map(q => normalize(q.label)));

let addedMental = 0;
let addedSequences = 0;

mixed.forEach(q => {
    if (!q.label) return;
    
    const norm = normalize(q.label);
    
    if (isSequence(q)) {
        if (!sequenceSet.has(norm)) {
            sequences.push(q);
            sequenceSet.add(norm);
            addedSequences++;
        }
    } else {
        // Assume mental math if not sequence
        if (!mentalSet.has(norm)) {
            mental.push(q);
            mentalSet.add(norm);
            addedMental++;
        }
    }
});

console.log(`Added Mental: ${addedMental}`);
console.log(`Added Sequences: ${addedSequences}`);

// Save back
fs.writeFileSync(mentalPath, JSON.stringify(mental, null, 2));
fs.writeFileSync(sequencePath, JSON.stringify(sequences, null, 2));

console.log(`Final Mental: ${mental.length}`);
console.log(`Final Sequences: ${sequences.length}`);

const fs = require('fs');

function cleanLatex(text) {
    if (!text) return '';
    return text
        .replace(/\$\$/g, '')
        .replace(/\\text\?/g, '?')
        .replace(/\\text/g, '')
        .replace(/\\medspace/g, ' ')
        .replace(/\\enspace/g, ' ')
        .replace(/\\\(/g, '')
        .replace(/\\\)/g, '')
        .replace(/\\times/g, 'x')
        .replace(/\s+/g, ' ')
        .trim();
}

function processMental() {
    if (!fs.existsSync('sources/new_mental_raw.json')) return [];
    
    const raw = JSON.parse(fs.readFileSync('sources/new_mental_raw.json', 'utf8'));
    const processed = [];
    const seen = new Set();

    raw.forEach(q => {
        let question = cleanLatex(q.label);
        // Fix division slash if needed
        question = question.replace(/\s\/\s/, ' / ');
        
        let answer = '';
        if (q.answers && typeof q.correctAnswerIndex === 'number') {
            answer = cleanLatex(q.answers[q.correctAnswerIndex]);
        }

        // Format: "Calculate: 579 - 450 = ? (= 129)"
        const formatted = `Calculate: ${question} (= ${answer})`;
        
        if (!seen.has(formatted)) {
            seen.add(formatted);
            processed.push(formatted);
        }
    });

    return processed;
}

function processSequences() {
    if (!fs.existsSync('sources/new_sequences_raw.json')) return [];

    const raw = JSON.parse(fs.readFileSync('sources/new_sequences_raw.json', 'utf8'));
    const processed = [];
    const seen = new Set();

    raw.forEach(q => {
        let sequence = cleanLatex(q.label);
        // Remove trailing ... or ? if present to standardize
        sequence = sequence.replace(/\.\.\.$/, '').trim();
        sequence = sequence.replace(/\?$/, '').trim();
        // Add ? at end
        sequence = sequence + ' ?';

        // Extract correct answer from options
        let answer = '?';
        if (q.answerOptions && Array.isArray(q.answerOptions)) {
            const correct = q.answerOptions.find(opt => opt.isCorrect);
            if (correct) {
                answer = correct.answerText;
            }
        } else if (q.answer) {
             answer = q.answer;
        }

        // Format: "Find the next: M, O, Q, S, U, ? (W)"
        // Use "Find the next:" as generic prefix
        const formatted = `Find the next: ${sequence} (${answer})`;
        
        if (!seen.has(formatted)) {
            seen.add(formatted);
            processed.push(formatted);
        }
    });

    return processed;
}

const mentalQuestions = processMental();
const sequenceQuestions = processSequences();

const output = {
    mental: mentalQuestions,
    sequences: sequenceQuestions
};

fs.writeFileSync('sources/processed_tm_questions.json', JSON.stringify(output, null, 2));
console.log(`Processed ${mentalQuestions.length} mental math and ${sequenceQuestions.length} sequence questions.`);

const fs = require('fs');
const path = require('path');

const inputFile = 'ti_quant_questions_details.json';
const outputFile = 'sources/new_brainteasers_ti.json';

try {
    const rawData = fs.readFileSync(inputFile, 'utf8');
    const questions = JSON.parse(rawData);

    const processed = questions.map(q => {
        // Clean HTML content
        let description = q.content || '';
        // Basic cleaning if needed, but app.js handles some HTML. 
        // Let's keep minimal HTML tags like <br>, <ul>, <li>, <strong>, <em>, <img>
        // But maybe strip wrapper divs if any. The scraper scraped innerHTML of .entry-content
        
        let answer = q.solution || '';
        
        // Extract category
        // Tags are like ["Brain Teasers", "Symmetry", "Medium"]
        // We prefer the specific category (Symmetry) over generic (Brain Teasers)
        let category = 'General';
        if (q.tags && q.tags.length > 0) {
            // Find a tag that is NOT "Brain Teasers" or "Medium"/"Hard"/"Easy"
            const specificTag = q.tags.find(t => 
                !['Brain Teasers', 'Easy', 'Medium', 'Hard'].includes(t)
            );
            category = specificTag || q.tags[0];
        }

        // Hints
        const hints = q.hint ? [q.hint] : [];

        return {
            title: q.title,
            category: category,
            description: description,
            hints: hints,
            answer: answer,
            difficulty: q.tags.find(t => ['Easy', 'Medium', 'Hard'].includes(t)) || 'Unknown',
            source: 'TradingInterview'
        };
    });

    // Remove duplicates based on title
    const unique = [];
    const seen = new Set();
    processed.forEach(p => {
        if (!seen.has(p.title)) {
            seen.add(p.title);
            unique.push(p);
        }
    });

    console.log(`Processed ${questions.length} questions.`);
    console.log(`Unique questions: ${unique.length}`);

    fs.writeFileSync(outputFile, JSON.stringify(unique, null, 2));
    console.log(`Saved to ${outputFile}`);

} catch (e) {
    console.error('Error processing data:', e);
}

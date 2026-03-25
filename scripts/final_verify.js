const fs = require('fs');
const vm = require('vm');
const path = require('path');

const files = [
    'public/data.js',
    'public/data_zh.js'
];

let errors = 0;

files.forEach(file => {
    console.log(`Verifying ${file}...`);
    try {
        let content = fs.readFileSync(file, 'utf8');
        // Hack: Append assignment to global so we can read it from sandbox
        content += '\nglobal.studyGuideData = studyGuideData;';
        
        const sandbox = { global: {} };
        vm.createContext(sandbox);
        vm.runInContext(content, sandbox);

        const data = sandbox.global.studyGuideData;
        if (!data) throw new Error('studyGuideData not defined');
        if (!data.metadata) throw new Error('metadata missing');
        if (!data.sections || !Array.isArray(data.sections)) throw new Error('sections missing or not array');
        
        console.log(`  Title: ${data.metadata.title}`);
        console.log(`  Sections: ${data.sections.length}`);
        
        let totalItems = 0;
        data.sections.forEach(s => {
            if (s.id === 1) { // Interview
                 s.content.forEach(c => {
                     const lines = c.lines.filter(l => /^\d+\./.test(l));
                     totalItems += lines.length;
                 });
            } else {
                totalItems += s.content.length;
            }
        });
        console.log(`  Total countable items: ${totalItems}`);
        
        if (totalItems < 1000) {
            console.warn('  WARNING: Total items seems low!');
        }
        
    } catch (e) {
        console.error(`  FAILED: ${e.message}`);
        errors++;
    }
    console.log('');
});

if (errors === 0) {
    console.log('All files verified successfully.');
} else {
    console.error(`Found ${errors} errors.`);
    process.exit(1);
}

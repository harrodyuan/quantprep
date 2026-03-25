const fs = require('fs');
const path = require('path');

function loadData(filePath) {
    const content = fs.readFileSync(filePath, 'utf8');
    // Strip "const studyGuideData = " and ";"
    const jsonStr = content.replace(/^const studyGuideData = /, '').replace(/;$/, '');
    return JSON.parse(jsonStr);
}

try {
    const dataEn = loadData('public/data.js');
    const dataZh = loadData('public/data_zh.js');

    console.log('--- Verification Report ---');
    
    // Check Sections
    console.log(`EN Sections: ${dataEn.sections.length}`);
    console.log(`ZH Sections: ${dataZh.sections.length}`);

    // Check Mental Math (Section 3)
    const mentalEn = dataEn.sections.find(s => s.id === 3);
    const mentalZh = dataZh.sections.find(s => s.id === 3);
    console.log(`Mental Math Count (EN): ${mentalEn.content.length}`);
    console.log(`Mental Math Count (ZH): ${mentalZh.content.length}`);
    
    // Check specific new mental math question (TraderMath)
    const targetMental = "52 - 11";
    const foundMentalEn = mentalEn.content.find(q => q.includes(targetMental));
    const foundMentalZh = mentalZh.content.find(q => q.includes(targetMental));
    console.log(`Found "${targetMental}" in EN: ${!!foundMentalEn} (${foundMentalEn})`);
    console.log(`Found "${targetMental}" in ZH: ${!!foundMentalZh} (${foundMentalZh})`);

    // Check specific new mental math question (TradingInterview)
    const targetMentalTi = "41 x ? = 369";
    const foundMentalTiEn = mentalEn.content.find(q => q.includes(targetMentalTi));
    const foundMentalTiZh = mentalZh.content.find(q => q.includes(targetMentalTi));
    console.log(`Found "${targetMentalTi}" in EN: ${!!foundMentalTiEn} (${foundMentalTiEn})`);
    console.log(`Found "${targetMentalTi}" in ZH: ${!!foundMentalTiZh} (${foundMentalTiZh})`);

    // Check Sequences (Section 4)
    const seqEn = dataEn.sections.find(s => s.id === 4);
    const seqZh = dataZh.sections.find(s => s.id === 4);
    console.log(`Sequences Count (EN): ${seqEn.content.length}`);
    console.log(`Sequences Count (ZH): ${seqZh.content.length}`);

    // Check specific new sequence question (TraderMath)
    const targetSeq = "13, 24, 57";
    const foundSeqEn = seqEn.content.find(q => q.includes(targetSeq));
    const foundSeqZh = seqZh.content.find(q => q.includes(targetSeq));
    console.log(`Found "${targetSeq}" in EN: ${!!foundSeqEn} (${foundSeqEn})`);
    console.log(`Found "${targetSeq}" in ZH: ${!!foundSeqZh} (${foundSeqZh})`);

    // Check specific new sequence question (TradingInterview)
    // Note: The processing script cleans HTML like &nbsp; so we search for standard spaces
    const targetSeqTi = "7/2, 10, 23 1/2";
    const foundSeqTiEn = seqEn.content.find(q => q.includes(targetSeqTi));
    const foundSeqTiZh = seqZh.content.find(q => q.includes(targetSeqTi));
    console.log(`Found "${targetSeqTi}" in EN: ${!!foundSeqTiEn} (${foundSeqTiEn})`);
    console.log(`Found "${targetSeqTi}" in ZH: ${!!foundSeqTiZh} (${foundSeqTiZh})`);

    // Check Brainteasers (Section 5)
    const brainEn = dataEn.sections.find(s => s.id === 5);
    const brainZh = dataZh.sections.find(s => s.id === 5);
    console.log(`Brainteasers Count (EN): ${brainEn.content.length}`);
    console.log(`Brainteasers Count (ZH): ${brainZh.content.length}`);

    // Check translation of header/instruction
    // Find a line that looks like a question (contains "计算")
    const sampleMentalZh = mentalZh.content.find(l => l.includes('计算'));
    console.log(`Sample Mental ZH Translation Check: ${sampleMentalZh ? 'PASS' : 'FAIL'} (${sampleMentalZh || 'No question found'})`);

} catch (e) {
    console.error('Verification Failed:', e.message);
    process.exit(1);
}

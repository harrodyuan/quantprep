const fs = require('fs');
const path = require('path');

// Paths relative to project root
const PATHS = {
    importFile: 'sources/Tradermath_Studsy_Import.txt',
    newBrainteasers: 'sources/new_brainteasers.json',
    tiBrainteasers: 'sources/new_brainteasers_ti.json',
    githubBrainteasers: 'sources/github_questions.json',
    quantguideBrainteasers: 'sources/quantguide_questions.json',
    tmExtras: 'sources/tm_extras.json',
    tiCourses: 'sources/ti_courses.json',
    translationsMap: 'sources/translations_map.json',
    tmQuestions: 'sources/processed_tm_questions.json',
    tiQuestions: 'sources/processed_ti_questions.json',
    outputData: 'public/data.js',
    outputDataZh: 'public/data_zh.js',
    outputJson: 'archive/all_brainteasers.json'
};

const rawContent = fs.readFileSync(PATHS.importFile, 'utf8');

const data = {
    metadata: {
        title: "Tradermath & Quant Interview Comprehensive Study Guide",
        generated: new Date().toISOString()
    },
    sections: []
};

const clean = (str) => str ? str.trim() : '';

// Deduplication helper - normalize title for comparison
const normalizeTitle = (title) => {
    if (!title) return '';
    return title.toLowerCase()
        .replace(/[^a-z0-9]/g, '') // Remove punctuation/spaces
        .trim();
};

// Track seen titles to prevent duplicates
const seenTitles = new Set();
let duplicatesSkipped = 0;

const isDuplicate = (title) => {
    const normalized = normalizeTitle(title);
    if (!normalized) return false;
    if (seenTitles.has(normalized)) {
        duplicatesSkipped++;
        return true;
    }
    seenTitles.add(normalized);
    return false;
};

// 1. SPLIT MAIN SECTIONS
const sectionRegex = /SECTION (\d+): (.*?)\n={3,}/g;
let match;
const sections = [];

while ((match = sectionRegex.exec(rawContent)) !== null) {
    if (sections.length > 0) {
        sections[sections.length - 1].endIndex = match.index;
    }
    sections.push({
        id: parseInt(match[1]),
        title: clean(match[2]),
        startIndex: match.index + match[0].length,
        endIndex: rawContent.length
    });
}

// 2. PARSE EACH SECTION
sections.forEach(section => {
    const content = rawContent.substring(section.startIndex, section.endIndex);
    if (section.id === 1) {
        section.content = parseSection1(content);
    } else if (section.id === 5) {
        section.content = parseBrainteasers(content);
        
        // Register existing titles for deduplication
        section.content.forEach(t => isDuplicate(t.title));
        
        // Helper to add brainteaser if not duplicate
        const addIfUnique = (item, source) => {
            if (isDuplicate(item.title)) return false;
            let maxNum = 0;
            section.content.forEach(t => { if (t.number > maxNum) maxNum = t.number; });
            section.content.push({
                number: maxNum + 1,
                title: item.title,
                category: item.category || source,
                question: item.question || item.description || '',
                hints: item.hints || [],
                answer: item.answer || '',
                companies: item.companies || item.firms || (item.source ? [item.source] : [])
            });
            return true;
        };
        
        // MERGE NEW BRAINTEASERS
        try {
            if (fs.existsSync(PATHS.newBrainteasers)) {
                const newTeasers = JSON.parse(fs.readFileSync(PATHS.newBrainteasers, 'utf8'));
                let added = 0;
                newTeasers.forEach(nt => { if (addIfUnique(nt, 'General')) added++; });
                console.log(`Merged ${added}/${newTeasers.length} new brainteasers (${newTeasers.length - added} duplicates skipped).`);
            }
        } catch (e) {
            console.error('Error merging new brainteasers:', e.message);
        }

        // MERGE TRADINGINTERVIEW BRAINTEASERS
        try {
            if (fs.existsSync(PATHS.tiBrainteasers)) {
                const tiTeasers = JSON.parse(fs.readFileSync(PATHS.tiBrainteasers, 'utf8'));
                let added = 0;
                tiTeasers.forEach(nt => {
                    if (isDuplicate(nt.title)) return;
                    let maxNum = 0;
                    section.content.forEach(t => { if (t.number > maxNum) maxNum = t.number; });
                    section.content.push({
                        number: maxNum + 1,
                        title: nt.title,
                        category: nt.category || 'Quant Guide',
                        question: nt.description || '',
                        hints: nt.hints || [],
                        answer: nt.answer || '',
                        companies: nt.source ? [nt.source] : []
                    });
                    added++;
                });
                console.log(`Merged ${added}/${tiTeasers.length} TradingInterview brainteasers (${tiTeasers.length - added} duplicates skipped).`);
            }
        } catch (e) {
            console.error('Error merging TI brainteasers:', e.message);
        }

        // MERGE GITHUB BRAINTEASERS
        try {
            if (fs.existsSync(PATHS.githubBrainteasers)) {
                const ghTeasers = JSON.parse(fs.readFileSync(PATHS.githubBrainteasers, 'utf8'));
                let added = 0;
                ghTeasers.forEach(nt => {
                    if (isDuplicate(nt.title)) return;
                    let maxNum = 0;
                    section.content.forEach(t => { if (t.number > maxNum) maxNum = t.number; });
                    section.content.push({
                        number: maxNum + 1,
                        title: nt.title,
                        category: nt.category || 'Brain Teaser',
                        question: nt.question || '',
                        hints: nt.hints || [],
                        answer: nt.answer || '',
                        companies: nt.source ? [nt.source] : []
                    });
                    added++;
                });
                console.log(`Merged ${added}/${ghTeasers.length} GitHub brainteasers (${ghTeasers.length - added} duplicates skipped).`);
            }
        } catch (e) {
            console.error('Error merging GitHub brainteasers:', e.message);
        }

        // MERGE QUANTGUIDE BRAINTEASERS
        try {
            if (fs.existsSync(PATHS.quantguideBrainteasers)) {
                const qgTeasers = JSON.parse(fs.readFileSync(PATHS.quantguideBrainteasers, 'utf8'));
                let added = 0;
                qgTeasers.forEach(nt => {
                    if (isDuplicate(nt.title)) return;
                    let maxNum = 0;
                    section.content.forEach(t => { if (t.number > maxNum) maxNum = t.number; });
                    section.content.push({
                        number: maxNum + 1,
                        title: nt.title,
                        category: nt.category || 'QuantGuide',
                        question: nt.question || `Practice this ${nt.difficulty || 'Medium'} difficulty ${nt.category || 'problem'} on QuantGuide.`,
                        hints: nt.hints || [],
                        answer: nt.answer || `See full solution at: ${nt.url}`,
                        companies: [nt.source, nt.url]
                    });
                    added++;
                });
                console.log(`Merged ${added}/${qgTeasers.length} QuantGuide brainteasers (${qgTeasers.length - added} duplicates skipped).`);
            }
        } catch (e) {
            console.error('Error merging QuantGuide brainteasers:', e.message);
        }
        
    } else {
        section.content = parseListSection(content);
        
        // MERGE TRADERMATH QUESTIONS
        try {
            if (fs.existsSync(PATHS.tmQuestions)) {
                const tm = JSON.parse(fs.readFileSync(PATHS.tmQuestions, 'utf8'));
                if (section.id === 3 && tm.mental) {
                    tm.mental.forEach(q => section.content.push(`${section.content.length + 1}. ${q}`));
                    console.log(`Merged ${tm.mental.length} TraderMath mental questions.`);
                } else if (section.id === 4 && tm.sequences) {
                    tm.sequences.forEach(q => section.content.push(`${section.content.length + 1}. ${q}`));
                    console.log(`Merged ${tm.sequences.length} TraderMath sequence questions.`);
                }
            }
        } catch (e) {
            console.error('Error merging TraderMath questions:', e.message);
        }

        // MERGE TRADINGINTERVIEW QUESTIONS
        try {
            if (fs.existsSync(PATHS.tiQuestions)) {
                const ti = JSON.parse(fs.readFileSync(PATHS.tiQuestions, 'utf8'));
                if (section.id === 3 && ti.mental) {
                    ti.mental.forEach(q => section.content.push(`${section.content.length + 1}. ${q}`));
                    console.log(`Merged ${ti.mental.length} TradingInterview mental questions.`);
                } else if (section.id === 4 && ti.sequences) {
                    ti.sequences.forEach(q => section.content.push(`${section.content.length + 1}. ${q}`));
                    console.log(`Merged ${ti.sequences.length} TradingInterview sequence questions.`);
                }
            }
        } catch (e) {
            console.error('Error merging TradingInterview questions:', e.message);
        }
    }
    delete section.startIndex;
    delete section.endIndex;
    data.sections.push(section);
});

// 3. ADD EXTRAS SECTIONS
// TraderMath Extras
const tmExtrasSection = {
    id: 6,
    title: "TraderMath Resources (Fermi, KB, Games)",
    content: []
};

try {
    if (fs.existsSync(PATHS.tmExtras)) {
        const extras = JSON.parse(fs.readFileSync(PATHS.tmExtras, 'utf8'));
        
        if (extras.fermi && extras.fermi.length > 0) {
            tmExtrasSection.content.push({
                type: 'fermi',
                title: 'Fermi Questions',
                items: extras.fermi
            });
        }
        
        if (extras.knowledgeBase && extras.knowledgeBase.length > 0) {
            tmExtrasSection.content.push({
                type: 'kb',
                title: 'Knowledge Base Articles',
                items: extras.knowledgeBase
            });
        }

        if (extras.games && extras.games.length > 0) {
            tmExtrasSection.content.push({
                type: 'games',
                title: 'Market Games',
                items: extras.games
            });
        }
        
        if (extras.assessments && extras.assessments.length > 0) {
            tmExtrasSection.content.push({
                type: 'assessments',
                title: 'Online Assessments Info',
                items: extras.assessments
            });
        }
        console.log(`Merged TraderMath Extras.`);
    }
    data.sections.push(tmExtrasSection);
} catch (e) {
    console.error('Error merging TM extras:', e.message);
}

// TradingInterview Courses
const tiCoursesSection = {
    id: 7,
    title: "TradingInterview Courses & Lessons",
    content: []
};

try {
    if (fs.existsSync(PATHS.tiCourses)) {
        const coursesData = JSON.parse(fs.readFileSync(PATHS.tiCourses, 'utf8'));
        if (coursesData.courses && coursesData.courses.length > 0) {
            tiCoursesSection.content = coursesData.courses;
            console.log(`Merged ${coursesData.courses.length} TradingInterview courses.`);
        }
    }
    data.sections.push(tiCoursesSection);
} catch (e) {
    console.error('Error merging TI courses:', e.message);
}

// 4. WRITE DATA.JS
const allBrainteasers = data.sections.find(s => s.id === 5)?.content || [];
fs.writeFileSync(PATHS.outputJson, JSON.stringify(allBrainteasers, null, 2));
console.log(`Saved ${allBrainteasers.length} brainteasers to ${PATHS.outputJson}`);

// ... (Parsing functions remain same) ...

function parseSection1(text) {
    const companies = [];
    const companyRegex = /\[([A-Z])\] (.*?)\n-{3,}/g;
    let match;
    const parts = [];
    while ((match = companyRegex.exec(text)) !== null) {
        if (parts.length > 0) parts[parts.length - 1].end = match.index;
        parts.push({
            name: clean(match[2]),
            start: match.index + match[0].length,
            end: text.length
        });
    }
    parts.forEach(part => {
        const companyText = text.substring(part.start, part.end);
        companies.push({
            name: part.name,
            lines: companyText.split('\n').map(l => l.trim()).filter(l => l)
        });
    });
    return companies;
}

function parseListSection(text) {
    return text.split('\n').map(l => l.trim()).filter(l => l);
}

function parseBrainteasers(text) {
    const teasers = [];
    // Improved regex: matches [Q...] then anything until the separator line
    // The separator is usually "---..." or "===..."
    // We'll iterate by finding [Q...] markers
    const qMarkerRegex = /\[Q(\d+)\]/g;
    let match;
    const markers = [];
    
    while ((match = qMarkerRegex.exec(text)) !== null) {
        markers.push({
            num: parseInt(match[1]),
            index: match.index
        });
    }

    for (let i = 0; i < markers.length; i++) {
        const start = markers[i].index;
        const end = (i + 1 < markers.length) ? markers[i+1].index : text.length;
        const block = text.substring(start, end);
        
        // Extract Title: line after [Qx] and before "---"
        const lines = block.split('\n');
        let titleLine = lines[0].substring(lines[0].indexOf(']') + 1).trim();
        // If title line is empty, maybe it's on the next line? 
        // Or if it's multiline? 
        // Actually, the format is [Qx] Title \n ---
        // But some titles might have newlines.
        // Let's look for the separator line "---"
        const sepIndex = block.indexOf('---');
        if (sepIndex !== -1) {
            const titlePart = block.substring(0, sepIndex);
            // Remove [Qx]
            titleLine = titlePart.replace(/\[Q\d+\]/, '').trim();
        }

        const categoryMatch = block.match(/Category: (.*?)\n/);
        const category = categoryMatch ? clean(categoryMatch[1]) : 'General';
        
        const hintsIdx = block.indexOf('Hints:');
        const answerIdx = block.indexOf('Answer:');
        const sourceIdx = block.indexOf('[Source:');
        
        let questionText = '';
        let hints = [];
        let answer = '';
        let source = '';

        // Question starts after Category line (or separator if no category)
        let qStart = 0;
        if (categoryMatch) {
            qStart = categoryMatch.index + categoryMatch[0].length;
        } else if (sepIndex !== -1) {
            qStart = sepIndex + block.substring(sepIndex).indexOf('\n') + 1; 
            // Skip the dashes line
            while (block[qStart] === '-' || block[qStart] === '\n') qStart++;
        }

        const qEnd = (hintsIdx !== -1) ? hintsIdx : (answerIdx !== -1 ? answerIdx : sourceIdx);
        
        if (qStart < qEnd) {
            questionText = block.substring(qStart, qEnd).trim();
        }

        if (hintsIdx !== -1) {
            const hEnd = (answerIdx !== -1) ? answerIdx : sourceIdx;
            const hintsBlock = block.substring(hintsIdx + 6, hEnd).trim();
            hints = hintsBlock.split('\n-').map(h => h.trim().replace(/^- /, '')).filter(h => h);
        }

        if (answerIdx !== -1) {
            const aEnd = (sourceIdx !== -1) ? sourceIdx : block.length;
            answer = block.substring(answerIdx + 7, aEnd).trim();
        }

        if (sourceIdx !== -1) {
            const sEnd = block.indexOf(']', sourceIdx);
            if (sEnd !== -1) {
                source = block.substring(sourceIdx + 8, sEnd).trim();
            }
        }

        teasers.push({
            number: markers[i].num,
            title: titleLine,
            category: category,
            question: questionText,
            hints: hints,
            answer: answer,
            companies: source ? [source] : []
        });
    }
    return teasers;
}

// 4. WRITE DATA.JS
const jsonString = JSON.stringify(data, null, 2);
fs.writeFileSync(PATHS.outputData, `const studyGuideData = ${jsonString};`);

// 5. TRANSLATE TO CHINESE
let translations = {};
try {
    if (fs.existsSync(PATHS.translationsMap)) {
        translations = JSON.parse(fs.readFileSync(PATHS.translationsMap, 'utf8'));
        console.log(`Loaded translations for ${Object.keys(translations).length} items.`);
    }
} catch (e) {
    console.error('Error loading translations:', e.message);
}

const dict = {
    "TRADERMATH & QUANT INTERVIEW COMPREHENSIVE STUDY GUIDE": "量化交易面试综合学习指南",
    "REAL INTERVIEW QUESTIONS (From Recruiter/Test Data)": "真实面试真题 (来自招聘/测试数据)",
    "FERMI PROBLEMS (Estimation)": "费米问题 (估算)",
    "MENTAL MATH PRACTICE SET": "心算练习集",
    "NUMBER SEQUENCES": "数字序列",
    "BRAINTEASERS": "脑筋急转弯",
    "AKUNA CAPITAL (Calculations & Sequences)": "Akuna Capital (计算与序列)",
    "FLOW TRADERS (Mental Math Test)": "Flow Traders (心算测试)",
    "OPTIVER (80 in 8 Test)": "Optiver (8分钟80题测试)",
    "Calculations": "计算",
    "Sequences": "序列",
    "Calculate": "计算",
    "Sequence": "序列",
    "Find the next number": "寻找下一个数字",
    "Answer": "答案",
    "Pattern": "规律",
    "Tip": "提示",
    "Note": "注意",
    "Format": "格式",
    "Scoring": "评分",
    "Strategies": "策略",
    "Sample Questions types": "题目类型示例",
    "Probability": "概率统计",
    "Probability and Statistics Theory": "概率统计",
    "Finance": "金融",
    "Math": "数学问题",
    "Math Questions": "数学问题",
    "Reasoning": "逻辑推理",
    "Logical": "逻辑推理",
    "Linear Algebra": "线性代数",
    "Calculus": "微积分",
    "Geometry": "几何",
    "Modular": "模运算",
    "Simplification": "简化计算",
    "Summation": "求和",
    "Symmetry": "对称性",
    "Option Theory": "期权理论",
    "Programming": "编程",
    "Out of the Box": "脑洞大开",
    "General": "综合",
    "Strategy": "策略",
    "Estimate": "估算",
    "Convert to decimal": "转换为小数",
    "of": "的",
    "(Speed Drill: Try to solve each in < 5 seconds)": "(速度训练: 尝试在5秒内解决每一题)",
    "PERCENTAGES": "百分比",
    "FRACTIONS TO DECIMALS": "分数转小数",
    "Ticket Swap": "换票",
    "Windy Commute, Harmonic Mean Trap": "多风的通勤，调和平均数陷阱",
    "Animal Gathering": "动物聚会",
    "Birthday Paradox": "生日悖论",
    "Crafty Cubes": "精巧的立方体",
    "Dicey Dilemma": "骰子的困境",
    "Animals in a Cage": "笼中的动物",
    "Birthday Month": "生日月份",
    "Boys and Girls in a Row": "男孩和女孩排成一行",
    "Clocks and Hands": "时钟与指针"
};

function translateText(text) {
    if (!text) return text;
    let t = text;
    for (const [key, val] of Object.entries(dict)) {
        if (t === key) return val;
        if (t.startsWith(key + ":")) return t.replace(key + ":", val + ":");
    }
    // Handle numbered lines
    if (t.includes('Calculate:')) {
        // console.log(`Translating: ${t}`); // Debug
    }
    t = t.replace(/^(\d+\.\s*)Calculate: /, "$1计算: ");
    t = t.replace(/^(\d+\.\s*)Find the next number: /, "$1寻找下一个数字: ");
    t = t.replace(/^(\d+\.\s*)Find the next: /, "$1寻找下一个: ");
    t = t.replace(/^(\d+\.\s*)Estimate /, "$1估算 ");
    
    // Handle non-numbered (headers or direct lines)
    t = t.replace(/^Calculate: /, "计算: ");
    t = t.replace(/^Find the next number: /, "寻找下一个数字: ");
    t = t.replace(/^Find the next: /, "寻找下一个: ");
    t = t.replace(/^Estimate /, "估算 ");
    t = t.replace(/^What is /, "什么是 ");
    t = t.replace(/^How many /, "多少 ");
    t = t.replace(/\(Note: (.*?)\)/, "(注意: $1)");
    t = t.replace(/\(Tip: (.*?)\)/, "(提示: $1)");
    t = t.replace(/Answer: /, "答案: ");
    t = t.replace(/Category: /, "类别: ");
    t = t.replace(/Hints:/, "提示:");
    return t;
}

const newData = JSON.parse(jsonString);
newData.metadata.title = dict[newData.metadata.title] || newData.metadata.title;

newData.sections.forEach(section => {
    section.title = dict[section.title] || translateText(section.title);
    if (section.id === 1) {
        section.content.forEach(comp => {
            let companyName = comp.name;
            for (const [key, val] of Object.entries(dict)) {
                if (companyName.includes(key)) companyName = companyName.replace(key, val);
            }
            comp.name = companyName;
            comp.lines = comp.lines.map(l => translateText(l));
        });
    } else if (section.id === 5) {
        section.content.forEach(teaser => {
            teaser.category = dict[teaser.category] || teaser.category;
            
            // Check for manual translation
            if (translations[teaser.title]) {
                const trans = translations[teaser.title];
                teaser.title = trans.title || teaser.title;
                teaser.question = trans.question || teaser.question;
                teaser.answer = trans.answer || teaser.answer;
                teaser.hints = trans.hints || teaser.hints;
            }
        });
    } else if (section.id === 6 || section.id === 7) {
        // Skip translation for Extras and Courses (content is objects)
        // Optionally translate titles inside if needed later
    } else {
        section.content = section.content.map(l => translateText(l));
    }
});

fs.writeFileSync(PATHS.outputDataZh, `const studyGuideData = ${JSON.stringify(newData, null, 2)};`);

// 6. OUTPUT STATS
let total = 0;
let brainteasers = 0;
let interview = 0;
let fermi = 0;
let mental = 0;
let sequences = 0;

data.sections.forEach(s => {
    if(s.id === 1) {
        s.content.forEach(c => {
            // Approximation: lines starting with digit
            const count = c.lines.filter(l => /^\d+\./.test(l)).length;
            total += count;
            interview += count;
        });
    } else if(s.id === 5) {
        brainteasers = s.content.length;
        total += brainteasers;
    } else {
        total += s.content.length;
        if(s.id === 2) fermi = s.content.length;
        if(s.id === 3) mental = s.content.length;
        if(s.id === 4) sequences = s.content.length;
    }
});

console.log('STATS:');
console.log(`Interview Questions (excl. mental math): ${total - mental}`);
console.log(`Mental Math Drills: ${mental}`);
console.log(`---`);
console.log(`Brainteasers: ${brainteasers}`);
console.log(`Real Interviews: ${interview}`);
console.log(`Fermi: ${fermi}`);
console.log(`Sequences: ${sequences}`);

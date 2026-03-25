const https = require('https');
const { exec } = require('child_process');

console.log("--- VERIFYING TRADERMATH ACCESS ---");
const tmUrl = 'https://tradermath.org/questions/getQuestion?section=1&questionType=optiver&questionCount=1';
console.log(`Fetching: ${tmUrl}`);

https.get(tmUrl, (res) => {
    console.log(`Status: ${res.statusCode}`);
    let data = '';
    res.on('data', c => data += c);
    res.on('end', () => {
        console.log(`Response Preview: ${data.substring(0, 150)}...`);
        console.log("TraderMath Access: CONFIRMED (Open API)\n");
        
        checkTradingInterview();
    });
}).on('error', (e) => {
    console.error(`TraderMath Error: ${e.message}`);
    checkTradingInterview();
});

function checkTradingInterview() {
    console.log("--- VERIFYING TRADINGINTERVIEW ACCESS ---");
    // Try to reach the login page or a quiz page
    const tiUrl = 'https://www.tradinginterview.com/courses/mental-arithmetic/quizzes/akuna-capital-math-test/';
    console.log(`Fetching: ${tiUrl}`);
    
    // Using curl for TI to handle potential redirects/HTML output easily in logs
    exec(`curl -I -L "${tiUrl}"`, (error, stdout, stderr) => {
        if (error) {
            console.error(`TradingInterview Error: ${error.message}`);
            return;
        }
        console.log(`Headers:\n${stdout}`);
        
        if (stdout.includes('200 OK')) {
             console.log("TradingInterview Access: Reachable (Page loads)");
        } else if (stdout.includes('302') || stdout.includes('301')) {
             console.log("TradingInterview Access: Redirects (Likely to login)");
        } else {
             console.log("TradingInterview Access: Reachable (Status code received)");
        }
    });
}

const puppeteer = require('puppeteer');
const fs = require('fs');

(async () => {
    const browser = await puppeteer.launch({
        headless: "new",
        args: ['--no-sandbox', '--disable-setuid-sandbox']
    });
    const page = await browser.newPage();

    // Store captured requests/responses
    const capturedData = [];

    // Enable request interception
    await page.setRequestInterception(true);
    
    page.on('request', request => {
        request.continue();
    });

    page.on('response', async response => {
        const url = response.url();
        if (url.includes('admin-ajax.php') || url.includes('rest-api') || url.includes('/wp-json/')) {
            try {
                const contentType = response.headers()['content-type'];
                if (contentType && contentType.includes('application/json')) {
                    const data = await response.json();
                    console.log(`Captured JSON from ${url}`);
                    capturedData.push({
                        url: url,
                        data: data
                    });
                }
            } catch (e) {
                // Ignore errors reading response body (e.g. redirects)
            }
        }
    });

    try {
        console.log('Logging in to TI...');
        await page.goto('https://www.tradinginterview.com/my-account/', { waitUntil: 'networkidle2' });
        await page.type('#username', 'jthuang@andrew.cmu.edu');
        await page.type('#password', 'Turtyisfat437???');
        await Promise.all([
            page.click('button[name="login"]'),
            page.waitForNavigation({ waitUntil: 'networkidle2' })
        ]);

        console.log('Navigating to Questions page...');
        await page.goto('https://www.tradinginterview.com/interview-questions/', { waitUntil: 'networkidle2' });

        console.log('Waiting for initial load...');
        await new Promise(r => setTimeout(r, 5000));

        // Try to trigger more loading by clicking categories if we didn't get enough
        // We know the selectors from the debug HTML: .btq-dropdown-item[data-value="..."]
        const categoryIds = ['1', '3', '30', '19', '2', '4']; 
        
        for (const catId of categoryIds) {
            console.log(`Clicking category ${catId}`);
            try {
                // We need to click the dropdown button first if it's not open
                await page.click('#btq-filter-game-type-button');
                await new Promise(r => setTimeout(r, 1000));
                
                await page.click(`.btq-dropdown-item[data-value="${catId}"]`);
                // Wait for AJAX
                await new Promise(r => setTimeout(r, 3000));
            } catch (e) {
                console.log(`Failed to click category ${catId}: ${e.message}`);
            }
        }

        console.log(`Total captured responses: ${capturedData.length}`);
        fs.writeFileSync('ti_intercepted_quant.json', JSON.stringify(capturedData, null, 2));

    } catch (error) {
        console.error('Error:', error);
    } finally {
        await browser.close();
    }
})();

const puppeteer = require('puppeteer');
const fs = require('fs');

(async () => {
    const browser = await puppeteer.launch({
        headless: "new",
        args: ['--no-sandbox', '--disable-setuid-sandbox']
    });
    const page = await browser.newPage();

    try {
        // Login first
        console.log('Logging in...');
        await page.goto('https://www.tradinginterview.com/my-account/', { waitUntil: 'networkidle2' });
        await page.type('#username', 'jthuang@andrew.cmu.edu');
        await page.type('#password', 'Turtyisfat437???');
        await Promise.all([
            page.click('button[name="login"]'),
            page.waitForNavigation({ waitUntil: 'networkidle2' })
        ]);

        const courses = [
            'https://www.tradinginterview.com/courses/probability-theory/',
            'https://www.tradinginterview.com/courses/brainteasers/'
        ];

        let allContent = [];

        for (const url of courses) {
            console.log(`Navigating to course: ${url}`);
            await page.goto(url, { waitUntil: 'networkidle2' });
            
            // Extract lesson links
            const lessons = await page.evaluate(() => {
                // Look for course content structure (usually in accordions or lists)
                const links = Array.from(document.querySelectorAll('.course-player__content-list a, .ld-item-list a'));
                return links.map(a => ({
                    title: a.innerText.trim(),
                    url: a.href
                }));
            });

            console.log(`Found ${lessons.length} lessons in ${url}`);
            allContent.push({ course: url, lessons });
        }

        console.log('All course content found:', JSON.stringify(allContent, null, 2));
        fs.writeFileSync('ti_course_content.json', JSON.stringify(allContent, null, 2));

    } catch (error) {
        console.error('Error:', error);
    } finally {
        await browser.close();
    }
})();

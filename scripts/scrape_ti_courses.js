const puppeteer = require('puppeteer');
const fs = require('fs');

(async () => {
    const browser = await puppeteer.launch({
        headless: "new",
        args: ['--no-sandbox', '--disable-setuid-sandbox']
    });
    const page = await browser.newPage();

    // Login
    try {
        console.log('Logging in to TradingInterview...');
        await page.goto('https://www.tradinginterview.com/my-account/', { waitUntil: 'networkidle2' });
        await page.type('#username', 'jthuang@andrew.cmu.edu');
        await page.type('#password', 'Turtyisfat437???');
        await Promise.all([
            page.click('button[name="login"]'),
            page.waitForNavigation({ waitUntil: 'networkidle2' })
        ]);
        console.log('Logged in.');

        const data = {
            courses: []
        };

        // Go to Courses page
        console.log('Navigating to Courses...');
        await page.goto('https://www.tradinginterview.com/courses/', { waitUntil: 'domcontentloaded' });
        
        // Get list of courses
        const courses = await page.evaluate(() => {
            // Try standard LearnDash selectors and Theme-specific ones
            const courseArticles = Array.from(document.querySelectorAll('article.sfwd-courses'));
            
            return courseArticles.map(article => {
                const link = article.querySelector('a.btn-primary') || article.querySelector('h2 a') || article.querySelector('a');
                const title = article.querySelector('h2')?.innerText.trim() || 
                              article.querySelector('.entry-title')?.innerText.trim() || 
                              link?.innerText.trim();
                return {
                    title: title || 'Unknown Course',
                    href: link?.href
                };
            }).filter(c => c.href);
        });

        console.log(`Found ${courses.length} courses.`);

        for (const course of courses) {
            console.log(`Scraping Course: ${course.title}`);
            try {
                await page.goto(course.href, { waitUntil: 'domcontentloaded' });
                
                // Get lessons/topics
                const lessons = await page.evaluate(() => {
                    const items = Array.from(document.querySelectorAll('.ld-item-title'));
                    return items.map(i => i.innerText.trim());
                });

                // Get generic content description if available
                const description = await page.evaluate(() => {
                    return document.querySelector('.entry-content, .ld-course-status-content')?.innerText.trim() || '';
                });

                data.courses.push({
                    title: course.title,
                    url: course.href,
                    lessons: lessons,
                    description: description
                });

                // We could go deeper into lessons, but user said "Video tutorials or structured text lessons"
                // Scraping video content is hard/heavy. Text content of lessons might be valuable.
                // Let's try to grab text from the first few lessons if possible, or just list them.
                // For now, listing lessons is a good start. 
                // If we want text, we'd need to iterate lessons. Let's do a shallow scrape first.

            } catch (e) {
                console.log(`Error scraping course ${course.title}: ${e.message}`);
            }
        }

        fs.writeFileSync('sources/ti_courses.json', JSON.stringify(data, null, 2));
        console.log('Done scraping TI courses.');

    } catch (e) {
        console.error('Error:', e);
    } finally {
        await browser.close();
    }
})();

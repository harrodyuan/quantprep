const http = require('http');
const path = require('path');
const fs = require('fs');

// Simple test runner (no external dependencies)
let passed = 0;
let failed = 0;
const results = [];

function assert(condition, message) {
    if (condition) {
        passed++;
        results.push(`  ✅ ${message}`);
    } else {
        failed++;
        results.push(`  ❌ ${message}`);
    }
}

function request(method, urlPath, body = null, headers = {}) {
    return new Promise((resolve, reject) => {
        const options = {
            hostname: 'localhost',
            port: process.env.TEST_PORT || 3001,
            path: urlPath,
            method,
            headers: {
                'Content-Type': 'application/json',
                ...headers
            }
        };

        const req = http.request(options, (res) => {
            let data = '';
            res.on('data', chunk => data += chunk);
            res.on('end', () => {
                let parsed = null;
                try { parsed = JSON.parse(data); } catch (e) {}
                resolve({ status: res.statusCode, body: parsed, raw: data, headers: res.headers });
            });
        });

        req.on('error', reject);
        if (body) req.write(JSON.stringify(body));
        req.end();
    });
}

async function runTests() {
    console.log('\n🧪 QuantPrep Server Tests\n');

    // ========== STATIC PAGES ==========
    console.log('📄 Static Pages');

    const pages = [
        ['/', 'Homepage'],
        ['/login', 'Login page'],
        ['/signup', 'Signup page'],
        ['/pricing', 'Pricing page'],
        ['/account', 'Account page'],
        ['/terms', 'Terms page'],
        ['/privacy', 'Privacy page'],
        ['/landing', 'Landing page'],
    ];

    for (const [url, name] of pages) {
        const res = await request('GET', url);
        assert(res.status === 200, `${name} (${url}) returns 200`);
    }

    // 404 page
    const notFound = await request('GET', '/nonexistent-page-xyz');
    assert(notFound.status === 404, '404 page returns 404 status');
    assert(notFound.raw.includes('Page Not Found'), '404 page has correct content');

    // Favicon
    const favicon = await request('GET', '/favicon.svg');
    assert(favicon.status === 200, 'Favicon loads');

    // ========== SECURITY HEADERS ==========
    console.log('\n🔒 Security Headers');

    const mainPage = await request('GET', '/');
    assert(mainPage.headers['x-content-type-options'] === 'nosniff', 'X-Content-Type-Options header present');
    assert(mainPage.headers['x-frame-options'] !== undefined, 'X-Frame-Options header present');
    assert(mainPage.headers['content-security-policy'] !== undefined, 'Content-Security-Policy header present');

    // ========== AUTH: REGISTER ==========
    console.log('\n🔐 Auth: Register');

    const testEmail = `test_${Date.now()}@example.com`;

    // Missing fields
    const noFields = await request('POST', '/api/auth/register', {});
    assert(noFields.status === 400, 'Register rejects missing fields');

    // Invalid email
    const badEmail = await request('POST', '/api/auth/register', { email: 'notanemail', password: 'test12345' });
    assert(badEmail.status === 400, 'Register rejects invalid email');

    // Short password
    const shortPw = await request('POST', '/api/auth/register', { email: testEmail, password: '123' });
    assert(shortPw.status === 400, 'Register rejects short password');

    // Valid registration
    const register = await request('POST', '/api/auth/register', {
        email: testEmail,
        password: 'testpassword123',
        name: 'Test User'
    });
    assert(register.status === 200, 'Register succeeds with valid data');
    assert(register.body && register.body.token, 'Register returns a token');
    assert(register.body && register.body.user && register.body.user.email === testEmail, 'Register returns correct user email');

    const token = register.body ? register.body.token : null;

    // Duplicate registration
    const dupe = await request('POST', '/api/auth/register', {
        email: testEmail,
        password: 'testpassword123',
        name: 'Test User'
    });
    assert(dupe.status === 400, 'Register rejects duplicate email');

    // ========== AUTH: LOGIN ==========
    console.log('\n🔐 Auth: Login');

    const loginBad = await request('POST', '/api/auth/login', { email: testEmail, password: 'wrongpassword' });
    assert(loginBad.status === 401, 'Login rejects wrong password');

    const login = await request('POST', '/api/auth/login', { email: testEmail, password: 'testpassword123' });
    assert(login.status === 200, 'Login succeeds with correct credentials');
    assert(login.body && login.body.token, 'Login returns a token');

    // ========== AUTH: ME ==========
    console.log('\n👤 Auth: Me');

    const meNoAuth = await request('GET', '/api/auth/me');
    assert(meNoAuth.status === 401, '/me rejects without token');

    if (token) {
        const me = await request('GET', '/api/auth/me', null, { Authorization: `Bearer ${token}` });
        assert(me.status === 200, '/me returns user data');
        assert(me.body && me.body.user && me.body.user.email === testEmail, '/me returns correct email');
    }

    // ========== PROFILE UPDATE ==========
    console.log('\n✏️  Profile Update');

    if (token) {
        const update = await request('PUT', '/api/auth/profile', { name: 'Updated Name' }, { Authorization: `Bearer ${token}` });
        assert(update.status === 200, 'Profile update succeeds');
        assert(update.body && update.body.user && update.body.user.name === 'Updated Name', 'Profile name updated correctly');
    }

    // ========== PROGRESS ==========
    console.log('\n📊 Progress');

    if (token) {
        const authHeaders = { Authorization: `Bearer ${token}` };

        const markDone = await request('POST', '/api/progress/test-q-1', null, authHeaders);
        assert(markDone.status === 200, 'Mark question complete');

        const progress = await request('GET', '/api/progress', null, authHeaders);
        assert(progress.status === 200, 'Get progress');
        assert(progress.body && progress.body.progress && progress.body.progress.includes('test-q-1'), 'Progress includes marked question');

        const unmark = await request('DELETE', '/api/progress/test-q-1', null, authHeaders);
        assert(unmark.status === 200, 'Unmark question');

        const resetProgress = await request('DELETE', '/api/progress', null, authHeaders);
        assert(resetProgress.status === 200, 'Reset all progress');
    }

    // ========== FORGOT PASSWORD ==========
    console.log('\n🔑 Password Reset');

    const forgot = await request('POST', '/api/auth/forgot-password', { email: testEmail });
    assert(forgot.status === 200, 'Forgot password request succeeds');
    assert(forgot.body && forgot.body.resetToken, 'Dev mode returns reset token');

    if (forgot.body && forgot.body.resetToken) {
        const reset = await request('POST', '/api/auth/reset-password', {
            token: forgot.body.resetToken,
            newPassword: 'newpassword123'
        });
        assert(reset.status === 200, 'Password reset succeeds');

        // Verify new password works
        const loginNew = await request('POST', '/api/auth/login', { email: testEmail, password: 'newpassword123' });
        assert(loginNew.status === 200, 'Login with new password succeeds');

        // Old token should be used
        const reuseToken = await request('POST', '/api/auth/reset-password', {
            token: forgot.body.resetToken,
            newPassword: 'anotherpassword'
        });
        assert(reuseToken.status === 400, 'Used reset token is rejected');
    }

    // Forgot password for non-existent email (should not reveal info)
    const forgotFake = await request('POST', '/api/auth/forgot-password', { email: 'nobody@example.com' });
    assert(forgotFake.status === 200, 'Forgot password for unknown email returns 200 (no enumeration)');

    // ========== PRICING ==========
    console.log('\n💰 Pricing API');

    const pricing = await request('GET', '/api/pricing');
    assert(pricing.status === 200, 'Pricing endpoint returns 200');
    assert(pricing.body && pricing.body.plans && pricing.body.plans.monthly, 'Pricing includes monthly plan');
    assert(pricing.body && pricing.body.plans && pricing.body.plans.yearly, 'Pricing includes yearly plan');

    // ========== RESULTS ==========
    console.log('\n' + '='.repeat(50));
    results.forEach(r => console.log(r));
    console.log('='.repeat(50));
    console.log(`\n📋 Results: ${passed} passed, ${failed} failed, ${passed + failed} total\n`);

    if (failed > 0) {
        process.exit(1);
    }
}

// Start a test server on a different port
process.env.TEST_PORT = process.env.TEST_PORT || '3001';
process.env.PORT = process.env.TEST_PORT;
process.env.JWT_SECRET = 'test-secret-key-for-tests';
process.env.NODE_ENV = 'development';

// Delete test database if exists
const testDbPath = path.join(__dirname, '..', 'server', 'database.sqlite');
// We use the same DB - tests create unique emails so no collision

const app = require('../server/server.js');

// Wait for server to start, then run tests
setTimeout(async () => {
    try {
        await runTests();
    } catch (err) {
        console.error('Test runner error:', err);
        process.exit(1);
    }
    process.exit(0);
}, 1500);

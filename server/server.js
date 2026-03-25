const express = require('express');
const cors = require('cors');
const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const path = require('path');
const Database = require('better-sqlite3');
const helmet = require('helmet');
const rateLimit = require('express-rate-limit');
require('dotenv').config();

const app = express();
const PORT = process.env.PORT || 3000;

if (!process.env.JWT_SECRET || process.env.JWT_SECRET === 'your-super-secret-jwt-key-change-this-in-production') {
    console.error('\x1b[31m%s\x1b[0m', '⚠️  WARNING: JWT_SECRET is not set or is using the default value. Set a strong secret in .env for production!');
}
const JWT_SECRET = process.env.JWT_SECRET || 'dev-only-fallback-' + require('crypto').randomBytes(32).toString('hex');
const STRIPE_SECRET_KEY = process.env.STRIPE_SECRET_KEY;

// Initialize Stripe (will be configured when key is provided)
let stripe = null;
if (STRIPE_SECRET_KEY) {
    stripe = require('stripe')(STRIPE_SECRET_KEY);
}

// Initialize SQLite Database
const db = new Database(path.join(__dirname, 'database.sqlite'));

// Create tables
db.exec(`
    CREATE TABLE IF NOT EXISTS users (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        email TEXT UNIQUE NOT NULL,
        password TEXT NOT NULL,
        name TEXT,
        subscription_tier TEXT DEFAULT 'free',
        stripe_customer_id TEXT,
        stripe_subscription_id TEXT,
        created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
        updated_at DATETIME DEFAULT CURRENT_TIMESTAMP
    );
    
    CREATE TABLE IF NOT EXISTS user_progress (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        user_id INTEGER NOT NULL,
        question_id TEXT NOT NULL,
        completed_at DATETIME DEFAULT CURRENT_TIMESTAMP,
        FOREIGN KEY (user_id) REFERENCES users(id),
        UNIQUE(user_id, question_id)
    );
    
    CREATE TABLE IF NOT EXISTS sessions (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        user_id INTEGER NOT NULL,
        token TEXT NOT NULL,
        expires_at DATETIME NOT NULL,
        created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
        FOREIGN KEY (user_id) REFERENCES users(id)
    );
    
    CREATE TABLE IF NOT EXISTS password_resets (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        user_id INTEGER NOT NULL,
        token TEXT NOT NULL UNIQUE,
        expires_at DATETIME NOT NULL,
        used INTEGER DEFAULT 0,
        created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
        FOREIGN KEY (user_id) REFERENCES users(id)
    );
`);

// Security Middleware
app.use(helmet({
    contentSecurityPolicy: {
        directives: {
            defaultSrc: ["'self'"],
            scriptSrc: ["'self'", "'unsafe-inline'", "https://unpkg.com", "https://cdn.jsdelivr.net", "https://js.stripe.com"],
            styleSrc: ["'self'", "'unsafe-inline'", "https://fonts.googleapis.com"],
            fontSrc: ["'self'", "https://fonts.gstatic.com"],
            imgSrc: ["'self'", "data:", "https:"],
            connectSrc: ["'self'", "https://api.stripe.com"],
            frameSrc: ["https://js.stripe.com"]
        }
    }
}));
app.use(cors());

// Rate limiting
const authLimiter = rateLimit({
    windowMs: 15 * 60 * 1000, // 15 minutes
    max: 20, // limit each IP to 20 auth requests per window
    message: { error: 'Too many attempts, please try again in 15 minutes' },
    standardHeaders: true,
    legacyHeaders: false
});

const generalLimiter = rateLimit({
    windowMs: 15 * 60 * 1000,
    max: 200,
    standardHeaders: true,
    legacyHeaders: false
});

app.use(generalLimiter);

// Parse JSON for all routes EXCEPT the Stripe webhook (which needs raw body)
app.use((req, res, next) => {
    if (req.originalUrl === '/api/webhook') {
        next();
    } else {
        express.json({ limit: '1mb' })(req, res, next);
    }
});

app.use(express.static(path.join(__dirname, '../public')));

// Auth Middleware
const authenticateToken = (req, res, next) => {
    const authHeader = req.headers['authorization'];
    const token = authHeader && authHeader.split(' ')[1];
    
    if (!token) {
        return res.status(401).json({ error: 'Access token required' });
    }
    
    try {
        const decoded = jwt.verify(token, JWT_SECRET);
        req.user = decoded;
        next();
    } catch (err) {
        return res.status(403).json({ error: 'Invalid or expired token' });
    }
};

// Optional auth - sets user if token present but doesn't require it
const optionalAuth = (req, res, next) => {
    const authHeader = req.headers['authorization'];
    const token = authHeader && authHeader.split(' ')[1];
    
    if (token) {
        try {
            const decoded = jwt.verify(token, JWT_SECRET);
            req.user = decoded;
        } catch (err) {
            // Token invalid, continue without user
        }
    }
    next();
};

// ============ AUTH ROUTES ============

// Input sanitization helper
function sanitizeInput(str) {
    if (typeof str !== 'string') return str;
    return str.trim().slice(0, 500);
}

function isValidEmail(email) {
    return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email) && email.length <= 254;
}

// Register
app.post('/api/auth/register', authLimiter, async (req, res) => {
    try {
        const email = sanitizeInput(req.body.email);
        const password = req.body.password;
        const name = sanitizeInput(req.body.name);
        
        if (!email || !password) {
            return res.status(400).json({ error: 'Email and password required' });
        }
        
        if (!isValidEmail(email)) {
            return res.status(400).json({ error: 'Invalid email format' });
        }
        
        if (password.length < 8) {
            return res.status(400).json({ error: 'Password must be at least 8 characters' });
        }
        
        // Check if user exists
        const existing = db.prepare('SELECT id FROM users WHERE email = ?').get(email);
        if (existing) {
            return res.status(400).json({ error: 'Email already registered' });
        }
        
        // Hash password
        const hashedPassword = await bcrypt.hash(password, 10);
        
        // Create user
        const result = db.prepare(
            'INSERT INTO users (email, password, name) VALUES (?, ?, ?)'
        ).run(email, hashedPassword, name || null);
        
        // Generate token
        const token = jwt.sign(
            { userId: result.lastInsertRowid, email },
            JWT_SECRET,
            { expiresIn: '7d' }
        );
        
        res.json({
            message: 'Registration successful',
            token,
            user: {
                id: result.lastInsertRowid,
                email,
                name,
                subscription_tier: 'free'
            }
        });
    } catch (err) {
        console.error('Register error:', err);
        res.status(500).json({ error: 'Registration failed' });
    }
});

// Login
app.post('/api/auth/login', authLimiter, async (req, res) => {
    try {
        const email = sanitizeInput(req.body.email);
        const password = req.body.password;
        
        if (!email || !password) {
            return res.status(400).json({ error: 'Email and password required' });
        }
        
        // Find user
        const user = db.prepare('SELECT * FROM users WHERE email = ?').get(email);
        if (!user) {
            return res.status(401).json({ error: 'Invalid credentials' });
        }
        
        // Check password
        const validPassword = await bcrypt.compare(password, user.password);
        if (!validPassword) {
            return res.status(401).json({ error: 'Invalid credentials' });
        }
        
        // Generate token
        const token = jwt.sign(
            { userId: user.id, email: user.email },
            JWT_SECRET,
            { expiresIn: '7d' }
        );
        
        res.json({
            message: 'Login successful',
            token,
            user: {
                id: user.id,
                email: user.email,
                name: user.name,
                subscription_tier: user.subscription_tier
            }
        });
    } catch (err) {
        console.error('Login error:', err);
        res.status(500).json({ error: 'Login failed' });
    }
});

// Get current user
app.get('/api/auth/me', authenticateToken, (req, res) => {
    const user = db.prepare(
        'SELECT id, email, name, subscription_tier, created_at FROM users WHERE id = ?'
    ).get(req.user.userId);
    
    if (!user) {
        return res.status(404).json({ error: 'User not found' });
    }
    
    // Get progress stats
    const progress = db.prepare(
        'SELECT COUNT(*) as completed FROM user_progress WHERE user_id = ?'
    ).get(req.user.userId);
    
    res.json({
        user: {
            ...user,
            completedQuestions: progress.completed
        }
    });
});

// ============ PASSWORD RESET ROUTES ============

// Request password reset
app.post('/api/auth/forgot-password', authLimiter, async (req, res) => {
    try {
        const email = sanitizeInput(req.body.email);
        if (!email) {
            return res.status(400).json({ error: 'Email is required' });
        }
        
        const user = db.prepare('SELECT id, email FROM users WHERE email = ?').get(email);
        
        // Always return success to prevent email enumeration
        if (!user) {
            return res.json({ message: 'If an account with that email exists, a reset link has been generated.' });
        }
        
        // Generate reset token
        const resetToken = require('crypto').randomBytes(32).toString('hex');
        const expiresAt = new Date(Date.now() + 60 * 60 * 1000).toISOString(); // 1 hour
        
        // Invalidate old tokens
        db.prepare('UPDATE password_resets SET used = 1 WHERE user_id = ?').run(user.id);
        
        // Store new token
        db.prepare(
            'INSERT INTO password_resets (user_id, token, expires_at) VALUES (?, ?, ?)'
        ).run(user.id, resetToken, expiresAt);
        
        // In production, send email here. For now, log it.
        if (process.env.NODE_ENV !== 'production') {
            console.log(`Password reset token for ${email}: ${resetToken}`);
        }
        
        res.json({ 
            message: 'If an account with that email exists, a reset link has been generated.',
            // Only include token in dev mode for testing
            ...(process.env.NODE_ENV !== 'production' && { resetToken })
        });
    } catch (err) {
        console.error('Forgot password error:', err);
        res.status(500).json({ error: 'Failed to process request' });
    }
});

// Reset password with token
app.post('/api/auth/reset-password', authLimiter, async (req, res) => {
    try {
        const { token, newPassword } = req.body;
        
        if (!token || !newPassword) {
            return res.status(400).json({ error: 'Token and new password are required' });
        }
        
        if (newPassword.length < 8) {
            return res.status(400).json({ error: 'Password must be at least 8 characters' });
        }
        
        const reset = db.prepare(
            'SELECT * FROM password_resets WHERE token = ? AND used = 0 AND expires_at > datetime(\'now\')'
        ).get(token);
        
        if (!reset) {
            return res.status(400).json({ error: 'Invalid or expired reset token' });
        }
        
        // Hash new password
        const hashedPassword = await bcrypt.hash(newPassword, 10);
        
        // Update password
        db.prepare('UPDATE users SET password = ?, updated_at = CURRENT_TIMESTAMP WHERE id = ?')
            .run(hashedPassword, reset.user_id);
        
        // Mark token as used
        db.prepare('UPDATE password_resets SET used = 1 WHERE id = ?').run(reset.id);
        
        res.json({ message: 'Password reset successful. You can now sign in.' });
    } catch (err) {
        console.error('Reset password error:', err);
        res.status(500).json({ error: 'Failed to reset password' });
    }
});

// Update profile
app.put('/api/auth/profile', authenticateToken, async (req, res) => {
    try {
        const name = sanitizeInput(req.body.name);
        const currentPassword = req.body.currentPassword;
        const newPassword = req.body.newPassword;
        
        const user = db.prepare('SELECT * FROM users WHERE id = ?').get(req.user.userId);
        if (!user) {
            return res.status(404).json({ error: 'User not found' });
        }
        
        // Update name if provided
        if (name !== undefined) {
            db.prepare('UPDATE users SET name = ?, updated_at = CURRENT_TIMESTAMP WHERE id = ?')
                .run(name, req.user.userId);
        }
        
        // Update password if provided
        if (currentPassword && newPassword) {
            const validPassword = await bcrypt.compare(currentPassword, user.password);
            if (!validPassword) {
                return res.status(400).json({ error: 'Current password is incorrect' });
            }
            if (newPassword.length < 8) {
                return res.status(400).json({ error: 'New password must be at least 8 characters' });
            }
            const hashedPassword = await bcrypt.hash(newPassword, 10);
            db.prepare('UPDATE users SET password = ?, updated_at = CURRENT_TIMESTAMP WHERE id = ?')
                .run(hashedPassword, req.user.userId);
        }
        
        const updatedUser = db.prepare(
            'SELECT id, email, name, subscription_tier FROM users WHERE id = ?'
        ).get(req.user.userId);
        
        res.json({ message: 'Profile updated', user: updatedUser });
    } catch (err) {
        console.error('Profile update error:', err);
        res.status(500).json({ error: 'Failed to update profile' });
    }
});

// Reset progress (server-side)
app.delete('/api/progress', authenticateToken, (req, res) => {
    db.prepare('DELETE FROM user_progress WHERE user_id = ?').run(req.user.userId);
    res.json({ message: 'All progress has been reset' });
});

// ============ PROGRESS ROUTES ============

// Get user progress
app.get('/api/progress', authenticateToken, (req, res) => {
    const progress = db.prepare(
        'SELECT question_id, completed_at FROM user_progress WHERE user_id = ?'
    ).all(req.user.userId);
    
    res.json({ progress: progress.map(p => p.question_id) });
});

// Mark question complete
app.post('/api/progress/:questionId', authenticateToken, (req, res) => {
    const { questionId } = req.params;
    
    try {
        db.prepare(
            'INSERT OR IGNORE INTO user_progress (user_id, question_id) VALUES (?, ?)'
        ).run(req.user.userId, questionId);
        
        res.json({ message: 'Progress saved', questionId });
    } catch (err) {
        res.status(500).json({ error: 'Failed to save progress' });
    }
});

// Remove question completion
app.delete('/api/progress/:questionId', authenticateToken, (req, res) => {
    const { questionId } = req.params;
    
    db.prepare(
        'DELETE FROM user_progress WHERE user_id = ? AND question_id = ?'
    ).run(req.user.userId, questionId);
    
    res.json({ message: 'Progress removed', questionId });
});

// ============ STRIPE PAYMENT ROUTES ============

// Pricing plans
const PLANS = {
    monthly: {
        name: 'Premium Monthly',
        price: 9.99,
        interval: 'month',
        features: [
            'Access to all brainteasers',
            'Detailed solutions & explanations',
            'Company-specific question tags',
            'Progress tracking synced across devices',
            'Priority support'
        ]
    },
    yearly: {
        name: 'Premium Yearly',
        price: 79.99,
        interval: 'year',
        features: [
            'Everything in Monthly',
            'Save 33% compared to monthly',
            'Early access to new content',
            'Exclusive interview tips'
        ]
    }
};

// Get pricing
app.get('/api/pricing', (req, res) => {
    res.json({ plans: PLANS });
});

// Create checkout session
app.post('/api/create-checkout-session', authenticateToken, async (req, res) => {
    if (!stripe) {
        return res.status(503).json({ error: 'Payment system not configured' });
    }
    
    try {
        const { planId } = req.body;
        const plan = PLANS[planId];
        
        if (!plan) {
            return res.status(400).json({ error: 'Invalid plan' });
        }
        
        const user = db.prepare('SELECT * FROM users WHERE id = ?').get(req.user.userId);
        
        // Create or get Stripe customer
        let customerId = user.stripe_customer_id;
        if (!customerId) {
            const customer = await stripe.customers.create({
                email: user.email,
                metadata: { userId: user.id }
            });
            customerId = customer.id;
            
            db.prepare('UPDATE users SET stripe_customer_id = ? WHERE id = ?')
                .run(customerId, user.id);
        }
        
        // Create checkout session
        const session = await stripe.checkout.sessions.create({
            customer: customerId,
            payment_method_types: ['card'],
            line_items: [{
                price_data: {
                    currency: 'usd',
                    product_data: {
                        name: plan.name,
                        description: `QuantPrep ${plan.name} Subscription`
                    },
                    unit_amount: Math.round(plan.price * 100),
                    recurring: {
                        interval: plan.interval
                    }
                },
                quantity: 1
            }],
            mode: 'subscription',
            success_url: `${req.headers.origin}/success?session_id={CHECKOUT_SESSION_ID}`,
            cancel_url: `${req.headers.origin}/pricing`
        });
        
        res.json({ sessionId: session.id, url: session.url });
    } catch (err) {
        console.error('Checkout error:', err);
        res.status(500).json({ error: 'Failed to create checkout session' });
    }
});

// Stripe webhook
app.post('/api/webhook', express.raw({ type: 'application/json' }), async (req, res) => {
    if (!stripe) {
        return res.status(503).json({ error: 'Payment system not configured' });
    }
    
    const sig = req.headers['stripe-signature'];
    const webhookSecret = process.env.STRIPE_WEBHOOK_SECRET;
    
    let event;
    try {
        event = stripe.webhooks.constructEvent(req.body, sig, webhookSecret);
    } catch (err) {
        console.error('Webhook signature verification failed:', err.message);
        return res.status(400).send(`Webhook Error: ${err.message}`);
    }
    
    // Handle events
    switch (event.type) {
        case 'checkout.session.completed': {
            const session = event.data.object;
            const customerId = session.customer;
            
            // Update user subscription
            db.prepare(`
                UPDATE users 
                SET subscription_tier = 'premium', 
                    stripe_subscription_id = ?,
                    updated_at = CURRENT_TIMESTAMP
                WHERE stripe_customer_id = ?
            `).run(session.subscription, customerId);
            break;
        }
        
        case 'customer.subscription.deleted': {
            const subscription = event.data.object;
            
            // Downgrade user
            db.prepare(`
                UPDATE users 
                SET subscription_tier = 'free',
                    stripe_subscription_id = NULL,
                    updated_at = CURRENT_TIMESTAMP
                WHERE stripe_subscription_id = ?
            `).run(subscription.id);
            break;
        }
    }
    
    res.json({ received: true });
});

// Cancel subscription
app.post('/api/cancel-subscription', authenticateToken, async (req, res) => {
    if (!stripe) {
        return res.status(503).json({ error: 'Payment system not configured' });
    }
    
    try {
        const user = db.prepare('SELECT * FROM users WHERE id = ?').get(req.user.userId);
        
        if (!user.stripe_subscription_id) {
            return res.status(400).json({ error: 'No active subscription' });
        }
        
        await stripe.subscriptions.cancel(user.stripe_subscription_id);
        
        db.prepare(`
            UPDATE users 
            SET subscription_tier = 'free',
                stripe_subscription_id = NULL,
                updated_at = CURRENT_TIMESTAMP
            WHERE id = ?
        `).run(user.id);
        
        res.json({ message: 'Subscription cancelled' });
    } catch (err) {
        console.error('Cancel error:', err);
        res.status(500).json({ error: 'Failed to cancel subscription' });
    }
});

// ============ STATIC ROUTES ============

// Landing page
app.get('/landing', (req, res) => {
    res.sendFile(path.join(__dirname, '../public/landing.html'));
});

// Serve main app (dashboard)
app.get('/', (req, res) => {
    res.sendFile(path.join(__dirname, '../public/index.html'));
});

app.get('/index_zh.html', (req, res) => {
    res.sendFile(path.join(__dirname, '../public/index_zh.html'));
});

// Auth pages
app.get('/login', (req, res) => {
    res.sendFile(path.join(__dirname, '../public/login.html'));
});

app.get('/signup', (req, res) => {
    res.sendFile(path.join(__dirname, '../public/signup.html'));
});

app.get('/pricing', (req, res) => {
    res.sendFile(path.join(__dirname, '../public/pricing.html'));
});

app.get('/account', (req, res) => {
    res.sendFile(path.join(__dirname, '../public/account.html'));
});

app.get('/success', (req, res) => {
    res.sendFile(path.join(__dirname, '../public/success.html'));
});

app.get('/terms', (req, res) => {
    res.sendFile(path.join(__dirname, '../public/terms.html'));
});

app.get('/privacy', (req, res) => {
    res.sendFile(path.join(__dirname, '../public/privacy.html'));
});

// 404 handler
app.get('*', (req, res) => {
    res.status(404).sendFile(path.join(__dirname, '../public/404.html'));
});

// Start server (skip if imported as a module for testing)
if (require.main === module) {
    app.listen(PORT, () => {
        console.log(`🚀 QuantPrep server running on http://localhost:${PORT}`);
        console.log(`📊 Database: ${path.join(__dirname, 'database.sqlite')}`);
        if (!STRIPE_SECRET_KEY) {
            console.log('⚠️  Stripe not configured - payments disabled');
        }
    });
} else {
    // When required as module (e.g., tests), start on the configured port
    app.listen(PORT, () => {
        console.log(`🧪 Test server running on http://localhost:${PORT}`);
    });
}

module.exports = app;

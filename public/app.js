document.addEventListener('DOMContentLoaded', () => {
    initializeTheme();
    initializeAuth();
    initializeKeyboardShortcuts();
    lucide.createIcons();
    initializeSidebar();
    renderNavigation();
    loadDashboard();
    
    // Search Handler
    document.getElementById('global-search').addEventListener('input', (e) => handleSearch(e.target.value));
});

// Keyboard Shortcuts
function initializeKeyboardShortcuts() {
    document.addEventListener('keydown', (e) => {
        // Don't trigger if typing in input
        if (e.target.tagName === 'INPUT' || e.target.tagName === 'TEXTAREA') return;
        
        // Cmd/Ctrl + K = Focus search
        if ((e.metaKey || e.ctrlKey) && e.key === 'k') {
            e.preventDefault();
            document.getElementById('global-search').focus();
        }
        
        // D = Dashboard
        if (e.key === 'd' && !e.metaKey && !e.ctrlKey) {
            loadDashboard();
        }
        
        // B = Brainteasers (section 5)
        if (e.key === 'b' && !e.metaKey && !e.ctrlKey) {
            const section = studyGuideData.sections.find(s => s.id === 5);
            if (section) {
                document.querySelectorAll('.nav-item').forEach(el => el.classList.remove('active'));
                const navItem = document.querySelector('.nav-item[data-id="5"]');
                if (navItem) navItem.classList.add('active');
                loadSection(section);
            }
        }
        
        // M = Mental Math (section 3)
        if (e.key === 'm' && !e.metaKey && !e.ctrlKey) {
            const section = studyGuideData.sections.find(s => s.id === 3);
            if (section) {
                document.querySelectorAll('.nav-item').forEach(el => el.classList.remove('active'));
                const navItem = document.querySelector('.nav-item[data-id="3"]');
                if (navItem) navItem.classList.add('active');
                loadSection(section);
            }
        }
        
        // T = Toggle theme
        if (e.key === 't' && !e.metaKey && !e.ctrlKey) {
            toggleTheme();
        }
        
        // R = Random question
        if (e.key === 'r' && !e.metaKey && !e.ctrlKey) {
            showRandomQuestion();
        }
        
        // ? = Show shortcuts help
        if (e.key === '?' || (e.shiftKey && e.key === '/')) {
            showShortcutsHelp();
        }
        
        // Escape = Close any open modals/dropdowns
        if (e.key === 'Escape') {
            document.getElementById('dropdown-menu')?.classList.remove('open');
            document.getElementById('shortcuts-modal')?.remove();
        }
    });
}

function showShortcutsHelp() {
    // Remove existing modal
    document.getElementById('shortcuts-modal')?.remove();
    
    const modal = document.createElement('div');
    modal.id = 'shortcuts-modal';
    modal.style.cssText = `
        position: fixed; top: 0; left: 0; right: 0; bottom: 0;
        background: rgba(0,0,0,0.5); display: flex; align-items: center;
        justify-content: center; z-index: 1000;
    `;
    modal.innerHTML = `
        <div style="background: var(--bg-surface); border-radius: var(--radius-xl); padding: 2rem; max-width: 400px; box-shadow: var(--shadow-xl);">
            <h3 style="margin-bottom: 1rem; display: flex; align-items: center; gap: 0.5rem;">
                <i data-lucide="keyboard" style="width:20px;height:20px;"></i> Keyboard Shortcuts
            </h3>
            <div style="display: grid; gap: 0.75rem;">
                <div style="display: flex; justify-content: space-between;">
                    <span style="color: var(--text-secondary);">Search</span>
                    <kbd style="background: var(--bg-body); padding: 0.25rem 0.5rem; border-radius: 4px; font-family: monospace;">⌘/Ctrl + K</kbd>
                </div>
                <div style="display: flex; justify-content: space-between;">
                    <span style="color: var(--text-secondary);">Dashboard</span>
                    <kbd style="background: var(--bg-body); padding: 0.25rem 0.5rem; border-radius: 4px; font-family: monospace;">D</kbd>
                </div>
                <div style="display: flex; justify-content: space-between;">
                    <span style="color: var(--text-secondary);">Brainteasers</span>
                    <kbd style="background: var(--bg-body); padding: 0.25rem 0.5rem; border-radius: 4px; font-family: monospace;">B</kbd>
                </div>
                <div style="display: flex; justify-content: space-between;">
                    <span style="color: var(--text-secondary);">Mental Math</span>
                    <kbd style="background: var(--bg-body); padding: 0.25rem 0.5rem; border-radius: 4px; font-family: monospace;">M</kbd>
                </div>
                <div style="display: flex; justify-content: space-between;">
                    <span style="color: var(--text-secondary);">Toggle Theme</span>
                    <kbd style="background: var(--bg-body); padding: 0.25rem 0.5rem; border-radius: 4px; font-family: monospace;">T</kbd>
                </div>
                <div style="display: flex; justify-content: space-between;">
                    <span style="color: var(--text-secondary);">Random Question</span>
                    <kbd style="background: var(--bg-body); padding: 0.25rem 0.5rem; border-radius: 4px; font-family: monospace;">R</kbd>
                </div>
                <div style="display: flex; justify-content: space-between;">
                    <span style="color: var(--text-secondary);">Close</span>
                    <kbd style="background: var(--bg-body); padding: 0.25rem 0.5rem; border-radius: 4px; font-family: monospace;">Esc</kbd>
                </div>
            </div>
            <button onclick="this.closest('#shortcuts-modal').remove()" style="margin-top: 1.5rem; width: 100%; padding: 0.75rem; background: var(--primary); color: white; border: none; border-radius: var(--radius-lg); cursor: pointer; font-weight: 600;">Got it</button>
        </div>
    `;
    modal.addEventListener('click', (e) => {
        if (e.target === modal) modal.remove();
    });
    document.body.appendChild(modal);
    lucide.createIcons();
}

// State
let currentSectionId = null;
let currentUser = null;

// Auth Management
function initializeAuth() {
    const token = localStorage.getItem('token');
    const userData = localStorage.getItem('user');
    
    if (token && userData) {
        try {
            currentUser = JSON.parse(userData);
            showLoggedInState();
        } catch (e) {
            localStorage.removeItem('token');
            localStorage.removeItem('user');
        }
    }
    
    // Setup dropdown toggle
    const avatarBtn = document.getElementById('user-avatar-btn');
    const dropdownMenu = document.getElementById('dropdown-menu');
    
    if (avatarBtn && dropdownMenu) {
        avatarBtn.addEventListener('click', (e) => {
            e.stopPropagation();
            dropdownMenu.classList.toggle('open');
        });
        
        document.addEventListener('click', () => {
            dropdownMenu.classList.remove('open');
        });
    }
}

function showLoggedInState() {
    const loggedOutMenu = document.getElementById('logged-out-menu');
    const loggedInMenu = document.getElementById('logged-in-menu');
    const userNameDisplay = document.getElementById('user-name-display');
    
    if (loggedOutMenu) loggedOutMenu.style.display = 'none';
    if (loggedInMenu) loggedInMenu.style.display = 'block';
    if (userNameDisplay && currentUser) {
        const isPremium = currentUser.subscription_tier === 'premium';
        userNameDisplay.innerHTML = (currentUser.name || currentUser.email.split('@')[0]) + 
            (isPremium ? ' <span class="premium-badge">PRO</span>' : '');
        
        // Hide upgrade link for premium users
        const upgradeLink = document.querySelector('.dropdown-item[href="/pricing"]');
        if (upgradeLink && isPremium) {
            upgradeLink.innerHTML = '<i data-lucide="crown"></i> Premium Active';
            upgradeLink.style.color = 'var(--success)';
            upgradeLink.removeAttribute('href');
        }
    }
    
    lucide.createIcons();
}

function logout() {
    localStorage.removeItem('token');
    localStorage.removeItem('user');
    currentUser = null;
    window.location.reload();
}

// Expose logout globally
window.logout = logout;

// Theme Management
function initializeTheme() {
    const savedTheme = localStorage.getItem('theme') || 'light';
    document.documentElement.setAttribute('data-theme', savedTheme);
    updateThemeIcon(savedTheme);
    
    document.getElementById('theme-toggle').addEventListener('click', toggleTheme);
}

function toggleTheme() {
    const current = document.documentElement.getAttribute('data-theme') || 'light';
    const next = current === 'light' ? 'dark' : 'light';
    document.documentElement.setAttribute('data-theme', next);
    localStorage.setItem('theme', next);
    updateThemeIcon(next);
}

function updateThemeIcon(theme) {
    const darkIcon = document.getElementById('theme-icon-dark');
    const lightIcon = document.getElementById('theme-icon-light');
    if (theme === 'dark') {
        darkIcon.style.display = 'none';
        lightIcon.style.display = 'block';
    } else {
        darkIcon.style.display = 'block';
        lightIcon.style.display = 'none';
    }
}

// Study Mode
let studyMode = localStorage.getItem('studyMode') === 'true';

function toggleStudyMode() {
    studyMode = !studyMode;
    localStorage.setItem('studyMode', studyMode);
    // Re-render current section if on brainteasers
    if (currentSectionId === 5) {
        const section = studyGuideData.sections.find(s => s.id === 5);
        if (section) loadSection(section);
    }
}

// Random Question
window.showRandomQuestion = function() {
    const section = studyGuideData.sections.find(s => s.id === 5);
    if (!section || !section.content.length) return;
    
    const randomItem = section.content[Math.floor(Math.random() * section.content.length)];
    const questionId = `bt-${randomItem.number}`;
    const isCompleted = isQuestionCompleted(questionId);
    
    // Remove existing modal
    document.getElementById('random-q-modal')?.remove();
    
    const modal = document.createElement('div');
    modal.id = 'random-q-modal';
    modal.style.cssText = `
        position: fixed; top: 0; left: 0; right: 0; bottom: 0;
        background: rgba(0,0,0,0.6); display: flex; align-items: center;
        justify-content: center; z-index: 1000; padding: 1rem;
    `;
    modal.onclick = (e) => { if (e.target === modal) modal.remove(); };
    
    let hints = '';
    if (randomItem.hints?.length) {
        hints = `
            <div class="mt-4">
                <button class="btn btn-sm" onclick="this.nextElementSibling.classList.toggle('open')">
                    <i data-lucide="lightbulb" style="width:16px;"></i> Show Hints
                </button>
                <div class="q-details">
                    <ul style="list-style:disc;padding-left:1.5rem;margin-top:0.5rem;">
                        ${randomItem.hints.map(h => `<li>${h}</li>`).join('')}
                    </ul>
                </div>
            </div>`;
    }
    
    modal.innerHTML = `
        <div style="background: var(--bg-surface); border-radius: var(--radius-xl); padding: 2rem; max-width: 700px; width: 100%; max-height: 90vh; overflow-y: auto; box-shadow: var(--shadow-xl);">
            <div style="display: flex; justify-content: space-between; align-items: start; margin-bottom: 1rem;">
                <div>
                    <span style="background: var(--primary-light); color: var(--primary); padding: 0.25rem 0.75rem; border-radius: 9999px; font-size: 0.75rem; font-weight: 600;">${randomItem.category || 'General'}</span>
                    <h3 style="margin-top: 0.5rem; font-size: 1.25rem; font-weight: 700;">Q${randomItem.number}: ${randomItem.title}</h3>
                </div>
                <button onclick="this.closest('#random-q-modal').remove()" style="background: none; border: none; cursor: pointer; padding: 0.5rem;">
                    <i data-lucide="x" style="width:20px;height:20px;"></i>
                </button>
            </div>
            <div style="color: var(--text-secondary); line-height: 1.6;">${formatText(randomItem.question)}</div>
            ${hints}
            <div class="mt-4">
                <button class="btn btn-primary" onclick="this.nextElementSibling.classList.toggle('open')">
                    Show Answer
                </button>
                <div class="q-details">
                    <div style="margin-top: 1rem; padding: 1rem; background: var(--success-light); border-radius: var(--radius-lg);">${formatText(randomItem.answer)}</div>
                </div>
            </div>
            <div style="display: flex; gap: 0.5rem; margin-top: 1.5rem; padding-top: 1rem; border-top: 1px solid var(--border);">
                <button class="btn" onclick="this.closest('#random-q-modal').remove(); showRandomQuestion();">
                    <i data-lucide="shuffle" style="width:16px;"></i> Another Random
                </button>
                <button class="btn ${isCompleted ? 'btn-success' : ''}" onclick="toggleComplete('${questionId}', this)">
                    <i data-lucide="${isCompleted ? 'check-circle' : 'circle'}" style="width:16px;"></i> 
                    ${isCompleted ? 'Completed' : 'Mark Complete'}
                </button>
            </div>
        </div>
    `;
    document.body.appendChild(modal);
    lucide.createIcons();
    if (window.MathJax) MathJax.typesetPromise();
};

// Progress Tracking
function getCompletedQuestions() {
    return JSON.parse(localStorage.getItem('completedQuestions') || '[]');
}

function isQuestionCompleted(questionId) {
    return getCompletedQuestions().includes(questionId);
}

function toggleQuestionCompleted(questionId) {
    const completed = getCompletedQuestions();
    const index = completed.indexOf(questionId);
    if (index > -1) {
        completed.splice(index, 1);
    } else {
        completed.push(questionId);
    }
    localStorage.setItem('completedQuestions', JSON.stringify(completed));
    return index === -1; // returns true if now completed
}

function getProgressStats() {
    const completed = getCompletedQuestions();
    let totalBrainteasers = 0;
    const brainteaserSection = studyGuideData.sections.find(s => s.id === 5);
    if (brainteaserSection) totalBrainteasers = brainteaserSection.content.length;
    
    const completedBrainteasers = completed.filter(id => id.startsWith('bt-')).length;
    return {
        completedBrainteasers,
        totalBrainteasers,
        percentage: totalBrainteasers > 0 ? Math.round((completedBrainteasers / totalBrainteasers) * 100) : 0
    };
}

// Expose for inline handlers
window.toggleComplete = function(questionId, btn) {
    const isNowCompleted = toggleQuestionCompleted(questionId);
    const card = btn.closest('.question-card');
    if (isNowCompleted) {
        card.classList.add('completed');
        btn.innerHTML = '<i data-lucide="check-circle" style="width:16px;"></i> Completed';
        btn.classList.add('btn-success');
    } else {
        card.classList.remove('completed');
        btn.innerHTML = '<i data-lucide="circle" style="width:16px;"></i> Mark Complete';
        btn.classList.remove('btn-success');
    }
    lucide.createIcons();
};

// Expose navigation for inline clicks
window.navigateToSection = function(id) {
    const section = studyGuideData.sections.find(s => s.id === id);
    if (section) {
        // Highlight sidebar
        document.querySelectorAll('.nav-item').forEach(el => el.classList.remove('active'));
        const navItem = document.querySelector(`.nav-item[data-id="${id}"]`);
        if (navItem) navItem.classList.add('active');
        
        loadSection(section);
    }
};

// Navigation Logic
function initializeSidebar() {
    const sidebar = document.getElementById('sidebar');
    const openBtn = document.getElementById('open-sidebar');
    const closeBtn = document.getElementById('close-sidebar');
    const overlay = document.createElement('div');
    overlay.className = 'sidebar-overlay mobile-only';
    document.body.appendChild(overlay);

    function toggleMenu() {
        sidebar.classList.toggle('open');
        overlay.classList.toggle('active');
    }

    openBtn.addEventListener('click', toggleMenu);
    closeBtn.addEventListener('click', toggleMenu);
    overlay.addEventListener('click', toggleMenu);

    // Dashboard Link
    document.getElementById('nav-dashboard').addEventListener('click', (e) => {
        e.preventDefault();
        loadDashboard();
        if (window.innerWidth <= 768) toggleMenu();
    });
}

function renderNavigation() {
    const practiceContainer = document.getElementById('nav-practice-items');
    const resourcesContainer = document.getElementById('nav-resources-items');
    
    // Clear
    practiceContainer.innerHTML = '';
    resourcesContainer.innerHTML = '';

    studyGuideData.sections.forEach(section => {
        // Group Logic
        let targetContainer = null;
        let icon = 'book-open';

        // Practice Group
        if ([1, 3, 4, 5].includes(section.id)) {
            targetContainer = practiceContainer;
            if (section.id === 3) icon = 'calculator'; // Mental Math
            if (section.id === 4) icon = 'binary'; // Sequences
            if (section.id === 5) icon = 'brain-circuit'; // Brainteasers
            if (section.id === 1) icon = 'briefcase'; // Interviews
        } 
        // Resources Group
        else if ([2, 6, 7].includes(section.id)) {
            targetContainer = resourcesContainer;
            if (section.id === 2) icon = 'scale'; // Fermi
            if (section.id === 6) icon = 'library'; // Extras
            if (section.id === 7) icon = 'graduation-cap'; // Courses
        }

        if (targetContainer) {
            const link = document.createElement('a');
            link.href = '#';
            link.className = 'nav-item';
            link.dataset.id = section.id;
            link.innerHTML = `<i data-lucide="${icon}"></i><span>${section.title}</span>`;
            
            link.addEventListener('click', (e) => {
                e.preventDefault();
                document.querySelectorAll('.nav-item').forEach(el => el.classList.remove('active'));
                link.classList.add('active');
                loadSection(section);
                
                // Mobile close
                if (window.innerWidth <= 768) {
                    document.getElementById('sidebar').classList.remove('open');
                    document.querySelector('.sidebar-overlay')?.classList.remove('active');
                }
            });

            targetContainer.appendChild(link);
        }
    });
    
    lucide.createIcons();
}

// Content Rendering
function loadDashboard() {
    document.querySelectorAll('.nav-item').forEach(el => el.classList.remove('active'));
    document.getElementById('nav-dashboard').classList.add('active');
    document.getElementById('page-title').textContent = 'Dashboard';

    // Calculate Stats (exclude mental math from total - only count real interview questions)
    let totalQ = 0;
    let brainteasers = 0;
    let mental = 0;
    
    studyGuideData.sections.forEach(s => {
        if(s.id === 5) brainteasers = s.content.length;
        if(s.id === 3) mental = s.content.length;
        // Exclude mental math (id=3) from total count
        if(s.id === 3) return;
        if(s.id === 1) s.content.forEach(c => totalQ += c.lines.length);
        else totalQ += s.content.length || 0;
    });

    // Random Brainteaser
    const brainteaserSection = studyGuideData.sections.find(s => s.id === 5);
    let dailyChallenge = '';
    if (brainteaserSection && brainteaserSection.content.length > 0) {
        const q = brainteaserSection.content[Math.floor(Math.random() * brainteaserSection.content.length)];
        dailyChallenge = `
            <div class="question-card border-l-4 border-blue-500">
                <div class="q-header">
                    <span class="q-title">💡 Daily Brainteaser: ${q.title}</span>
                    <span class="q-meta">${getCategoryName(q.category)}</span>
                </div>
                <div class="q-body">${formatText(q.question)}</div>
                <button class="btn btn-primary" onclick="this.nextElementSibling.classList.toggle('open')">Show Answer</button>
                <div class="q-details">
                    <div class="prose">${formatText(q.answer)}</div>
                </div>
            </div>
        `;
    }

    const progress = getProgressStats();
    
    const content = `
        <div class="section-container">
            <!-- Welcome Banner -->
            <div class="welcome-banner" style="background: linear-gradient(135deg, var(--primary) 0%, var(--accent) 100%); border-radius: var(--radius-xl); padding: 2rem; margin-bottom: 2rem; color: white; position: relative; overflow: hidden;">
                <div style="position: absolute; top: -50px; right: -50px; width: 200px; height: 200px; background: rgba(255,255,255,0.1); border-radius: 50%;"></div>
                <div style="position: absolute; bottom: -30px; left: 30%; width: 100px; height: 100px; background: rgba(255,255,255,0.05); border-radius: 50%;"></div>
                <h2 style="font-size: 1.75rem; font-weight: 800; margin-bottom: 0.5rem; position: relative;">Ready to ace your interview? 🚀</h2>
                <p style="opacity: 0.9; position: relative;">Master quantitative concepts with ${totalQ} curated problems from top firms.</p>
            </div>

            <div class="stats-grid">
                <div class="stat-card">
                    <div style="display: flex; align-items: center; justify-content: space-between; margin-bottom: 0.5rem;">
                        <div class="stat-label">Interview Questions</div>
                        <i data-lucide="library" style="width: 20px; height: 20px; color: var(--primary); opacity: 0.7;"></i>
                    </div>
                    <div class="stat-value">${totalQ}</div>
                </div>
                <div class="stat-card">
                    <div style="display: flex; align-items: center; justify-content: space-between; margin-bottom: 0.5rem;">
                        <div class="stat-label">Brainteasers</div>
                        <i data-lucide="brain" style="width: 20px; height: 20px; color: var(--accent); opacity: 0.7;"></i>
                    </div>
                    <div class="stat-value">${brainteasers}</div>
                </div>
                <div class="stat-card">
                    <div style="display: flex; align-items: center; justify-content: space-between; margin-bottom: 0.5rem;">
                        <div class="stat-label">Math Drills</div>
                        <i data-lucide="calculator" style="width: 20px; height: 20px; color: var(--success); opacity: 0.7;"></i>
                    </div>
                    <div class="stat-value">${mental}</div>
                </div>
                <div class="stat-card" style="background: linear-gradient(135deg, var(--success-light) 0%, var(--bg-surface) 100%);">
                    <div style="display: flex; align-items: center; justify-content: space-between; margin-bottom: 0.5rem;">
                        <div class="stat-label">Your Progress</div>
                        <i data-lucide="trophy" style="width: 20px; height: 20px; color: var(--success); opacity: 0.7;"></i>
                    </div>
                    <div class="stat-value" style="background: linear-gradient(135deg, var(--success) 0%, #059669 100%); -webkit-background-clip: text; -webkit-text-fill-color: transparent;">${progress.percentage}%</div>
                    <div style="margin-top: 0.75rem; height: 8px; background: var(--border); border-radius: 50px; overflow: hidden;">
                        <div style="height: 100%; width: ${progress.percentage}%; background: linear-gradient(90deg, var(--success) 0%, #34d399 100%); border-radius: 50px; transition: width 0.5s ease;"></div>
                    </div>
                    <div class="text-xs text-secondary mt-2">${progress.completedBrainteasers} of ${progress.totalBrainteasers} completed</div>
                </div>
            </div>

            ${dailyChallenge}

            <div class="flex items-center justify-between mt-8 mb-4">
                <h3 style="font-size: 1.25rem; font-weight: 700; color: var(--text-primary);">Quick Start</h3>
                <button class="btn btn-primary" onclick="showRandomQuestion()" style="gap: 0.5rem;">
                    <i data-lucide="shuffle" style="width:18px; height:18px;"></i> Random Question
                </button>
            </div>
            <div class="stats-grid" style="grid-template-columns: repeat(auto-fit, minmax(280px, 1fr));">
                <div class="quick-start-card" onclick="navigateToSection(1)" style="background: var(--bg-surface); border: 1px solid var(--border); border-radius: var(--radius-xl); padding: 1.5rem; cursor: pointer; transition: all 0.25s ease; position: relative; overflow: hidden;">
                    <div style="width: 48px; height: 48px; background: linear-gradient(135deg, #dbeafe 0%, #bfdbfe 100%); border-radius: 12px; display: flex; align-items: center; justify-content: center; margin-bottom: 1rem;">
                        <i data-lucide="briefcase" style="width: 24px; height: 24px; color: #2563eb;"></i>
                    </div>
                    <h4 style="font-weight: 700; font-size: 1.1rem; margin-bottom: 0.5rem; color: var(--text-primary);">Real Interviews</h4>
                    <p style="color: var(--text-secondary); font-size: 0.875rem; line-height: 1.5;">Practice with actual questions from top quant firms.</p>
                </div>
                
                <div class="quick-start-card" onclick="navigateToSection(3)" style="background: var(--bg-surface); border: 1px solid var(--border); border-radius: var(--radius-xl); padding: 1.5rem; cursor: pointer; transition: all 0.25s ease; position: relative; overflow: hidden;">
                    <div style="width: 48px; height: 48px; background: linear-gradient(135deg, #d1fae5 0%, #a7f3d0 100%); border-radius: 12px; display: flex; align-items: center; justify-content: center; margin-bottom: 1rem;">
                        <i data-lucide="calculator" style="width: 24px; height: 24px; color: #059669;"></i>
                    </div>
                    <h4 style="font-weight: 700; font-size: 1.1rem; margin-bottom: 0.5rem; color: var(--text-primary);">Mental Math</h4>
                    <p style="color: var(--text-secondary); font-size: 0.875rem; line-height: 1.5;">Speed drills to boost your arithmetic accuracy.</p>
                </div>

                <div class="quick-start-card" onclick="navigateToSection(4)" style="background: var(--bg-surface); border: 1px solid var(--border); border-radius: var(--radius-xl); padding: 1.5rem; cursor: pointer; transition: all 0.25s ease; position: relative; overflow: hidden;">
                    <div style="width: 48px; height: 48px; background: linear-gradient(135deg, #ede9fe 0%, #ddd6fe 100%); border-radius: 12px; display: flex; align-items: center; justify-content: center; margin-bottom: 1rem;">
                        <i data-lucide="binary" style="width: 24px; height: 24px; color: #7c3aed;"></i>
                    </div>
                    <h4 style="font-weight: 700; font-size: 1.1rem; margin-bottom: 0.5rem; color: var(--text-primary);">Sequences</h4>
                    <p style="color: var(--text-secondary); font-size: 0.875rem; line-height: 1.5;">Identify patterns in numerical sequences.</p>
                </div>

                <div class="quick-start-card" onclick="navigateToSection(5)" style="background: var(--bg-surface); border: 1px solid var(--border); border-radius: var(--radius-xl); padding: 1.5rem; cursor: pointer; transition: all 0.25s ease; position: relative; overflow: hidden;">
                    <div style="width: 48px; height: 48px; background: linear-gradient(135deg, #ffedd5 0%, #fed7aa 100%); border-radius: 12px; display: flex; align-items: center; justify-content: center; margin-bottom: 1rem;">
                        <i data-lucide="lightbulb" style="width: 24px; height: 24px; color: #ea580c;"></i>
                    </div>
                    <h4 style="font-weight: 700; font-size: 1.1rem; margin-bottom: 0.5rem; color: var(--text-primary);">Brainteasers</h4>
                    <p style="color: var(--text-secondary); font-size: 0.875rem; line-height: 1.5;">Logic puzzles and probability problems.</p>
                </div>
            </div>
        </div>
    `;
    
    document.getElementById('content-area').innerHTML = content;
    lucide.createIcons();
}

function loadSection(section) {
    currentSectionId = section.id;
    document.getElementById('page-title').textContent = section.title;
    const container = document.getElementById('content-area');
    container.innerHTML = '<div class="section-container" id="inner-content"></div>';
    const inner = document.getElementById('inner-content');

    // Render based on ID
    if (section.id === 5) renderBrainteasers(section.content, inner);
    else if (section.id === 6) renderExtras(section.content, inner);
    else if (section.id === 7) renderCourses(section.content, inner);
    else if (section.id === 1) renderInterviews(section.content, inner);
    else renderSimpleList(section.content, inner);

    lucide.createIcons();
    if (window.MathJax) MathJax.typesetPromise();
}

// Renderers
function renderBrainteasers(items, container) {
    // Pagination settings
    const PAGE_SIZE = 10;
    let currentPage = 0;
    let selectedCategory = 'all';
    
    // Group by category
    const grouped = {};
    items.forEach(item => {
        let cat = item.category || 'General';
        cat = getCategoryName(cat);
        if (!grouped[cat]) grouped[cat] = [];
        grouped[cat].push(item);
    });
    
    const categories = Object.keys(grouped).sort();
    const progress = getProgressStats();
    
    const getFilteredItems = () => {
        const allItems = [];
        const catsToShow = selectedCategory === 'all' ? categories : [selectedCategory];
        catsToShow.forEach(cat => {
            if (grouped[cat]) {
                grouped[cat].forEach(item => {
                    allItems.push({ ...item, displayCategory: cat });
                });
            }
        });
        return allItems;
    };
    
    const renderPage = () => {
        const filteredItems = getFilteredItems();
        const totalPages = Math.ceil(filteredItems.length / PAGE_SIZE);
        if (currentPage >= totalPages) currentPage = Math.max(0, totalPages - 1);
        
        container.innerHTML = '';
        
        // Stats header with filter and progress
        const statsDiv = document.createElement('div');
        statsDiv.className = 'mb-6 p-4 bg-blue-50 rounded-lg';
        statsDiv.innerHTML = `
            <div class="flex items-center justify-between flex-wrap gap-3 mb-3">
                <div class="flex items-center gap-4 flex-wrap">
                    <span class="text-sm text-blue-800">
                        <strong>${filteredItems.length}</strong> brainteasers
                    </span>
                    <span class="text-sm text-green-600">
                        <i data-lucide="check-circle" style="width:14px;display:inline;vertical-align:middle;"></i>
                        ${progress.completedBrainteasers} completed (${progress.percentage}%)
                    </span>
                    <select id="category-filter" class="text-sm border rounded-lg px-3 py-1.5 bg-white">
                        <option value="all">All Categories</option>
                        ${categories.map(c => `<option value="${c}" ${selectedCategory === c ? 'selected' : ''}>${c} (${grouped[c].length})</option>`).join('')}
                    </select>
                </div>
                <span class="text-sm text-blue-600">
                    Page ${currentPage + 1} of ${totalPages}
                </span>
            </div>
            <div class="h-2 bg-gray-200 rounded-full overflow-hidden">
                <div class="h-full bg-gradient-to-r from-green-400 to-green-600 transition-all" style="width: ${progress.percentage}%"></div>
            </div>
        `;
        container.appendChild(statsDiv);
        
        // Category filter event
        container.querySelector('#category-filter').addEventListener('change', (e) => {
            selectedCategory = e.target.value;
            currentPage = 0;
            renderPage();
        });
        
        const start = currentPage * PAGE_SIZE;
        const end = Math.min(start + PAGE_SIZE, filteredItems.length);
        const pageItems = filteredItems.slice(start, end);
        
        let currentCat = null;
        
        pageItems.forEach(item => {
            // Add category header if changed
            if (item.displayCategory !== currentCat) {
                currentCat = item.displayCategory;
                const catHeader = document.createElement('h2');
                catHeader.className = 'text-xl font-bold mb-4 mt-6 pb-2 border-b border-gray-200 text-blue-800';
                catHeader.innerHTML = `<i data-lucide="tag" class="inline-block w-5 h-5 mr-2"></i>${currentCat}`;
                container.appendChild(catHeader);
            }
            
            const questionId = `bt-${item.number}`;
            const isCompleted = isQuestionCompleted(questionId);
            
            const el = document.createElement('div');
            el.className = 'question-card' + (isCompleted ? ' completed' : '');
            
            let hints = '';
            if (item.hints?.length) {
                hints = `
                    <div class="mt-4">
                        <button class="btn btn-sm" onclick="this.nextElementSibling.classList.toggle('open')">
                            <i data-lucide="lightbulb" style="width:16px;"></i> Show Hints
                        </button>
                        <div class="q-details">
                            <ul class="list-disc pl-5">
                                ${item.hints.map(h => `<li>${h}</li>`).join('')}
                            </ul>
                        </div>
                    </div>`;
            }

            el.innerHTML = `
                <div class="q-header">
                    <span class="q-title">Q${item.number}: ${item.title}</span>
                    <button class="btn btn-sm ${isCompleted ? 'btn-success' : ''}" onclick="toggleComplete('${questionId}', this)">
                        <i data-lucide="${isCompleted ? 'check-circle' : 'circle'}" style="width:16px;"></i> 
                        ${isCompleted ? 'Completed' : 'Mark Complete'}
                    </button>
                </div>
                <div class="q-body">${formatText(item.question)}</div>
                
                ${item.companies && item.companies.length > 0 ? `
                <div class="mt-3 flex flex-wrap gap-2">
                    ${item.companies.map(c => {
                        if(c.startsWith('http')) return `<a href="${c}" target="_blank" class="text-xs bg-blue-50 text-blue-600 px-2 py-1 rounded hover:underline">Source Link</a>`;
                        return `<span class="text-xs bg-purple-100 text-purple-700 px-2 py-1 rounded font-medium">${c}</span>`;
                    }).join('')}
                </div>` : ''}

                ${hints}
                <div class="mt-4 flex gap-2 flex-wrap">
                    <button class="btn btn-primary" onclick="this.nextElementSibling.classList.toggle('open')">
                        Show Answer
                    </button>
                    <div class="q-details">
                        <div class="prose">${formatText(item.answer)}</div>
                    </div>
                </div>
            `;
            container.appendChild(el);
        });
        
        // Pagination controls
        const controls = document.createElement('div');
        controls.className = 'flex justify-between items-center mt-8 pt-4 border-t border-gray-200';
        controls.innerHTML = `
            <button class="btn" ${currentPage === 0 ? 'disabled style="opacity:0.5;cursor:not-allowed;"' : ''} id="prev-btn">
                <i data-lucide="chevron-left" style="width:16px;"></i> Previous
            </button>
            <span class="text-sm text-secondary">Page ${currentPage + 1} of ${totalPages}</span>
            <button class="btn" ${currentPage >= totalPages - 1 ? 'disabled style="opacity:0.5;cursor:not-allowed;"' : ''} id="next-btn">
                Next <i data-lucide="chevron-right" style="width:16px;"></i>
            </button>
        `;
        container.appendChild(controls);
        
        // Event listeners
        const prevBtn = container.querySelector('#prev-btn');
        const nextBtn = container.querySelector('#next-btn');
        
        if (prevBtn && currentPage > 0) {
            prevBtn.addEventListener('click', () => {
                currentPage--;
                renderPage();
                container.scrollIntoView({ behavior: 'smooth', block: 'start' });
            });
        }
        
        if (nextBtn && currentPage < totalPages - 1) {
            nextBtn.addEventListener('click', () => {
                currentPage++;
                renderPage();
                container.scrollIntoView({ behavior: 'smooth', block: 'start' });
            });
        }
        
        lucide.createIcons();
        if (window.MathJax) MathJax.typesetPromise();
    };
    
    renderPage();
}

function renderExtras(items, container) {
    // Items are grouped by type (fermi, kb, games)
    items.forEach(group => {
        const title = document.createElement('h2');
        title.className = 'text-xl font-bold mb-4 mt-6';
        title.textContent = group.title;
        container.appendChild(title);

        if (group.type === 'fermi') {
            group.items.forEach(q => {
                const el = document.createElement('div');
                el.className = 'question-card';
                el.innerHTML = `
                    <div class="q-header"><span class="q-title">${q.title}</span></div>
                    <a href="${q.url}" target="_blank" class="btn btn-sm">Source Link <i data-lucide="external-link" style="width:14px; margin-left:4px;"></i></a>
                `;
                container.appendChild(el);
            });
        } else if (group.type === 'kb') {
            group.items.forEach(art => {
                const el = document.createElement('div');
                el.className = 'question-card';
                const id = 'kb-' + Math.random().toString(36).substr(2, 9);
                el.innerHTML = `
                    <div class="q-header">
                        <span class="q-title hover:text-blue-600 cursor-pointer" onclick="document.getElementById('${id}').classList.toggle('open')">
                            ${art.title}
                        </span>
                    </div>
                    <div id="${id}" class="q-details">
                        <div class="prose text-sm whitespace-pre-wrap">${formatText(art.content)}</div>
                        <a href="${art.url}" target="_blank" class="block mt-4 text-blue-600 text-sm">Read original</a>
                    </div>
                `;
                container.appendChild(el);
            });
        } else {
            // Games & Assessments
            const grid = document.createElement('div');
            grid.className = 'stats-grid'; // Reuse grid layout
            group.items.forEach(g => {
                const el = document.createElement('div');
                el.className = 'stat-card';
                el.innerHTML = `
                    <div class="font-bold mb-2">${g.title}</div>
                    <p class="text-sm text-secondary mb-4">${g.description || g.instructions || 'Interactive Resource'}</p>
                    <a href="${g.url}" target="_blank" class="btn btn-primary w-full justify-center">Launch</a>
                `;
                grid.appendChild(el);
            });
            container.appendChild(grid);
        }
    });
}

function renderCourses(courses, container) {
    const grid = document.createElement('div');
    grid.className = 'stats-grid';
    
    courses.forEach(c => {
        const el = document.createElement('div');
        el.className = 'stat-card';
        const lessons = c.lessons ? `<div class="text-xs text-secondary mb-4">${c.lessons.length} Lessons</div>` : '';
        
        el.innerHTML = `
            <div class="font-bold text-lg mb-2">${c.title}</div>
            ${lessons}
            <a href="${c.url}" target="_blank" class="btn btn-sm w-full justify-center">View Course</a>
        `;
        grid.appendChild(el);
    });
    container.appendChild(grid);
}

function renderInterviews(companies, container) {
    companies.forEach(co => {
        const el = document.createElement('div');
        el.className = 'question-card';
        el.innerHTML = `
            <div class="q-header"><span class="q-title">${co.name}</span></div>
            <div class="q-body">
                <ul class="list-none space-y-2">
                    ${co.lines.map(l => `<li class="p-2 bg-gray-50 rounded">${l}</li>`).join('')}
                </ul>
            </div>
        `;
        container.appendChild(el);
    });
}

function renderSimpleList(items, container) {
    // Pagination for large lists (Mental Math)
    const PAGE_SIZE = 50;
    let currentPage = 0;
    
    const wrapper = document.createElement('div');
    
    const renderPage = () => {
        const start = currentPage * PAGE_SIZE;
        const end = start + PAGE_SIZE;
        const pageItems = items.slice(start, end);
        
        wrapper.innerHTML = '';
        pageItems.forEach(item => {
            const el = document.createElement('div');
            el.className = 'question-card py-3 mb-2'; // Compact
            el.innerHTML = `<div class="font-mono text-lg">${item}</div>`;
            wrapper.appendChild(el);
        });
        
        // Controls
        const controls = document.createElement('div');
        controls.className = 'flex justify-between items-center mt-4';
        controls.innerHTML = `
            <button class="btn" ${currentPage === 0 ? 'disabled' : ''} id="prev-btn">Previous</button>
            <span class="text-sm text-secondary">Page ${currentPage + 1} of ${Math.ceil(items.length / PAGE_SIZE)}</span>
            <button class="btn" ${end >= items.length ? 'disabled' : ''} id="next-btn">Next</button>
        `;
        wrapper.appendChild(controls);
        
        wrapper.querySelector('#prev-btn')?.addEventListener('click', () => { currentPage--; renderPage(); container.scrollTop = 0; });
        wrapper.querySelector('#next-btn')?.addEventListener('click', () => { currentPage++; renderPage(); container.scrollTop = 0; });
        
        lucide.createIcons();
    };

    renderPage();
    container.appendChild(wrapper);
}

// Helpers
function getCategoryName(cat) {
    const categoryMap = {
        // Probability & Stats
        'Probability': 'Probability & Statistics',
        'Probability and Statistics Theory': 'Probability & Statistics',
        '概率': 'Probability & Statistics',
        
        // Logic & Reasoning
        'Logical': 'Logic & Reasoning',
        'Reasoning': 'Logic & Reasoning',
        'Out of the Box': 'Lateral Thinking',
        
        // Math & Algebra
        'Math': 'General Math',
        'Math Questions': 'General Math',
        'Linear Algebra': 'Linear Algebra',
        'Calculus': 'Calculus',
        'Geometry': 'Geometry',
        'Modular': 'Number Theory',
        'Simplification': 'Arithmetic',
        'Summation': 'Arithmetic',
        'Symmetry': 'Geometry',
        
        // Finance & Coding
        'Finance': 'Finance',
        'Option Theory': 'Finance',
        'Programming': 'Programming',
        
        // Others
        'General': 'General'
    };
    return categoryMap[cat] || cat;
}

function formatText(text) {
    if (!text) return '';
    return text.replace(/\n/g, '<br>').replace(/\\\[(.*?)\\\]/g, '$$$$$1$$$$').replace(/\\\((.*?)\\\)/g, '$$$1$$');
}

function handleSearch(query) {
    if (!query || query.length < 2) {
        // Restore current view on empty/short query
        loadDashboard();
        return; 
    }
    
    const q = query.toLowerCase();
    const container = document.getElementById('content-area');
    let totalResults = 0;
    
    container.innerHTML = '';
    
    // Search brainteasers (have titles and content)
    const brainteasers = studyGuideData.sections.find(s => s.id === 5)?.content || [];
    const brainResults = brainteasers.filter(b => 
        (b.title && b.title.toLowerCase().includes(q)) ||
        (b.question && b.question.toLowerCase().includes(q)) ||
        (b.company && b.company.toLowerCase().includes(q)) ||
        (b.category && b.category.toLowerCase().includes(q))
    );
    
    if (brainResults.length > 0) {
        const header = document.createElement('h3');
        header.className = 'mb-4';
        header.textContent = `Brainteasers (${brainResults.length})`;
        container.appendChild(header);
        renderBrainteasers(brainResults, container);
        totalResults += brainResults.length;
    }
    
    // Search sequences
    const sequences = studyGuideData.sections.find(s => s.id === 4)?.content || [];
    const seqResults = sequences.filter(s =>
        (s.title && s.title.toLowerCase().includes(q)) ||
        (s.sequence && s.sequence.toLowerCase().includes(q))
    );
    
    if (seqResults.length > 0) {
        const header = document.createElement('h3');
        header.className = 'mb-4 mt-6';
        header.textContent = `Sequences (${seqResults.length})`;
        container.appendChild(header);
        totalResults += seqResults.length;
    }
    
    // Show summary at top
    const summary = document.createElement('div');
    summary.className = 'mb-4 text-secondary text-sm';
    summary.textContent = totalResults > 0 
        ? `Found ${totalResults} result${totalResults !== 1 ? 's' : ''} for "${query}"`
        : `No results found for "${query}"`;
    container.insertBefore(summary, container.firstChild);
    
    const title = document.createElement('h2');
    title.className = 'text-xl font-bold mb-2';
    title.textContent = 'Search Results';
    container.insertBefore(title, container.firstChild);
    
    document.getElementById('page-title').textContent = 'Search Results';
    lucide.createIcons();
    if (window.MathJax) MathJax.typesetPromise();
}

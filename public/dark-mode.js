/**
 * Centralized Dark Mode System for CamFlea
 * This script handles dark mode initialization and toggling across all pages
 * Excludes: Admin dashboard, Login/Signup pages
 */

(function() {
    'use strict';

    // Check if current page should have dark mode
    function shouldEnableDarkMode() {
        const currentPath = window.location.pathname.toLowerCase();
        
        // Exclude admin pages
        if (currentPath.includes('/admin/')) {
            return false;
        }
        
        // Exclude login and signup pages
        const excludedPages = [
            'login_page.html',
            'signup_page.html',
            'auth.html',
            'index.html', // Landing page
            'forgot_password.html',
            'reset_password.html',
            'emailotp.html',
            'mfa.html'
        ];
        
        for (const page of excludedPages) {
            if (currentPath.includes(page.toLowerCase())) {
                return false;
            }
        }
        
        return true;
    }

    // Apply dark mode immediately to prevent flash
    function applyDarkModeImmediately() {
        if (!shouldEnableDarkMode()) {
            return;
        }

        const isDarkMode = localStorage.getItem('darkMode') === 'true';
        if (isDarkMode) {
            document.documentElement.classList.add('dark-mode');
            if (document.body) {
                document.body.classList.add('dark-mode');
            }
        }
    }

    // Toggle dark mode
    window.toggleDarkMode = function() {
        if (!shouldEnableDarkMode()) {
            return;
        }

        const body = document.body;
        body.classList.toggle('dark-mode');
        const isDarkMode = body.classList.contains('dark-mode');
        localStorage.setItem('darkMode', isDarkMode);
    };

    // Initialize dark mode on page load
    function initDarkMode() {
        if (!shouldEnableDarkMode()) {
            return;
        }

        const isDarkMode = localStorage.getItem('darkMode') === 'true';
        if (isDarkMode) {
            document.body.classList.add('dark-mode');
        }

        // Update toggle switch if it exists
        const toggle = document.getElementById('darkModeToggle');
        if (toggle) {
            toggle.checked = isDarkMode;
        }
    }

    // Apply dark mode immediately (before DOM loads)
    applyDarkModeImmediately();

    // Initialize when DOM is ready
    if (document.readyState === 'loading') {
        document.addEventListener('DOMContentLoaded', initDarkMode);
    } else {
        initDarkMode();
    }

})();

notification-listener.js.txt
// Shared notification listener setup for all pages
// This ensures notifications work on any page, not just main.html

(async () => {
    // Only run once per page load
    if (window.notificationListenerInitialized) {
        console.log('Notification listener already initialized');
        return;
    }
    window.notificationListenerInitialized = true;

    // Ensure Supabase is available
    if (!window.supabase) {
        console.warn('Supabase not available yet, waiting...');
        setTimeout(arguments.callee, 1000);
        return;
    }

    try {
        const supabaseUrl = 'https://wuhgqjeijmxsgvnykttj.supabase.co';
        const supabaseKey = 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6Ind1aGdxamVpam14c2d2bnlrdHRqIiwicm9sZSI6ImFub24iLCJpYXQiOjE3NDI4MjkzMDQsImV4cCI6MjA1ODQwNTMwNH0._lZy7CE2A8HM1hatjGYrMR8QAUi8nk4L_EuV7Fojhwg';
        const supabaseClient = window.supabase.createClient(supabaseUrl, supabaseKey);

        // Get logged in student ID
        const { data: sessionData } = await supabaseClient.auth.getSession();
        if (!sessionData || !sessionData.session) {
            console.warn('No active session, notification listener skipped');
            return;
        }

        const userEmail = sessionData.session.user.email;
        const { data: student } = await supabaseClient
            .from('student')
            .select('stud_id')
            .eq('stud_email', userEmail)
            .single();

        if (!student) {
            console.warn('Student not found, notification listener skipped');
            return;
        }

        const loggedInStudId = student.stud_id;
        console.log('Notification listener initialized for student:', loggedInStudId);

        // Subscribe to notifications
        supabaseClient
            .channel(`public:notifications:${loggedInStudId}`)
            .on(
                'postgres_changes',
                {
                    event: 'INSERT',
                    schema: 'public',
                    table: 'notifications',
                    filter: `receiver_id=eq.${loggedInStudId}`
                },
                (payload) => {
                    console.log('New notification received on this page:', payload);

                    // Play notification sound if element exists
                    try {
                        let audioEl = document.getElementById('notificationSound');
                        // If audio element doesn't exist on this page, create one
                        if (!audioEl) {
                            audioEl = document.createElement('audio');
                            audioEl.id = 'notificationSound';
                            audioEl.src = 'sound_effects/notif-soundeffect.mp3';
                            audioEl.preload = 'auto';
                            document.body.appendChild(audioEl);
                        }
                        audioEl.currentTime = 0;
                        const playPromise = audioEl.play();
                        if (playPromise && typeof playPromise.catch === 'function') {
                            playPromise.catch(err => {
                                console.warn('Notification audio play blocked:', err);
                            });
                        }
                    } catch (err) {
                        console.warn('Error playing notification sound:', err);
                    }

                    // Update badge counter in localStorage
                    try {
                        let currentCount = parseInt(localStorage.getItem('notificationCounter') || '0');
                        currentCount = (currentCount || 0) + 1;
                        localStorage.setItem('notificationCounter', currentCount);
                        console.log('Notification counter incremented to:', currentCount);

                        // Try to update badge if page has one
                        const badge = document.getElementById('notificationBadge');
                        if (badge && currentCount > 0) {
                            badge.style.display = 'inline-block';
                            badge.textContent = currentCount;
                            console.log('Badge updated with count:', currentCount);
                        }
                    } catch (err) {
                        console.warn('Error updating notification counter:', err);
                    }
                }
            )
            .subscribe();

        console.log('Subscribed to notifications for student:', loggedInStudId);
    } catch (err) {
        console.error('Error initializing notification listener:', err);
    }
})();
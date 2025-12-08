// Shared notification listener setup for all pages
// This ensures notifications work on any page, not just main.html

(async () => {
    // Only run once per page load
    if (window.notificationListenerInitialized) {
        console.log('Notification listener already initialized');
        return;
    }
    window.notificationListenerInitialized = true;

    // Ensure Supabase is available - wait a bit if not ready yet
    let retries = 0;
    while (!window.supabase && retries < 10) {
        console.warn('Supabase not available yet, waiting... (attempt', retries + 1, '/10)');
        await new Promise(resolve => setTimeout(resolve, 100));
        retries++;
    }

    if (!window.supabase) {
        console.error('Supabase client failed to initialize after retries, notification listener skipped');
        return;
    }

    try {
        const supabaseClient = window.supabase;

        // Ensure supabaseClient is valid and has auth method
        if (!supabaseClient || !supabaseClient.auth) {
            console.warn('Supabase client not properly initialized, notification listener skipped');
            return;
        }

        // Get logged in student ID
        const { data: sessionData, error: sessionError } = await supabaseClient.auth.getSession();
        if (sessionError || !sessionData || !sessionData.session) {
            console.warn('No active session, notification listener skipped');
            return;
        }

        const userEmail = sessionData.session.user.email;
        const accessToken = sessionData.session.access_token;
        console.log('Notification listener initialized for user:', userEmail);

        // We don't need to query the student table anymore - backend handles authentication via JWT
        // All operations will use the access token for authentication

        // On login, fetch unread notification count from backend to restore badge for notifications received while logged out
        try {
            // FIRST: Check if user marked notifications as read in previous session
            const markedAsRead = localStorage.getItem('notificationsMarkedAsRead') === 'true';
            if (markedAsRead) {
                console.log('Notifications were already marked as read in previous session - skipping restoration');
                // Don't restore badge if user previously cleared it
            } else {
                // Only fetch from backend if not previously marked as read
                const { data: { session } } = await supabaseClient.auth.getSession();
                if (session && session.access_token) {
                    const response = await fetch('/notifications', {
                        method: 'GET',
                        headers: {
                            'Authorization': `Bearer ${session.access_token}`
                        }
                    });

                    if (response.ok) {
                        const result = await response.json();
                        if (result.success && result.notifications && Array.isArray(result.notifications)) {
                            // Count unread notifications
                            const unreadCount = result.notifications.filter(n => !n.is_read).length;
                            
                            // Only restore counter if there are actually unread notifications
                            if (unreadCount > 0) {
                                // Clear the "marked as read" flag since we're restoring real unread notifications
                                localStorage.removeItem('notificationsMarkedAsRead');
                                // Set the actual count
                                localStorage.setItem('notificationCounter', unreadCount);
                                console.log('Restored notification counter from backend:', unreadCount);

                                // Try to update badge immediately if it exists on this page
                                const badge = document.getElementById('notificationBadge');
                                if (badge) {
                                    badge.style.display = 'inline-block';
                                    badge.textContent = unreadCount;
                                    console.log('Notification badge restored with count:', unreadCount);
                                }
                            } else {
                                // No unread notifications, clear the flags
                                localStorage.removeItem('notificationCounter');
                                console.log('No unread notifications to restore');
                            }
                        }
                    } else {
                        console.warn('Failed to fetch notifications on login:', response.status);
                    }
                }
            }
        } catch (err) {
            console.error('Error fetching notifications on login:', err);
        }

        // If main page is active it already handles realtime + sounds; avoid duplicates there
        if (window.notificationHubActive) {
            console.log('Notification hub already active in parent page; skipping extra realtime listener');
            return;
        }

        // Fallback realtime listener for pages without the main hub (keeps badge/sound working anywhere)
        const loggedInStudId = localStorage.getItem('stud_id');
        if (!loggedInStudId) {
            console.warn('stud_id not found in localStorage; skipping realtime notification listener');
            return;
        }

        const notificationChannel = supabaseClient
            .channel('public:notifications')
            .on(
                'postgres_changes',
                {
                    event: 'INSERT',
                    schema: 'public',
                    table: 'notifications',
                    filter: `receiver_id=eq.${loggedInStudId}`
                },
                async (payload) => {
                    const newNotification = payload.new;
                    if (!newNotification) return;

                    // Skip self-sent message notifications
                    if (newNotification.type === 'message' && newNotification.sender_id && String(newNotification.sender_id) === String(loggedInStudId)) {
                        return;
                    }

                    // Increment counter in localStorage
                    let count = parseInt(localStorage.getItem('notificationCounter') || '0', 10);
                    count += 1;
                    localStorage.setItem('notificationCounter', count);

                    // Update badge if present
                    const badge = document.getElementById('notificationBadge');
                    if (badge) {
                        badge.style.display = 'inline-block';
                        badge.textContent = count;
                    }

                    // Play notification sound (lightweight singleton)
                    try {
                        if (!window._sharedNotifAudio) {
                            window._sharedNotifAudio = new Audio('sound_effects/notif-soundeffect.mp3');
                        }
                        const audio = window._sharedNotifAudio;
                        audio.currentTime = 0;
                        audio.play().catch(err => console.warn('Could not play notification sound (fallback listener):', err));
                    } catch (err) {
                        console.warn('Error playing notification sound (fallback listener):', err);
                    }
                }
            )
            .subscribe();

        console.log('Fallback realtime notification listener active for stud_id:', loggedInStudId);
    } catch (err) {
        console.error('Error initializing notification listener:', err);
    }
})();

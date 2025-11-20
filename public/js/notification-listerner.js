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
        const supabaseUrl = process.env.SUPABASE_URL;
        const supabaseKey = process.env.SUPABASE_KEY;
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

        // On login, fetch unread notification count from backend to restore badge for notifications received while logged out
        try {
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
                        if (unreadCount > 0) {
                            // Store the unread count in localStorage so the badge displays
                            localStorage.setItem('notificationCounter', unreadCount);
                            console.log('Restored ' + unreadCount + ' unread notifications from database on login');

                            // Try to update badge immediately if it exists on this page
                            const badge = document.getElementById('notificationBadge');
                            if (badge) {
                                badge.style.display = 'inline-block';
                                badge.textContent = unreadCount;
                                console.log('Notification badge initialized with count:', unreadCount);
                            }
                        }
                    }
                } else {
                    console.warn('Failed to fetch notifications on login:', response.status);
                }
            }
        } catch (err) {
            console.error('Error fetching notifications on login:', err);
        }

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

                    // Update badge counter in localStorage (only if notification panel is closed)
                    try {
                        // Check if we can access notificationPanelIsOpen from main.html
                        const isNotificationPanelOpen = window.notificationPanelIsOpen || false;
                        
                        if (!isNotificationPanelOpen) {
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

// Helper function to determine program/department from course
function getProgramFromCourse(course) {
    if (course.includes('Nursing') || course.includes('Midwifery')) {
        return 'CAHS';
    } else if (course.includes('Accountancy') || course.includes('Business Administration') || course.includes('Customs Administration')) {
        return 'CBA';
    } else if (course.includes('Computer Science') || course.includes('Entertainment and Multimedia Computing') || course.includes('Information Technology')) {
        return 'CCS';
    } else if (course.includes('Communication') || course.includes('Education') || course.includes('Physical Education') || course.includes('Teacher Certificate Program')) {
        return 'CEAS';
    } else if (course.includes('Hospitality Management') || course.includes('Tourism Management')) {
        return 'CHTM';
    }
    return '';
}

// Function to update program logo based on department
function updateProgramLogo(program) {
    const programLogo = document.getElementById('programLogo');
    if (!programLogo || !program) return;

    const programName = program.toLowerCase().trim();
    let programImagePath = '';

    switch (programName) {
        case 'ccs':
            programImagePath = '../../Program_images/ccs.png';
            break;
        case 'cba':
            programImagePath = '../../Program_images/cba.png';
            break;
        case 'chtm':
            programImagePath = '../../Program_images/chtm.png';
            break;
        case 'cahs':
            programImagePath = '../../Program_images/cahs.png';
            break;
        case 'ceas':
            programImagePath = '../../Program_images/ceas.png';
            break;
    }

    if (programImagePath) {
        programLogo.src = programImagePath;
        programLogo.style.display = 'block';
    }
}

// Function to update program display when course changes
function updateProgramOnChange() {
    const courseEdit = document.getElementById('courseEdit');
    const userProgramDisplay = document.getElementById('userProgram');
    const program = getProgramFromCourse(courseEdit.value);
    // Update the display element to show the calculated program
    if (userProgramDisplay) {
        userProgramDisplay.textContent = program;
    }
    // Also update the logo preview
    updateProgramLogo(program);
}

// Strip ordinal suffix for display-only use (keeps stored value intact)
function stripOrdinalSuffix(value) {
    if (!value) return '';
    return value.toString().replace(/\s*(st|nd|rd|th)$/i, '');
}

function setYearLevelPlainDisplay() {
    const yearLevelEdit = document.getElementById('yearLevelEdit');
    if (!yearLevelEdit) return;
    Array.from(yearLevelEdit.options).forEach(opt => {
        if (!opt.dataset.originalText) opt.dataset.originalText = opt.textContent;
        opt.textContent = stripOrdinalSuffix(opt.dataset.originalText);
    });
    // Preserve current selection
    const currentValue = yearLevelEdit.value;
    if (currentValue) yearLevelEdit.value = currentValue;
}

function restoreYearLevelDisplayText() {
    const yearLevelEdit = document.getElementById('yearLevelEdit');
    if (!yearLevelEdit) return;
    Array.from(yearLevelEdit.options).forEach(opt => {
        if (opt.dataset.originalText) {
            opt.textContent = opt.dataset.originalText;
        }
    });
}

function handleYearLevelChangePlain() {
    setYearLevelPlainDisplay();
}

function enableEditing() {
    const container = document.querySelector('.bio-container');
    const display = document.getElementById('bioDisplay');
    const editor = document.getElementById('bioEdit');
    const saveButton = document.getElementById('saveBioButton');

    container.classList.add('editing');
    editor.value = display.textContent;
    editor.style.height = 'auto';
    editor.style.minHeight = '80px';
    editor.focus();
    saveButton.classList.remove('hidden'); // Show the Save button

    editor.setSelectionRange(0, editor.value.length);
    updateCounter(); // Update character count immediately when editing starts
}

function saveBio() {
    const container = document.querySelector('.bio-container');
    const display = document.getElementById('bioDisplay');
    const editor = document.getElementById('bioEdit');
    const saveButton = document.getElementById('saveBioButton');

    const newBio = editor.value.substring(0, 500);
    console.log('Saving bio:', newBio); // Debugging: Log the bio being saved
    display.textContent = newBio;
    container.classList.remove('editing');
    saveButton.classList.add('hidden'); // Hide the Save button

    window.saveBioToDatabase(newBio); // Save the bio to Supabase
    updateCounter(); // Update the character counter
}

// Details Editing Functions
function enableDetailsEditing() {
    // Get display elements
    const ageDisplay = document.getElementById('userAge');
    const yearLevelDisplay = document.getElementById('userYearLevel');
    const courseDisplay = document.getElementById('userCourse');

    // Get edit elements
    const ageEdit = document.getElementById('ageEdit');
    const yearLevelEdit = document.getElementById('yearLevelEdit');
    const courseEdit = document.getElementById('courseEdit');

    // Get buttons
    const editButton = document.getElementById('editDetailsButton');
    const saveButton = document.getElementById('saveDetailsButton');
    const cancelButton = document.getElementById('cancelDetailsButton');

    // Set current values to edit fields
    ageEdit.value = ageDisplay.textContent.trim();
    yearLevelEdit.value = yearLevelDisplay.textContent.trim();
    courseEdit.value = courseDisplay.textContent.trim();

    // Ensure edit dropdown shows plain numbers while selected
    setYearLevelPlainDisplay();

    // Hide display elements and show edit fields
    ageDisplay.style.display = 'none';
    yearLevelDisplay.style.display = 'none';
    courseDisplay.style.display = 'none';

    ageEdit.style.display = 'block';
    yearLevelEdit.style.display = 'block';
    courseEdit.style.display = 'block';

    // Toggle buttons
    editButton.classList.add('hidden');
    saveButton.classList.remove('hidden');
    cancelButton.classList.remove('hidden');

    // Add event listeners
    courseEdit.addEventListener('change', updateProgramOnChange);
    yearLevelEdit.addEventListener('change', handleYearLevelChangePlain);
}

function saveDetails() {
    // Get edit elements
    const ageEdit = document.getElementById('ageEdit');
    const yearLevelEdit = document.getElementById('yearLevelEdit');
    const courseEdit = document.getElementById('courseEdit');

    // Get display elements
    const ageDisplay = document.getElementById('userAge');
    const yearLevelDisplay = document.getElementById('userYearLevel');
    const courseDisplay = document.getElementById('userCourse');
    const programDisplay = document.getElementById('userProgram');

    // Get buttons
    const editButton = document.getElementById('editDetailsButton');
    const saveButton = document.getElementById('saveDetailsButton');
    const cancelButton = document.getElementById('cancelDetailsButton');

    // Validate inputs
    if (!ageEdit.value || !yearLevelEdit.value || !courseEdit.value) {
        alert('Please fill in all fields.');
        return;
    }

    const age = parseInt(ageEdit.value);
    if (age < 1 || age > 150) {
        alert('Please enter a valid age.');
        return;
    }

    // Calculate program from course
    const program = getProgramFromCourse(courseEdit.value);

    // Update display elements
    ageDisplay.textContent = age;
    yearLevelDisplay.textContent = yearLevelEdit.value;
    courseDisplay.textContent = courseEdit.value;
    if (programDisplay) {
        programDisplay.textContent = program;
    }

    // Update the logo based on the new program
    updateProgramLogo(program);

    // Hide edit fields and show display elements
    ageEdit.style.display = 'none';
    yearLevelEdit.style.display = 'none';
    courseEdit.style.display = 'none';

    ageDisplay.style.display = 'block';
    yearLevelDisplay.style.display = 'block';
    courseDisplay.style.display = 'block';

    // Toggle buttons
    editButton.classList.remove('hidden');
    saveButton.classList.add('hidden');
    cancelButton.classList.add('hidden');

    // Remove event listeners and restore dropdown text
    courseEdit.removeEventListener('change', updateProgramOnChange);
    yearLevelEdit.removeEventListener('change', handleYearLevelChangePlain);
    restoreYearLevelDisplayText();

    // Save to database with the calculated program
    window.saveDetailsToDatabase(age, yearLevelEdit.value, courseEdit.value, program);
}

function cancelDetailsEditing() {
    // Get display elements
    const ageDisplay = document.getElementById('userAge');
    const yearLevelDisplay = document.getElementById('userYearLevel');
    const courseDisplay = document.getElementById('userCourse');

    // Get edit elements
    const ageEdit = document.getElementById('ageEdit');
    const yearLevelEdit = document.getElementById('yearLevelEdit');
    const courseEdit = document.getElementById('courseEdit');

    // Get buttons
    const editButton = document.getElementById('editDetailsButton');
    const saveButton = document.getElementById('saveDetailsButton');
    const cancelButton = document.getElementById('cancelDetailsButton');

    // Hide edit fields and show display elements
    ageEdit.style.display = 'none';
    yearLevelEdit.style.display = 'none';
    courseEdit.style.display = 'none';

    ageDisplay.style.display = 'block';
    yearLevelDisplay.style.display = 'block';
    courseDisplay.style.display = 'block';

    // Toggle buttons
    editButton.classList.remove('hidden');
    saveButton.classList.add('hidden');
    cancelButton.classList.add('hidden');

    // Cleanup listeners and restore original dropdown text
    courseEdit.removeEventListener('change', updateProgramOnChange);
    yearLevelEdit.removeEventListener('change', handleYearLevelChangePlain);
    restoreYearLevelDisplayText();
}


function updateCounter() {
    const editor = document.getElementById('bioEdit');
    const display = document.getElementById('bioDisplay');
    const counter = document.getElementById('charCounter');
    const computedStyle = window.getComputedStyle(editor);
    const opacity = parseFloat(computedStyle.opacity);
    const zIndex = parseInt(computedStyle.zIndex, 10);
    // If textarea is visible (editing), use its value length, else use displayed bio length
    if (opacity > 0 && zIndex >= 0) {
        counter.textContent = `${editor.value.length}/500`;
    } else {
        counter.textContent = `${display.textContent.length}/500`;
    }
}

function displayProfile() {
    const firstName = localStorage.getItem('userFirstName') || 'User';
    const lastName = localStorage.getItem('userLastName') || 'Name';
    const school = localStorage.getItem('userSchool') || 'School Name';
    const bio = localStorage.getItem('userBio') || ''; // Retrieve the bio

    console.log('Loading profile:', { firstName, lastName, school, bio }); // Debugging: Log the profile data
    document.getElementById('userName').innerText = `${firstName} ${lastName}`;
    document.getElementById('bioDisplay').textContent = bio; // Display the bio
}

window.addEventListener('load', async function () {
    // Disable navigation links initially
    const navHome = document.getElementById('navHome');
    const navPostItem = document.getElementById('navPostItem');
    if (navHome) {
        navHome.classList.add('pointer-events-none', 'opacity-50');
    }
    if (navPostItem) {
        navPostItem.classList.add('pointer-events-none', 'opacity-50');
    }

    displayProfile();
    updateCounter();

    // Wait for Supabase to be ready - check periodically
    const waitForSupabase = () => {
        return new Promise((resolve, reject) => {
            let attempts = 0;
            const maxAttempts = 300; // 300 * 100ms = 30 seconds

            const checkSupabase = () => {
                attempts++;

                if (window.supabase && typeof window.supabase.auth !== 'undefined') {
                    console.log('[ViewProfileAbove] Supabase is ready after', attempts * 100, 'ms');
                    resolve();
                    return;
                }

                if (attempts >= maxAttempts) {
                    reject(new Error('Supabase initialization timeout after 30 seconds'));
                    return;
                }

                setTimeout(checkSupabase, 100);
            };

            checkSupabase();
        });
    };

    try {
        await waitForSupabase();
        console.log('[ViewProfileAbove] Supabase confirmed ready');
    } catch (error) {
        console.error('[ViewProfileAbove] Supabase initialization failed:', error);
        const loadingOverlay = document.getElementById('loadingOverlay');
        if (loadingOverlay) {
            loadingOverlay.style.display = 'none';
        }
        alert('Failed to load profile - Supabase client unavailable. Please refresh the page.');
        return;
    }

    // Wait for ViewProfileMiddleOne.js module to load and make functions available
    const waitForFunctions = () => {
        return new Promise((resolve) => {
            const check = () => {
                if (window.fetchUserProfile && window.fetchUserPostedItems) {
                    resolve();
                } else {
                    setTimeout(check, 50); // Check again in 50ms
                }
            };
            check();
        });
    };

    await waitForFunctions();

    // Await profile and posted items fetch to complete before enabling navigation
    await fetchUserProfile();
    await fetchUserPostedItems();

    // Hide loading overlay after data is loaded
    const loadingOverlay = document.getElementById('loadingOverlay');
    if (loadingOverlay) {
        loadingOverlay.style.display = 'none';
    }

    // Enable navigation links after loading completes
    if (navHome) {
        navHome.classList.remove('pointer-events-none', 'opacity-50');
    }
    if (navPostItem) {
        navPostItem.classList.remove('pointer-events-none', 'opacity-50');
    }

    const editor = document.getElementById('bioEdit');
    if (editor) {
        editor.addEventListener('input', function () {
            this.style.height = 'auto';
            this.style.height = (this.scrollHeight) + 'px';
            updateCounter(); // Update character counter live while typing
        });

        editor.addEventListener('blur', function () {
            console.log('Editor lost focus, saving bio'); // Debugging: Log when blur event is triggered
            const newBio = editor.value.substring(0, 500);
            saveBioToDatabase(newBio);
            saveBio();
        });

        editor.addEventListener('keydown', function (e) {
            if (e.key === 'Enter' && !e.shiftKey) {
                e.preventDefault();
                console.log('Enter key pressed, saving bio'); // Debugging: Log when Enter key is pressed
                saveBio();
            }
        });
    }

    // Add event listeners for modals after DOM is loaded
    const confirmDeleteBtn = document.getElementById('confirmDeleteBtn');
    const cancelDeleteBtn = document.getElementById('cancelDeleteBtn');
    if (confirmDeleteBtn) {
        confirmDeleteBtn.addEventListener('click', window.confirmDelete);
    }
    if (cancelDeleteBtn) {
        cancelDeleteBtn.addEventListener('click', window.closeDeleteModal);
    }

    const deleteConfirmModal = document.getElementById('deleteConfirmModal');
    if (deleteConfirmModal) {
        deleteConfirmModal.addEventListener('click', (event) => {
            if (event.target === deleteConfirmModal) {
                window.closeDeleteModal();
            }
        });
    }

    const confirmCancelReasonBtn = document.getElementById('confirmCancelReasonBtn');
    const closeCancelReasonModalBtn = document.getElementById('closeCancelReasonModalBtn');
    const cancelReasonModal = document.getElementById('cancelReasonModal');
    if (confirmCancelReasonBtn) {
        confirmCancelReasonBtn.addEventListener('click', async () => {
            const itemId = window.cancelItemIdToConfirm;
            const cancellationReason = document.getElementById('cancellationReason').value.trim();

            if (!itemId) return;

            if (!cancellationReason) {
                alert('Please provide a reason for cancellation.');
                return;
            }

            const studId = localStorage.getItem('stud_id');
            if (!studId) {
                alert('User not logged in. Redirecting to login page.');
                window.location.href = '../../index.html';
                return;
            }

            try {
                // Find the buyer_id for the item with status 'requested'
                const { data: transactions, error: fetchTransError } = await supabase
                    .from('transactions')
                    .select('buyer_id')
                    .eq('item_uuid', itemId)
                    .in('status', ['requested'])
                    .limit(1);

                if (fetchTransError) {
                    console.error('Error fetching transaction buyer:', fetchTransError);
                    alert('Failed to cancel transaction: ' + fetchTransError.message);
                    return;
                }

                if (!transactions || transactions.length === 0) {
                    alert('No active transaction found for this item.');
                    return;
                }

                const buyerId = transactions[0].buyer_id;

                // Fetch item name for notification content
                const { data: itemData, error: itemFetchError } = await supabase
                    .from('item')
                    .select('item_name')
                    .eq('item_id', itemId)
                    .single();

                if (itemFetchError) {
                    console.error('Error fetching item name:', itemFetchError);
                }

                const itemName = itemData ? itemData.item_name : 'your item';

                // Insert notification to buyer that seller cancelled with reason
                const notificationContent = `I am cancelling my transaction for ${itemName}. Reason: ${cancellationReason}`;
                // Get current authenticated user UUID
                const { data: { user }, error: userError } = await supabase.auth.getUser();
                if (userError || !user) {
                    console.error('User not authenticated', userError);
                    return;
                }
                const userUuid = user.id;

                // Map buyerId (stud_id) to buyer UUID by querying student table for user_id
                const { data: buyerStudent, error: buyerStudentError } = await supabase
                    .from('student')
                    .select('user_id')
                    .eq('stud_id', buyerId)
                    .single();

                let buyerUuid = null;
                if (buyerStudentError || !buyerStudent) {
                    console.error('Error mapping buyer stud_id to user_id:', buyerStudentError);
                    return; // Stop if UUID not found
                } else {
                    buyerUuid = buyerStudent.user_id;
                }

                // Insert notification with sender_uuid and receiver_uuid
                const { error: notifError } = await supabase
                    .from('notifications')
                    .insert({
                        sender_uuid: userUuid,
                        receiver_uuid: buyerUuid,
                        sender_id: studId,
                        receiver_id: buyerId,
                        type: 'cancel_trans',
                        content: notificationContent,
                        created_at: new Date().toISOString()
                    });

                if (notifError) {
                    console.error('Error inserting notification:', notifError);
                }

                // --- Start: Add message sending logic ---
                let currentConversationId = null;
                let user1_id = parseInt(studId, 10);
                let user2_id = parseInt(buyerId, 10);

                if (user1_id > user2_id) {
                    [user1_id, user2_id] = [user2_id, user1_id];
                }

                const { data: existingConversations, error: existingError } = await supabase
                    .from('conversation')
                    .select('conversation_id')
                    .or(`and(user1_id.eq.${user1_id},user2_id.eq.${user2_id})`)
                    .limit(1);

                if (existingError) {
                    console.error('Error checking existing conversation:', existingError);
                    // Do not alert, as notification might still be sent.
                } else if (existingConversations && existingConversations.length > 0) {
                    currentConversationId = existingConversations[0].conversation_id;
                } else {
                    // Create new conversation if it doesn't exist
                    const { data: newConversation, error: createError } = await supabase
                        .from('conversation')
                        .insert([{ user1_id, user2_id, user1_uuid: userUuid, user2_uuid: buyerUuid }])
                        .select()
                        .single();

                    if (createError) {
                        console.error('Error creating conversation:', createError);
                    } else {
                        currentConversationId = newConversation.conversation_id;
                    }
                }

                if (currentConversationId) {
                    const { data: newMessage, error: messageError } = await supabase
                        .from('message')
                        .insert({
                            sender_id: studId,
                            receiver_id: buyerId,
                            sender_uid: userUuid,
                            receiver_uid: buyerUuid,
                            mess_content: notificationContent,
                            conversation_id: currentConversationId,
                        })
                        .select()
                        .single();

                    if (messageError) {
                        console.error('Error inserting message:', messageError);
                        showBanner('Failed to send cancellation message: ' + messageError.message, 'error');
                    } else {
                        console.log('Cancellation message sent successfully:', newMessage);
                        // Update conversation table's last_message_id and updated_at fields
                        const { error: updateConvError } = await supabase
                            .from('conversation')
                            .update({
                                last_message_id: newMessage.mess_id,
                                updated_at: new Date().toISOString()
                            })
                            .eq('conversation_id', currentConversationId);

                        if (updateConvError) {
                            console.error('Error updating conversation last_message_id:', updateConvError);
                            // This error is less critical, no need to show banner to user
                        }
                        showBanner('Cancellation message sent successfully!', 'success');
                    }
                } else {
                    console.warn('Could not determine conversation ID, message not sent.');
                    showBanner('Could not send cancellation message (conversation not found).', 'error');
                }
                // --- End: Add message sending logic ---

                // Update the transactions table to set status to 'cancelled' for this item and buyer
                const { error: transError } = await supabase
                    .from('transactions')
                    .update({ status: 'cancelled' })
                    .eq('item_uuid', itemId)
                    .eq('buyer_id', buyerId);

                if (transError) {
                    console.error('Error updating transaction status:', transError);
                    showBanner('Failed to cancel transaction: ' + transError.message, 'error');
                    return;
                }

                // Update the item table to set item_status to 'available'
                const { error: itemError } = await supabase
                    .from('item')
                    .update({ item_status: 'available' })
                    .eq('item_id', itemId);

                if (itemError) {
                    console.error('Error updating item status:', itemError);
                    showBanner('Failed to update item status: ' + itemError.message, 'error');
                    return;
                }

                showBanner('Transaction cancelled successfully.', 'success');
                await debouncedFetchUserPostedItems(); // Refresh the items list using debounced function
            } catch (err) {
                console.error('Unexpected error cancelling transaction:', err);
                showBanner('Failed to cancel transaction due to unexpected error.', 'error');
            } finally {
                // Close the modal and clear the reason field
                document.getElementById('cancellationReason').value = '';
                document.getElementById('cancelReasonModal').style.display = 'none';
                window.cancelItemIdToConfirm = null;
            }
        });
    }
    if (closeCancelReasonModalBtn) {
        closeCancelReasonModalBtn.addEventListener('click', () => {
            document.getElementById('cancellationReason').value = '';
            document.getElementById('cancelReasonModal').style.display = 'none';
            window.cancelItemIdToConfirm = null;
        });
    }
    if (cancelReasonModal) {
        cancelReasonModal.addEventListener('click', (event) => {
            if (event.target === cancelReasonModal) {
                document.getElementById('cancellationReason').value = '';
                document.getElementById('cancelReasonModal').style.display = 'none';
                window.cancelItemIdToConfirm = null;
            }
        });
    }

    const customAlertCloseBtn = document.getElementById('customAlertCloseBtn');
    const customAlertModal = document.getElementById('customAlertModal');
    if (customAlertCloseBtn) {
        customAlertCloseBtn.addEventListener('click', () => {
            customAlertModal.style.display = 'none';
        });
    }
    if (customAlertModal) {
        customAlertModal.addEventListener('click', (event) => {
            if (event.target === customAlertModal) {
                event.target.style.display = 'none';
            }
        });
    }

    // Replace existing alert calls with showCustomAlert
    const originalAlert = window.alert;
    window.alert = showCustomAlert;
});

function timeAgo(createdAt) {
    const now = new Date();
    const createdDate = new Date(createdAt);
    const diffInSeconds = Math.floor((now - createdDate) / 1000);

    if (diffInSeconds < 60) {
        return `${diffInSeconds} second${diffInSeconds === 1 ? '' : 's'} ago`;
    }

    const diffInMinutes = Math.floor(diffInSeconds / 60);
    if (diffInMinutes < 60) {
        return `${diffInMinutes} minute${diffInMinutes === 1 ? '' : 's'} ago`;
    }

    const diffInHours = Math.floor(diffInMinutes / 60);
    if (diffInHours < 24) {
        return `${diffInHours} hour${diffInHours === 1 ? '' : 's'} ago`;
    }

    const diffInDays = Math.floor(diffInHours / 24);
    if (diffInDays < 7) {
        return `${diffInDays} day${diffInDays === 1 ? '' : 's'} ago`;
    }

    const diffInWeeks = Math.floor(diffInDays / 7);
    if (diffInWeeks < 4) {
        return `${diffInWeeks} week${diffInWeeks === 1 ? '' : 's'} ago`;
    }

    const diffInMonths = Math.floor(diffInDays / 30);
    return `${diffInMonths} month${diffInMonths === 1 ? '' : 's'} ago`;
}

// Function to start countdown for the cancel button
function startCountdownForCancelButton(itemCard, itemId, startTime) {
    const storageKey = `cancelTimer_seller_${itemId}`;

    // Prioritize: 1) database timestamp (startTime), 2) localStorage, 3) current time as fallback
    let transactionCreatedAt;
    const storedTimestamp = localStorage.getItem(storageKey);

    if (startTime) {
        // Use database timestamp as source of truth
        // Parse the timestamp properly - Supabase returns ISO 8601 format in UTC
        // Add 'Z' suffix if not present to ensure it's treated as UTC
        const timestampString = startTime.endsWith('Z') ? startTime : startTime + 'Z';
        transactionCreatedAt = new Date(timestampString).getTime();
        // Update localStorage to match database if different
        if (storedTimestamp !== startTime) {
            localStorage.setItem(storageKey, startTime);
        }
    } else if (storedTimestamp) {
        // Fallback to localStorage if database timestamp not available
        const timestampString = storedTimestamp.endsWith('Z') ? storedTimestamp : storedTimestamp + 'Z';
        transactionCreatedAt = new Date(timestampString).getTime();
    } else {
        // Final fallback: use current time
        transactionCreatedAt = Date.now();
        localStorage.setItem(storageKey, new Date(transactionCreatedAt).toISOString());
    }

    if (isNaN(transactionCreatedAt)) {
        console.error('Invalid timestamp for item:', itemId);
        transactionCreatedAt = Date.now();
        localStorage.setItem(storageKey, new Date(transactionCreatedAt).toISOString());
    }

    const currentTime = Date.now();
    const elapsedTime = currentTime - transactionCreatedAt;
    const remainingTime = 120000 - elapsedTime;

    console.log(`[ViewProfile.html SELLER] startCountdownForCancelButton for itemId ${itemId}:`, {
        startTime,
        transactionCreatedAt,
        currentTime,
        elapsedTime: `${Math.floor(elapsedTime / 1000)}s`,
        remainingTime: `${Math.ceil(remainingTime / 1000)}s`,
        isExpired: remainingTime <= 0
    });

    const cancelButton = itemCard.querySelector(`button[data-item-id="${itemId}"]`);
    const countdownTimerSpan = itemCard.querySelector('.countdown-timer');

    if (!cancelButton || !countdownTimerSpan) {
        console.error('Cancel button or countdown span not found for item:', itemId);
        console.log('itemCard HTML:', itemCard.innerHTML);
        return;
    }

    const countdownDuration = 120 * 1000; // 120 seconds in milliseconds
    const sellerActionKey = `cancelTimer_seller_${itemId}_marked_sent`; // Seller marks as sent

    const updateCountdown = () => {
        const currentTime = Date.now();
        const elapsedTime = currentTime - transactionCreatedAt;
        const remainingTime = countdownDuration - elapsedTime;

        // Check if seller has already marked as sold
        const sellerMarkedSent = localStorage.getItem(sellerActionKey) === 'true';

        if (sellerMarkedSent) {
            // Seller has already marked as sold, stop countdown
            countdownTimerSpan.textContent = 'Waiting for buyer confirmation';
            countdownTimerSpan.style.color = '#666';
            cancelButton.disabled = true;
            cancelButton.style.backgroundColor = '#ccc';
            cancelButton.style.cursor = 'not-allowed';
            cancelButton.textContent = 'Already Marked';
            clearInterval(itemCard.countdownInterval);
        } else if (remainingTime <= 0) {
            // Time expired
            countdownTimerSpan.textContent = 'Cancel period expired';
            countdownTimerSpan.style.color = '#999';
            cancelButton.disabled = true;
            cancelButton.style.backgroundColor = '#ccc';
            cancelButton.style.cursor = 'not-allowed';
            cancelButton.textContent = 'Cannot Cancel';
            clearInterval(itemCard.countdownInterval);
            // Mark as permanently expired in localStorage
            localStorage.setItem(sellerActionKey, 'true');
            // Remove the timestamp from localStorage
            localStorage.removeItem(storageKey);
        } else {
            // Countdown is still active
            const seconds = Math.ceil(remainingTime / 1000);
            countdownTimerSpan.textContent = `Cancel available for: ${seconds}s`;
            countdownTimerSpan.style.color = '#e74c3c';
            countdownTimerSpan.style.fontWeight = 'bold';
        }
    };

    // Initial call to display countdown immediately
    updateCountdown();

    // Clear any existing interval for this item to prevent duplicates
    if (itemCard.countdownInterval) {
        clearInterval(itemCard.countdownInterval);
    }

    // Update countdown every second
    itemCard.countdownInterval = setInterval(updateCountdown, 1000);
}

// --- Settings and Dark Mode Logic ---

window.openSettingsModal = function () {
    console.log('Opening Settings Modal');
    const modal = document.getElementById('settingsModal');
    if (modal) {
        modal.style.display = 'flex';
        // Initialize toggle state
        const isDarkMode = localStorage.getItem('darkMode') === 'true';
        const toggle = document.getElementById('darkModeToggle');
        if (toggle) toggle.checked = isDarkMode;
    } else {
        console.error('Settings modal not found');
    }
}

window.closeSettingsModal = function () {
    const modal = document.getElementById('settingsModal');
    if (modal) {
        modal.style.display = 'none';
    }
}

window.toggleDarkMode = function () {
    const body = document.body;
    body.classList.toggle('dark-mode');
    const isDarkMode = body.classList.contains('dark-mode');
    localStorage.setItem('darkMode', isDarkMode);
}

// Initialize Dark Mode and Event Listeners
document.addEventListener('DOMContentLoaded', () => {
    // Apply dark mode immediately if saved
    const isDarkMode = localStorage.getItem('darkMode') === 'true';
    if (isDarkMode) {
        document.body.classList.add('dark-mode');
    }

    // Settings Modal Click Outside
    const settingsModal = document.getElementById('settingsModal');
    if (settingsModal) {
        settingsModal.addEventListener('click', (e) => {
            if (e.target === settingsModal) {
                closeSettingsModal();
            }
        });
    }
});

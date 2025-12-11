let createClient;

// Fallback banner helper so markAsSent (and other flows) do not crash if showBanner script is missing
if (typeof window.showBanner !== 'function') {
    window.showBanner = function(message, type = 'error') {
        const el = document.getElementById('error-message');
        if (el) {
            el.textContent = message;
            el.style.backgroundColor = type === 'success' ? '#10b981' : '#ef4444';
            el.style.display = 'block';
            setTimeout(() => {
                el.style.display = 'none';
            }, 4000);
        } else {
            // Last resort: avoid throwing and still surface the message
            if (type === 'success') {
                console.log(message);
            } else {
                alert(message);
            }
        }
    };
}

// Try to get createClient from ES module import, fallback to global library
async function getCreateClientFunction() {
    // First, try ES module import
    try {
        const supabaseModule = await import('https://cdn.jsdelivr.net/npm/@supabase/supabase-js/+esm');
        createClient = supabaseModule.createClient;
        console.log('[ViewProfileMiddleOne] Using ES module import');
        return;
    } catch (importError) {
        console.warn('[ViewProfileMiddleOne] ES module import failed:', importError);
    }
    
    // Fallback: wait for global supabase library to load (with timeout)
    let attempts = 0;
    const maxAttempts = 50; // 50 * 100ms = 5 seconds
    
    while (attempts < maxAttempts) {
        if (window.supabase && window.supabase.createClient) {
            createClient = window.supabase.createClient;
            console.log('[ViewProfileMiddleOne] Using global supabase library after', attempts * 100, 'ms');
            return;
        }
        await new Promise(resolve => setTimeout(resolve, 100));
        attempts++;
    }
    
    throw new Error('Failed to load Supabase library from both ES module and global library');
}

// Get the createClient function first
await getCreateClientFunction();

// Fetch environment variables from server
let supabase;

async function initializeSupabase() {
    try {
        const configResponse = await fetch('/api/config');
        if (!configResponse.ok) {
            throw new Error(`Failed to fetch config: ${configResponse.status}`);
        }
        const config = await configResponse.json();

        const supabaseUrl = config.supabaseUrl;
        const supabaseKey = config.supabaseKey;

        if (!supabaseUrl || !supabaseKey) {
            throw new Error('Missing Supabase configuration');
        }

        supabase = createClient(supabaseUrl, supabaseKey);
        window.supabase = supabase; // Attach supabase client to window for global access
        
        // Signal that Supabase is ready
        window.supabaseReady = true;
        window.dispatchEvent(new CustomEvent('supabaseReady'));
        console.log('[ViewProfileMiddleOne] Supabase initialized successfully');
        return true;
    } catch (error) {
        console.error('[ViewProfileMiddleOne] Failed to initialize Supabase:', error);
        window.supabaseReady = false;
        window.dispatchEvent(new CustomEvent('supabaseError', { detail: error }));
        throw error;
    }
}

// Initialize immediately when module loads
await initializeSupabase();

async function saveBioToDatabase(bioText) {
const studId = localStorage.getItem('stud_id'); // Get the logged-in user's ID
if (!studId) {
    alert('User not logged in. Redirecting to login page.');
    window.location.href = 'index.html';
    return;
}

console.log('Saving bio to Supabase:', bioText); // Debugging: Log the bio being saved

// Update the stud_bio field in the student table
const { error } = await supabase
    .from('student')
    .update({ stud_bio: bioText })
    .eq('stud_id', studId);

if (error) {
    console.error('Error updating bio in Supabase:', error);
    alert('Failed to save bio. Please try again.');
    return;
}

console.log('Bio successfully saved to Supabase.');
}

// Attach the function to the global window object
window.saveBioToDatabase = saveBioToDatabase;

// Helper to display year level without ordinal suffix while keeping stored value intact
function stripOrdinalSuffix(value) {
    if (!value) return '';
    return value.toString().replace(/\s*(st|nd|rd|th)$/i, '');
}

// Function to save profile details to database
async function saveDetailsToDatabase(age, yearLevel, course, program) {
    const studId = localStorage.getItem('stud_id'); // Get the logged-in user's ID
    if (!studId) {
        alert('User not logged in. Redirecting to login page.');
        window.location.href = 'index.html';
        return;
    }

    console.log('Saving details to Supabase:', { age, yearLevel, course, program }); // Debugging

    try {
        // Update the student table
        const { data, error } = await supabase
            .from('student')
            .update({ 
                stud_age: age,
                stud_year: yearLevel,
                stud_course: course,
                stud_program: program
            })
            .eq('stud_id', studId);

        if (error) {
            console.error('Error updating details in Supabase:', error);
            console.error('Error details:', error.message, error.code);
            
            // Show error notification
            const errorDiv = document.getElementById('error-message');
            if (errorDiv) {
                errorDiv.textContent = 'Failed to save details. Please try again.';
                errorDiv.style.display = 'block';
                setTimeout(() => {
                    errorDiv.style.display = 'none';
                }, 4000);
            }
            return;
        }

        console.log('Details successfully saved to Supabase.');
        
        // Show success notification
        const errorDiv = document.getElementById('error-message');
        if (errorDiv) {
            errorDiv.textContent = 'Details saved successfully!';
            errorDiv.style.backgroundColor = '#28a745';
            errorDiv.style.borderColor = '#218838';
            errorDiv.style.display = 'block';
            setTimeout(() => {
                errorDiv.style.display = 'none';
                // Reset color for next use
                errorDiv.style.backgroundColor = 'rgba(255, 255, 255, 0.95)';
                errorDiv.style.borderColor = '1px solid rgba(255, 255, 255, 0.3)';
            }, 4000);
        }
    } catch (err) {
        console.error('Unexpected error:', err);
        const errorDiv = document.getElementById('error-message');
        if (errorDiv) {
            errorDiv.textContent = 'An unexpected error occurred. Please try again.';
            errorDiv.style.display = 'block';
            setTimeout(() => {
                errorDiv.style.display = 'none';
            }, 4000);
        }
    }
}

// Attach the function to the global window object
window.saveDetailsToDatabase = saveDetailsToDatabase;

window.deleteItemIdToConfirm = null;

window.deleteItem = function(itemId) {
window.deleteItemIdToConfirm = itemId;
const modal = document.getElementById('deleteConfirmModal');
if (modal) {
    modal.style.display = 'flex';
}
}

async function confirmDelete() {
const itemId = window.deleteItemIdToConfirm;
if (!itemId) return;

try {
    const { error } = await window.supabase
        .from('item')
        .delete()
        .eq('item_id', itemId);

    if (error) {
        console.error('Error deleting item:', error);
        alert('Failed to delete item: ' + error.message);
    } else {
        await fetchUserPostedItems(); // Await reloading the items list
        showBanner('Item deleted successfully!');
    }
} catch (err) {
    console.error('Unexpected error deleting item:', err);
    alert('Failed to delete item due to unexpected error.');
} finally {
    window.closeDeleteModal();
}
}

function closeDeleteModal() {
const modal = document.getElementById('deleteConfirmModal');
if (modal) {
    modal.style.display = 'none';
}
window.deleteItemIdToConfirm = null;
}

async function fetchUserPostedItems() {
const studId = localStorage.getItem('stud_id'); // Get the logged-in user's ID
if (!studId) {
    alert('User not logged in. Redirecting to login page.');
    window.location.href = 'index.html';
    return;
}

console.log('fetchUserPostedItems called');

// Fetch user's posted items from Supabase
const { data: items, error } = await supabase
    .from('item')
    .select('item_id, item_name, item_price, item_price_type, item_price_min, item_price_max, item_condition, item_type, item_status, photos, created_at')
    .eq('stud_id', studId);

// Fetch user's average rating
const { data: feedbacks, error: feedbackError } = await supabase
    .from('feedback')
    .select('stars')
    .eq('seller_id', studId);

let avgRating = 0;
let ratingCount = 0;
if (feedbacks && feedbacks.length > 0) {
    const totalStars = feedbacks.reduce((sum, fb) => sum + fb.stars, 0);
    avgRating = totalStars / feedbacks.length;
    ratingCount = feedbacks.length;
}

// Update the profile rating display (use the dedicated rating-text span)
const ratingSpan = document.querySelector('.rating-text');
if (ratingSpan) {
    ratingSpan.textContent = `${avgRating.toFixed(1)} (${ratingCount})`;
}

if (error) {
    console.error('Error fetching user items:', error);
    setTimeout(() => {
        fetchUserPostedItems();
    }, 3000);
    return;
}

const sellingContainer = document.getElementById('currentlySellingItemsContainer');
const postedContainer = document.getElementById('userItemsContainer');
const soldContainer = document.getElementById('soldItemsContainer');

// Clear the containers
sellingContainer.innerHTML = '';
postedContainer.innerHTML = '';
soldContainer.innerHTML = '';

console.log('Cleared currentlySellingItemsContainer, userItemsContainer, and soldItemsContainer');

// Create or re-query noCurrentlySellingItemsMessage element
let noSellingMessage = document.getElementById('noCurrentlySellingItemsMessage');
if (!noSellingMessage) {
    noSellingMessage = document.createElement('p');
    noSellingMessage.id = 'noCurrentlySellingItemsMessage';
    noSellingMessage.className = 'text-gray-500';
    noSellingMessage.textContent = "You have no currently selling items...";
    sellingContainer.appendChild(noSellingMessage);
}

// Create or re-query noItemsMessage element
let noItemsMessage = document.getElementById('noItemsMessage');
if (!noItemsMessage) {
    noItemsMessage = document.createElement('p');
    noItemsMessage.id = 'noItemsMessage';
    noItemsMessage.className = 'text-gray-500';
    noItemsMessage.textContent = "You haven't posted any items yet...";
    postedContainer.appendChild(noItemsMessage);
}

// Create or re-query noSoldItemsMessage element
let noSoldMessage = document.getElementById('noSoldItemsMessage');
if (!noSoldMessage) {
    noSoldMessage = document.createElement('p');
    noSoldMessage.id = 'noSoldItemsMessage';
    noSoldMessage.className = 'text-gray-500';
    noSoldMessage.textContent = "You have no sold items yet...";
    soldContainer.appendChild(noSoldMessage);
}

// Separate items by status
const reservedItems = items.filter(item => item.item_status === 'reserved');
const otherItems = items.filter(item => item.item_status === 'available');
const soldItems = items.filter(item => item.item_status === 'sold');

// Fetch buyer info for reserved items
const buyerIds = reservedItems.map(item => item.item_id);
// Fetch transactions for these items to get buyer_id and status
const { data: transactions, error: transError } = await supabase
    .from('transactions')
    .select('transac_id, item_uuid, buyer_id, status, created_at')
    .in('item_uuid', buyerIds);

if (transError) {
    console.error('Error fetching transactions:', transError);
}

// Map item_id to buyer_id
const itemIdToBuyerId = {};
if (transactions) {
    transactions.forEach(tran => {
        itemIdToBuyerId[tran.item_uuid] = tran.buyer_id;
    });
}

// Fetch buyer names for buyer_ids
const buyerIdsSet = new Set(Object.values(itemIdToBuyerId));
const buyerIdsArray = Array.from(buyerIdsSet);

let buyers = [];
if (buyerIdsArray.length > 0) {
    const { data: buyerData, error: buyerError } = await supabase
        .from('student')
        .select('stud_id, stud_fname, stud_lname')
        .in('stud_id', buyerIdsArray);

    if (buyerError) {
        console.error('Error fetching buyer info:', buyerError);
    } else {
        buyers = buyerData;
    }
}

// Map buyer_id to buyer name
const buyerIdToName = {};
buyers.forEach(buyer => {
    buyerIdToName[buyer.stud_id] = `${buyer.stud_fname} ${buyer.stud_lname}`;
});

// Create a map from item_id to transaction status for reserved items
const itemIdToTransactionStatus = {};
// Create a map from item_id to transaction created_at for reserved items
const itemIdToTransactionCreatedAt = {};
// Create a map from item_id to transac_id for reserved items
const itemIdToTransacId = {};
if (transactions) {
    transactions.forEach(tran => {
        itemIdToTransactionStatus[tran.item_uuid] = tran.status;
        itemIdToTransactionCreatedAt[tran.item_uuid] = tran.created_at;
        itemIdToTransacId[tran.item_uuid] = tran.transac_id;
    });
}

// Render reserved items in currently selling section
if (reservedItems.length === 0) {
    noSellingMessage.style.display = 'block';
} else {
    noSellingMessage.style.display = 'none';
    reservedItems.forEach(item => {
        const photoUrl = item.photos?.[0] || 'https://via.placeholder.com/250x200?text=No+Image';
        const timePosted = timeAgo(item.created_at);

        // Helper to format numbers with commas
        const formatWithCommas = (x) => {
            return x.toString().replace(/\B(?=(\d{3})+(?!\d))/g, ",");
        };

        let priceDisplay = '';
        if (item.item_price_type === 'single') {
            priceDisplay = `PHP ${formatWithCommas(item.item_price)}`;
        } else if (item.item_price_type === 'range') {
            priceDisplay = `PHP ${formatWithCommas(item.item_price_min)} - PHP ${formatWithCommas(item.item_price_max)}`;
        } else if (item.item_price_type === 'hidden') {
            priceDisplay = 'Price hidden';
        } else {
            priceDisplay = 'Price not available';
        }

        const itemCard = document.createElement('div');
        itemCard.className = 'item-card';
        itemCard.dataset.itemId = item.item_id; // Add item ID to the card

        // Determine button state based on transaction status AND localStorage flag
        const transactionStatus = itemIdToTransactionStatus[item.item_id];
        const sellerMarkedSent = localStorage.getItem(`cancelTimer_seller_${item.item_id}_marked_sent`) === 'true';
        let markAsSentButtonHTML = '';
        if (sellerMarkedSent || transactionStatus === 'completed') {
            markAsSentButtonHTML = `<button class="action-btn success" disabled><i class="fas fa-check mr-1"></i>Marked as Sold</button>`;
        } else {
            markAsSentButtonHTML = `<button class="action-btn primary" onclick="event.stopPropagation(); markAsSent('${item.item_id}')"><i class="fas fa-shipping-fast mr-1"></i>Mark as Sold</button>`;
        }

        itemCard.innerHTML = `
            <img src="${photoUrl}" alt="${item.item_name}" loading="lazy">
            <h3>${item.item_name}</h3>
            <div class="price-time">
                <span class="price">${priceDisplay}</span>
                <span class="time-ago"><i class="fas fa-clock mr-1"></i>${timePosted}</span>
            </div>
            <div class="condition">${item.item_condition}</div>
            <div class="rating-status">
                <span class="rating"><i class="fas fa-star"></i> ${avgRating.toFixed(1)} (${ratingCount})</span>
                <span class="status ${item.item_status === 'available' ? 'bg-green-100 text-green-800' : item.item_status === 'reserved' ? 'bg-orange-100 text-orange-800' : 'bg-gray-100 text-gray-800'}">${item.item_status.charAt(0).toUpperCase() + item.item_status.slice(1)}</span>
            </div>
            <div class="action-buttons">
                ${markAsSentButtonHTML}
                <button class="action-btn warning" data-item-id="${item.item_id}" data-transac-id="${itemIdToTransacId[item.item_id]}" onclick="event.stopPropagation(); cancelTransaction('${item.item_id}')"><i class="fas fa-times mr-1"></i>Cancel</button>
            </div>
            <div style="margin-top: 8px; display: flex; justify-content: center; align-items: center; gap: 5px;">
                <span class="countdown-timer" style="color: #e74c3c; font-weight: bold; font-size: 0.85rem;"></span>
            </div>
            <div style="margin-top: 8px; color: #666; font-size: 0.8rem; text-align: center; font-style: italic;">
                <i class="fas fa-hourglass-half mr-1"></i>Waiting for buyer confirmation
            </div>
        `;

        itemCard.addEventListener('click', () => {
            let modal = document.getElementById('detailedPostModal');
            let iframe = document.getElementById('detailedPostIframe');
            if (!modal) {
                modal = document.createElement('div');
                modal.id = 'detailedPostModal';
                modal.style.cssText = 'display:none; position:fixed; top:0; left:0; width:100vw; height:100vh; background-color: rgba(0,0,0,0.7); z-index: 2000; justify-content: center; align-items: center;';
                modal.innerHTML = `
                    <div style="position: relative; width: 90%; max-width: 900px; height: 90%; background: white; border-radius: 10px; box-shadow: 0 4px 12px rgba(0,0,0,0.3); display: flex; flex-direction: column;">
                        <button id="closeDetailedPostModal" style="position: absolute; top: 10px; right: 10px; background: #069210; color: white; border: none; border-radius: 5px; padding: 8px 12px; font-size: 16px; cursor: pointer; z-index: 2100;">Close</button>
                        <iframe id="detailedPostIframe" src="" style="flex-grow: 1; border: none; border-radius: 0 0 10px 10px;"></iframe>
                    </div>
                `;
                document.body.appendChild(modal);
                iframe = document.getElementById('detailedPostIframe');
                modal = document.getElementById('detailedPostModal');
                document.getElementById('closeDetailedPostModal').addEventListener('click', () => {
                    iframe.src = '';
                    modal.style.display = 'none';
                });
            }
            iframe.src = `../../Detailed_post.html?item_id=${item.item_id}&embedded=1`;
            modal.style.display = 'flex';
        });

        sellingContainer.insertBefore(itemCard, sellingContainer.firstChild);
        
        // Pass the transaction created_at timestamp from database as the third parameter
        const transactionCreatedAt = itemIdToTransactionCreatedAt[item.item_id];
        startCountdownForCancelButton(itemCard, item.item_id, transactionCreatedAt);
    });
}

// Render other items in items posted section
if (otherItems.length === 0) {
    noItemsMessage.style.display = 'block';
} else {
    noItemsMessage.style.display = 'none';
    otherItems.forEach(item => {
        const photoUrl = item.photos?.[0] || 'https://via.placeholder.com/250x200?text=No+Image';
        const timePosted = timeAgo(item.created_at);

        let priceDisplay = '';
        if (item.item_price_type === 'single') {
            priceDisplay = `PHP ${formatWithCommas(item.item_price)}`;
        } else if (item.item_price_type === 'range') {
            priceDisplay = `PHP ${formatWithCommas(item.item_price_min)} - PHP ${formatWithCommas(item.item_price_max)}`;
        } else if (item.item_price_type === 'hidden') {
            priceDisplay = 'Price hidden';
        } else {
            priceDisplay = 'Price not available';
        }

        const itemCard = document.createElement('div');
        itemCard.className = 'item-card';
        
        const isVideoUrl = /\.(mp4|webm|mov|avi)$/i.test(photoUrl);

        itemCard.innerHTML = `
            <div style="position: relative; width: 100%; height: 160px; border-radius: 10px; overflow: hidden;">
                ${isVideoUrl ? `<video src="${photoUrl}" preload="metadata" style="width: 100%; height: 100%; object-fit: cover;"></video><div style="position: absolute; top: 50%; left: 50%; transform: translate(-50%, -50%); font-size: 2rem; color: white; text-shadow: 0 2px 4px rgba(0,0,0,0.5); pointer-events: none;">▶</div>` : `<img src="${photoUrl}" alt="${item.item_name}" loading="lazy" style="width: 100%; height: 100%; object-fit: cover;">`}
            </div>
            <h3>${item.item_name}</h3>
            <div class="price-time">
                <span class="price">${priceDisplay}</span>
                <span class="time-ago"><i class="fas fa-clock mr-1"></i>${timePosted}</span>
            </div>
            <div class="condition">${item.item_condition}</div>
            <div class="rating-status">
                <span class="rating"><i class="fas fa-star"></i> ${avgRating.toFixed(1)} (${ratingCount})</span>
                <span class="status ${item.item_status === 'available' ? 'bg-green-100 text-green-800' : item.item_status === 'reserved' ? 'bg-orange-100 text-orange-800' : 'bg-gray-100 text-gray-800'}">${item.item_status.charAt(0).toUpperCase() + item.item_status.slice(1)}</span>
            </div>
            <div class="action-buttons">
                <button class="action-btn primary" onclick="event.stopPropagation(); editItem('${item.item_id}')"><i class="fas fa-edit mr-1"></i>Edit</button>
                <button class="action-btn danger" onclick="event.stopPropagation(); deleteItem('${item.item_id}')"><i class="fas fa-trash mr-1"></i>Delete</button>
            </div>
        `;

        itemCard.addEventListener('click', () => {
            let modal = document.getElementById('detailedPostModal');
            let iframe = document.getElementById('detailedPostIframe');
            if (!modal) {
                modal = document.createElement('div');
                modal.id = 'detailedPostModal';
                modal.style.cssText = 'display:none; position:fixed; top:0; left:0; width:100vw; height:100vh; background-color: rgba(0,0,0,0.7); z-index: 2000; justify-content: center; align-items: center;';
                modal.innerHTML = `
                    <div style="position: relative; width: 90%; max-width: 900px; height: 90%; background: white; border-radius: 10px; box-shadow: 0 4px 12px rgba(0,0,0,0.3); display: flex; flex-direction: column;">
                        <button id="closeDetailedPostModal" style="position: absolute; top: 10px; right: 10px; background: #069210; color: white; border: none; border-radius: 5px; padding: 8px 12px; font-size: 16px; cursor: pointer; z-index: 2100;">Close</button>
                        <iframe id="detailedPostIframe" src="" style="flex-grow: 1; border: none; border-radius: 0 0 10px 10px;"></iframe>
                    </div>
                `;
                document.body.appendChild(modal);
                iframe = document.getElementById('detailedPostIframe');
                modal = document.getElementById('detailedPostModal');
                document.getElementById('closeDetailedPostModal').addEventListener('click', () => {
                    iframe.src = '';
                    modal.style.display = 'none';
                });
            }
            iframe.src = `../../Detailed_post.html?item_id=${item.item_id}&embedded=1`;
            modal.style.display = 'flex';
        });

        postedContainer.insertBefore(itemCard, postedContainer.firstChild);
    });
}

// Render sold items in sold items section
if (soldItems.length === 0) {
    noSoldMessage.style.display = 'block';
} else {
    noSoldMessage.style.display = 'none';
    soldItems.forEach(item => {
        const photoUrl = item.photos?.[0] || 'https://via.placeholder.com/250x200?text=No+Image';
        const timePosted = timeAgo(item.created_at);

        let priceDisplay = '';
        if (item.item_price_type === 'single') {
            priceDisplay = `PHP ${formatWithCommas(item.item_price)}`;
        } else if (item.item_price_type === 'range') {
            priceDisplay = `PHP ${formatWithCommas(item.item_price_min)} - PHP ${formatWithCommas(item.item_price_max)}`;
        } else if (item.item_price_type === 'hidden') {
            priceDisplay = 'Price hidden';
        } else {
            priceDisplay = 'Price not available';
        }

        const itemCard = document.createElement('div');
        itemCard.className = 'item-card';

        itemCard.innerHTML = `
            <img src="${photoUrl}" alt="${item.item_name}" loading="lazy">
            <h3>${item.item_name}</h3>
            <div class="price-time">
                <span class="price">${priceDisplay}</span>
                <span class="time-ago"><i class="fas fa-clock mr-1"></i>${timePosted}</span>
            </div>
            <div class="condition">${item.item_condition}</div>
            <div class="rating-status">
                <span class="rating"><i class="fas fa-star"></i> ${avgRating.toFixed(1)} (${ratingCount})</span>
                <span class="status ${item.item_status === 'available' ? 'bg-green-100 text-green-800' : item.item_status === 'reserved' ? 'bg-orange-100 text-orange-800' : 'bg-gray-100 text-gray-800'}">${item.item_status.charAt(0).toUpperCase() + item.item_status.slice(1)}</span>
            </div>
            <div style="text-align: center; padding: 10px 0; color: #666; font-style: italic;">
                <i class="fas fa-check-circle mr-1"></i>Successfully Sold
            </div>
        `;

        itemCard.addEventListener('click', () => {
            let modal = document.getElementById('detailedPostModal');
            let iframe = document.getElementById('detailedPostIframe');
            if (!modal) {
                modal = document.createElement('div');
                modal.id = 'detailedPostModal';
                modal.style.cssText = 'display:none; position:fixed; top:0; left:0; width:100vw; height:100vh; background-color: rgba(0,0,0,0.7); z-index: 2000; justify-content: center; align-items: center;';
                modal.innerHTML = `
                    <div style="position: relative; width: 90%; max-width: 900px; height: 90%; background: white; border-radius: 10px; box-shadow: 0 4px 12px rgba(0,0,0,0.3); display: flex; flex-direction: column;">
                        <button id="closeDetailedPostModal" style="position: absolute; top: 10px; right: 10px; background: #069210; color: white; border: none; border-radius: 5px; padding: 8px 12px; font-size: 16px; cursor: pointer; z-index: 2100;">Close</button>
                        <iframe id="detailedPostIframe" src="" style="flex-grow: 1; border: none; border-radius: 0 0 10px 10px;"></iframe>
                    </div>
                `;
                document.body.appendChild(modal);
                iframe = document.getElementById('detailedPostIframe');
                modal = document.getElementById('detailedPostModal');
                document.getElementById('closeDetailedPostModal').addEventListener('click', () => {
                    iframe.src = '';
                    modal.style.display = 'none';
                });
            }
            iframe.src = `../../Detailed_post.html?item_id=${item.item_id}&embedded=1`;
            modal.style.display = 'flex';
        });

        soldContainer.insertBefore(itemCard, soldContainer.firstChild);
    });
}
}

const studId = localStorage.getItem('stud_id');

// Store subscription references to unsubscribe if needed
if (!window.itemSubscription) {
    window.itemSubscription = null;
}
if (!window.itemStatusUpdateSubscription) {
    window.itemStatusUpdateSubscription = null;
}

// Debounce function to limit how often a function can be called
function debounce(func, wait) {
    let timeout;
    return function(...args) {
        clearTimeout(timeout);
        timeout = setTimeout(() => func.apply(this, args), wait);
    };
}

// Create a debounced version of fetchUserPostedItems with 300ms delay
const debouncedFetchUserPostedItems = debounce(fetchUserPostedItems, 300);

if (studId) {
    if (window.itemSubscription) {
        console.log('Unsubscribing previous itemSubscription');
        window.itemSubscription.unsubscribe();
    }
    console.log('Creating new itemSubscription');
    window.itemSubscription = supabase
        .channel(`public:item:stud_id=eq.${studId}`)
        .on('postgres_changes', { event: '*', schema: 'public', table: 'item', filter: `stud_id=eq.${studId}` }, payload => {
            console.log(`Item ${payload.event} event for user:`, payload);
            debouncedFetchUserPostedItems();
        })
        .subscribe();
}

// Add real-time subscription to update UI when item status changes
if (studId) {
    if (window.itemStatusUpdateSubscription) {
        console.log('Unsubscribing previous itemStatusUpdateSubscription');
        window.itemStatusUpdateSubscription.unsubscribe();
    }
    console.log('Creating new itemStatusUpdateSubscription');
    window.itemStatusUpdateSubscription = supabase
        .channel(`public:item_status_update:stud_id=eq.${studId}`)
        .on('postgres_changes', { event: 'UPDATE', schema: 'public', table: 'item', filter: `stud_id=eq.${studId}` }, payload => {
            console.log('Real-time item update received:', payload);
            debouncedFetchUserPostedItems();
        })
        .subscribe();
}

/* Removed redundant editItem function that redirects to edit_item.html */
// Redirect to edit_item.html with the item's ID as a query parameter
// function editItem(itemId) {
//         window.location.href = `edit_item.html?item_id=${itemId}`;
//     }

// Attach the function to the global window object
window.fetchUserPostedItems = fetchUserPostedItems;
window.editItem = editItem;

window.cancelItemIdToConfirm = null; // Global variable to store the item ID for cancellation

window.cancelTransaction = async function cancelTransaction(itemId) {
window.cancelItemIdToConfirm = itemId; // Store the item ID
const cancelReasonModal = document.getElementById('cancelReasonModal');
if (cancelReasonModal) {
    cancelReasonModal.style.display = 'flex'; // Show the modal
}
}

// Event listener for the "Confirm" button in the cancellation reason modal
document.getElementById('confirmCancelReasonBtn').addEventListener('click', async () => {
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
    window.location.href = 'index.html';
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
    // Clear the timestamp from localStorage for the cancelled transaction
    localStorage.removeItem(`cancelTimer_seller_${itemId}`);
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

// Event listener for the "Cancel" button in the cancellation reason modal
document.getElementById('closeCancelReasonModalBtn').addEventListener('click', () => {
document.getElementById('cancellationReason').value = '';
document.getElementById('cancelReasonModal').style.display = 'none';
window.cancelItemIdToConfirm = null;
});

// Close modal if user clicks outside the modal content
document.getElementById('cancelReasonModal').addEventListener('click', (event) => {
if (event.target === document.getElementById('cancelReasonModal')) {
    document.getElementById('cancellationReason').value = '';
    document.getElementById('cancelReasonModal').style.display = 'none';
    window.cancelItemIdToConfirm = null;
}
});

window.markAsSent = async function markAsSent(itemId) {
if (!itemId) return;
const studId = localStorage.getItem('stud_id');
if (!studId) {
    alert('User not logged in. Redirecting to login page.');
    window.location.href = 'index.html';
    return;
}

// Confirmation popup similar to Detailed_post.html buy button
let markAsSentClicked = false;
if (markAsSentClicked) return;
markAsSentClicked = true;

// Create popup overlay
const popupOverlay = document.createElement('div');
popupOverlay.id = 'popup-overlay';
popupOverlay.style.position = 'fixed';
popupOverlay.style.top = '0';
popupOverlay.style.left = '0';
popupOverlay.style.width = '100%';
popupOverlay.style.height = '100%';
popupOverlay.style.backgroundColor = 'rgba(0,0,0,0.5)';
popupOverlay.style.display = 'flex';
popupOverlay.style.justifyContent = 'center';
popupOverlay.style.alignItems = 'center';
popupOverlay.style.zIndex = '1000';

// Create popup box
const popupBox = document.createElement('div');
popupBox.style.backgroundColor = 'white';
popupBox.style.padding = '20px';
popupBox.style.borderRadius = '8px';
popupBox.style.textAlign = 'center';
popupBox.style.maxWidth = '300px';
popupBox.style.boxShadow = '0 2px 10px rgba(0,0,0,0.3)';

// Popup message
const message = document.createElement('p');
message.textContent = 'Are you sure you want to mark this item as sold?';
message.style.marginBottom = '20px';

// Yes button
const yesButton = document.createElement('button');
yesButton.textContent = 'Yes';
yesButton.style.marginRight = '10px';
yesButton.style.padding = '10px 20px';
yesButton.style.backgroundColor = '#069210';
yesButton.style.color = 'white';
yesButton.style.border = 'none';
yesButton.style.borderRadius = '5px';
yesButton.style.cursor = 'pointer';

// No button
const noButton = document.createElement('button');
noButton.textContent = 'No';
noButton.style.padding = '10px 20px';
noButton.style.backgroundColor = '#ccc';
noButton.style.border = 'none';
noButton.style.borderRadius = '5px';
noButton.style.cursor = 'pointer';

// Append buttons and message to popup box
popupBox.appendChild(message);
popupBox.appendChild(yesButton);
popupBox.appendChild(noButton);

// Append popup box to overlay
popupOverlay.appendChild(popupBox);

// Append overlay to body
document.body.appendChild(popupOverlay);

// No button closes popup
noButton.addEventListener('click', () => {
    document.body.removeChild(popupOverlay);
    markAsSentClicked = false;
});

// Yes button proceeds with existing markAsSent logic
yesButton.addEventListener('click', async () => {
    yesButton.disabled = true;

    try {
        // Find the buyer_id and current status for the item with status 'requested', 'received', or 'sent'
        const { data: transactions, error: fetchTransError } = await supabase
            .from('transactions')
            .select('buyer_id, status')
            .eq('item_uuid', itemId)
            .in('status', ['requested', 'received', 'sent'])
            .limit(1);

        if (fetchTransError) {
            console.error('Error fetching transaction buyer:', fetchTransError);
            alert('Failed to mark as sent: ' + fetchTransError.message);
            return;
        }

        if (!transactions || transactions.length === 0) {
            alert('No active transaction found for this item.');
            return;
        }

        const buyerId = transactions[0].buyer_id;
        const currentStatus = transactions[0].status;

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

        // Determine new status and notification logic
        let newStatus;
        let sendNotification = false;
        let notificationContent = '';

        if (currentStatus === 'requested') {
            newStatus = 'sent';
            sendNotification = true;
            notificationContent = `The item ${itemName} has been marked as sent by the seller.`;
        } else if (currentStatus === 'received') {
            newStatus = 'completed';
            sendNotification = false;
            notificationContent = `The item ${itemName} transaction has been completed by the seller.`;
        } else {
            // For other statuses, do nothing or alert
            alert('Invalid transaction status for marking as sent.');
            return;
        }

        if (sendNotification) {
            const { error: notifError } = await supabase
                .from('notifications')
                .insert({
                    sender_uuid: userUuid,
                    receiver_uuid: buyerUuid,
                    sender_id: studId,
                    receiver_id: buyerId,
                    type: newStatus === 'completed' ? 'mark_completed' : 'mark_sent',
                    content: notificationContent,
                    item_id: itemId,
                    created_at: new Date().toISOString()
                });

            if (notifError) {
                console.error('Error inserting notification:', notifError);
            }
        }

        // Update the transactions table to set status to newStatus for this item and buyer
        const { error: transError } = await supabase
            .from('transactions')
            .update({ status: newStatus })
            .eq('item_uuid', itemId)
            .eq('buyer_id', buyerId);

        if (transError) {
            console.error('Error updating transaction status:', transError);
            alert('Failed to mark as sent: ' + transError.message);
            return;
        }
        
        // Mark that seller has marked as sent/completed in localStorage
        localStorage.setItem(`cancelTimer_seller_${itemId}_marked_sent`, 'true');

        // If transaction completed, update item status to sold
        if (newStatus === 'completed') {
            const { error: itemUpdateError } = await supabase
                .from('item')
                .update({ item_status: 'sold' })
                .eq('item_id', itemId);

            if (itemUpdateError) {
                console.error('Error updating item status to sold:', itemUpdateError);
                alert('Failed to update item status to sold.');
                return;
            }
        }

        showBanner(
            newStatus === 'completed'
                ? 'Transaction marked as completed successfully.'
                : 'Item marked as sent successfully.',
            'success'
        );

        // Remove the inline button UI update code from markAsSent function
        // Instead, refresh the items list to update UI based on transaction status
        await fetchUserPostedItems();
    } catch (err) {
        console.error('Unexpected error marking as sent:', err);
        alert('Failed to mark as sent due to unexpected error.');
    } finally {
        document.body.removeChild(popupOverlay);
        markAsSentClicked = false;
    }
});

}


// Call fetchUserProfile and fetchUserPostedItems on page load
// Removed duplicate window.onload to avoid overwriting previous handlers

async function uploadProfilePicture(event) {
    const file = event.target.files[0];
    if (!file) return;

    const studId = localStorage.getItem('stud_id');
    if (!studId) {
        alert('User not logged in. Redirecting to login page.');
        window.location.href = 'index.html';
        return;
    }

    const filePath = `profile-${studId}-${Date.now()}`;
    const { data, error } = await supabase.storage
        .from('profile-photos')
        .upload(filePath, file);

    if (error) {
        console.error('Error uploading profile picture:', error);
        alert('Failed to upload profile picture. Please try again.');
        return;
    }

    const publicURL = `https://wuhgqjeijmxsgvnykttj.supabase.co/storage/v1/object/public/profile-photos/${filePath}`;

    // Update the profile picture URL in the database
    const { error: updateError } = await supabase
        .from('student')
        .update({ stud_picture: publicURL })
        .eq('stud_id', studId);

    if (updateError) {
        console.error('Error updating profile picture URL:', updateError);
        showBanner('Failed to save profile picture. Please try again.', 'error');
        return;
    }

    // Update the profile picture on the page
    document.getElementById('profilePicture').src = publicURL;
    showBanner('Profile picture updated successfully!', 'success');


}

// Attach the function to the global window object
window.uploadProfilePicture = uploadProfilePicture;

async function fetchUserProfile() {
    const studId = localStorage.getItem('stud_id'); // Get the logged-in user's ID
    if (!studId) {
        alert('User not logged in. Redirecting to login page.');
        window.location.href = 'index.html';
        return;
    }

    // Fetch user data from Supabase
    const { data: user, error } = await supabase
        .from('student')
        .select('stud_fname, stud_lname, stud_school, stud_bio, stud_picture, stud_age, stud_course, stud_program, stud_year')
        .eq('stud_id', studId)
        .single();

    if (error) {
        console.error('Error fetching user profile:', error);
        alert('Failed to load profile. Please try again.');
        return;
    }

    // Populate the profile fields
    document.getElementById('userName').innerText = `${user.stud_fname} ${user.stud_lname}`;
    document.getElementById('userAge').innerText = `${user.stud_age || ''}`;
    document.getElementById('userYearLevel').innerText = `${user.stud_year || ''}`;
    document.getElementById('userCourse').innerText = `${user.stud_course || ''}`;
    document.getElementById('userProgram').innerText = `${user.stud_program || ''}`;
    document.getElementById('bioDisplay').textContent = user.stud_bio || 'Place your Bio here...';

    // Display the profile picture
    const profilePicture = document.getElementById('profilePicture');
    profilePicture.src = user.stud_picture || '../../Homepage_images/circle-user.png';

    // Display the program logo based on program
    const programLogo = document.getElementById('programLogo');
    if (programLogo && user.stud_program) {
        const programName = user.stud_program.toLowerCase().trim();
        let programImagePath = '';
        
        switch(programName) {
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

    updateCounter();
}
window.fetchUserProfile = fetchUserProfile;

// Add new function to fetch and render feedback for the user
async function fetchFeedback() {
    const studId = localStorage.getItem('stud_id');
    if (!studId) {
        console.error('User not logged in');
        return [];
    }
    const { data, error } = await supabase
        .from('feedback')
        .select(`
            feedback_id,
            item:item_id (
                item_name
            ),
            stars,
            comment,
            created_at,
            buyer:buyer_id (
                stud_fname,
                stud_lname
            )
        `)
        .eq('seller_id', studId)
        .order('created_at', { ascending: false });

    if (error) {
        console.error('Error fetching feedback:', error);
        return [];
    }
    return data;
}

async function renderFeedback() {
    const feedbackList = document.getElementById('feedbackList');
    feedbackList.innerHTML = '';

    const feedbacks = await fetchFeedback();

    // Calculate average stars
    let totalStars = 0;
    let count = 0;
    if (feedbacks && feedbacks.length > 0) {
        feedbacks.forEach(fb => {
            totalStars += fb.stars;
            count++;
        });
    }
    const avgStars = count > 0 ? (totalStars / count) : 0;

    // Update average star rating display in profile section
    const ratingSpan = document.querySelector('.rating-text');
    if (ratingSpan) {
        ratingSpan.textContent = `${avgStars.toFixed(1)} (${count})`;
    }

    if (!feedbacks || feedbacks.length === 0) {
        const emptyMsg = document.createElement('li');
        emptyMsg.className = 'empty-message text-gray-500';
        emptyMsg.textContent = 'No feedback received yet...';
        feedbackList.appendChild(emptyMsg);
        return;
    }

    feedbacks.forEach(fb => {
        const li = document.createElement('li');
        li.style.borderBottom = '1px solid #eee';
        li.style.padding = '8px 5px';

        const starsSpan = document.createElement('span');
        starsSpan.style.color = '#FFD700';
        starsSpan.style.fontSize = '18px';
        starsSpan.style.marginRight = '10px';
        starsSpan.textContent = '★'.repeat(fb.stars) + '☆'.repeat(5 - fb.stars);

        const buyerSpan = document.createElement('span');
        buyerSpan.style.fontWeight = 'bold';
        buyerSpan.textContent = `${fb.buyer.stud_fname} ${fb.buyer.stud_lname}`;

        const itemSpan = document.createElement('span');
        itemSpan.style.fontStyle = 'italic';
        itemSpan.style.marginLeft = '10px';
        itemSpan.textContent = `on "${fb.item ? fb.item.item_name : 'Unknown item'}"`;

        const commentP = document.createElement('p');
        commentP.textContent = fb.comment || '';
        commentP.style.margin = '5px 0 0 0';

        li.appendChild(starsSpan);
        li.appendChild(buyerSpan);
        li.appendChild(itemSpan);
        li.appendChild(commentP);

        feedbackList.appendChild(li);
    });
}

// Call renderFeedback on page load
renderFeedback();
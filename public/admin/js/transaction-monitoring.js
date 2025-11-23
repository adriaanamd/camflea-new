// Sidenav toggle functionality
const menuToggle = document.getElementById('menuToggle');
const sidenav = document.getElementById('sidenav');
const sidenavOverlay = document.getElementById('sidenavOverlay');

function toggleSidenav() {
    sidenav.classList.toggle('open');
    sidenavOverlay.classList.toggle('active');
}

function closeSidenav() {
    sidenav.classList.remove('open');
    sidenavOverlay.classList.remove('active');
}

menuToggle.addEventListener('click', toggleSidenav);
sidenavOverlay.addEventListener('click', closeSidenav);

// Close sidenav when navigating on mobile
const navButtons = document.querySelectorAll('.nav-button');
navButtons.forEach(button => {
    button.addEventListener('click', () => {
        if (window.innerWidth < 1000) {
            closeSidenav();
        }
    });
});

// Handle window resize
window.addEventListener('resize', () => {
    if (window.innerWidth >= 1000) {
        closeSidenav();
    }
});

// Secure configuration - gets credentials from server API
let supabase = null;

async function initializeSupabase() {
    try {
        console.log('🔧 Initializing Supabase configuration...');
        const response = await fetch('/api/config');
        if (!response.ok) {
            throw new Error(`Failed to fetch config: ${response.status} ${response.statusText}`);
        }
        
        const config = await response.json();
        console.log('✅ Config fetched successfully:', { 
            hasUrl: !!config.supabaseUrl, 
            hasKey: !!config.supabaseKey,
            urlLength: config.supabaseUrl?.length || 0
        });
        
        supabase = window.supabase.createClient(config.supabaseUrl, config.supabaseKey);
        console.log('✅ Supabase client created successfully');
        return supabase;
    } 
    catch (error) {
        console.error('❌ Error initializing Supabase:', error);
        console.error('Stack trace:', error.stack);
        throw error;
    }
}

const transactionsTableBody = document.querySelector('#transactionsTable tbody');
const searchBar = document.getElementById('searchBar');
const logoutBtn = document.getElementById('logoutBtn');
const exportPdfBtn = document.getElementById('exportPdfBtn');

logoutBtn.addEventListener('click', () => {
    window.location.href = '/index.html';
});

// PDF Export functionality
exportPdfBtn.addEventListener('click', () => {
    const { jsPDF } = window.jspdf;
    const doc = new jsPDF();
    
    // Get the currently displayed transactions (respects search filter)
    const currentTransactions = [];
    const tableRows = document.querySelectorAll('#transactionsTable tbody tr');
    
    tableRows.forEach(row => {
        const cells = row.querySelectorAll('td');
        if (cells.length > 0) {
            currentTransactions.push([
                cells[0].textContent, // Transaction ID
                cells[1].textContent, // Buyer Name
                cells[2].textContent, // Seller Name
                cells[3].textContent, // Product Name
                cells[4].textContent, // Status
                cells[5].textContent, // Created At
                cells[6].textContent  // Updated At
            ]);
        }
    });
    
    // Add title
    doc.setFontSize(18);
    doc.setTextColor(8, 79, 106);
    doc.text('CamFlea - Transaction Monitoring Report', 14, 20);
    
    // Add export date
    doc.setFontSize(10);
    doc.setTextColor(100);
    doc.text(`Generated: ${new Date().toLocaleString()}`, 14, 28);
    
    // Add total count
    doc.text(`Total Transactions: ${currentTransactions.length}`, 14, 34);
    
    // Create table
    doc.autoTable({
        head: [['Transaction ID', 'Buyer', 'Seller', 'Product', 'Status', 'Created At', 'Updated At']],
        body: currentTransactions,
        startY: 40,
        theme: 'grid',
        styles: {
            fontSize: 8,
            cellPadding: 2,
        },
        headStyles: {
            fillColor: [8, 79, 106],
            textColor: 255,
            fontStyle: 'bold'
        },
        alternateRowStyles: {
            fillColor: [249, 249, 249]
        },
        columnStyles: {
            0: { cellWidth: 25 }, // Transaction ID
            1: { cellWidth: 30 }, // Buyer
            2: { cellWidth: 30 }, // Seller
            3: { cellWidth: 35 }, // Product
            4: { cellWidth: 20 }, // Status
            5: { cellWidth: 30 }, // Created At
            6: { cellWidth: 30 }  // Updated At
        }
    });
    
    // Save the PDF
    const fileName = `CamFlea_Transactions_${new Date().toISOString().split('T')[0]}.pdf`;
    doc.save(fileName);
});



// Transaction data storage
let transactions = [];

async function fetchTransactions() {
    console.log('🔄 Fetching transactions from database...');
    
    try {
        // Make sure Supabase is initialized
        if (!supabase) {
            console.log('🔧 Initializing Supabase...');
            await initializeSupabase();
        }
        
        // First, let's check what tables exist and their row counts
        console.log('🔍 DEBUG: Checking database tables...');
        await debugDatabaseTables();
        
        console.log('📊 Querying transactions table...');
        
        // First try a simple count query
        console.log('🔢 DEBUG: Counting total transactions...');
        const { count, error: countError } = await supabase
            .from('transactions')
            .select('*', { count: 'exact', head: true });
            
        if (countError) {
            console.error('❌ Count query error:', countError);
        } else {
            console.log(`📊 Total transactions in database: ${count}`);
        }
        
        // Try simple query first without joins
        console.log('🔍 DEBUG: Simple query without joins...');
        const { data: simpleData, error: simpleError } = await supabase
            .from('transactions')
            .select('*')
            .limit(5);
            
        if (simpleError) {
            console.error('❌ Simple query error:', simpleError);
        } else {
            console.log('📋 Sample transaction data (no joins):', simpleData);
            if (simpleData && simpleData.length > 0) {
                console.log('🔑 Transaction keys:', Object.keys(simpleData[0]));
                console.log('📝 First transaction:', simpleData[0]);
            }
        }
        
        // Skip complex joins - use manual joins that replicate your working SQL
        console.log('🔗 Using manual joins (replicating your working SQL)...');
        const data = await fetchTransactionsWithManualJoins();
        
        if (!data) {
            console.log('🔄 Manual joins failed, falling back to simple query...');
            transactions = simpleData || [];
            displayTransactions(transactions);
            return;
        }

        transactions = data || [];
        console.log(`✅ Successfully loaded ${transactions.length} transactions with joins`);
        console.log('📋 Sample joined data:', transactions.length > 0 ? transactions[0] : 'No data');
        
        displayTransactions(transactions);
        
    } catch (error) {
        console.error('❌ Error fetching transactions:', error);
        showError(`Failed to load transactions: ${error.message}`);
    }
}

// Manual join function - replicates your working SQL exactly
async function fetchTransactionsWithManualJoins() {
    try {
        console.log('🔨 Replicating your SQL query manually...');
        console.log('🔨 SQL: SELECT t.transac_id, t.buyer_id, t.seller_id, t.item_uuid, t.status, t.created_at, t.updated_at FROM transactions t...');
        
        // Step 1: Get transactions (equivalent to FROM transactions t)
        const { data: transactionsData, error: transError } = await supabase
            .from('transactions')
            .select('transac_id, buyer_id, seller_id, item_uuid, status, created_at, updated_at')
            .order('created_at', { ascending: false });
            
        if (transError) {
            console.error('❌ Failed to fetch transactions:', transError);
            return null;
        }
        
        if (!transactionsData || transactionsData.length === 0) {
            console.log('ℹ️ No transactions found in database');
            return [];
        }
        
        console.log(`🔨 Step 1 complete: Got ${transactionsData.length} transactions`);
        console.log('📋 Sample transaction:', transactionsData[0]);
        
        // Step 2: Get buyers (equivalent to JOIN student buyer ON t.buyer_id = buyer.stud_id)
        const buyerIds = [...new Set(transactionsData.map(t => t.buyer_id).filter(Boolean))];
        console.log(`🔨 Step 2: Fetching ${buyerIds.length} unique buyers...`);
        
        const { data: buyersData, error: buyersError } = await supabase
            .from('student')
            .select('stud_id, stud_fname, stud_lname')
            .in('stud_id', buyerIds);
            
        if (buyersError) {
            console.error('❌ Failed to fetch buyers:', buyersError);
        }
        console.log(`🔨 Got ${buyersData?.length || 0} buyers`);
        
        // Step 3: Get sellers (equivalent to JOIN student seller ON t.seller_id = seller.stud_id)  
        const sellerIds = [...new Set(transactionsData.map(t => t.seller_id).filter(Boolean))];
        console.log(`🔨 Step 3: Fetching ${sellerIds.length} unique sellers...`);
        
        const { data: sellersData, error: sellersError } = await supabase
            .from('student')
            .select('stud_id, stud_fname, stud_lname')
            .in('stud_id', sellerIds);
            
        if (sellersError) {
            console.error('❌ Failed to fetch sellers:', sellersError);
        }
        console.log(`🔨 Got ${sellersData?.length || 0} sellers`);
        
        // Step 4: Get items (equivalent to JOIN item ON t.item_uuid = item.item_id)
        const itemUuids = [...new Set(transactionsData.map(t => t.item_uuid).filter(Boolean))];
        console.log(`🔨 Step 4: Fetching ${itemUuids.length} unique items...`);
        
        const { data: itemsData, error: itemsError } = await supabase
            .from('item')
            .select('item_id, item_name')
            .in('item_id', itemUuids);
            
        if (itemsError) {
            console.error('❌ Failed to fetch items:', itemsError);
        }
        console.log(`🔨 Got ${itemsData?.length || 0} items`);
        
        // Step 5: Create lookup maps for joins
        const buyersMap = new Map();
        (buyersData || []).forEach(buyer => {
            buyersMap.set(buyer.stud_id, buyer);
        });
        
        const sellersMap = new Map();
        (sellersData || []).forEach(seller => {
            sellersMap.set(seller.stud_id, seller);
        });
        
        const itemsMap = new Map();
        (itemsData || []).forEach(item => {
            itemsMap.set(item.item_id, item);
        });
        
        // Step 6: Combine data (equivalent to the JOINs)
        const combinedData = transactionsData.map(transaction => ({
            transac_id: transaction.transac_id,
            buyer_id: transaction.buyer_id,
            seller_id: transaction.seller_id,
            item_uuid: transaction.item_uuid,
            status: transaction.status,
            created_at: transaction.created_at,
            updated_at: transaction.updated_at,
            buyer: buyersMap.get(transaction.buyer_id) || null,
            seller: sellersMap.get(transaction.seller_id) || null,
            item: itemsMap.get(transaction.item_uuid) || null
        }));
        
        console.log(`✅ Manual SQL replication complete: ${combinedData.length} transactions with joined data`);
        console.log('📋 Sample combined data:', combinedData[0]);
        
        return combinedData;
        
    } catch (error) {
        console.error('❌ Manual SQL replication failed:', error);
        return null;
    }
}

// Debug function to check database tables
async function debugDatabaseTables() {
    try {
        console.log('🔍 DEBUG: Checking individual tables...');
        
        // Check transactions table
        const { data: transData, error: transError } = await supabase
            .from('transactions')
            .select('transac_id')
            .limit(1);
        console.log('📊 Transactions table check:', { 
            hasData: transData && transData.length > 0, 
            error: transError?.message,
            sampleId: transData?.[0]?.transac_id 
        });
        
        // Check student table
        const { data: studentData, error: studentError } = await supabase
            .from('student')
            .select('stud_id, stud_fname, stud_lname')
            .limit(1);
        console.log('👥 Student table check:', { 
            hasData: studentData && studentData.length > 0, 
            error: studentError?.message,
            sample: studentData?.[0]
        });
        
        // Check item table
        const { data: itemData, error: itemError } = await supabase
            .from('item')
            .select('item_id, item_name')
            .limit(1);
        console.log('📦 Item table check:', { 
            hasData: itemData && itemData.length > 0, 
            error: itemError?.message,
            sample: itemData?.[0]
        });
        
    } catch (debugError) {
        console.error('❌ Debug table check failed:', debugError);
    }
}

function displayTransactions(transactionsToDisplay) {
    console.log(`🎨 Displaying ${transactionsToDisplay.length} transactions...`);
    
    // Clear existing content
    transactionsTableBody.innerHTML = '';
    
    // Show/hide no results message
    const noResultsDiv = document.getElementById('noResults');
    if (transactionsToDisplay.length === 0) {
        if (noResultsDiv) noResultsDiv.style.display = 'block';
        return;
    } else {
        if (noResultsDiv) noResultsDiv.style.display = 'none';
    }
    
    // Display each transaction
    transactionsToDisplay.forEach((transaction) => {
        const row = document.createElement('tr');
        
        // Extract data with fallbacks
        const transactionId = transaction.transac_id || 'N/A';
        const buyerName = getBuyerName(transaction);
        const sellerName = getSellerName(transaction);
        const itemName = getItemName(transaction);
        const status = transaction.status || 'Unknown';
        const createdAt = formatDate(transaction.created_at);
        const updatedAt = formatDate(transaction.updated_at);
        
        row.innerHTML = `
            <td>${transactionId}</td>
            <td>${buyerName}</td>
            <td>${sellerName}</td>
            <td>${itemName}</td>
            <td><span class="status-badge status-${status.toLowerCase()}">${status}</span></td>
            <td>${createdAt}</td>
            <td>${updatedAt}</td>
        `;
        
        transactionsTableBody.appendChild(row);
    });
    
    console.log(`✅ Successfully displayed ${transactionsToDisplay.length} transactions`);
}

// Helper functions for data extraction
function getBuyerName(transaction) {
    // If we have joined buyer data
    if (transaction.buyer && (transaction.buyer.stud_fname || transaction.buyer.stud_lname)) {
        return `${transaction.buyer.stud_fname || ''} ${transaction.buyer.stud_lname || ''}`.trim();
    }
    // Fallback to buyer ID
    return `Buyer ID: ${transaction.buyer_id || transaction.buyer_uuid || 'Unknown'}`;
}

function getSellerName(transaction) {
    // If we have joined seller data
    if (transaction.seller && (transaction.seller.stud_fname || transaction.seller.stud_lname)) {
        return `${transaction.seller.stud_fname || ''} ${transaction.seller.stud_lname || ''}`.trim();
    }
    // Fallback to seller ID
    return `Seller ID: ${transaction.seller_id || transaction.seller_uuid || 'Unknown'}`;
}

function getItemName(transaction) {
    // If we have joined item data
    if (transaction.item && transaction.item.item_name) {
        return transaction.item.item_name;
    }
    // Fallback to item UUID
    return `Item: ${transaction.item_uuid || 'Unknown'}`;
}

function formatDate(dateString) {
    if (!dateString) return 'N/A';
    try {
        return new Date(dateString).toLocaleString('en-US', {
            year: 'numeric',
            month: 'short',
            day: '2-digit',
            hour: '2-digit',
            minute: '2-digit'
        });
    } catch (error) {
        console.warn('Invalid date:', dateString);
        return 'Invalid Date';
    }
}

function showError(message) {
    transactionsTableBody.innerHTML = `<tr><td colspan="7" class="error-message">❌ ${message}</td></tr>`;
}

// Search functionality
searchBar.addEventListener('input', (e) => {
    const query = e.target.value.toLowerCase().trim();
    
    if (query === '') {
        displayTransactions(transactions);
        return;
    }
    
    const filtered = transactions.filter(transaction => {
        const transactionId = (transaction.transac_id || '').toString().toLowerCase();
        const buyerName = getBuyerName(transaction).toLowerCase();
        const sellerName = getSellerName(transaction).toLowerCase();
        const itemName = getItemName(transaction).toLowerCase();
        const status = (transaction.status || '').toLowerCase();
        
        return (
            transactionId.includes(query) ||
            buyerName.includes(query) ||
            sellerName.includes(query) ||
            itemName.includes(query) ||
            status.includes(query)
        );
    });
    
    displayTransactions(filtered);
});

// Initialize when page loads
window.addEventListener('DOMContentLoaded', async () => {
    console.log('🚀 Transaction Monitoring - Page Loaded');
    
    try {
        // Show loading message
        transactionsTableBody.innerHTML = '<tr><td colspan="7">Loading transactions...</td></tr>';
        
        // Initialize and fetch data
        await fetchTransactions();
        
        console.log('✅ Transaction monitoring initialized successfully');
        
    } catch (error) {
        console.error('❌ Failed to initialize transaction monitoring:', error);
        showError(`Initialization failed: ${error.message}`);
    }
});
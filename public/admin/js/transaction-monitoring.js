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

// Use direct service role credentials to bypass RLS (like the working old version)
const supabaseUrl = 'https://wuhgqjeijmxsgvnykttj.supabase.co';
const supabaseKey = 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6Ind1aGdxamVpam14c2d2bnlrdHRqIiwicm9sZSI6InNlcnZpY2Vfcm9sZSIsImlhdCI6MTc0MjgyOTMwNCwiZXhwIjoyMDU4NDA1MzA0fQ.z25Bc1YxdBjWo5b9ezMW7noMSTehSNzTtzOCLFNm-o4';
const supabase = window.supabase.createClient(supabaseUrl, supabaseKey);

async function initializeSupabase() {
    // Already initialized above
    console.log('✅ Supabase initialized with service role key');
    return supabase;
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
    try {
        console.log('Fetching transactions with service role key (bypasses RLS)...');
        
        // Step 1: Get all transactions
        const { data: transactionsData, error: transError } = await supabase
            .from('transactions')
            .select('transac_id, buyer_id, seller_id, item_uuid, status, created_at, updated_at')
            .order('created_at', { ascending: false });

        if (transError) {
            throw transError;
        }

        if (!transactionsData || transactionsData.length === 0) {
            transactions = [];
            displayTransactions(transactions);
            return;
        }

        console.log(`Found ${transactionsData.length} transactions`);

        // Step 2: Get all unique buyer IDs and fetch buyer data
        const buyerIds = [...new Set(transactionsData.map(t => t.buyer_id).filter(Boolean))];
        console.log(`Fetching ${buyerIds.length} buyers...`);
        
        const { data: buyersData, error: buyersError } = await supabase
            .from('student')
            .select('stud_id, stud_fname, stud_lname')
            .in('stud_id', buyerIds);

        if (buyersError) {
            console.error('Error fetching buyers:', buyersError);
        }

        // Step 3: Get all unique seller IDs and fetch seller data
        const sellerIds = [...new Set(transactionsData.map(t => t.seller_id).filter(Boolean))];
        console.log(`Fetching ${sellerIds.length} sellers...`);
        
        const { data: sellersData, error: sellersError } = await supabase
            .from('student')
            .select('stud_id, stud_fname, stud_lname')
            .in('stud_id', sellerIds);

        if (sellersError) {
            console.error('Error fetching sellers:', sellersError);
        }

        // Step 4: Get all unique item UUIDs and fetch item data
        const itemUuids = [...new Set(transactionsData.map(t => t.item_uuid).filter(Boolean))];
        console.log(`Fetching ${itemUuids.length} items...`);
        
        const { data: itemsData, error: itemsError } = await supabase
            .from('item')
            .select('item_id, item_name')
            .in('item_id', itemUuids);

        if (itemsError) {
            console.error('Error fetching items:', itemsError);
        }

        // Step 5: Create lookup maps for efficient joining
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

        // Step 6: Join the data manually (replicating SQL JOIN behavior)
        const joinedTransactions = transactionsData.map(transaction => {
            const buyer = buyersMap.get(transaction.buyer_id);
            const seller = sellersMap.get(transaction.seller_id);
            const item = itemsMap.get(transaction.item_uuid);

            return {
                transac_id: transaction.transac_id,
                buyer_id: transaction.buyer_id,
                seller_id: transaction.seller_id,
                item_uuid: transaction.item_uuid,
                status: transaction.status,
                created_at: transaction.created_at,
                updated_at: transaction.updated_at,
                buyer: buyer,
                seller: seller,
                item: item
            };
        });

        console.log(`Successfully joined ${joinedTransactions.length} transactions`);
        console.log('Sample joined transaction:', joinedTransactions[0]);

        transactions = joinedTransactions;
        displayTransactions(transactions);

    } catch (error) {
        console.error('Error fetching transactions:', error);
        transactionsTableBody.innerHTML = '<tr><td colspan="7">Error loading transactions.</td></tr>';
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
    transactionsTableBody.innerHTML = '';
    
    if (transactionsToDisplay.length === 0) {
        document.getElementById('noResults').style.display = 'block';
        return;
    } else {
        document.getElementById('noResults').style.display = 'none';
    }

    transactionsToDisplay.forEach(transaction => {
        const tr = document.createElement('tr');
        
        // Format names safely
        const buyerName = transaction.buyer ? 
            `${transaction.buyer.stud_fname || ''} ${transaction.buyer.stud_lname || ''}`.trim() : 'N/A';
        const sellerName = transaction.seller ? 
            `${transaction.seller.stud_fname || ''} ${transaction.seller.stud_lname || ''}`.trim() : 'N/A';
        const itemName = transaction.item?.item_name || 'N/A';
        
        tr.innerHTML = `
            <td>${transaction.transac_id}</td>
            <td>${buyerName}</td>
            <td>${sellerName}</td>
            <td>${itemName}</td>
            <td><span class="status-badge status-${transaction.status}">${transaction.status}</span></td>
            <td>${formatDate(transaction.created_at)}</td>
            <td>${formatDate(transaction.updated_at)}</td>
        `;
        
        transactionsTableBody.appendChild(tr);
    });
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
searchBar.addEventListener('input', () => {
    const query = searchBar.value.toLowerCase();
    const filtered = transactions.filter(transaction => {
        const buyerName = transaction.buyer ? 
            `${transaction.buyer.stud_fname || ''} ${transaction.buyer.stud_lname || ''}`.toLowerCase() : '';
        const sellerName = transaction.seller ? 
            `${transaction.seller.stud_fname || ''} ${transaction.seller.stud_lname || ''}`.toLowerCase() : '';
        const itemName = transaction.item?.item_name?.toLowerCase() || '';
        const status = transaction.status?.toLowerCase() || '';
        const transactionId = transaction.transac_id.toString().toLowerCase();
        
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
    // Initialize Supabase configuration first
    if (!supabase) {
        await initializeSupabase();
    }
    
    fetchTransactions();
});
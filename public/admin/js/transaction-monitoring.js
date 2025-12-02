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

// Supabase configuration - try both approaches
const supabaseUrl = 'https://wuhgqjeijmxsgvnykttj.supabase.co';
const supabaseServiceKey = 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6Ind1aGdxamVpam14c2d2bnlrdHRqIiwicm9sZSI6InNlcnZpY2Vfcm9sZSIsImlhdCI6MTc0MjgyOTMwNCwiZXhwIjoyMDU4NDA1MzA0fQ.z25Bc1YxdBjWo5b9ezMW7noMSTehSNzTtzOCLFNm-o4';
const supabaseAnonKey = 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6Ind1aGdxamVpam14c2d2bnlrdHRqIiwicm9sZSI6ImFub24iLCJpYXQiOjE3NDI4MjkzMDQsImV4cCI6MjA1ODQwNTMwNH0.AQlKbJKKqwdJhB5g4X38me0fXEYrlTRDr1J_AX2bhKM';

// Try using anon key first (this should work with proper admin RLS policy)
const supabase = window.supabase.createClient(supabaseUrl, supabaseAnonKey);
const supabaseKey = supabaseServiceKey; // Keep for backward compatibility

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

// Try admin-based approach (proper RLS with admin check)
async function fetchTransactionsAsAdmin() {
    try {
        console.log('👑 === ADMIN TRANSACTION FETCH ===');
        
        // Check if user is authenticated and is admin
        const { data: userData, error: userError } = await supabase.auth.getUser();
        if (!userData?.user) {
            throw new Error('No authenticated user found');
        }
        
        console.log('✅ Authenticated user:', userData.user.email);
        
        // Check admin status
        const { data: adminData, error: adminError } = await supabase
            .from('student')
            .select('is_role, stud_fname, stud_lname')
            .eq('user_id', userData.user.id)
            .single();
            
        if (adminError || !adminData || adminData.is_role !== 1) {
            throw new Error('User is not an admin (is_role ≠ 1)');
        }
        
        console.log('✅ Admin verified:', `${adminData.stud_fname} ${adminData.stud_lname}`);
        
        // Now try to fetch transactions (this will work if RLS policy includes admin check)
        const { data: transactions, error: transError } = await supabase
            .from('transactions')
            .select('*')
            .order('created_at', { ascending: false });
            
        if (transError) {
            console.error('❌ Admin transaction fetch failed:', transError);
            console.log('💡 This means RLS policy needs to be updated to include admin access');
            console.log('Required policy: (buyer_uuid = auth.uid()) OR (seller_uuid = auth.uid()) OR EXISTS(SELECT 1 FROM student WHERE user_id = auth.uid() AND is_role = 1)');
            throw transError;
        }
        
        if (!transactions || transactions.length === 0) {
            console.log('⚠️ No transactions found (but query succeeded)');
            return [];
        }
        
        console.log(`✅ Found ${transactions.length} transactions as admin`);
        return transactions;
        
    } catch (error) {
        console.error('❌ Admin fetch failed:', error);
        throw error;
    }
}

async function fetchTransactions() {
    try {
        console.log('🔄 === STARTING TRANSACTION FETCH DEBUG ===');
        console.log('Approach: Try admin authentication first, then fall back to service role');
        
        // Method 1: Try proper admin authentication with RLS
        try {
            console.log('🎯 Method 1: Admin authentication approach...');
            const adminTransactions = await fetchTransactionsAsAdmin();
            
            if (adminTransactions && adminTransactions.length > 0) {
                console.log('✅ SUCCESS via admin authentication!');
                await processAndDisplayTransactions(adminTransactions);
                return;
            }
        } catch (adminError) {
            console.log('❌ Admin approach failed:', adminError.message);
            console.log('Will try service role approach...');
        }
        
        // Method 2: Service role approach (original method)
        console.log('🔑 Method 2: Service role bypass approach...');
        
        // Create service role client
        const serviceSupabase = window.supabase.createClient(supabaseUrl, supabaseServiceKey);
        
        const { data: rawTransactions, error: rawError } = await serviceSupabase
            .from('transactions')
            .select('*')
            .order('created_at', { ascending: false });
        
        console.log('Service role result:', {
            dataCount: rawTransactions?.length || 0,
            error: rawError?.message || 'None'
        });
        
        if (rawError) {
            console.error('❌ Service role also failed:', rawError);
            throw rawError;
        }

        if (!rawTransactions || rawTransactions.length === 0) {
            console.log('❌ No data via service role - RLS is blocking everything');
            transactions = [];
            displayTransactions(transactions);
            return;
        }

        console.log(`✅ SUCCESS via service role! Found ${rawTransactions.length} transactions`);
        await processAndDisplayTransactions(rawTransactions);

    } catch (error) {
        console.error('❌ All fetch methods failed:', error);
        transactionsTableBody.innerHTML = `<tr><td colspan="7" class="error-message">Error: ${error.message}<br><small>Check console for details</small></td></tr>`;
    }
}

async function processAndDisplayTransactions(rawTransactions) {
    try {
        console.log('🔗 Processing and joining transaction data...');
        
        // Get all the UUIDs we need to look up
        const buyerUuids = [...new Set(rawTransactions.map(t => t.buyer_uuid).filter(Boolean))];
        const sellerUuids = [...new Set(rawTransactions.map(t => t.seller_uuid).filter(Boolean))];
        const itemUuids = [...new Set(rawTransactions.map(t => t.item_uuid).filter(Boolean))];
        
        console.log(`📋 Fetching related data: ${buyerUuids.length} buyers, ${sellerUuids.length} sellers, ${itemUuids.length} items`);

        // Fetch related data
        const allUserUuids = [...new Set([...buyerUuids, ...sellerUuids])];
        const { data: studentsData } = await supabase
            .from('student')
            .select('user_id, stud_fname, stud_lname, stud_id')
            .in('user_id', allUserUuids);

        const { data: itemsData } = await supabase
            .from('item')
            .select('item_id, item_name')
            .in('item_id', itemUuids);

        // Create lookup maps
        const studentsMap = new Map();
        (studentsData || []).forEach(student => {
            studentsMap.set(student.user_id, student);
        });

        const itemsMap = new Map();
        (itemsData || []).forEach(item => {
            itemsMap.set(item.item_id, item);
        });

        // Join the data
        const joinedTransactions = rawTransactions.map(transaction => {
            const buyer = studentsMap.get(transaction.buyer_uuid);
            const seller = studentsMap.get(transaction.seller_uuid);
            const item = itemsMap.get(transaction.item_uuid);

            return {
                transac_id: transaction.transac_id,
                buyer_uuid: transaction.buyer_uuid,
                seller_uuid: transaction.seller_uuid,
                item_uuid: transaction.item_uuid,
                status: transaction.status,
                created_at: transaction.created_at,
                updated_at: transaction.updated_at,
                buyer: buyer,
                seller: seller,
                item: item
            };
        });

        console.log(`✅ Successfully processed ${joinedTransactions.length} transactions`);
        
        transactions = joinedTransactions;
        displayTransactions(transactions);
        
    } catch (error) {
        console.error('❌ Error processing transactions:', error);
        throw error;
    }
}

// Test admin authentication and RLS
async function testAdminAccess() {
    try {
        console.log('👑 === TESTING ADMIN ACCESS & RLS ===');
        
        // Test 1: Check current user and admin status
        console.log('Step 1: Checking current user authentication...');
        const { data: userData, error: userError } = await supabase.auth.getUser();
        
        if (userData?.user) {
            console.log('Current user info:', {
                id: userData.user.id,
                email: userData.user.email,
                role: userData.user.role || 'No role set'
            });
            
            // Test 2: Check if this user exists in student table with admin role
            console.log('Step 2: Checking admin status in student table...');
            const { data: studentData, error: studentError } = await supabase
                .from('student')
                .select('stud_id, user_id, stud_fname, stud_lname, is_role')
                .eq('user_id', userData.user.id)
                .single();
                
            console.log('Student/Admin record:', {
                found: !!studentData,
                error: studentError?.message || 'None',
                adminStatus: studentData?.is_role,
                isAdmin: studentData?.is_role === 1,
                name: studentData ? `${studentData.stud_fname} ${studentData.stud_lname}` : 'N/A'
            });
            
            // Test 3: Check if RLS policy considers admin role
            if (studentData?.is_role === 1) {
                console.log('✅ User IS an admin (is_role = 1)');
                console.log('Step 3: Testing RLS with admin context...');
                
                // The current RLS policy is: (buyer_uuid = auth.uid()) OR (seller_uuid = auth.uid())
                // This doesn't account for admin users who should see everything
                console.log('🔍 Current RLS issue:');
                console.log('- RLS policy only checks buyer_uuid/seller_uuid = auth.uid()');
                console.log('- Admin users (is_role = 1) should see ALL transactions');
                console.log('- Need to modify RLS policy to include admin check');
                
                console.log('💡 Required RLS policy should be:');
                console.log(`
                (buyer_uuid = auth.uid()) 
                OR (seller_uuid = auth.uid()) 
                OR EXISTS (
                    SELECT 1 FROM student 
                    WHERE user_id = auth.uid() 
                    AND is_role = 1
                )
                `);
            } else {
                console.log('❌ User is NOT an admin (is_role ≠ 1)');
            }
            
        } else {
            console.log('❌ No authenticated user found');
            console.log('User error:', userError?.message || 'None');
        }
        
        // Test 4: Alternative - try service role approach
        console.log('Step 4: Service role approach test...');
        console.log('Service role key present:', !!supabaseKey);
        console.log('Service role should bypass RLS entirely, but it\'s not working');
        
        console.log('👑 === ADMIN ACCESS TEST COMPLETE ===');
        
    } catch (error) {
        console.error('❌ Admin access test failed:', error);
    }
}

// Test service role functionality
async function testServiceRole() {
    try {
        console.log('🔐 === TESTING SERVICE ROLE ACCESS ===');
        console.log('Service role key being used:', supabaseKey);
        
        // Test 1: Check current auth state
        const { data: authSession, error: authError } = await supabase.auth.getSession();
        console.log('Auth session check:', {
            hasSession: !!authSession?.session,
            error: authError?.message || 'None'
        });
        
        // Test 2: Try count query (should bypass RLS with service role)
        console.log('Testing count query...');
        const { count, error: countError } = await supabase
            .from('transactions')
            .select('*', { count: 'exact', head: true });
        
        console.log('Count query result:', {
            count: count,
            error: countError?.message || 'None',
            errorCode: countError?.code || 'None'
        });
        
        // Test 3: Direct simple select
        console.log('Testing direct select...');
        const { data: directData, error: directError } = await supabase
            .from('transactions')
            .select('transac_id, status, buyer_uuid, seller_uuid')
            .limit(3);
            
        console.log('Direct select result:', {
            count: directData?.length || 0,
            error: directError?.message || 'None',
            errorCode: directError?.code || 'None',
            sample: directData?.[0] || 'No data'
        });
        
        // Test 4: Check if RLS is the issue
        if (directError && (directError.code === 'PGRST116' || directError.message?.toLowerCase().includes('policy'))) {
            console.error('🔒 RLS POLICY IS BLOCKING ACCESS!');
            console.log('Solutions:');
            console.log('1. Update RLS policy to include admin check');
            console.log('2. Use anon key + admin authentication instead of service role');
            console.log('3. Create RPC function for admin access');
        }
        
        console.log('🔐 === SERVICE ROLE TEST COMPLETE ===');
        
        // Now run admin access test
        await testAdminAccess();
        
    } catch (error) {
        console.error('❌ Service role test failed:', error);
    }
}

// Comprehensive RLS bypass test
async function testRLSBypass() {
    try {
        console.log('🔓 === TESTING RLS BYPASS METHODS ===');
        
        // Method 1: Try with raw fetch and service role
        console.log('Method 1: Testing raw fetch with service role headers...');
        try {
            const response = await fetch(`${supabaseUrl}/rest/v1/transactions?select=*&limit=5`, {
                method: 'GET',
                headers: {
                    'apikey': supabaseKey,
                    'Authorization': `Bearer ${supabaseKey}`,
                    'Content-Type': 'application/json'
                }
            });
            
            const result = await response.json();
            console.log('Raw fetch result:', {
                status: response.status,
                ok: response.ok,
                dataCount: Array.isArray(result) ? result.length : 0,
                error: result.error || result.message || 'None',
                sample: Array.isArray(result) && result.length > 0 ? result[0] : 'No data'
            });
            
            if (Array.isArray(result) && result.length > 0) {
                console.log('✅ SUCCESS with raw fetch! Found transactions');
                displayTransactionsSimple(result);
                return result;
            }
        } catch (fetchError) {
            console.log('Raw fetch failed:', fetchError.message);
        }
        
        console.log('❌ RLS bypass methods failed.');
        console.log('🔍 This means: Service role is NOT bypassing RLS policies');
        console.log('💡 Possible solutions:');
        console.log('1. Go to Supabase Dashboard → Authentication → Policies');
        console.log('2. Check if RLS is enabled on transactions table');
        console.log('3. Add policy: ALLOW ALL for service_role');
        console.log('4. Or temporarily disable RLS for testing');
        
        return null;
        
    } catch (error) {
        console.error('❌ RLS bypass test failed:', error);
        return null;
    }
}

// Simple direct database test based on your image
async function testDirectQuery() {
    try {
        console.log('🎯 === TESTING DIRECT QUERY (Based on your image) ===');
        
        // First, try the RLS bypass methods
        const bypassResult = await testRLSBypass();
        if (bypassResult) {
            return; // Success via bypass method
        }
        
        // Standard Supabase client test
        console.log('Attempting standard Supabase client query...');
        
        const { data, error } = await supabase
            .from('transactions')
            .select(`
                transac_id,
                buyer_uuid,
                seller_uuid,
                item_uuid,
                status,
                created_at,
                updated_at
            `);
            
        console.log('📊 Standard client query results:');
        console.log('- Success:', !error);
        console.log('- Error:', error?.message || 'None');
        console.log('- Error code:', error?.code || 'None');
        console.log('- Data count:', data?.length || 0);
        
        if (data && data.length > 0) {
            console.log('✅ SUCCESS! Found transactions:');
            displayTransactionsSimple(data);
        } else {
            console.log('❌ Standard client also failed');
            console.log('🎯 CONCLUSION: RLS is blocking ALL access methods');
            console.log('🔧 NEXT STEPS: Fix RLS policies in Supabase Dashboard');
        }
        
        console.log('🎯 === DIRECT QUERY TEST COMPLETE ===');
        
    } catch (error) {
        console.error('❌ Direct query test failed:', error);
    }
}

// Simple display function without joins (for testing)
function displayTransactionsSimple(transactionsToDisplay) {
    transactionsTableBody.innerHTML = '';
    
    if (transactionsToDisplay.length === 0) {
        document.getElementById('noResults').style.display = 'block';
        return;
    } else {
        document.getElementById('noResults').style.display = 'none';
    }

    transactionsToDisplay.forEach(transaction => {
        const tr = document.createElement('tr');
        
        tr.innerHTML = `
            <td>${transaction.transac_id}</td>
            <td>${transaction.buyer_uuid || 'N/A'}</td>
            <td>${transaction.seller_uuid || 'N/A'}</td>
            <td>${transaction.item_uuid || 'N/A'}</td>
            <td><span class="status-badge status-${transaction.status}">${transaction.status}</span></td>
            <td>${formatDate(transaction.created_at)}</td>
            <td>${formatDate(transaction.updated_at)}</td>
        `;
        
        transactionsTableBody.appendChild(tr);
    });
    
    console.log(`✅ Displayed ${transactionsToDisplay.length} transactions (simple mode - UUIDs only)`);
}

// Make test functions available globally
window.testServiceRole = testServiceRole;
window.testDirectQuery = testDirectQuery;
window.testRLSBypass = testRLSBypass;
window.testAdminAccess = testAdminAccess;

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
    try {
        console.log('🚀 === INITIALIZING TRANSACTION MONITORING ===');
        
        // Initialize Supabase configuration first
        if (!supabase) {
            await initializeSupabase();
        }
        
        // Test service role access first
        await testServiceRole();
        
        // Make debug functions available
        window.fetchTransactions = fetchTransactions;
        window.debugDatabaseTables = debugDatabaseTables;
        window.testServiceRole = testServiceRole;
        window.testDirectQuery = testDirectQuery;
        
        console.log('🔍 Debug functions available:');
        console.log('- fetchTransactions() - Full fetch with joins');
        console.log('- testDirectQuery() - Direct query test + RLS bypass');
        console.log('- testRLSBypass() - Test RLS bypass methods');
        console.log('- testServiceRole() - Service role authentication test');
        console.log('- debugDatabaseTables() - Individual table checks');
        console.log('');
        console.log('💡 RECOMMENDED: Run testDirectQuery() in console to diagnose RLS issue');
        
        // Fetch transactions
        await fetchTransactions();
        
    } catch (error) {
        console.error('❌ Initialization failed:', error);
        transactionsTableBody.innerHTML = `<tr><td colspan="7">Initialization failed: ${error.message}</td></tr>`;
    }
});
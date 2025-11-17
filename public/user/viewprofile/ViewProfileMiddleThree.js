// Define confirmDelete and closeDeleteModal as window properties before adding event listeners
async function confirmDelete() {
    const itemId = window.deleteItemIdToConfirm;
    if (!itemId) return;

    try {
        const { error } = await supabase
            .from('item')
            .delete()
            .eq('item_id', itemId);

        if (error) {
            console.error('Error deleting item:', error);
            alert('Failed to delete item: ' + error.message);
        } else {
            await fetchUserPostedItems(); // Await reloading the items list
            showBanner('Item deleted successfully!', 'success');
        }
    } catch (err) {
        console.error('Unexpected error deleting item:', err);
        alert('Failed to delete item due to unexpected error.');
    } finally {
        window.closeDeleteModal();
    }
}

window.closeDeleteModal = function closeDeleteModal() {
    const modal = document.getElementById('deleteConfirmModal');
    if (modal) {
        modal.style.display = 'none';
    }
    window.deleteItemIdToConfirm = null;
};

document.getElementById('confirmDeleteBtn').addEventListener('click', window.confirmDelete);
document.getElementById('cancelDeleteBtn').addEventListener('click', window.closeDeleteModal);

// Close modal if user clicks outside the modal content
document.getElementById('deleteConfirmModal').addEventListener('click', (event) => {
    if (event.target === document.getElementById('deleteConfirmModal')) {
        window.closeDeleteModal();
    }
});

// Function to show the custom alert modal
function showCustomAlert(message) {
    const modal = document.getElementById('customAlertModal');
    const modalBody = document.getElementById('customAlertBody');
    modalBody.textContent = message;
    modal.style.display = 'flex';
}

// Add event listener to close the custom alert modal
document.addEventListener('DOMContentLoaded', function() {
    const closeBtn = document.getElementById('customAlertCloseBtn');
    if (closeBtn) {
        closeBtn.addEventListener('click', () => {
            const modal = document.getElementById('customAlertModal');
            modal.style.display = 'none';
        });
    }

    // Close modal if user clicks outside the modal content
    const modal = document.getElementById('customAlertModal');
    if (modal) {
        modal.addEventListener('click', (event) => {
            if (event.target === modal) {
                event.target.style.display = 'none';
            }
        });
    }
});

// Replace existing alert calls with showCustomAlert
const originalAlert = window.alert;
window.alert = showCustomAlert;

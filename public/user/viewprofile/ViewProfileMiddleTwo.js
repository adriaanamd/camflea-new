// Add event listener for messages from iframe
window.addEventListener('message', function(event) {
if (event.data && event.data.type === 'closePostItemModal') {
        const modal = document.getElementById('editItemModal');
        const iframe = document.getElementById('editItemIframe');
        if (modal && iframe) {
            iframe.src = '';
            modal.style.display = 'none';
        }
    }
});

// Modify editItem function to open modal and load edit_item.html in iframe
function editItem(itemId) {
    const modal = document.getElementById('editItemModal');
    const iframe = document.getElementById('editItemIframe');
    iframe.src = `../../edit_item.html?item_id=${itemId}`;
    modal.style.display = 'flex';
}



// Close modal if user clicks outside the modal content
window.addEventListener('click', (event) => {
    const modal = document.getElementById('editItemModal');
    if (event.target === modal) {
        const iframe = document.getElementById('editItemIframe');
        iframe.src = '';
        modal.style.display = 'none';
    }
});
import { createClient } from 'https://cdn.jsdelivr.net/npm/@supabase/supabase-js/+esm';
import imageCompression from 'https://cdn.jsdelivr.net/npm/browser-image-compression/+esm';

const supabase = createClient(
    'https://wuhgqjeijmxsgvnykttj.supabase.co',
    'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6Ind1aGdxamVpam14c2d2bnlrdHRqIiwicm9sZSI6ImFub24iLCJpYXQiOjE3NDI4MjkzMDQsImV4cCI6MjA1ODQwNTMwNH0._lZy7CE2A8HM1hatjGYrMR8QAUi8nk4L_EuV7Fojhw'
);

let photos = [];

async function deleteFileFromSupabase(filePath) {
    const { error } = await supabase.storage
        .from('item-photos')
        .remove([filePath]);

    if (error) {
        console.error('Error deleting file from Supabase:', error);
        alert('Failed to delete file from storage.');
    } else {
        console.log('File deleted successfully from Supabase:', filePath);
    }
}

document.getElementById('file-upload').addEventListener('change', async function (event) {
    const files = event.target.files;
    const previewContainer = document.getElementById('image-preview');
    previewContainer.innerHTML = '';
    photos = [];

    // Allowed file types: images and videos
    const allowedImageTypes = ['image/jpeg', 'image/png', 'image/gif', 'image/webp'];
    const allowedVideoTypes = ['video/mp4', 'video/quicktime', 'video/x-msvideo', 'video/x-ms-wmv'];
    const allowedTypes = [...allowedImageTypes, ...allowedVideoTypes];
    const MAX_FILE_SIZE = 10 * 1024 * 1024; // 10MB

    for (const file of files) {
        // Validate file type
        if (!allowedTypes.includes(file.type)) {
            alert(`File "${file.name}" has an unsupported type. Please upload images (JPEG, PNG, GIF, WebP) or videos (MP4, MOV, AVI, WMV).`);
            continue;
        }

        // Validate file size (10MB limit)
        if (file.size > MAX_FILE_SIZE) {
            alert(`File "${file.name}" exceeds the 10MB limit. File size: ${(file.size / 1024 / 1024).toFixed(2)}MB.`);
            continue;
        }

        const filePath = `${Date.now()}_${file.name}`;
        const { data, error } = await supabase.storage
            .from('item-photos')
            .upload(filePath, file);

        if (error) {
            console.error('Error uploading file:', error);
            alert('Failed to upload file.');
            continue;
        }

        const publicURL = `https://wuhgqjeijmxsgvnykttj.supabase.co/storage/v1/object/public/item-photos/${filePath}`;

        // Add the uploaded file to the preview with delete button
        const fileContainer = document.createElement('div');
        fileContainer.className = 'img-container';

        const isVideo = allowedVideoTypes.includes(file.type);
        let mediaElement;
        if (isVideo) {
            mediaElement = document.createElement('video');
            mediaElement.src = publicURL;
            mediaElement.className = 'w-24 h-24 object-cover rounded border border-gray-300';
            mediaElement.style.backgroundColor = '#f0f0f0';
            mediaElement.controls = false;
        } else {
            mediaElement = document.createElement('img');
            mediaElement.src = publicURL;
            mediaElement.className = 'w-24 h-24 object-cover rounded border border-gray-300';
        }

        const deleteButton = document.createElement('div');
        deleteButton.className = 'delete-button';
        deleteButton.innerHTML = '&times;';
        deleteButton.onclick = async () => {
            await deleteFileFromSupabase(filePath);
            photos = photos.filter((p) => p !== publicURL);
            fileContainer.remove();
        };

        // Add video badge if applicable
        if (isVideo) {
            const videoBadge = document.createElement('div');
            videoBadge.className = 'absolute top-1 left-1 bg-blue-500 text-white text-xs px-2 py-1 rounded';
            videoBadge.textContent = '▶ VIDEO';
            fileContainer.style.position = 'relative';
            fileContainer.appendChild(videoBadge);
        }

        fileContainer.appendChild(mediaElement);
        fileContainer.appendChild(deleteButton);
        previewContainer.appendChild(fileContainer);

        photos.push(publicURL);
    }
});

document.querySelector('form').addEventListener('submit', async function (event) {
    event.preventDefault();

    const studId = sessionStorage.getItem('stud_id');
    if (!studId) {
        alert('Student ID not found. Please log in again.');
        return;
    }

    const submitButton = event.target.querySelector('button[type="submit"]');
    submitButton.disabled = true;
    submitButton.innerText = 'Posting...';

    const priceType = document.querySelector('input[name="price_type"]:checked').value;

    let itemPrice = null;
    let itemPriceMin = null;
    let itemPriceMax = null;

    if (priceType === 'single') {
        itemPrice = document.getElementById('price').value.trim();
        if (itemPrice === '' || isNaN(itemPrice)) {
            alert('Please enter a valid price.');
            submitButton.disabled = false;
            submitButton.innerText = 'Post';
            return;
        }
    } else if (priceType === 'range') {
        itemPriceMin = document.getElementById('price_min').value.trim();
        itemPriceMax = document.getElementById('price_max').value.trim();
        if (
            itemPriceMin === '' || isNaN(itemPriceMin) ||
            itemPriceMax === '' || isNaN(itemPriceMax)
        ) {
            alert('Please enter valid minimum and maximum prices.');
            submitButton.disabled = false;
            submitButton.innerText = 'Post';
            return;
        }
        if (parseFloat(itemPriceMin) > parseFloat(itemPriceMax)) {
            alert('Minimum price cannot be greater than maximum price.');
            submitButton.disabled = false;
            submitButton.innerText = 'Post';
            return;
        }
    } else if (priceType === 'hidden') {
        // No price needed
    }

    const payload = {
        stud_id: studId,
        item_name: document.getElementById('title').value,
        meeting_place: document.getElementById('meeting_place').value,
        item_description: document.getElementById('description').value,
        item_price_type: priceType,
        item_price: itemPrice,
        item_price_min: itemPriceMin,
        item_price_max: itemPriceMax,
        item_condition: document.getElementById('condition').value,
        item_type: document.getElementById('item_type').value,
        photos: photos,
    };

    try {
        const response = await fetch('/post-item', {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json',
            },
            body: JSON.stringify(payload),
        });

        const result = await response.json();

        if (result.success) {
            alert('Item posted successfully!');
            event.target.reset();
            document.getElementById('image-preview').innerHTML = '';
            photos = [];
        } else {
            alert('Failed to post item: ' + result.message);
        }
    } catch (err) {
        alert('Error: ' + err.message);
    }

    submitButton.disabled = false;
    submitButton.innerText = 'Post';
});

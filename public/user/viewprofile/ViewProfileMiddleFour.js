function showBanner(message, type = "error") {
    const errorMessage = document.getElementById("error-message");

    errorMessage.style.display = "block";
    
    if (type === "success") {
        errorMessage.innerHTML = `<i class="fas fa-check-circle mr-2"></i>Success: ${message}`;
        errorMessage.style.background = "linear-gradient(135deg, #10b981, #059669)";
    } else {
        errorMessage.innerHTML = `<i class="fas fa-exclamation-circle mr-2"></i>Error: ${message}`;
        errorMessage.style.background = "linear-gradient(135deg, #ef4444, #dc2626)";
    }

    // Auto-hide after 4 seconds
    setTimeout(() => {
        errorMessage.style.display = "none";
    }, 4000);
}
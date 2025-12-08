const pdf = require('pdf-parse');
console.log('Type of pdf:', typeof pdf);
console.log('Value of pdf:', pdf);
try {
    const fs = require('fs');
    const pdfPath = require('path').join(__dirname, 'public', 'pdfs', 'AI-Chatbot.pdf');
    if (fs.existsSync(pdfPath)) {
        const dataBuffer = fs.readFileSync(pdfPath);
        console.log('Read buffer of size:', dataBuffer.length);
        pdf(dataBuffer).then(data => {
            console.log('PDF text length:', data.text.length);
        }).catch(err => {
            console.error('Promise error:', err);
        });
    } else {
        console.log("PDF not found for test.");
    }
} catch (e) {
    console.error("Test error:", e);
}

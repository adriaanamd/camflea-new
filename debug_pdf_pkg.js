const pdfLib = require('pdf-parse');
console.log('Type of export:', typeof pdfLib);
console.log('Is Array?', Array.isArray(pdfLib));
console.log('Keys:', Object.keys(pdfLib));
console.log('String representation:', pdfLib.toString());
try {
    console.log('Stringify:', JSON.stringify(pdfLib, null, 2));
} catch (e) { console.log("Circular or error stringify"); }

// Check if it's a default export situation with a different property
if (pdfLib.default) {
    console.log('Type of .default:', typeof pdfLib.default);
}

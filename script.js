const inputText = document.getElementById('inputText');
const keyInput = document.getElementById('keyInput');
const modeType = document.getElementById('modeType');
const outputText = document.getElementById('outputText');
const encryptBtn = document.getElementById('encryptBtn');
const decryptBtn = document.getElementById('decryptBtn');
const fileInput = document.getElementById('fileInput');
const downloadBtn = document.getElementById('downloadBtn');

const BLOCK_SIZE = 8;  

function stringToBytes(str) {
    return Array.from(str).map(c => c.charCodeAt(0) & 0xFF);
}
function bytesToString(bytes) {
    return bytes.map(b => String.fromCharCode(b)).join('');
}
function bytesToHex(bytes) {
    return bytes.map(b => b.toString(16).padStart(2, '0')).join('').toUpperCase();
}
function hexToBytes(hex) {
    let bytes = [];
    for (let i = 0; i < hex.length; i += 2) {
        bytes.push(parseInt(hex.substr(i, 2), 16));
    }
    return bytes;
}
function addPadding(bytes) {
    let padLen = BLOCK_SIZE - (bytes.length % BLOCK_SIZE);
    for (let i = 0; i < padLen; i++) bytes.push(padLen);
    return bytes;
}
function removePadding(bytes) {
    let padLen = bytes[bytes.length - 1];
    return bytes.slice(0, bytes.length - padLen);
}
function prepareKey(keyStr) {
    let keyBytes = stringToBytes(keyStr);
    while (keyBytes.length < BLOCK_SIZE) keyBytes = keyBytes.concat(keyBytes);
    return keyBytes.slice(0, BLOCK_SIZE);
}

function encryptBlock(block, keyBlock) {
    let res = [...block];
    for (let i = 0; i < BLOCK_SIZE; i++) res[i] ^= keyBlock[i];           // 1. XOR
    for (let i = 0; i < BLOCK_SIZE; i++) res[i] = (res[i] + 7) % 256;     // 2. Substitusi
    res.reverse();                                                        // 3. Transposisi
    return res;
}

function decryptBlock(block, keyBlock) {
    let res = [...block];
    res.reverse();                                                        // 1. Balikkan Transposisi
    for (let i = 0; i < BLOCK_SIZE; i++) res[i] = (res[i] - 7 + 256) % 256; // 2. Balikkan Substitusi
    for (let i = 0; i < BLOCK_SIZE; i++) res[i] ^= keyBlock[i];           // 3. Balikkan XOR
    return res;
}

const IV = [12, 34, 56, 78, 90, 11, 22, 33];

function processEncryption() {
    let text = inputText.value;
    let keyStr = keyInput.value;
    let mode = modeType.value;
    
    if (!text || !keyStr) return alert("Pesan dan Kunci tidak boleh kosong!");

    let keyBlock = prepareKey(keyStr);
    let dataBytes = addPadding(stringToBytes(text));
    let cipherBytes = [];
    let prevBlock = [...IV];

    for (let i = 0; i < dataBytes.length; i += BLOCK_SIZE) {
        let block = dataBytes.slice(i, i + BLOCK_SIZE);
        if (mode === 'cbc') {
            for (let j = 0; j < BLOCK_SIZE; j++) block[j] ^= prevBlock[j];
        }
        let encryptedBlock = encryptBlock(block, keyBlock);
        cipherBytes.push(...encryptedBlock);
        if (mode === 'cbc') prevBlock = [...encryptedBlock];
    }
    outputText.value = bytesToHex(cipherBytes);
}

function processDecryption() {
    let hexText = inputText.value.trim();
    let keyStr = keyInput.value;
    let mode = modeType.value;
    
    if (!hexText || !keyStr) return alert("Pesan dan Kunci tidak boleh kosong!");

    let keyBlock = prepareKey(keyStr);
    let cipherBytes = hexToBytes(hexText);
    let plainBytes = [];
    let prevBlock = [...IV];

    for (let i = 0; i < cipherBytes.length; i += BLOCK_SIZE) {
        let block = cipherBytes.slice(i, i + BLOCK_SIZE);
        let decryptedBlock = decryptBlock(block, keyBlock);
        
        if (mode === 'cbc') {
            for (let j = 0; j < BLOCK_SIZE; j++) decryptedBlock[j] ^= prevBlock[j];
            prevBlock = [...block]; 
        }
        plainBytes.push(...decryptedBlock);
    }

    try {
        outputText.value = bytesToString(removePadding(plainBytes));
    } catch (e) {
        outputText.value = "Gagal mendekripsi! Pastikan Mode dan Kunci sama persis.";
    }
}

fileInput.addEventListener('change', function(e) {
    const file = e.target.files[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = function(e) {
        inputText.value = e.target.result;
    };
    reader.readAsText(file);
});

downloadBtn.addEventListener('click', function() {
    const text = outputText.value;
    if (!text) return alert("Tidak ada hasil untuk diunduh!");
    const blob = new Blob([text], { type: 'text/plain' });
    const url = window.URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'hasil_kriptografi.txt';
    a.click();
    window.URL.revokeObjectURL(url);
});

encryptBtn.addEventListener('click', processEncryption);
decryptBtn.addEventListener('click', processDecryption);
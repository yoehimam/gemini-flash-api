import 'dotenv/config'
import express from 'express'
import multer from 'multer'
// Import yang benar untuk GoogleGenerativeAI
import { GoogleGenerativeAI } from '@google/generative-ai'

// --- Inisialisasi Express dan AI ---
// Mengambil API Key dari .env
const API_KEY = process.env.GEMINI_API_KEY;

// --- DEBUG: LOG KUNCI API ---
if (!API_KEY) {
    console.error("==========================================================================");
    console.error("   KESALAHAN KONFIGURASI: Variabel GEMINI_API_KEY belum dimuat!");
    console.error("   Pastikan file .env ada dan berisi GEMINI_API_KEY=YOUR_KEY_HERE.");
    console.error("==========================================================================");
} else {
    console.log("Kunci API berhasil dimuat.");
}
// -----------------------------

const app = express()
// Konfigurasi Multer: menyimpan file di memori (buffer)
const upload = multer({ storage: multer.memoryStorage() })
// Inisialisasi Gemini AI
const genAI = new GoogleGenerativeAI(API_KEY)

// Model default yang digunakan
const GEMINI_MODEL = 'gemini-2.5-flash' 

// --- Middleware ---
app.use(express.json())
app.use(express.urlencoded({ extended: true }))

/**
 * Fungsi pembantu untuk mengonversi buffer file Multer ke format Generative Part
 */
function fileToGenerativePart(buffer, mimeType) {
  return {
    inlineData: {
      data: buffer.toString("base64"),
      mimeType
    },
  };
}

// --- 1. Endpoint: Generate Teks Saja (/generate-text) ---
app.post('/generate-text', async (req, res) => {
    // Endpoint ini menggunakan JSON body, jadi pengecekan standar sudah OK
    if (!req.body || !req.body.prompt) {
        return res.status(400).json({ error: 'Prompt tidak disediakan.' });
    }
    const { prompt } = req.body;

    try {
        console.log(`[PROMPT Teks] Menerima prompt: "${prompt}"`);
        
        const model = genAI.getGenerativeModel({ model: GEMINI_MODEL });
        
        const result = await model.generateContent(prompt);
        const response = result.response;
        const text = response.text; 

        res.status(200).json({ result: text })
    } catch (e) {
        console.error("Error saat menghasilkan teks:", e);
        res.status(500).json({ message: e.message || "Terjadi kesalahan server yang tidak diketahui." })
    }
})


// --- 2. Endpoint: Generate Teks dari Gambar (/generate-from-image) ---
app.post("/generate-from-image", upload.single("image"), async (req, res) => {
  // PERBAIKAN: Memberi nilai default pada req.body jika undefined
  const { prompt } = req.body || {}; 
  
  if (!prompt || !req.file) {
    return res.status(400).json({ error: 'Prompt dan gambar diperlukan.' });
  }

  try {
    const imagePart = fileToGenerativePart(req.file.buffer, req.file.mimetype);

    const model = genAI.getGenerativeModel({ model: GEMINI_MODEL }); 

    const result = await model.generateContent([
        prompt, 
        imagePart
    ]);
    
    const response = result.response;
    const text = response.text; 
    
    res.status(200).json({ result: text });
  } catch (e) {
    console.error("Error saat menghasilkan teks dari gambar:", e);
    res.status(500).json({ message: e.message || "Terjadi kesalahan server yang tidak diketahui." });
  }
});


// --- 3. Endpoint: Generate Teks dari Dokumen (/generate-from-document) ---
app.post("/generate-from-document", upload.single("document"), async (req, res) => {
  // PERBAIKAN: Memberi nilai default pada req.body jika undefined
  const { prompt } = req.body || {};
  
  if (!req.file) {
    return res.status(400).json({ error: 'Dokumen diperlukan.' });
  }

  // Gunakan prompt default jika tidak ada prompt eksplisit
  const documentPrompt = prompt || "Tolong buat ringkasan dari dokumen berikut.";

  try {
    const documentPart = fileToGenerativePart(req.file.buffer, req.file.mimetype);

    const model = genAI.getGenerativeModel({ model: GEMINI_MODEL }); 

    const result = await model.generateContent([
        documentPrompt, 
        documentPart
    ]);
    
    const response = result.response;
    const text = response.text; 
    
    res.status(200).json({ result: text });
  } catch (e) {
    console.error("Error saat menghasilkan teks dari dokumen:", e);
    res.status(500).json({ message: e.message || "Terjadi kesalahan server yang tidak diketahui." });
  }
});


// --- 4. Endpoint BARU: Generate Teks dari Audio (/generate-from-audio) ---
app.post("/generate-from-audio", upload.single("audio"), async (req, res) => {
  // PERBAIKAN: Memberi nilai default pada req.body jika undefined
  const { prompt } = req.body || {};
  
  if (!req.file) {
    return res.status(400).json({ error: 'File audio diperlukan.' });
  }

  // Gunakan prompt default untuk transkripsi jika tidak ada prompt eksplisit
  const audioPrompt = prompt || "Tolong buatkan transkrip dari rekaman berikut.";

  try {
    const audioPart = fileToGenerativePart(req.file.buffer, req.file.mimetype);
    
    const model = genAI.getGenerativeModel({ model: GEMINI_MODEL }); 

    const result = await model.generateContent([
        audioPrompt, 
        audioPart
    ]);
    
    const response = result.response;
    const text = response.text; 
    
    res.status(200).json({ result: text });
  } catch (e) {
    console.error("Error saat menghasilkan teks dari audio:", e);
    res.status(500).json({ message: e.message || "Terjadi kesalahan server yang tidak diketahui." });
  }
});


// --- Server Listener ---
const PORT = process.env.PORT || 3000

app.listen(PORT, () => {
  console.log(`Server is running on http://localhost:${PORT}`)
  console.log('Siap menerima permintaan pada port ini.')
})
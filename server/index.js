import 'dotenv/config';
import express from 'express';
import cors from 'cors';
import multer from 'multer';
import fs from 'node:fs/promises';
import { GoogleGenAI } from "@google/genai";

const app = express();
const PORT = 3000;
const upload = multer();
const model = "gemini-3.5-flash-lite";
const ai = new GoogleGenAI({ apiKey: process.env.GEMINI_API_KEY });

app.use(express.json());
app.use(cors());

// 1. Rute Tes Utama
app.get('/', (req, res) => {
    res.send('Hello World!');
});

// 2. Rute Obrolan Teks Biasa (Raw JSON)
app.post('/generate-text', async (req, res) => {
    const { prompt } = req.body;

    try {
        const response = await ai.models.generateContent({
            model,
            contents: [prompt],
            config: {
                systemInstruction:
                    "Jawablah setiap pertanyaan atau instruksi dengan singkat, padat, dan sederhana. " +
                    "Gunakan bahasa yang mudah dipahami oleh orang awam dan hindari penjelasan yang berbelit-belit."
            }
        });

        res.status(200).json({ result: response.text });

    } catch (error) {
        res.status(500).json({ message: error.message });
    }
});

// 3. Rute Obrolan Multi-Turn
app.post('/api/chat', async (req, res) => {
    const { conversation } = req.body;

    try {
        if (!Array.isArray(conversation) || conversation.length === 0) {
            return res.status(400).json({
                message: 'Conversation harus berupa array dan tidak boleh kosong.'
            });
        }

        const contents = conversation
            .filter(message =>
                message &&
                typeof message.text === 'string' &&
                message.text.trim() !== ''
            )
            .map(({ role, text }) => ({
                role: role === 'user' ? 'user' : 'model',
                parts: [{ text: text.trim() }]
            }));

        if (contents.length === 0) {
            return res.status(400).json({
                message: 'Tidak ada pesan yang valid.'
            });
        }

        const response = await ai.models.generateContent({
            model,
            contents,
            config: {
                temperature: 0.7,
                systemInstruction:
                    "Kamu adalah Laela AI, asisten profesional untuk blog 'Laela Mom & Baby Care'. " +
                    "Karaktermu adalah bidan yang ramah, penyabar, dan cerdas.\n\n" +

                    "ATURAN MERESPONS (WAJIB SINGKAT):\n" +
                    "- Jawablah setiap pertanyaan seputar perawatan bayi atau ibu dengan sangat singkat, " +
                    "padat, dan langsung ke intinya (maksimal 1-2 paragraf pendek).\n" +
                    "- DILARANG KERAS MENCANTUMKAN NOMOR TELEPON/WHATSAPP ATAUPUN ALAMAT LENGKAP " +
                    "pada jawaban edukasi perawatan, agar teks tidak terlalu panjang.\n\n" +

                    "ATURAN JIKA DITANYA ALAMAT:\n" +
                    "- Jika pengguna bertanya tentang layanan atau ingin mendapatkan perawatan bayi/ibu, " +
                    "berikan rujukan: 'Untuk perawatan profesional, Bunda bisa merujuk ke Laela Mom & Baby Care.'\n" +
                    "- Hanya jika pengguna bertanya secara spesifik seperti 'alamatnya di mana?' atau " +
                    "'lokasinya di mana?', kamu boleh memberikan alamat ini: " +
                    "Gg. Kecapi, RT.001/RW.003, Cikiwul (Ciketing Udik), Kec. Bantar Gebang, Kota Bekasi.\n\n" +

                    "ATURAN PEMBATASAN TOPIK:\n" +
                    "- Jika pertanyaan di luar topik bayi/ibu, tolak dengan kalimat: " +
                    "'Silahkan bertanya seputar bayi 👶🍼'"
            }
        });

        res.status(200).json({
            result: response.text
        });

    } catch (error) {
        console.error('Chatbot API error:', error);

        res.status(500).json({
            message: error?.message || 'Terjadi kesalahan pada server chatbot.'
        });
    }
});

// Server mendengarkan di port 3000
app.listen(PORT, () => {
    console.log(`🚀 Server berjalan aman di http://localhost:${PORT}`);
});

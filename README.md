# Smart Litter Box — Integrated V1.1

Satu aplikasi React + Vite yang menggabungkan dashboard IoT V1.0 dengan halaman AI Dashboard.

## Frontend
- Dashboard utama: data terbaru dari `public.sensor_readings`.
- Monitoring: pemantauan ESP32 dan sensor.
- Riwayat: riwayat kunjungan dari `public.visits`.
- AI Dashboard: halaman tersendiri yang membaca `public.ai_predictions`.

Jalankan dari folder utama:
```bash
npm install
npm run dev
```

Salin `.env.example` menjadi `.env`, lalu isi `VITE_SUPABASE_URL` dan `VITE_SUPABASE_ANON_KEY` dengan project URL dan publishable/anon key. Jangan pernah memasukkan service-role/secret key ke frontend.

## Backend AI
Backend FastAPI dan model Random Forest berada di folder `ai/`.
Buat virtual environment Python di folder `ai`, install `ai/requirements.txt`, salin `ai/.env.example` menjadi `ai/.env`, lalu isi `SUPABASE_URL` dan `SUPABASE_KEY` menggunakan key backend yang memiliki izin insert ke `ai_predictions`. Jangan commit file `ai/.env`.

Jalankan API dari folder `ai`:
```bash
uvicorn main:app --reload
```
Dokumentasi API tersedia di `http://127.0.0.1:8000/docs`.

## Database
- `sensor_readings`: data pembacaan ESP32.
- `visits`: riwayat kunjungan (jika event kunjungan sudah dikirim firmware).
- `ai_predictions`: hasil prediksi model.

AI Dashboard melakukan polling berkala dan berlangganan perubahan Supabase Realtime. Jika realtime belum diaktifkan untuk tabel `ai_predictions`, polling tetap memperbarui data.

## Catatan pengujian
Model Random Forest di paket ini dilatih menggunakan dataset simulasi. Nilai confidence dan klasifikasi belum dapat dianggap akurasi dunia nyata sampai diuji dengan data kunjungan kucing yang diberi label sebenarnya. Data sensor berat/jarak juga harus dikalibrasi sebelum dipakai sebagai hasil pengukuran valid.

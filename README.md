# WebsiteCare

WebsiteCare is a Next.js-based website uptime and health monitoring Micro-SaaS MVP. It performs server-side HTTP availability checks with built-in SSRF protection, tracks response times, stores check history in Firebase Firestore or local JSON files, and exports reports to CSV.

---

## English

### Features

- **Website Management Dashboard:** View summary metrics (total websites, operational sites, warnings/unreachable sites, and average response time), add, edit, or remove monitored URLs, and trigger single or batch checks.
- **Live Auto-Refresh Monitoring:** Built-in client-side polling intervals (`Off`, `30s`, `1m`, `5m`) with a countdown indicator.
- **Detailed Site Analytics:** Inspect per-site uptime percentage, average response time, resolved server IP address, a chronological response time bar chart, and check history logs.
- **Quick URL Tester:** Test any external URL on demand with preset test targets, HTTP status details, latency ratings, redirect count, and recent check logs.
- **Server-Side SSRF Protection:** Restricts protocols to HTTP and HTTPS, blocks `localhost` and local hostnames, and validates resolved IPv4/IPv6 addresses against private, loopback, link-local, and reserved IP ranges across up to 5 redirects.
- **CSV Export:** Export website summaries and site check logs with UTF-8 BOM encoding for proper character support in Microsoft Excel.
- **Dual Storage Support:** Uses Firebase Firestore when configured via environment variables, and automatically falls back to local JSON storage (`data/websites.json` and `data/checks.json`) during local development.

### Tech Stack

- **Framework:** Next.js 15 (App Router)
- **UI Library:** React 19
- **Styling:** Tailwind CSS 3, Lucide React
- **Database (Optional):** Firebase Firestore (`firebase` v13)
- **Local Fallback Storage:** Node.js `fs/promises` JSON storage

### Project Structure

```text
.
├── .env.example
├── firestore.rules
├── package.json
├── next.config.mjs
├── tailwind.config.js
└── src/
    ├── app/
    │   ├── api/
    │   │   ├── check/route.js
    │   │   ├── check-all/route.js
    │   │   └── websites/route.js
    │   ├── globals.css
    │   ├── layout.js
    │   └── page.js
    ├── components/
    │   ├── AddWebsiteModal.jsx
    │   ├── Dashboard.jsx
    │   ├── EditWebsiteModal.jsx
    │   ├── UptimeChecker.jsx
    │   └── WebsiteDetailModal.jsx
    ├── lib/
    │   ├── export.js
    │   ├── firebase.js
    │   ├── format.js
    │   ├── jsonStorage.js
    │   ├── ssrf.js
    │   └── uptime.js
    └── services/
        ├── db.js
        └── websiteService.js
```

### Getting Started

1. **Install dependencies:**

   ```bash
   npm install
   ```

2. **Configure environment variables (optional):**

   If you want to use Firebase Firestore instead of local JSON storage, copy `.env.example` to `.env.local` and fill in your Firebase project credentials:

   ```env
   NEXT_PUBLIC_FIREBASE_API_KEY=
   NEXT_PUBLIC_FIREBASE_AUTH_DOMAIN=
   NEXT_PUBLIC_FIREBASE_PROJECT_ID=
   NEXT_PUBLIC_FIREBASE_STORAGE_BUCKET=
   NEXT_PUBLIC_FIREBASE_MESSAGING_SENDER_ID=
   NEXT_PUBLIC_FIREBASE_APP_ID=
   ```

   If `.env.local` is not provided, the application automatically runs with local disk storage under the `data/` directory.

3. **Run the development server:**

   ```bash
   npm run dev
   ```

   Open `http://localhost:3000` in your browser.

4. **Build for production:**

   ```bash
   npm run build
   npm run start
   ```

### API Endpoints

- `GET /api/websites`: Returns all monitored websites and summary statistics.
- `POST /api/websites`: Adds a new website (`{ "name": "...", "url": "..." }`).
- `PUT /api/websites`: Updates an existing website (`{ "id": "...", "name": "...", "url": "..." }`).
- `DELETE /api/websites?id=<websiteId>`: Deletes a monitored website.
- `POST /api/check`: Runs a server-side uptime check for `{ "url": "...", "websiteId": "..." }` (rate-limited to 30 requests per minute per IP).
- `GET /api/check?history=true&websiteId=<id>&limit=25`: Returns check history and calculated uptime statistics.
- `POST /api/check-all` / `GET /api/check-all`: Runs batch checks across all registered websites.

---

## Türkçe

WebsiteCare, Next.js tabanlı bir web sitesi erişilebilirlik (uptime) ve teknik sağlık takip Micro-SaaS MVP uygulamasıdır. Yerleşik SSRF korumasıyla sunucu taraflı HTTP kontrolleri yapar, yanıt sürelerini ölçer, kontrol geçmişini Firebase Firestore veya yerel JSON dosyalarında saklar ve raporları CSV formatında dışa aktarır.

### Özellikler

- **Web Siteleri Yönetim Paneli:** Özet metrikleri (toplam site, çalışan siteler, uyarı/erişilemeyen siteler ve ortalama yanıt süresi) görüntüleyin; site ekleyin, düzenleyin, silin ve tekil veya toplu kontrol başlatın.
- **Canlı Takip (Otomatik İzleme):** Geri sayım çubuğu ile birlikte istemci tarafında yapılandırılabilir otomatik kontrol aralıkları (`Kapalı`, `30 sn`, `1 dk`, `5 dk`).
- **Detaylı Site İstatistikleri:** Her site için uptime oranı, ortalama yanıt süresi, çözümlenen sunucu IP adresi, kronolojik yanıt süresi çubuk grafiği ve kontrol loglarını inceleyin.
- **Hızlı URL Testi:** Hazır test kısayolları, HTTP durum kodu, yanıt süresi değerlendirmesi, yönlendirme sayısı ve son test geçmişi ile anlık URL kontrolü yapın.
- **Sunucu Taraflı SSRF Koruması:** Yalnızca HTTP ve HTTPS protokollerine izin verir; `localhost` ile yerel alan adlarını engeller; en fazla 5 yönlendirme boyunca çözümlenen IPv4/IPv6 adreslerini özel, loopback, link-local ve ayrılmış IP aralıklarına karşı doğrular.
- **CSV Dışa Aktarım:** Microsoft Excel'de Türkçe karakterlerin doğru görüntülenmesi için UTF-8 BOM kodlamalı site özeti ve kontrol logu dışa aktarımı sunar.
- **Çift Depolama Desteği:** Ortam değişkenleri tanımlandığında Firebase Firestore kullanır; tanımlanmadığında yerel geliştirme için otomatik olarak yerel JSON depolamaya (`data/websites.json` ve `data/checks.json`) geçer.

### Teknoloji Yığını

- **Çatı (Framework):** Next.js 15 (App Router)
- **Arayüz Kütüphanesi:** React 19
- **Stil ve İkonlar:** Tailwind CSS 3, Lucide React
- **Veritabanı (Opsiyonel):** Firebase Firestore (`firebase` v13)
- **Yerel Yedek Depolama:** Node.js `fs/promises` JSON depolama

### Kurulum

1. **Bağımlılıkları yükleyin:**

   ```bash
   npm install
   ```

2. **Ortam değişkenlerini yapılandırın (isteğe bağlı):**

   Yerel JSON depolama yerine Firebase Firestore kullanmak için `.env.example` dosyasını `.env.local` olarak kopyalayın ve Firebase proje bilgilerinizi girin:

   ```env
   NEXT_PUBLIC_FIREBASE_API_KEY=
   NEXT_PUBLIC_FIREBASE_AUTH_DOMAIN=
   NEXT_PUBLIC_FIREBASE_PROJECT_ID=
   NEXT_PUBLIC_FIREBASE_STORAGE_BUCKET=
   NEXT_PUBLIC_FIREBASE_MESSAGING_SENDER_ID=
   NEXT_PUBLIC_FIREBASE_APP_ID=
   ```

   `.env.local` oluşturulmadığında uygulama otomatik olarak `data/` klasörü altındaki yerel disk depolamasıyla çalışır.

3. **Geliştirme sunucusunu başlatın:**

   ```bash
   npm run dev
   ```

   Tarayıcınızdan `http://localhost:3000` adresini açın.

4. **Üretim (Production) derlemesi alın:**

   ```bash
   npm run build
   npm run start
   ```

### API Uç Noktaları

- `GET /api/websites`: Kayıtlı tüm web sitelerini ve özet istatistikleri döndürür.
- `POST /api/websites`: Yeni web sitesi ekler (`{ "name": "...", "url": "..." }`).
- `PUT /api/websites`: Mevcut web sitesini günceller (`{ "id": "...", "name": "...", "url": "..." }`).
- `DELETE /api/websites?id=<websiteId>`: Kayıtlı web sitesini siler.
- `POST /api/check`: `{ "url": "...", "websiteId": "..." }` için sunucu taraflı uptime kontrolü çalıştırır (IP başına dakikada 30 istek ile sınırlandırılmıştır).
- `GET /api/check?history=true&websiteId=<id>&limit=25`: Kontrol geçmişini ve hesaplanan uptime istatistiklerini getirir.
- `POST /api/check-all` / `GET /api/check-all`: Kayıtlı tüm web siteleri için toplu kontrol başlatır.

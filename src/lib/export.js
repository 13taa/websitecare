import { formatDateTime } from "./format";

/**
 * CSV dosyasını tarayıcıda kullanıcıya indirtir.
 * Microsoft Excel'in Türkçe karakterleri (ç, ğ, ı, ö, ş, ü, İ) doğru tanıması için UTF-8 BOM eklenir.
 * 
 * @param {string} filename - İndirilecek dosyanın adı (örn: rapor.csv)
 * @param {Array<string>} headers - Sütun başlıkları dizisi
 * @param {Array<Array<any>>} rows - Satır verileri dizisi
 */
export function downloadCsv(filename, headers, rows) {
  if (typeof window === "undefined") return;

  const escapeCell = (cell) => {
    if (cell === null || cell === undefined) return '""';
    const str = String(cell);
    // Virgül, noktalı virgül, çift tırnak veya yeni satır varsa kaçış uygula
    if (str.includes(",") || str.includes(";") || str.includes('"') || str.includes("\n") || str.includes("\r")) {
      return `"${str.replace(/"/g, '""')}"`;
    }
    return `"${str}"`;
  };

  const headerRow = headers.map(escapeCell).join(";");
  const dataRows = rows.map((row) => row.map(escapeCell).join(";"));
  
  // UTF-8 BOM (\uFEFF) Excel için gereklidir
  const csvContent = "\uFEFF" + [headerRow, ...dataRows].join("\r\n");

  const blob = new Blob([csvContent], { type: "text/csv;charset=utf-8;" });
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.setAttribute("href", url);
  link.setAttribute("download", filename);
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);
}

/**
 * Tüm kayıtlı web sitelerinin durum özetini CSV olarak dışa aktarır.
 * 
 * @param {Array<Object>} websites
 */
export function exportWebsitesToCsv(websites = []) {
  if (!websites || websites.length === 0) return;

  const headers = [
    "Web Sitesi Adı",
    "URL Adresi",
    "Durum",
    "HTTP Kodu",
    "Yanıt Süresi (ms)",
    "Son Kontrol Tarihi",
    "Kayıt Tarihi",
  ];

  const statusLabels = {
    UP: "Çalışıyor",
    WARNING: "Uyarı",
    DOWN: "Erişilemiyor",
    ERROR: "Hata",
    BLOCKED: "Engellendi (SSRF)",
    PENDING: "Kontrol Bekliyor",
  };

  const rows = websites.map((site) => [
    site.name || "İsimsiz",
    site.url || "",
    statusLabels[site.status] || site.status || "Bilinmiyor",
    site.statusCode || "—",
    site.responseTimeMs !== null && site.responseTimeMs !== undefined ? site.responseTimeMs : "—",
    site.lastCheckedAt ? formatDateTime(site.lastCheckedAt) : "Henüz yapılmadı",
    site.createdAt ? formatDateTime(site.createdAt) : "—",
  ]);

  const now = new Date();
  const dateStr = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, "0")}-${String(now.getDate()).padStart(2, "0")}`;
  downloadCsv(`websitecare_siteler_ozet_${dateStr}.csv`, headers, rows);
}

/**
 * Belirli bir web sitesinin detaylı kontrol loglarını CSV olarak dışa aktarır.
 * 
 * @param {string} websiteName
 * @param {Array<Object>} history
 */
export function exportSiteLogsToCsv(websiteName, history = []) {
  if (!history || history.length === 0) return;

  const headers = [
    "Tarih / Saat",
    "Web Sitesi Adresi",
    "Durum",
    "HTTP Kodu",
    "Yanıt Süresi (ms)",
    "Sunucu IP Adresi",
    "Yönlendirme Sayısı",
    "Mesaj / Hata",
  ];

  const rows = history.map((item) => [
    item.createdAt ? formatDateTime(item.createdAt) : "—",
    item.url || item.originalUrl || "",
    item.status || "—",
    item.statusCode || "—",
    item.responseTimeMs !== null && item.responseTimeMs !== undefined ? item.responseTimeMs : "—",
    item.resolvedIp || "—",
    item.redirectCount || 0,
    item.message || item.error || "Başarılı",
  ]);

  const sanitizedName = (websiteName || "site")
    .toLowerCase()
    .replace(/[^a-z0-9]/gi, "_")
    .substring(0, 20);

  const now = new Date();
  const dateStr = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, "0")}-${String(now.getDate()).padStart(2, "0")}`;
  downloadCsv(`websitecare_${sanitizedName}_loglari_${dateStr}.csv`, headers, rows);
}

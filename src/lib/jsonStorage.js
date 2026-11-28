import fs from "fs/promises";
import path from "path";

const DATA_DIR = path.join(process.cwd(), "data");
const WEBSITES_FILE = path.join(DATA_DIR, "websites.json");
const CHECKS_FILE = path.join(DATA_DIR, "checks.json");

export const DEFAULT_WEBSITES = [
  {
    id: "site_google",
    name: "Google Arama",
    url: "https://google.com",
    status: "UP",
    statusCode: 200,
    responseTimeMs: 145,
    lastCheckedAt: new Date(Date.now() - 1000 * 60 * 2).toISOString(),
    isAccessible: true,
    createdAt: new Date().toISOString(),
  },
  {
    id: "site_github",
    name: "GitHub",
    url: "https://github.com",
    status: "UP",
    statusCode: 200,
    responseTimeMs: 230,
    lastCheckedAt: new Date(Date.now() - 1000 * 60 * 5).toISOString(),
    isAccessible: true,
    createdAt: new Date().toISOString(),
  },
  {
    id: "site_demo_warn",
    name: "Örnek 404 Sayfası",
    url: "https://httpbin.org/status/404",
    status: "WARNING",
    statusCode: 404,
    responseTimeMs: 410,
    lastCheckedAt: new Date(Date.now() - 1000 * 60 * 12).toISOString(),
    isAccessible: true,
    createdAt: new Date().toISOString(),
  },
];

export const DEFAULT_CHECKS = [
  {
    id: "check_demo_1",
    websiteId: "site_google",
    url: "https://google.com",
    originalUrl: "https://google.com",
    status: "UP",
    isAccessible: true,
    statusCode: 200,
    statusText: "OK",
    responseTimeMs: 142,
    resolvedIp: "142.250.185.78",
    redirectCount: 0,
    message: "Web sitesine başarıyla erişildi (HTTP 200)",
    createdAt: new Date(Date.now() - 1000 * 60 * 2).toISOString(),
  },
  {
    id: "check_demo_2",
    websiteId: "site_google",
    url: "https://google.com",
    originalUrl: "https://google.com",
    status: "UP",
    isAccessible: true,
    statusCode: 200,
    statusText: "OK",
    responseTimeMs: 156,
    resolvedIp: "142.250.185.78",
    redirectCount: 0,
    message: "Web sitesine başarıyla erişildi (HTTP 200)",
    createdAt: new Date(Date.now() - 1000 * 60 * 15).toISOString(),
  },
  {
    id: "check_demo_3",
    websiteId: "site_google",
    url: "https://google.com",
    originalUrl: "https://google.com",
    status: "UP",
    isAccessible: true,
    statusCode: 200,
    statusText: "OK",
    responseTimeMs: 138,
    resolvedIp: "142.250.185.78",
    redirectCount: 0,
    message: "Web sitesine başarıyla erişildi (HTTP 200)",
    createdAt: new Date(Date.now() - 1000 * 60 * 30).toISOString(),
  },
  {
    id: "check_demo_4",
    websiteId: "site_github",
    url: "https://github.com",
    originalUrl: "https://github.com",
    status: "UP",
    isAccessible: true,
    statusCode: 200,
    statusText: "OK",
    responseTimeMs: 230,
    resolvedIp: "140.82.121.3",
    redirectCount: 0,
    message: "Web sitesine başarıyla erişildi (HTTP 200)",
    createdAt: new Date(Date.now() - 1000 * 60 * 5).toISOString(),
  },
  {
    id: "check_demo_5",
    websiteId: "site_github",
    url: "https://github.com",
    originalUrl: "https://github.com",
    status: "UP",
    isAccessible: true,
    statusCode: 200,
    statusText: "OK",
    responseTimeMs: 245,
    resolvedIp: "140.82.121.3",
    redirectCount: 0,
    message: "Web sitesine başarıyla erişildi (HTTP 200)",
    createdAt: new Date(Date.now() - 1000 * 60 * 20).toISOString(),
  },
  {
    id: "check_demo_6",
    websiteId: "site_demo_warn",
    url: "https://httpbin.org/status/404",
    originalUrl: "https://httpbin.org/status/404",
    status: "WARNING",
    isAccessible: true,
    statusCode: 404,
    statusText: "NOT FOUND",
    responseTimeMs: 410,
    resolvedIp: "34.227.213.82",
    redirectCount: 0,
    message: "Sunucu 404 Not Found yanıtı döndürdü.",
    createdAt: new Date(Date.now() - 1000 * 60 * 12).toISOString(),
  },
];

async function ensureDataDir() {
  try {
    await fs.mkdir(DATA_DIR, { recursive: true });
  } catch (err) {
    // Klasör mevcutsa devam et
  }
}

/**
 * Yerel disktendeki websites.json dosyasını okur.
 * Dosya yoksa başlangıç verileriyle oluşturur.
 */
export async function getLocalWebsites() {
  await ensureDataDir();
  try {
    const content = await fs.readFile(WEBSITES_FILE, "utf-8");
    const parsed = JSON.parse(content);
    if (Array.isArray(parsed) && parsed.length > 0) {
      return parsed;
    }
  } catch (err) {
    // Dosya yoksa veya bozuksa başlangıç verilerini yaz
  }

  await saveLocalWebsites(DEFAULT_WEBSITES);
  return [...DEFAULT_WEBSITES];
}

/**
 * Web sitelerini diske kalıcı olarak kaydeder.
 */
export async function saveLocalWebsites(websites) {
  await ensureDataDir();
  try {
    await fs.writeFile(WEBSITES_FILE, JSON.stringify(websites, null, 2), "utf-8");
  } catch (err) {
    console.error("Yerel siteler diske yazılamadı:", err.message);
  }
}

/**
 * Yerel disktendeki checks.json dosyasını okur.
 */
export async function getLocalChecks() {
  await ensureDataDir();
  try {
    const content = await fs.readFile(CHECKS_FILE, "utf-8");
    const parsed = JSON.parse(content);
    if (Array.isArray(parsed) && parsed.length > 0) {
      return parsed;
    }
  } catch (err) {
    // Dosya yoksa başlangıç verilerini yaz
  }

  await saveLocalChecks(DEFAULT_CHECKS);
  return [...DEFAULT_CHECKS];
}

/**
 * Kontrol loglarını diske kalıcı olarak kaydeder (En fazla 100 kayıt).
 */
export async function saveLocalChecks(checks) {
  await ensureDataDir();
  try {
    const limited = Array.isArray(checks) ? checks.slice(0, 100) : [];
    await fs.writeFile(CHECKS_FILE, JSON.stringify(limited, null, 2), "utf-8");
  } catch (err) {
    console.error("Yerel kontroller diske yazılamadı:", err.message);
  }
}

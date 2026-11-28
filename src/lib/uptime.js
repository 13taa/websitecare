import { validateSafeUrl } from "./ssrf.js";

const MAX_REDIRECTS = 5;
const TIMEOUT_MS = 10000; // 10 saniye zaman aşımı kuralı

/**
 * Tek bir web sitesi için güvenli, sunucu taraflı Uptime kontrolü gerçekleştirir.
 * 
 * @param {string} targetUrl - Kontrol edilecek web adresi
 * @returns {Promise<{
 *   url: string,
 *   finalUrl: string,
 *   timestamp: string,
 *   isAccessible: boolean,
 *   status: 'UP' | 'DOWN' | 'WARNING' | 'ERROR' | 'BLOCKED',
 *   statusCode: number | null,
 *   statusText: string | null,
 *   responseTimeMs: number | null,
 *   resolvedIp: string | null,
 *   redirectCount: number,
 *   message: string,
 *   error: string | null
 * }>}
 */
export async function checkSingleWebsite(targetUrl) {
  const timestamp = new Date().toISOString();

  // 1. URL Doğrulama ve SSRF Güvenlik Kontrolü
  const validation = await validateSafeUrl(targetUrl);
  if (!validation.valid) {
    const isSsrf = validation.error?.includes("SSRF") || validation.error?.includes("Güvenlik");
    return {
      url: targetUrl,
      finalUrl: targetUrl,
      timestamp,
      isAccessible: false,
      status: isSsrf ? "BLOCKED" : "DOWN",
      statusCode: null,
      statusText: null,
      responseTimeMs: null,
      resolvedIp: null,
      redirectCount: 0,
      message: validation.error || "Geçersiz web adresi.",
      error: validation.error,
    };
  }

  let currentUrl = validation.parsedUrl.href;
  let resolvedIp = validation.resolvedIp;
  let redirectCount = 0;
  let finalResponse = null;

  const startTime = performance.now();

  try {
    // Yönlendirmeleri (Redirects) güvenli şekilde takip eden döngü
    while (redirectCount <= MAX_REDIRECTS) {
      const controller = new AbortController();
      const timeoutId = setTimeout(() => controller.abort(), TIMEOUT_MS);

      try {
        const response = await fetch(currentUrl, {
          method: "GET",
          headers: {
            "User-Agent": "Mozilla/5.0 (compatible; WebsiteCare-UptimeBot/1.0; +https://websitecare.app)",
            "Accept": "text/html,application/xhtml+xml,application/xml;q=0.9,*/*;q=0.8",
            "Cache-Control": "no-cache",
          },
          redirect: "manual", // Yönlendirmeleri SSRF kontrolü için kendimiz yönetiyoruz
          signal: controller.signal,
        });

        clearTimeout(timeoutId);

        // 3xx Yönlendirme Kontrolü
        if (response.status >= 300 && response.status < 400) {
          const locationHeader = response.headers.get("location");
          if (!locationHeader) {
            // Yönlendirme başlığı yoksa yanıtı olduğu gibi kabul et
            finalResponse = response;
            break;
          }

          redirectCount++;
          if (redirectCount > MAX_REDIRECTS) {
            return {
              url: targetUrl,
              finalUrl: currentUrl,
              timestamp,
              isAccessible: false,
              status: "DOWN",
              statusCode: response.status,
              statusText: response.statusText,
              responseTimeMs: Math.round(performance.now() - startTime),
              resolvedIp,
              redirectCount,
              message: "Aşırı yönlendirme döngüsü tespit edildi (En fazla 5 yönlendirmeye izin verilir).",
              error: "TOO_MANY_REDIRECTS",
            };
          }

          // Yeni yönlendirme adresini çözümle
          const nextUrl = new URL(locationHeader, currentUrl).href;

          // Yeni hedef adresi de SSRF kontrolünden geçir!
          const nextValidation = await validateSafeUrl(nextUrl);
          if (!nextValidation.valid) {
            return {
              url: targetUrl,
              finalUrl: nextUrl,
              timestamp,
              isAccessible: false,
              status: "BLOCKED",
              statusCode: null,
              statusText: null,
              responseTimeMs: Math.round(performance.now() - startTime),
              resolvedIp: null,
              redirectCount,
              message: `Yönlendirme sırasında güvenlik kuralı ihlali: ${nextValidation.error}`,
              error: nextValidation.error,
            };
          }

          currentUrl = nextValidation.parsedUrl.href;
          resolvedIp = nextValidation.resolvedIp;
          continue;
        }

        // 3xx değilse sonuca ulaştık
        finalResponse = response;
        break;
      } catch (fetchErr) {
        clearTimeout(timeoutId);
        throw fetchErr;
      }
    }

    const endTime = performance.now();
    const responseTimeMs = Math.round(endTime - startTime);

    const statusCode = finalResponse.status;
    const statusText = finalResponse.statusText || "";

    // Durum Sınıflandırması:
    // 2xx -> Başarılı (Site çalışıyor ve içerik sorunsuz)
    // 4xx -> Uyarı / Sayfa Hatası (Sunucu ayakta ve erişilebilir, ancak aranan sayfa yok veya yetkisiz)
    // 5xx -> Hata / Sunucu Çökmesi (Sunucu yanıt veriyor ama dahili hata fırlatıyor)
    let status = "UP";
    let message = "Web sitesi başarıyla yanıt veriyor.";

    if (statusCode >= 200 && statusCode < 300) {
      status = "UP";
      message = `Web sitesi erişilebilir ve sorunsuz yanıt veriyor (HTTP ${statusCode} ${statusText}).`;
    } else if (statusCode >= 400 && statusCode < 500) {
      // 404 gibi sayfa hataları sitenin kapalı olduğu anlamına gelmez; sunucu erişilebilirdir
      status = "WARNING";
      message = `Sunucu erişilebilir ancak sayfa istemci hatası döndürdü (HTTP ${statusCode} ${statusText || "Hata"}).`;
    } else if (statusCode >= 500) {
      status = "ERROR";
      message = `Sunucu erişilebilir ancak dahili sunucu hatası veriyor (HTTP ${statusCode} ${statusText || "Server Error"}).`;
    }

    return {
      url: targetUrl,
      finalUrl: currentUrl,
      timestamp,
      isAccessible: true, // Sunucuyla iletişim kuruldu ve HTTP yanıtı alındı
      status,
      statusCode,
      statusText,
      responseTimeMs,
      resolvedIp,
      redirectCount,
      message,
      error: null,
    };
  } catch (err) {
    const endTime = performance.now();
    const responseTimeMs = Math.round(endTime - startTime);

    let errorMessage = "Web sitesine erişilemedi.";
    let errorCode = err.name || "NETWORK_ERROR";

    if (err.name === "AbortError" || err.message?.includes("aborted")) {
      errorMessage = "Zaman aşımı: Web sitesi 10 saniye içinde yanıt vermedi.";
      errorCode = "TIMEOUT";
    } else if (err.code === "ECONNREFUSED") {
      errorMessage = "Bağlantı reddedildi: Hedef sunucu kapalı veya istekleri kabul etmiyor.";
      errorCode = "ECONNREFUSED";
    } else if (err.code === "ENOTFOUND") {
      errorMessage = "Alan adı bulunamadı: DNS kaydı mevcut değil veya çözümlenemedi.";
      errorCode = "ENOTFOUND";
    } else if (err.code === "CERT_HAS_EXPIRED" || err.message?.includes("certificate")) {
      errorMessage = "SSL/TLS Sertifika Hatası: Sitenin güvenlik sertifikası geçersiz veya süresi dolmuş.";
      errorCode = "SSL_ERROR";
    } else if (err.message) {
      errorMessage = `Bağlantı hatası: ${err.message}`;
    }

    return {
      url: targetUrl,
      finalUrl: currentUrl,
      timestamp,
      isAccessible: false,
      status: "DOWN",
      statusCode: null,
      statusText: null,
      responseTimeMs: responseTimeMs < TIMEOUT_MS ? responseTimeMs : null,
      resolvedIp,
      redirectCount,
      message: errorMessage,
      error: errorCode,
    };
  }
}

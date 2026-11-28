import dns from "dns/promises";
import net from "net";

/**
 * Verilen IP adresinin özel/dahili (private/loopback/cloud-metadata) bir ağa 
 * ait olup olmadığını kontrol eder. (SSRF Koruması)
 * 
 * @param {string} ip - Kontrol edilecek IP adresi
 * @returns {boolean} - Özel IP ise true, genel (public) internet IP'si ise false
 */
export function isPrivateIp(ip) {
  if (!ip) return true;

  // IPv4 Kontrolleri
  if (net.isIPv4(ip)) {
    const parts = ip.split(".").map(Number);
    if (parts.length !== 4 || parts.some(isNaN)) return true;

    // 0.0.0.0/8 - Geçerli ağ (Current network)
    if (parts[0] === 0) return true;

    // 127.0.0.0/8 - Loopback (Localhost)
    if (parts[0] === 127) return true;

    // 10.0.0.0/8 - Özel ağ (Private A Sınıfı)
    if (parts[0] === 10) return true;

    // 172.16.0.0/12 - Özel ağ (Private B Sınıfı: 172.16.0.0 - 172.31.255.255)
    if (parts[0] === 172 && parts[1] >= 16 && parts[1] <= 31) return true;

    // 192.168.0.0/16 - Özel ağ (Private C Sınıfı)
    if (parts[0] === 192 && parts[1] === 168) return true;

    // 169.254.0.0/16 - Link-local & AWS/GCP Cloud Metadata (169.254.169.254)
    if (parts[0] === 169 && parts[1] === 254) return true;

    // 100.64.0.0/10 - Carrier-grade NAT
    if (parts[0] === 100 && parts[1] >= 64 && parts[1] <= 127) return true;

    // 198.18.0.0/15 - Test / Benchmarking
    if (parts[0] === 198 && (parts[1] === 18 || parts[1] === 19)) return true;

    // 224.0.0.0/4 - Multicast
    // 240.0.0.0/4 - Ayrılmış (Reserved) & Broadcast
    if (parts[0] >= 224) return true;

    return false;
  }

  // IPv6 Kontrolleri
  if (net.isIPv6(ip)) {
    const normalized = ip.toLowerCase();

    // Loopback (::1) ve Belirtilmemiş (::)
    if (normalized === "::1" || normalized === "::") return true;

    // Unique Local (fc00::/7 - fc.. ve fd..)
    if (normalized.startsWith("fc") || normalized.startsWith("fd")) return true;

    // Link-Local (fe80::/10)
    if (normalized.startsWith("fe80")) return true;

    // IPv4-mapped IPv6 (::ffff:192.168.1.1)
    if (normalized.startsWith("::ffff:")) {
      const ipv4Part = normalized.substring(7);
      return isPrivateIp(ipv4Part);
    }

    return false;
  }

  // Geçerli bir IP formatı değilse güvenlik için engelle
  return true;
}

/**
 * Kullanıcının girdiği URL'i doğrular, protokolünü düzenler ve SSRF riskine karşı kontrol eder.
 * 
 * @param {string} rawUrl - Kullanıcıdan gelen ham web adresi
 * @returns {Promise<{ valid: boolean, parsedUrl?: URL, resolvedIp?: string, error?: string }>}
 */
export async function validateSafeUrl(rawUrl) {
  if (!rawUrl || typeof rawUrl !== "string") {
    return { valid: false, error: "Lütfen geçerli bir web sitesi adresi girin." };
  }

  let sanitized = rawUrl.trim();

  // Protokol girilmemişse varsayılan olarak https:// ekle
  if (!/^https?:\/\//i.test(sanitized)) {
    sanitized = `https://${sanitized}`;
  }

  let parsedUrl;
  try {
    parsedUrl = new URL(sanitized);
  } catch (err) {
    return { valid: false, error: "Geçersiz web adresi formatı." };
  }

  // Yalnızca HTTP ve HTTPS protokollerine izin ver (file://, ftp://, javascript:// engellenir)
  if (parsedUrl.protocol !== "http:" && parsedUrl.protocol !== "https:") {
    return { valid: false, error: "Yalnızca HTTP ve HTTPS protokolleri desteklenmektedir." };
  }

  const hostname = parsedUrl.hostname.toLowerCase();

  // Bilinen yerel isimleri doğrudan engelle
  if (
    hostname === "localhost" ||
    hostname.endsWith(".localhost") ||
    hostname.endsWith(".local") ||
    hostname.endsWith(".internal") ||
    hostname.endsWith(".lan")
  ) {
    return {
      valid: false,
      error: "Güvenlik Engeli (SSRF): Localhost ve yerel ağ adresleri kontrol edilemez.",
    };
  }

  // Eğer doğrudan bir IP adresi girilmişse kontrol et
  if (net.isIP(hostname)) {
    if (isPrivateIp(hostname)) {
      return {
        valid: false,
        error: "Güvenlik Engeli (SSRF): Özel ve dahili IP adreslerine erişim engellendi.",
      };
    }
    return { valid: true, parsedUrl, resolvedIp: hostname };
  }

  // Alan adını (DNS) çözümle ve çözülen TÜM IP adreslerini SSRF kontrolünden geçir
  try {
    const addresses = await dns.lookup(hostname, { all: true });

    if (!addresses || addresses.length === 0) {
      return { valid: false, error: "Alan adı (DNS) çözümlenemedi. Böyle bir web sitesi bulunamadı." };
    }

    for (const record of addresses) {
      if (isPrivateIp(record.address)) {
        return {
          valid: false,
          error: "Güvenlik Engeli (SSRF): Bu alan adı yerel veya dahili bir IP adresine yönleniyor.",
        };
      }
    }

    // İlk geçerli genel IP adresini telemetri için döndür
    return { valid: true, parsedUrl, resolvedIp: addresses[0].address };
  } catch (dnsErr) {
    return {
      valid: false,
      error: `Alan adı çözümlenemedi (DNS Hatası: ${dnsErr.code || dnsErr.message})`,
    };
  }
}

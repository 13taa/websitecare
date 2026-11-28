import { db, isFirebaseConfigured } from "@/lib/firebase";
import {
  collection,
  addDoc,
  getDocs,
  query,
  where,
  orderBy,
  limit,
  serverTimestamp,
} from "firebase/firestore";
import { getLocalChecks, saveLocalChecks } from "@/lib/jsonStorage";

/**
 * Bir uptime kontrol sonucunu veritabanına kaydeder.
 * 
 * @param {Object} checkResult - checkSingleWebsite fonksiyonundan dönen sonuç objesi
 * @param {string} [websiteId=null] - İlişkili web sitesinin ID'si (opsiyonel)
 * @returns {Promise<{ success: boolean, id?: string, storage: 'firestore' | 'local' }>}
 */
export async function saveCheckResult(checkResult, websiteId = null) {
  const dataToSave = {
    websiteId: websiteId || "standalone",
    url: checkResult.finalUrl || checkResult.url,
    originalUrl: checkResult.url,
    status: checkResult.status,
    isAccessible: Boolean(checkResult.isAccessible),
    statusCode: checkResult.statusCode || null,
    statusText: checkResult.statusText || null,
    responseTimeMs: checkResult.responseTimeMs !== null ? checkResult.responseTimeMs : null,
    resolvedIp: checkResult.resolvedIp || null,
    redirectCount: checkResult.redirectCount || 0,
    message: checkResult.message || "",
    error: checkResult.error || null,
    createdAt: new Date().toISOString(),
  };

  // 1. Firebase yapılandırılmışsa Firestore'a kaydet
  if (isFirebaseConfigured && db) {
    try {
      const checksCol = collection(db, "checks");
      const docRef = await addDoc(checksCol, {
        ...dataToSave,
        timestamp: serverTimestamp(),
      });
      return { success: true, id: docRef.id, storage: "firestore" };
    } catch (err) {
      console.error("Firestore'a kayıt başarısız oldu, yerel diske kaydediliyor:", err.message);
    }
  }

  // 2. Firebase henüz hazır değilse yerel diske (data/checks.json) kaydet
  const localItem = {
    id: `local_${Date.now()}_${Math.random().toString(36).substring(2, 7)}`,
    ...dataToSave,
  };

  const checks = await getLocalChecks();
  checks.unshift(localItem);
  await saveLocalChecks(checks);

  return { success: true, id: localItem.id, storage: "local" };
}

/**
 * Belirli bir web sitesi veya genel için son kontrolleri getirir.
 * 
 * @param {Object} options
 * @param {string} [options.url] - Filtrelenecek web sitesi URL'i
 * @param {string} [options.websiteId] - Filtrelenecek web sitesi ID'si
 * @param {number} [options.limitCount=20] - Getirilecek kayıt sayısı
 * @returns {Promise<Array>}
 */
export async function getRecentChecks({ url = null, websiteId = null, limitCount = 20 } = {}) {
  // 1. Firebase Firestore'dan çekme
  if (isFirebaseConfigured && db) {
    try {
      const checksCol = collection(db, "checks");
      let q = query(checksCol, orderBy("timestamp", "desc"), limit(limitCount));

      if (websiteId) {
        q = query(checksCol, where("websiteId", "==", websiteId), orderBy("timestamp", "desc"), limit(limitCount));
      } else if (url) {
        q = query(checksCol, where("url", "==", url), orderBy("timestamp", "desc"), limit(limitCount));
      }

      const snapshot = await getDocs(q);
      const items = [];
      snapshot.forEach((doc) => {
        const data = doc.data();
        items.push({
          id: doc.id,
          ...data,
          createdAt: data.timestamp?.toDate ? data.timestamp.toDate().toISOString() : data.createdAt,
        });
      });

      if (items.length > 0) return items;
    } catch (err) {
      console.warn("Firestore sorgusu başarısız, yerel veriler sunuluyor:", err.message);
    }
  }

  // 2. Yerel diskten (data/checks.json) filtreleme
  let filtered = await getLocalChecks();
  if (url) {
    filtered = filtered.filter((item) => item.url === url || item.originalUrl === url);
  }
  if (websiteId) {
    filtered = filtered.filter((item) => item.websiteId === websiteId);
  }

  return filtered.slice(0, limitCount);
}

/**
 * Verilen kontroller üzerinden Uptime Yüzdesi (%) hesaplar.
 * Formül: (Erişilebilir Kontroller / Toplam Kontroller) * 100
 * 
 * @param {Array} checks
 * @returns {{ percentage: number, total: number, upCount: number, avgResponseTime: number }}
 */
export function calculateUptimeStats(checks = []) {
  if (!checks || checks.length === 0) {
    return { percentage: 100, total: 0, upCount: 0, avgResponseTime: 0 };
  }

  const total = checks.length;
  // isAccessible true olanlar veya status UP / WARNING olanlar (sunucu ayakta)
  const upChecks = checks.filter((c) => c.isAccessible);
  const upCount = upChecks.length;
  const percentage = Math.round((upCount / total) * 1000) / 10; // Örn: 99.8%

  // Ortalama yanıt süresi hesabı (yalnızca başarılı yanıt verenler)
  const validTimes = upChecks.filter((c) => typeof c.responseTimeMs === "number" && c.responseTimeMs > 0);
  const avgResponseTime = validTimes.length > 0
    ? Math.round(validTimes.reduce((acc, curr) => acc + curr.responseTimeMs, 0) / validTimes.length)
    : 0;

  return {
    percentage,
    total,
    upCount,
    avgResponseTime,
  };
}

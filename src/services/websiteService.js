import { db, isFirebaseConfigured } from "@/lib/firebase";
import {
  collection,
  addDoc,
  getDocs,
  doc,
  updateDoc,
  deleteDoc,
  query,
  orderBy,
  serverTimestamp,
} from "firebase/firestore";
import { validateSafeUrl } from "@/lib/ssrf";
import { checkSingleWebsite } from "@/lib/uptime";
import { saveCheckResult } from "./db";
import { getLocalWebsites, saveLocalWebsites } from "@/lib/jsonStorage";

/**
 * Tüm kayıtlı web sitelerini getirir.
 */
export async function getAllWebsites(userId = "default_user") {
  if (isFirebaseConfigured && db) {
    try {
      const websitesCol = collection(db, "websites");
      const q = query(websitesCol, orderBy("createdAt", "desc"));
      const snapshot = await getDocs(q);

      const items = [];
      snapshot.forEach((docSnap) => {
        const data = docSnap.data();
        items.push({
          id: docSnap.id,
          ...data,
          createdAt: data.createdAt?.toDate ? data.createdAt.toDate().toISOString() : data.createdAt,
        });
      });

      if (items.length > 0) return items;
    } catch (err) {
      console.warn("Firestore siteleri çekilirken hata:", err.message);
    }
  }

  // Firebase bağlı değilse yerel diskteki (data/websites.json) siteleri getir
  return await getLocalWebsites();
}

/**
 * Yeni bir web sitesi ekler (URL doğrulaması ve SSRF kontrolü ile).
 */
export async function createWebsite({ name, url, userId = "default_user" }) {
  if (!name || !name.trim()) {
    throw new Error("Lütfen bir web sitesi adı girin.");
  }

  // Güvenlik ve URL doğrulaması
  const validation = await validateSafeUrl(url);
  if (!validation.valid) {
    throw new Error(validation.error || "Geçersiz web sitesi adresi.");
  }

  const cleanUrl = validation.parsedUrl.href;

  const newWebsite = {
    userId,
    name: name.trim(),
    url: cleanUrl,
    status: "PENDING", // Sarı: Henüz kontrol edilmedi
    statusCode: null,
    responseTimeMs: null,
    lastCheckedAt: null,
    isAccessible: null,
    createdAt: new Date().toISOString(),
  };

  if (isFirebaseConfigured && db) {
    try {
      const docRef = await addDoc(collection(db, "websites"), {
        ...newWebsite,
        createdAt: serverTimestamp(),
      });
      return { id: docRef.id, ...newWebsite };
    } catch (err) {
      console.warn("Firestore site ekleme başarısız, yerel diske yazılıyor:", err.message);
    }
  }

  // Firebase hazır değilse yerel diske (data/websites.json) kaydet
  const localWebsites = await getLocalWebsites();
  const localItem = {
    id: `site_${Date.now()}`,
    ...newWebsite,
  };
  localWebsites.unshift(localItem);
  await saveLocalWebsites(localWebsites);
  return localItem;
}

/**
 * Bir web sitesini günceller.
 */
export async function updateWebsite(id, { name, url }) {
  let cleanUrl = url;
  if (url) {
    const validation = await validateSafeUrl(url);
    if (!validation.valid) {
      throw new Error(validation.error || "Geçersiz web sitesi adresi.");
    }
    cleanUrl = validation.parsedUrl.href;
  }

  if (isFirebaseConfigured && db) {
    try {
      const docRef = doc(db, "websites", id);
      const updates = {};
      if (name) updates.name = name.trim();
      if (cleanUrl) {
        updates.url = cleanUrl;
        updates.status = "PENDING";
        updates.statusCode = null;
        updates.responseTimeMs = null;
        updates.lastCheckedAt = null;
        updates.isAccessible = null;
      }
      await updateDoc(docRef, updates);
      return { id, name: name?.trim(), url: cleanUrl, status: cleanUrl ? "PENDING" : undefined };
    } catch (err) {
      console.warn("Firestore güncelleme hatası:", err.message);
    }
  }

  // Yerel diskteki veriyi güncelle
  const localWebsites = await getLocalWebsites();
  const index = localWebsites.findIndex((s) => s.id === id);
  if (index !== -1) {
    const existing = localWebsites[index];
    const urlChanged = cleanUrl && cleanUrl !== existing.url;
    if (name) existing.name = name.trim();
    if (cleanUrl) {
      existing.url = cleanUrl;
      if (urlChanged) {
        existing.status = "PENDING";
        existing.statusCode = null;
        existing.responseTimeMs = null;
        existing.lastCheckedAt = null;
        existing.isAccessible = null;
      }
    }
    localWebsites[index] = existing;
    await saveLocalWebsites(localWebsites);
    return existing;
  }

  throw new Error("Web sitesi bulunamadı.");
}

/**
 * Tek bir web sitesinin durumunu günceller (Tekil kontrol sonrası tetiklenir).
 */
export async function updateWebsiteStatus(id, statusData) {
  if (isFirebaseConfigured && db) {
    try {
      const docRef = doc(db, "websites", id);
      await updateDoc(docRef, statusData);
      return;
    } catch (e) {
      console.warn("Firestore durum güncelleme hatası:", e.message);
    }
  }

  const localWebsites = await getLocalWebsites();
  const index = localWebsites.findIndex((s) => s.id === id);
  if (index !== -1) {
    localWebsites[index] = {
      ...localWebsites[index],
      ...statusData,
    };
    await saveLocalWebsites(localWebsites);
  }
}

/**
 * Bir web sitesini siler.
 */
export async function deleteWebsite(id) {
  if (isFirebaseConfigured && db) {
    try {
      const docRef = doc(db, "websites", id);
      await deleteDoc(docRef);
      return { success: true, id };
    } catch (err) {
      console.warn("Firestore silme hatası:", err.message);
    }
  }

  const localWebsites = await getLocalWebsites();
  const filtered = localWebsites.filter((s) => s.id !== id);
  await saveLocalWebsites(filtered);
  return { success: true, id };
}

/**
 * Kayıtlı tüm web sitelerini toplu olarak kontrol eder (Batch Check).
 */
export async function checkAllWebsites() {
  const websites = await getAllWebsites();
  if (websites.length === 0) {
    return { results: [], summary: { total: 0, up: 0, down: 0, avgMs: 0 } };
  }

  // Tüm kontrolleri paralel olarak güvenle çalıştır
  const checkPromises = websites.map(async (site) => {
    const checkResult = await checkSingleWebsite(site.url);

    // Kontrol sonucunu Checks koleksiyonuna / diskine kaydet
    await saveCheckResult(checkResult, site.id);

    // Sitenin güncel durum verileri
    const updatedStatus = {
      status: checkResult.status,
      statusCode: checkResult.statusCode,
      responseTimeMs: checkResult.responseTimeMs,
      lastCheckedAt: checkResult.timestamp,
      isAccessible: checkResult.isAccessible,
    };

    if (isFirebaseConfigured && db) {
      try {
        const docRef = doc(db, "websites", site.id);
        await updateDoc(docRef, updatedStatus);
      } catch (e) {
        // Hata durumunda devam et
      }
    }

    return {
      siteId: site.id,
      name: site.name,
      ...checkResult,
      ...updatedStatus,
    };
  });

  const results = await Promise.all(checkPromises);

  // Yerel diskteki siteleri tek seferde güncelle
  if (!isFirebaseConfigured || !db) {
    const localWebsites = await getLocalWebsites();
    results.forEach((r) => {
      const idx = localWebsites.findIndex((s) => s.id === r.siteId);
      if (idx !== -1) {
        localWebsites[idx] = {
          ...localWebsites[idx],
          status: r.status,
          statusCode: r.statusCode,
          responseTimeMs: r.responseTimeMs,
          lastCheckedAt: r.lastCheckedAt,
          isAccessible: r.isAccessible,
        };
      }
    });
    await saveLocalWebsites(localWebsites);
  }

  // Özet İstatistikleri Hesapla
  const total = results.length;
  const up = results.filter((r) => r.isAccessible && r.status === "UP").length;
  const down = results.filter((r) => !r.isAccessible || r.status === "DOWN" || r.status === "ERROR").length;
  const validTimes = results.filter((r) => typeof r.responseTimeMs === "number" && r.responseTimeMs > 0);
  const avgMs = validTimes.length > 0
    ? Math.round(validTimes.reduce((a, b) => a + b.responseTimeMs, 0) / validTimes.length)
    : 0;

  return {
    results,
    summary: { total, up, down, avgMs },
  };
}

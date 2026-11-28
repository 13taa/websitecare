import { NextResponse } from "next/server";
import { checkSingleWebsite } from "@/lib/uptime";
import { saveCheckResult, getRecentChecks, calculateUptimeStats } from "@/services/db";
import { updateWebsiteStatus } from "@/services/websiteService";

// Basit IP tabanlı istek sınırlama (Rate Limiting) - Bellek içi
const requestCounts = new Map();
const RATE_LIMIT_WINDOW_MS = 60 * 1000; // 1 dakika
const MAX_REQUESTS_PER_WINDOW = 30; // Dakikada en fazla 30 manuel istek

function checkRateLimit(clientIp) {
  const now = Date.now();
  const clientData = requestCounts.get(clientIp);

  if (!clientData || now - clientData.startTime > RATE_LIMIT_WINDOW_MS) {
    requestCounts.set(clientIp, { count: 1, startTime: now });
    return true;
  }

  if (clientData.count >= MAX_REQUESTS_PER_WINDOW) {
    return false;
  }

  clientData.count++;
  return true;
}

// POST /api/check - Gövdede { url: "https://example.com", websiteId?: string } alır
export async function POST(request) {
  try {
    const forwardedFor = request.headers.get("x-forwarded-for");
    const clientIp = forwardedFor ? forwardedFor.split(",")[0].trim() : "127.0.0.1";

    if (!checkRateLimit(clientIp)) {
      return NextResponse.json(
        {
          success: false,
          error: "Çok fazla istek gönderildi. Lütfen bir dakika bekleyin.",
        },
        { status: 429 }
      );
    }

    const body = await request.json().catch(() => ({}));
    const { url, websiteId } = body;

    if (!url || typeof url !== "string" || url.trim().length === 0) {
      return NextResponse.json(
        {
          success: false,
          error: "Lütfen kontrol edilecek bir web sitesi adresi (URL) girin.",
        },
        { status: 400 }
      );
    }

    // 1. Uptime kontrolünü güvenli sunucu tarafında çalıştır
    const checkResult = await checkSingleWebsite(url);

    // 2. Kontrol sonucunu veritabanına kaydet (Firestore veya yerel disk)
    const savedRecord = await saveCheckResult(checkResult, websiteId || null);

    // 3. Eğer ilişkili bir web sitesi varsa güncel durumunu da diske / veritabanına yansıt
    if (websiteId) {
      await updateWebsiteStatus(websiteId, {
        status: checkResult.status,
        statusCode: checkResult.statusCode,
        responseTimeMs: checkResult.responseTimeMs,
        lastCheckedAt: checkResult.timestamp,
        isAccessible: checkResult.isAccessible,
      });
    }

    return NextResponse.json({
      success: true,
      data: {
        ...checkResult,
        savedId: savedRecord.id,
        storage: savedRecord.storage,
      },
    });
  } catch (err) {
    console.error("API /api/check hatası:", err);
    return NextResponse.json(
      {
        success: false,
        error: "Sunucu tarafında beklenmeyen bir hata oluştu.",
        details: err.message,
      },
      { status: 500 }
    );
  }
}

// GET /api/check - Kontrol geçmişini sorgulamak veya tekil URL testi için
export async function GET(request) {
  const { searchParams } = new URL(request.url);
  const url = searchParams.get("url");
  const websiteId = searchParams.get("websiteId");
  const historyOnly = searchParams.get("history") === "true";
  const limitCount = parseInt(searchParams.get("limit") || "10", 10);

  // Eğer geçmiş isteniyorsa
  if (historyOnly) {
    const history = await getRecentChecks({
      url: url || null,
      websiteId: websiteId || null,
      limitCount,
    });
    const stats = calculateUptimeStats(history);
    return NextResponse.json({
      success: true,
      data: history,
      stats,
    });
  }

  // Tekil test sorgusu (?url=https://...)
  if (!url) {
    return NextResponse.json(
      {
        success: false,
        message: "WebsiteCare Uptime API aktif. Geçmiş için ?history=true veya test için ?url=https://example.com ekleyin.",
      },
      { status: 200 }
    );
  }

  const checkResult = await checkSingleWebsite(url);
  const savedRecord = await saveCheckResult(checkResult);

  return NextResponse.json({
    success: true,
    data: {
      ...checkResult,
      savedId: savedRecord.id,
      storage: savedRecord.storage,
    },
  });
}

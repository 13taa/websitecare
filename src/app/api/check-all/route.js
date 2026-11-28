import { NextResponse } from "next/server";
import { checkAllWebsites } from "@/services/websiteService";

// POST /api/check-all - Kayıtlı tüm siteleri kontrol eder
export async function POST(request) {
  try {
    const result = await checkAllWebsites();

    return NextResponse.json({
      success: true,
      message: `${result.summary.total} web sitesi kontrol edildi.`,
      data: result,
    });
  } catch (err) {
    console.error("Toplu kontrol hatası:", err);
    return NextResponse.json(
      { success: false, error: "Toplu kontrol sırasında hata oluştu: " + err.message },
      { status: 500 }
    );
  }
}

// GET /api/check-all - Vercel Cron için zamanlanmış kontrol desteği
export async function GET(request) {
  return POST(request);
}

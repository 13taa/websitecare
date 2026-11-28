import { NextResponse } from "next/server";
import {
  getAllWebsites,
  createWebsite,
  updateWebsite,
  deleteWebsite,
} from "@/services/websiteService";

// GET /api/websites - Tüm siteleri ve genel istatistikleri döner
export async function GET() {
  try {
    const websites = await getAllWebsites();

    // İstatistikler
    const total = websites.length;
    const up = websites.filter((s) => s.status === "UP").length;
    const warning = websites.filter((s) => s.status === "WARNING" || s.status === "PENDING").length;
    const down = websites.filter((s) => s.status === "DOWN" || s.status === "ERROR" || s.status === "BLOCKED").length;

    const validTimes = websites.filter((s) => typeof s.responseTimeMs === "number" && s.responseTimeMs > 0);
    const avgResponseTime = validTimes.length > 0
      ? Math.round(validTimes.reduce((acc, curr) => acc + curr.responseTimeMs, 0) / validTimes.length)
      : 0;

    return NextResponse.json({
      success: true,
      data: {
        websites,
        stats: {
          total,
          up,
          warning,
          down,
          avgResponseTime,
        },
      },
    });
  } catch (err) {
    return NextResponse.json(
      { success: false, error: err.message || "Siteler listelenirken hata oluştu." },
      { status: 500 }
    );
  }
}

// POST /api/websites - Yeni web sitesi ekler
export async function POST(request) {
  try {
    const body = await request.json().catch(() => ({}));
    const { name, url } = body;

    if (!name || !url) {
      return NextResponse.json(
        { success: false, error: "Site adı ve adresi zorunludur." },
        { status: 400 }
      );
    }

    const created = await createWebsite({ name, url });

    return NextResponse.json({
      success: true,
      data: created,
    });
  } catch (err) {
    return NextResponse.json(
      { success: false, error: err.message || "Site eklenirken hata oluştu." },
      { status: 400 }
    );
  }
}

// PUT /api/websites - Web sitesi düzenler
export async function PUT(request) {
  try {
    const body = await request.json().catch(() => ({}));
    const { id, name, url } = body;

    if (!id) {
      return NextResponse.json(
        { success: false, error: "Düzenlenecek site ID'si belirtilmelidir." },
        { status: 400 }
      );
    }

    const updated = await updateWebsite(id, { name, url });

    return NextResponse.json({
      success: true,
      data: updated,
    });
  } catch (err) {
    return NextResponse.json(
      { success: false, error: err.message || "Site güncellenirken hata oluştu." },
      { status: 400 }
    );
  }
}

// DELETE /api/websites - Web sitesi siler (?id=...)
export async function DELETE(request) {
  try {
    const { searchParams } = new URL(request.url);
    const id = searchParams.get("id");

    if (!id) {
      return NextResponse.json(
        { success: false, error: "Silinecek site ID'si belirtilmelidir." },
        { status: 400 }
      );
    }

    await deleteWebsite(id);

    return NextResponse.json({
      success: true,
      message: "Web sitesi başarıyla silindi.",
      deletedId: id,
    });
  } catch (err) {
    return NextResponse.json(
      { success: false, error: err.message || "Site silinirken hata oluştu." },
      { status: 400 }
    );
  }
}

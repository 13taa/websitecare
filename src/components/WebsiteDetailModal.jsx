"use client";

import { useState, useEffect } from "react";
import {
  X,
  Globe,
  ExternalLink,
  Zap,
  CheckCircle2,
  AlertTriangle,
  XCircle,
  Clock,
  Server,
  Activity,
  BarChart3,
  RefreshCw,
  ShieldCheck,
  CornerDownRight,
  Download,
} from "lucide-react";
import { formatDateTime } from "@/lib/format";
import { exportSiteLogsToCsv } from "@/lib/export";

export default function WebsiteDetailModal({
  isOpen,
  onClose,
  website,
  onWebsiteChecked,
}) {
  const [history, setHistory] = useState([]);
  const [stats, setStats] = useState({
    percentage: 100,
    total: 0,
    upCount: 0,
    avgResponseTime: 0,
  });
  const [loading, setLoading] = useState(true);
  const [checking, setChecking] = useState(false);
  const [activeCheckTab, setActiveCheckTab] = useState("chart"); // "chart" veya "logs"

  // Sitenin kontrol geçmişini getir
  const fetchSiteHistory = async () => {
    if (!website?.id) return;
    try {
      setLoading(true);
      const res = await fetch(
        `/api/check?history=true&websiteId=${encodeURIComponent(
          website.id
        )}&url=${encodeURIComponent(website.url)}&limit=25`
      );
      const json = await res.json();
      if (json.success) {
        setHistory(json.data || []);
        if (json.stats) {
          setStats(json.stats);
        }
      }
    } catch (err) {
      console.warn("Site geçmişi çekilirken hata:", err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (isOpen && website) {
      fetchSiteHistory();
    }
  }, [isOpen, website]);

  if (!isOpen || !website) return null;

  // Anlık tekil kontrol tetikle
  const handleCheckNow = async () => {
    setChecking(true);
    try {
      const res = await fetch("/api/check", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ url: website.url, websiteId: website.id }),
      });
      const json = await res.json();
      if (json.success) {
        await fetchSiteHistory();
        if (onWebsiteChecked) {
          onWebsiteChecked(json.data);
        }
      }
    } catch (err) {
      console.error("Kontrol sırasında hata:", err);
    } finally {
      setChecking(false);
    }
  };

  const getStatusBadge = (status) => {
    switch (status) {
      case "UP":
        return {
          bg: "bg-emerald-50 text-emerald-700 border-emerald-200",
          dot: "bg-emerald-500",
          icon: <CheckCircle2 className="w-4 h-4 text-emerald-600" />,
          label: "Çalışıyor (UP)",
        };
      case "WARNING":
        return {
          bg: "bg-amber-50 text-amber-700 border-amber-200",
          dot: "bg-amber-500",
          icon: <AlertTriangle className="w-4 h-4 text-amber-600" />,
          label: "Uyarı (WARNING)",
        };
      case "DOWN":
      case "ERROR":
      case "BLOCKED":
        return {
          bg: "bg-rose-50 text-rose-700 border-rose-200",
          dot: "bg-rose-500",
          icon: <XCircle className="w-4 h-4 text-rose-600" />,
          label: "Erişilemiyor (DOWN)",
        };
      case "PENDING":
      default:
        return {
          bg: "bg-slate-100 text-slate-600 border-slate-200",
          dot: "bg-slate-400",
          icon: <Clock className="w-4 h-4 text-slate-500" />,
          label: "Kontrol Bekliyor",
        };
    }
  };

  const badge = getStatusBadge(website.status);

  // Yanıt süresi çubukları için maksimum değeri hesapla (en az 400ms baz alınır)
  const validTimes = history
    .map((h) => h.responseTimeMs)
    .filter((t) => typeof t === "number" && t > 0);
  const maxResponseTime = Math.max(400, ...(validTimes.length ? validTimes : [400]));

  // Çizelge için kronolojik sıra (eskiden yeniye)
  const chronologicalHistory = [...history].reverse();

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-5 bg-slate-900/60 backdrop-blur-xs animate-in fade-in duration-200">
      <div className="bg-white rounded-2xl border border-slate-200 shadow-2xl max-w-3xl w-full max-h-[92vh] flex flex-col overflow-hidden animate-in zoom-in-95 duration-150">
        
        {/* Üst Başlık & Eylemler */}
        <div className="p-5 sm:p-6 border-b border-slate-200 flex items-start justify-between gap-4 bg-slate-50/50">
          <div className="space-y-1">
            <div className="flex items-center gap-2.5 flex-wrap">
              <h3 className="text-xl font-bold text-slate-900 tracking-tight">
                {website.name}
              </h3>
              <span
                className={`inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-xs font-semibold border ${badge.bg}`}
              >
                <span className={`w-1.5 h-1.5 rounded-full ${badge.dot}`}></span>
                {badge.label}
              </span>
            </div>
            <div className="flex items-center gap-2 text-xs text-slate-500">
              <a
                href={website.url}
                target="_blank"
                rel="noopener noreferrer"
                className="hover:text-blue-600 transition flex items-center gap-1 font-mono text-slate-600"
              >
                {website.url}
                <ExternalLink className="w-3 h-3" />
              </a>
              {website.lastCheckedAt && (
                <>
                  <span>•</span>
                  <span>
                    Son kontrol:{" "}
                    {formatDateTime(website.lastCheckedAt)}
                  </span>
                </>
              )}
            </div>
          </div>

          <div className="flex items-center gap-2">
            <button
              onClick={handleCheckNow}
              disabled={checking}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 bg-blue-600 hover:bg-blue-700 active:bg-blue-800 text-white font-semibold rounded-xl text-xs transition shadow-sm shadow-blue-600/20 disabled:opacity-50"
              title="Şimdi Kontrol Et"
            >
              <Zap className={`w-3.5 h-3.5 ${checking ? "animate-spin" : ""}`} />
              <span>{checking ? "Taranıyor..." : "Şimdi Test Et"}</span>
            </button>

            <button
              onClick={onClose}
              className="p-2 text-slate-400 hover:text-slate-600 rounded-xl hover:bg-slate-200/60 transition"
              title="Kapat"
            >
              <X className="w-5 h-5" />
            </button>
          </div>
        </div>

        {/* Gövde - Scroll Edilebilir Alan */}
        <div className="p-5 sm:p-6 overflow-y-auto space-y-6">
          
          {/* İstatistik Metrik Kartları (4 Grid) */}
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
            <div className="p-3.5 rounded-xl bg-slate-50 border border-slate-200">
              <span className="text-[11px] font-semibold text-slate-500 uppercase tracking-wider block">
                Uptime Oranı
              </span>
              <div className="text-xl font-extrabold text-emerald-600 mt-1">
                %{stats.percentage ?? 100}
              </div>
              <span className="text-[10px] text-slate-400 mt-0.5 block">
                {stats.upCount} / {stats.total} başarılı kontrol
              </span>
            </div>

            <div className="p-3.5 rounded-xl bg-slate-50 border border-slate-200">
              <span className="text-[11px] font-semibold text-slate-500 uppercase tracking-wider block">
                Ort. Yanıt
              </span>
              <div className="text-xl font-extrabold text-slate-900 mt-1">
                {stats.avgResponseTime || website.responseTimeMs || 0}
                <span className="text-xs font-normal text-slate-400 ml-1">ms</span>
              </div>
              <span className="text-[10px] text-slate-400 mt-0.5 block">
                Geçmiş ortalaması
              </span>
            </div>

            <div className="p-3.5 rounded-xl bg-slate-50 border border-slate-200">
              <span className="text-[11px] font-semibold text-slate-500 uppercase tracking-wider block">
                Son HTTP Kodu
              </span>
              <div
                className={`text-xl font-extrabold font-mono mt-1 ${
                  website.statusCode >= 200 && website.statusCode < 300
                    ? "text-emerald-600"
                    : website.statusCode
                    ? "text-amber-600"
                    : "text-slate-400"
                }`}
              >
                {website.statusCode || "—"}
              </div>
              <span className="text-[10px] text-slate-400 mt-0.5 block">
                {website.isAccessible ? "Erişilebilir" : "Yanıt yok"}
              </span>
            </div>

            <div className="p-3.5 rounded-xl bg-slate-50 border border-slate-200">
              <span className="text-[11px] font-semibold text-slate-500 uppercase tracking-wider block">
                Sunucu IP / DNS
              </span>
              <div className="text-xs font-mono font-bold text-slate-800 truncate mt-2" title={history[0]?.resolvedIp || "Belirlenmedi"}>
                {history[0]?.resolvedIp || "—"}
              </div>
              <span className="text-[10px] text-slate-400 mt-0.5 block truncate">
                SSRF Korumalı
              </span>
            </div>
          </div>

          {/* Sekme Seçici: Yanıt Süresi Grafiği vs Kontrol Logları */}
          <div className="flex items-center justify-between border-b border-slate-200 pb-2">
            <div className="flex items-center gap-2">
              <button
                onClick={() => setActiveCheckTab("chart")}
                className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold transition ${
                  activeCheckTab === "chart"
                    ? "bg-blue-50 text-blue-700 border border-blue-200 shadow-2xs"
                    : "text-slate-500 hover:text-slate-800"
                }`}
              >
                <BarChart3 className="w-3.5 h-3.5" />
                Yanıt Süresi Grafiği
              </button>

              <button
                onClick={() => setActiveCheckTab("logs")}
                className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold transition ${
                  activeCheckTab === "logs"
                    ? "bg-blue-50 text-blue-700 border border-blue-200 shadow-2xs"
                    : "text-slate-500 hover:text-slate-800"
                }`}
              >
                <Activity className="w-3.5 h-3.5" />
                Kontrol Logları ({history.length})
              </button>
            </div>

            <div className="flex items-center gap-2">
              <button
                onClick={() => exportSiteLogsToCsv(website.name, history)}
                disabled={history.length === 0}
                className="inline-flex items-center gap-1.5 px-2.5 py-1.5 text-xs font-semibold text-slate-600 hover:text-slate-900 bg-white hover:bg-slate-50 border border-slate-200 rounded-lg transition shadow-2xs disabled:opacity-50"
                title="Kontrol Loglarını CSV Olarak İndir"
              >
                <Download className="w-3.5 h-3.5 text-slate-500" />
                <span>CSV İndir</span>
              </button>

              <button
                onClick={fetchSiteHistory}
                disabled={loading}
                className="p-1.5 text-slate-400 hover:text-slate-600 rounded-lg transition hover:bg-slate-100"
                title="Geçmişi Yenile"
              >
                <RefreshCw className={`w-3.5 h-3.5 ${loading ? "animate-spin" : ""}`} />
              </button>
            </div>
          </div>

          {/* Görsel Sekme 1: Yanıt Süresi Grafiği (Bar Chart) */}
          {activeCheckTab === "chart" && (
            <div className="p-4 sm:p-5 rounded-xl border border-slate-200 bg-slate-50/70 space-y-4">
              <div className="flex items-center justify-between text-xs text-slate-500">
                <span className="font-semibold text-slate-700">
                  Son Kontrollerin Gecikme Dağılımı (Kronolojik)
                </span>
                <span className="text-[11px] text-slate-400">
                  Tavan: {maxResponseTime} ms
                </span>
              </div>

              {chronologicalHistory.length > 0 ? (
                <div className="space-y-2">
                  {/* Çubuklar Grid'i */}
                  <div className="h-32 flex items-end gap-1.5 sm:gap-2 px-2 pt-4 pb-1 border-b border-slate-200 bg-white rounded-lg shadow-2xs">
                    {chronologicalHistory.map((item, idx) => {
                      const time = item.responseTimeMs || 0;
                      const heightPercent = Math.max(
                        10,
                        Math.min(100, Math.round((time / maxResponseTime) * 100))
                      );
                      const isUp = item.isAccessible && item.status === "UP";
                      const isWarn = item.status === "WARNING";

                      let barBg = "bg-rose-500";
                      if (isUp) {
                        barBg = time > 500 ? "bg-amber-400" : "bg-emerald-500";
                      } else if (isWarn) {
                        barBg = "bg-amber-500";
                      }

                      return (
                        <div
                          key={item.id || idx}
                          className="flex-1 flex flex-col items-center h-full justify-end group relative"
                        >
                          {/* Tooltip */}
                          <div className="absolute bottom-full mb-2 hidden group-hover:flex flex-col items-center z-20 pointer-events-none">
                            <div className="bg-slate-900 text-white text-[10px] rounded-md px-2 py-1 shadow-lg whitespace-nowrap">
                              <p className="font-bold">{item.responseTimeMs ? `${item.responseTimeMs} ms` : "Hata"}</p>
                              <p className="text-slate-300">
                                {formatDateTime(item.createdAt)}
                              </p>
                              <p className="text-slate-400">{item.statusCode ? `HTTP ${item.statusCode}` : item.status}</p>
                            </div>
                            <div className="w-2 h-1 bg-slate-900 rotate-45 -mt-0.5"></div>
                          </div>

                          {/* Sütun Çubuğu */}
                          <div
                            style={{ height: `${heightPercent}%` }}
                            className={`w-full rounded-t-sm transition-all duration-300 group-hover:opacity-80 ${barBg}`}
                          ></div>
                        </div>
                      );
                    })}
                  </div>

                  {/* Grafik Alt Açıklama / Legend */}
                  <div className="flex items-center justify-between text-[11px] text-slate-400 px-1 pt-1">
                    <span>Eski</span>
                    <div className="flex items-center gap-3">
                      <span className="flex items-center gap-1">
                        <span className="w-2 h-2 rounded-full bg-emerald-500"></span>
                        Hızlı (&lt;500ms)
                      </span>
                      <span className="flex items-center gap-1">
                        <span className="w-2 h-2 rounded-full bg-amber-400"></span>
                        Normal / Uyarı
                      </span>
                      <span className="flex items-center gap-1">
                        <span className="w-2 h-2 rounded-full bg-rose-500"></span>
                        Hata / Down
                      </span>
                    </div>
                    <span>En Yeni</span>
                  </div>
                </div>
              ) : (
                <div className="py-8 text-center text-slate-400 text-xs">
                  Henüz kaydedilmiş kontrol verisi bulunmuyor.
                </div>
              )}
            </div>
          )}

          {/* Görsel Sekme 2: Kontrol Logları Tablosu */}
          {activeCheckTab === "logs" && (
            <div className="rounded-xl border border-slate-200 overflow-hidden">
              {history.length > 0 ? (
                <div className="overflow-x-auto max-h-72 overflow-y-auto">
                  <table className="w-full text-left text-xs">
                    <thead className="bg-slate-50 text-slate-500 font-semibold border-b border-slate-200 uppercase tracking-wider sticky top-0">
                      <tr>
                        <th className="py-2.5 px-4">Tarih / Saat</th>
                        <th className="py-2.5 px-3">Durum</th>
                        <th className="py-2.5 px-3">HTTP Kodu</th>
                        <th className="py-2.5 px-3">Gecikme</th>
                        <th className="py-2.5 px-3">IP Adresi</th>
                        <th className="py-2.5 px-4">Mesaj</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100">
                      {history.map((check) => {
                        const isUp = check.isAccessible && check.status === "UP";
                        const isWarn = check.status === "WARNING";

                        return (
                          <tr key={check.id} className="hover:bg-slate-50/70 transition">
                            <td className="py-2.5 px-4 font-mono text-[11px] text-slate-600 whitespace-nowrap">
                              {formatDateTime(check.createdAt)}
                            </td>
                            <td className="py-2.5 px-3 whitespace-nowrap">
                              <span
                                className={`inline-flex items-center gap-1 px-2 py-0.5 rounded text-[11px] font-semibold ${
                                  isUp
                                    ? "bg-emerald-50 text-emerald-700"
                                    : isWarn
                                    ? "bg-amber-50 text-amber-700"
                                    : "bg-rose-50 text-rose-700"
                                }`}
                              >
                                {check.status}
                              </span>
                            </td>
                            <td className="py-2.5 px-3 font-mono text-slate-800 whitespace-nowrap">
                              {check.statusCode || "—"}
                            </td>
                            <td className="py-2.5 px-3 font-mono text-slate-800 whitespace-nowrap">
                              {check.responseTimeMs !== null ? `${check.responseTimeMs} ms` : "—"}
                            </td>
                            <td className="py-2.5 px-3 font-mono text-slate-500 text-[11px] whitespace-nowrap">
                              {check.resolvedIp || "—"}
                            </td>
                            <td className="py-2.5 px-4 text-slate-500 text-[11px] truncate max-w-xs" title={check.message || check.error}>
                              {check.message || check.error || "Tamamlandı"}
                            </td>
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                </div>
              ) : (
                <div className="py-8 text-center text-slate-400 text-xs">
                  Henüz kontrol kaydı bulunmuyor.
                </div>
              )}
            </div>
          )}

          {/* Alt Bilgi & Güvenlik Özeti */}
          <div className="p-3.5 rounded-xl bg-blue-50/60 border border-blue-100 flex items-center justify-between text-xs text-blue-800">
            <div className="flex items-center gap-2">
              <ShieldCheck className="w-4 h-4 text-blue-600 shrink-0" />
              <span>
                Tüm kontroller sunucu tarafında ve SSRF korumasıyla güvenli bir biçimde taranmaktadır.
              </span>
            </div>
            <button
              onClick={onClose}
              className="px-3 py-1.5 bg-white border border-blue-200 text-blue-700 hover:bg-blue-50 font-semibold rounded-lg text-xs transition shrink-0 ml-2"
            >
              Kapat
            </button>
          </div>

        </div>
      </div>
    </div>
  );
}

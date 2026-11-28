"use client";

import { useState, useEffect } from "react";
import {
  Globe,
  Activity,
  CheckCircle2,
  AlertTriangle,
  XCircle,
  ShieldAlert,
  Clock,
  Server,
  RefreshCw,
  ExternalLink,
  Zap,
  Database,
  BarChart3,
  Download,
} from "lucide-react";
import { formatDateTime } from "@/lib/format";
import { exportSiteLogsToCsv } from "@/lib/export";

export default function UptimeChecker() {
  const [inputUrl, setInputUrl] = useState("https://google.com");
  const [loading, setLoading] = useState(false);
  const [result, setResult] = useState(null);
  const [error, setError] = useState(null);
  const [history, setHistory] = useState([]);
  const [historyLoading, setHistoryLoading] = useState(true);

  // Sayfa yüklendiğinde veritabanındaki son kontrolleri çek
  const fetchHistory = async () => {
    try {
      setHistoryLoading(true);
      const res = await fetch("/api/check?history=true&limit=10");
      const json = await res.json();
      if (json.success && Array.isArray(json.data)) {
        setHistory(json.data);
      }
    } catch (err) {
      console.warn("Geçmiş yüklenirken hata:", err);
    } finally {
      setHistoryLoading(false);
    }
  };

  useEffect(() => {
    fetchHistory();
  }, []);

  const handleCheck = async (urlToCheck) => {
    const target = urlToCheck || inputUrl;
    if (!target || !target.trim()) {
      setError("Lütfen bir web sitesi adresi girin.");
      return;
    }

    setLoading(true);
    setError(null);

    try {
      const response = await fetch("/api/check", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ url: target }),
      });

      const json = await response.json();

      if (!response.ok || !json.success) {
        throw new Error(json.error || "Uptime kontrolü gerçekleştirilemedi.");
      }

      setResult(json.data);

      // Veritabanındaki güncel geçmişi tekrar çek
      fetchHistory();
    } catch (err) {
      setError(err.message || "Bağlantı hatası oluştu.");
    } finally {
      setLoading(false);
    }
  };

  const getStatusBadge = (status) => {
    switch (status) {
      case "UP":
        return {
          bg: "bg-emerald-50 text-emerald-700 border-emerald-200",
          dot: "bg-emerald-500",
          icon: <CheckCircle2 className="w-4 h-4 text-emerald-600" />,
          label: "Başarılı (Çalışıyor)",
        };
      case "WARNING":
        return {
          bg: "bg-amber-50 text-amber-700 border-amber-200",
          dot: "bg-amber-500",
          icon: <AlertTriangle className="w-4 h-4 text-amber-600" />,
          label: "Uyarı (Sayfa Hatası)",
        };
      case "ERROR":
        return {
          bg: "bg-rose-50 text-rose-700 border-rose-200",
          dot: "bg-rose-500",
          icon: <AlertTriangle className="w-4 h-4 text-rose-600" />,
          label: "Sunucu Hatası (5xx)",
        };
      case "BLOCKED":
        return {
          bg: "bg-purple-50 text-purple-700 border-purple-200",
          dot: "bg-purple-500",
          icon: <ShieldAlert className="w-4 h-4 text-purple-600" />,
          label: "Güvenlik Engeli (SSRF)",
        };
      case "DOWN":
      default:
        return {
          bg: "bg-red-50 text-red-700 border-red-200",
          dot: "bg-red-500",
          icon: <XCircle className="w-4 h-4 text-red-600" />,
          label: "Erişilemiyor (Kapalı)",
        };
    }
  };

  const getSpeedRating = (ms) => {
    if (!ms) return null;
    if (ms < 300) return { text: "Çok Hızlı", color: "text-emerald-600" };
    if (ms < 800) return { text: "Normal", color: "text-blue-600" };
    if (ms < 2000) return { text: "Yavaş", color: "text-amber-600" };
    return { text: "Kritik Yavaş", color: "text-rose-600" };
  };

  // Uptime İstatistikleri Hesabı
  const totalChecks = history.length;
  const successfulChecks = history.filter((h) => h.isAccessible).length;
  const uptimeRatio = totalChecks > 0 ? Math.round((successfulChecks / totalChecks) * 1000) / 10 : 100;
  const validTimes = history.filter((h) => typeof h.responseTimeMs === "number" && h.responseTimeMs > 0);
  const avgResponseTime = validTimes.length > 0
    ? Math.round(validTimes.reduce((acc, curr) => acc + curr.responseTimeMs, 0) / validTimes.length)
    : 0;

  return (
    <div className="w-full max-w-4xl mx-auto space-y-8">
      {/* Kontrol Kartı */}
      <div className="bg-white rounded-2xl border border-slate-200 shadow-sm p-6 sm:p-8">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 mb-6">
          <div>
            <h2 className="text-xl font-bold text-slate-900 tracking-tight flex items-center gap-2">
              <Activity className="w-5 h-5 text-blue-600" />
              Canlı Uptime Kontrolü
            </h2>
            <p className="text-sm text-slate-500 mt-1">
              Sunucu tarafında HTTP durumu, yanıt süresi ve SSRF güvenlik doğrulaması yapın.
            </p>
          </div>

          <div className="flex items-center gap-2">
            <span className="text-xs px-2.5 py-1 rounded-md bg-slate-100 text-slate-600 font-medium border border-slate-200 flex items-center gap-1.5">
              <Database className="w-3.5 h-3.5 text-blue-600" />
              Veritabanı Entegre
            </span>
            <span className="text-xs px-2.5 py-1 rounded-md bg-blue-50 text-blue-700 font-medium border border-blue-200">
              SSRF Korumalı
            </span>
          </div>
        </div>

        {/* Input & Form */}
        <form
          onSubmit={(e) => {
            e.preventDefault();
            handleCheck();
          }}
          className="space-y-4"
        >
          <div className="flex flex-col sm:flex-row gap-3">
            <div className="relative flex-1">
              <div className="absolute inset-y-0 left-0 pl-3.5 flex items-center pointer-events-none text-slate-400">
                <Globe className="w-5 h-5" />
              </div>
              <input
                type="text"
                value={inputUrl}
                onChange={(e) => setInputUrl(e.target.value)}
                placeholder="Örnek: https://google.com veya example.com"
                className="w-full pl-11 pr-4 py-3 bg-slate-50 border border-slate-300 rounded-xl text-slate-900 placeholder-slate-400 focus:outline-none focus:ring-2 focus:ring-blue-600 focus:bg-white text-sm transition"
              />
            </div>

            <button
              type="submit"
              disabled={loading}
              className="inline-flex items-center justify-center gap-2 px-6 py-3 bg-blue-600 hover:bg-blue-700 active:bg-blue-800 text-white font-semibold rounded-xl text-sm transition disabled:opacity-50 disabled:cursor-not-allowed shadow-sm shadow-blue-600/20"
            >
              {loading ? (
                <>
                  <RefreshCw className="w-4 h-4 animate-spin" />
                  Kontrol Ediliyor...
                </>
              ) : (
                <>
                  <Zap className="w-4 h-4" />
                  Şimdi Kontrol Et
                </>
              )}
            </button>
          </div>

          {/* Hızlı Test Butonları */}
          <div className="flex flex-wrap items-center gap-2 pt-1">
            <span className="text-xs text-slate-400 font-medium">Hızlı Test:</span>
            {[
              { label: "Google (200 OK)", url: "https://google.com" },
              { label: "GitHub (200 OK)", url: "https://github.com" },
              { label: "404 Testi (Uyarı)", url: "https://httpbin.org/status/404" },
              { label: "500 Testi (Hata)", url: "https://httpbin.org/status/500" },
              { label: "Localhost (SSRF Engeli)", url: "http://localhost:3000" },
              { label: "Geçersiz Domain", url: "https://bu-site-kesinlikle-yok-123456.com" },
            ].map((testItem, idx) => (
              <button
                key={idx}
                type="button"
                onClick={() => {
                  setInputUrl(testItem.url);
                  handleCheck(testItem.url);
                }}
                className="text-xs px-2.5 py-1 bg-slate-100 hover:bg-slate-200 text-slate-700 rounded-lg transition"
              >
                {testItem.label}
              </button>
            ))}
          </div>
        </form>

        {/* Hata Mesajı */}
        {error && (
          <div className="mt-6 p-4 rounded-xl bg-rose-50 border border-rose-200 text-rose-800 text-sm flex items-start gap-3">
            <XCircle className="w-5 h-5 text-rose-600 shrink-0 mt-0.5" />
            <div>
              <p className="font-semibold">Hata Oluştu</p>
              <p className="text-xs text-rose-700 mt-0.5">{error}</p>
            </div>
          </div>
        )}

        {/* Sonuç Alanı */}
        {result && (
          <div className="mt-8 pt-8 border-t border-slate-100">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 mb-6">
              <div>
                <span className="text-xs font-semibold text-slate-400 uppercase tracking-wider">
                  Son Kontrol Edilen URL
                </span>
                <div className="flex items-center gap-2 mt-1">
                  <h3 className="text-lg font-bold text-slate-900 break-all">{result.finalUrl || result.url}</h3>
                  {result.isAccessible && (
                    <a
                      href={result.finalUrl || result.url}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="text-slate-400 hover:text-blue-600 transition"
                      title="Yeni sekmede aç"
                    >
                      <ExternalLink className="w-4 h-4" />
                    </a>
                  )}
                </div>
              </div>

              {/* Durum Rozeti */}
              <div className="flex items-center gap-2">
                {(() => {
                  const badge = getStatusBadge(result.status);
                  return (
                    <span
                      className={`inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full text-xs font-semibold border ${badge.bg}`}
                    >
                      <span className={`w-2 h-2 rounded-full ${badge.dot}`}></span>
                      {badge.label}
                    </span>
                  );
                })()}

                <span className="text-[11px] px-2.5 py-1 rounded-full bg-slate-100 text-slate-600 font-medium">
                  ID: {result.savedId ? result.savedId.substring(0, 8) : "kaydedildi"}
                </span>
              </div>
            </div>

            {/* İstatistik Kartları Grid */}
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
              {/* HTTP Kodu */}
              <div className="p-4 rounded-xl bg-slate-50 border border-slate-200">
                <div className="flex items-center gap-2 text-slate-500 text-xs font-medium">
                  <Server className="w-4 h-4 text-slate-400" />
                  HTTP Durumu
                </div>
                <div className="mt-2 text-2xl font-extrabold text-slate-900">
                  {result.statusCode ? (
                    <span
                      className={
                        result.statusCode >= 200 && result.statusCode < 300
                          ? "text-emerald-600"
                          : result.statusCode >= 400 && result.statusCode < 500
                          ? "text-amber-600"
                          : "text-rose-600"
                      }
                    >
                      {result.statusCode}
                    </span>
                  ) : (
                    <span className="text-slate-400">—</span>
                  )}
                </div>
                <div className="text-[11px] text-slate-500 mt-0.5 truncate">
                  {result.statusText || (result.statusCode ? "HTTP Response" : "Yanıt yok")}
                </div>
              </div>

              {/* Yanıt Süresi */}
              <div className="p-4 rounded-xl bg-slate-50 border border-slate-200">
                <div className="flex items-center gap-2 text-slate-500 text-xs font-medium">
                  <Clock className="w-4 h-4 text-slate-400" />
                  Yanıt Süresi
                </div>
                <div className="mt-2 text-2xl font-extrabold text-slate-900">
                  {result.responseTimeMs !== null ? (
                    <>
                      {result.responseTimeMs}
                      <span className="text-xs font-medium text-slate-500 ml-1">ms</span>
                    </>
                  ) : (
                    <span className="text-slate-400">—</span>
                  )}
                </div>
                <div className="text-[11px] mt-0.5">
                  {result.responseTimeMs !== null ? (
                    <span className={getSpeedRating(result.responseTimeMs)?.color + " font-medium"}>
                      {getSpeedRating(result.responseTimeMs)?.text}
                    </span>
                  ) : (
                    <span className="text-slate-400">Ölçülemedi</span>
                  )}
                </div>
              </div>

              {/* Çözülen IP */}
              <div className="p-4 rounded-xl bg-slate-50 border border-slate-200">
                <div className="flex items-center gap-2 text-slate-500 text-xs font-medium">
                  <Globe className="w-4 h-4 text-slate-400" />
                  Sunucu IP
                </div>
                <div className="mt-2 text-sm font-bold text-slate-800 font-mono truncate" title={result.resolvedIp || ""}>
                  {result.resolvedIp || "—"}
                </div>
                <div className="text-[11px] text-slate-500 mt-1">
                  {result.resolvedIp ? "DNS Çözümlendi" : "Bilinmiyor"}
                </div>
              </div>

              {/* Yönlendirmeler */}
              <div className="p-4 rounded-xl bg-slate-50 border border-slate-200">
                <div className="flex items-center gap-2 text-slate-500 text-xs font-medium">
                  <RefreshCw className="w-4 h-4 text-slate-400" />
                  Yönlendirme
                </div>
                <div className="mt-2 text-2xl font-extrabold text-slate-900">
                  {result.redirectCount}
                  <span className="text-xs font-medium text-slate-500 ml-1">adet</span>
                </div>
                <div className="text-[11px] text-slate-500 mt-0.5">
                  {result.redirectCount > 0 ? "Güvenle takip edildi" : "Doğrudan erişim"}
                </div>
              </div>
            </div>

            {/* Açıklama Kutusu */}
            <div className="mt-4 p-4 rounded-xl bg-slate-50 border border-slate-200 text-xs sm:text-sm text-slate-700 flex items-start gap-3">
              <div className="p-1 rounded-md bg-white border border-slate-200 shadow-2xs shrink-0 mt-0.5">
                {result.isAccessible ? (
                  <CheckCircle2 className="w-4 h-4 text-emerald-600" />
                ) : (
                  <XCircle className="w-4 h-4 text-rose-600" />
                )}
              </div>
              <div className="flex-1">
                <span className="font-semibold text-slate-900">Durum Değerlendirmesi: </span>
                <span>{result.message}</span>
                {result.error && (
                  <div className="mt-1 font-mono text-[11px] text-rose-600 bg-rose-50 px-2 py-1 rounded inline-block">
                    Hata Kodu: {result.error}
                  </div>
                )}
              </div>
            </div>
          </div>
        )}
      </div>

      {/* Kontrol Geçmişi & Uptime İstatistikleri */}
      <div className="bg-white rounded-2xl border border-slate-200 shadow-sm p-6 sm:p-8">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 mb-6">
          <div>
            <h3 className="text-lg font-bold text-slate-900 flex items-center gap-2">
              <BarChart3 className="w-5 h-5 text-blue-600" />
              Kontrol Geçmişi ve Uptime İstatistikleri
            </h3>
            <p className="text-xs text-slate-500 mt-0.5">
              Veritabanında saklanan kayıtlar ve hesaplanan sağlık metrikleri.
            </p>
          </div>

          <div className="flex items-center gap-2">
            <button
              onClick={() => exportSiteLogsToCsv("hizli_test", history)}
              disabled={history.length === 0}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-white hover:bg-slate-50 border border-slate-200 text-slate-700 text-xs font-semibold transition shadow-2xs disabled:opacity-50"
              title="Test Geçmişini CSV İndir"
            >
              <Download className="w-3.5 h-3.5 text-slate-500" />
              CSV İndir
            </button>

            <button
              onClick={fetchHistory}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-slate-100 hover:bg-slate-200 text-slate-700 text-xs font-semibold transition"
            >
              <RefreshCw className={`w-3.5 h-3.5 ${historyLoading ? "animate-spin" : ""}`} />
              Yenile
            </button>
          </div>
        </div>

        {/* Üst Metrik Özetleri */}
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 mb-6">
          <div className="p-4 rounded-xl bg-blue-50/60 border border-blue-100">
            <span className="text-xs text-blue-700 font-medium">Hesaplanan Uptime Oranı</span>
            <div className="text-2xl font-black text-blue-900 mt-1">
              %{uptimeRatio}
            </div>
            <span className="text-[11px] text-blue-600/80">
              {successfulChecks} başarılı / {totalChecks} toplam kontrol
            </span>
          </div>

          <div className="p-4 rounded-xl bg-emerald-50/60 border border-emerald-100">
            <span className="text-xs text-emerald-700 font-medium">Ortalama Yanıt Süresi</span>
            <div className="text-2xl font-black text-emerald-900 mt-1">
              {avgResponseTime} <span className="text-xs font-medium">ms</span>
            </div>
            <span className="text-[11px] text-emerald-600/80">
              Başarılı yanıt veren kontroller ortalaması
            </span>
          </div>

          <div className="p-4 rounded-xl bg-slate-50 border border-slate-200">
            <span className="text-xs text-slate-600 font-medium">Veri Saklama Durumu</span>
            <div className="text-lg font-bold text-slate-900 mt-1.5 flex items-center gap-1.5">
              <Database className="w-4 h-4 text-blue-600" />
              Aktif & Kalıcı
            </div>
            <span className="text-[11px] text-slate-500">
              En son 50 kontrol logu saklanır
            </span>
          </div>
        </div>

        {/* Tablo */}
        {history.length > 0 ? (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs sm:text-sm">
              <thead className="bg-slate-50 text-slate-500 font-medium border-b border-slate-200">
                <tr>
                  <th className="py-2.5 px-3">Saat / Tarih</th>
                  <th className="py-2.5 px-3">Web Sitesi</th>
                  <th className="py-2.5 px-3">HTTP Kodu</th>
                  <th className="py-2.5 px-3">Yanıt Süresi</th>
                  <th className="py-2.5 px-3">Durum</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {history.map((item) => (
                  <tr key={item.id} className="hover:bg-slate-50/80 transition">
                    <td className="py-2.5 px-3 font-mono text-slate-500 text-xs">
                      {item.createdAt ? formatDateTime(item.createdAt) : "—"}
                    </td>
                    <td className="py-2.5 px-3 font-medium text-slate-900 max-w-[200px] truncate" title={item.url}>
                      {item.url}
                    </td>
                    <td className="py-2.5 px-3 font-mono">
                      {item.statusCode ? (
                        <span
                          className={`font-semibold ${
                            item.statusCode >= 200 && item.statusCode < 300
                              ? "text-emerald-600"
                              : item.statusCode >= 400 && item.statusCode < 500
                              ? "text-amber-600"
                              : "text-rose-600"
                          }`}
                        >
                          {item.statusCode}
                        </span>
                      ) : (
                        <span className="text-slate-400">—</span>
                      )}
                    </td>
                    <td className="py-2.5 px-3 font-mono text-slate-700">
                      {item.responseTimeMs !== null ? `${item.responseTimeMs} ms` : "—"}
                    </td>
                    <td className="py-2.5 px-3">
                      {(() => {
                        const badge = getStatusBadge(item.status);
                        return (
                          <span
                            className={`inline-flex items-center gap-1.5 px-2 py-0.5 rounded-full text-[11px] font-semibold border ${badge.bg}`}
                          >
                            <span className={`w-1.5 h-1.5 rounded-full ${badge.dot}`}></span>
                            {badge.label}
                          </span>
                        );
                      })()}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        ) : (
          <div className="py-8 text-center text-slate-400 text-xs">
            Henüz kaydedilmiş kontrol geçmişi bulunmuyor. Yukarıdan bir web sitesi kontrol edin!
          </div>
        )}
      </div>
    </div>
  );
}

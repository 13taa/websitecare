"use client";

import { useState, useEffect, useRef } from "react";
import {
  Globe,
  Plus,
  RefreshCw,
  CheckCircle2,
  AlertTriangle,
  XCircle,
  Clock,
  ExternalLink,
  Trash2,
  Activity,
  Server,
  Zap,
  Pencil,
  BarChart3,
  Download,
  Radio,
} from "lucide-react";
import AddWebsiteModal from "./AddWebsiteModal";
import EditWebsiteModal from "./EditWebsiteModal";
import WebsiteDetailModal from "./WebsiteDetailModal";
import { formatDateTime } from "@/lib/format";
import { exportWebsitesToCsv } from "@/lib/export";

export default function Dashboard() {
  const [websites, setWebsites] = useState([]);
  const [stats, setStats] = useState({
    total: 0,
    up: 0,
    warning: 0,
    down: 0,
    avgResponseTime: 0,
  });
  const [loading, setLoading] = useState(true);
  const [checkingAll, setCheckingAll] = useState(false);
  const [isAddModalOpen, setIsAddModalOpen] = useState(false);
  const [editingWebsite, setEditingWebsite] = useState(null);
  const [selectedWebsite, setSelectedWebsite] = useState(null);
  const [checkingSiteId, setCheckingSiteId] = useState(null);
  const [actionMessage, setActionMessage] = useState(null);

  // Canlı Takip / Otomatik İzleme Durumları
  const [autoRefreshInterval, setAutoRefreshInterval] = useState(0); // 0 (Kapalı), 30, 60, 300
  const [countdown, setCountdown] = useState(0);

  const checkingAllRef = useRef(checkingAll);
  checkingAllRef.current = checkingAll;
  const handleCheckAllRef = useRef(null);

  // Siteleri ve istatistikleri getir
  const fetchWebsites = async () => {
    try {
      setLoading(true);
      const res = await fetch("/api/websites");
      const json = await res.json();
      if (json.success && json.data) {
        setWebsites(json.data.websites || []);
        setStats(json.data.stats || {});
      }
    } catch (err) {
      console.warn("Siteler yüklenirken hata:", err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchWebsites();
  }, []);

  // Tekil site kontrolü
  const handleCheckSingle = async (site) => {
    setCheckingSiteId(site.id);
    try {
      const res = await fetch("/api/check", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ url: site.url, websiteId: site.id }),
      });
      const json = await res.json();
      if (json.success) {
        setActionMessage(`"${site.name}" kontrol edildi: ${json.data.statusCode || "Yanıt yok"}`);
        setTimeout(() => setActionMessage(null), 4000);
        await fetchWebsites();
      }
    } catch (err) {
      console.error(err);
    } finally {
      setCheckingSiteId(null);
    }
  };

  // Tüm siteleri toplu kontrol et
  const handleCheckAll = async () => {
    setCheckingAll(true);
    try {
      const res = await fetch("/api/check-all", { method: "POST" });
      const json = await res.json();
      if (json.success) {
        setActionMessage(json.message || "Tüm siteler kontrol edildi.");
        setTimeout(() => setActionMessage(null), 4000);
        await fetchWebsites();
      }
    } catch (err) {
      console.error(err);
    } finally {
      setCheckingAll(false);
    }
  };

  handleCheckAllRef.current = handleCheckAll;

  // Canlı Otomatik Takip Zamanlayıcısı
  useEffect(() => {
    if (autoRefreshInterval <= 0) {
      setCountdown(0);
      return;
    }

    setCountdown(autoRefreshInterval);

    const timer = setInterval(() => {
      setCountdown((prev) => {
        if (prev <= 1) {
          if (!checkingAllRef.current && handleCheckAllRef.current) {
            handleCheckAllRef.current();
          }
          return autoRefreshInterval;
        }
        return prev - 1;
      });
    }, 1000);

    return () => clearInterval(timer);
  }, [autoRefreshInterval]);

  // Site sil
  const handleDelete = async (id, name) => {
    if (!window.confirm(`"${name}" sitesini takipten çıkarmak istediğinize emin misiniz?`)) {
      return;
    }

    try {
      const res = await fetch(`/api/websites?id=${id}`, { method: "DELETE" });
      const json = await res.json();
      if (json.success) {
        setActionMessage(`"${name}" başarıyla silindi.`);
        setTimeout(() => setActionMessage(null), 4000);
        await fetchWebsites();
      }
    } catch (err) {
      console.error(err);
    }
  };

  const getStatusBadge = (status) => {
    switch (status) {
      case "UP":
        return {
          bg: "bg-emerald-50 text-emerald-700 border-emerald-200",
          dot: "bg-emerald-500",
          icon: <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600" />,
          label: "Çalışıyor",
        };
      case "WARNING":
        return {
          bg: "bg-amber-50 text-amber-700 border-amber-200",
          dot: "bg-amber-500",
          icon: <AlertTriangle className="w-3.5 h-3.5 text-amber-600" />,
          label: "Uyarı",
        };
      case "DOWN":
      case "ERROR":
      case "BLOCKED":
        return {
          bg: "bg-rose-50 text-rose-700 border-rose-200",
          dot: "bg-rose-500",
          icon: <XCircle className="w-3.5 h-3.5 text-rose-600" />,
          label: "Erişilemiyor",
        };
      case "PENDING":
      default:
        return {
          bg: "bg-slate-100 text-slate-600 border-slate-200",
          dot: "bg-slate-400",
          icon: <Clock className="w-3.5 h-3.5 text-slate-500" />,
          label: "Kontrol Bekliyor",
        };
    }
  };

  return (
    <div className="space-y-8 max-w-6xl mx-auto w-full">
      {/* Bildirim / Toast */}
      {actionMessage && (
        <div className="p-3 px-4 rounded-xl bg-blue-50 border border-blue-200 text-blue-800 text-xs font-semibold flex items-center justify-between animate-in fade-in duration-200">
          <span>{actionMessage}</span>
          <button onClick={() => setActionMessage(null)} className="text-blue-500 hover:text-blue-700">✕</button>
        </div>
      )}

      {/* Dashboard İstatistik Özet Kartları (4 Grid) */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        {/* Toplam Siteler */}
        <div className="bg-white p-5 rounded-2xl border border-slate-200 shadow-2xs">
          <div className="flex items-center justify-between text-slate-500 text-xs font-semibold">
            <span>Toplam Web Sitesi</span>
            <Globe className="w-4 h-4 text-blue-600" />
          </div>
          <div className="text-3xl font-extrabold text-slate-900 mt-2">
            {stats.total || 0}
          </div>
          <span className="text-[11px] text-slate-400 mt-1 block">Aktif izlenen alan adları</span>
        </div>

        {/* Çalışan Siteler */}
        <div className="bg-white p-5 rounded-2xl border border-slate-200 shadow-2xs">
          <div className="flex items-center justify-between text-slate-500 text-xs font-semibold">
            <span>Çalışan Siteler</span>
            <CheckCircle2 className="w-4 h-4 text-emerald-600" />
          </div>
          <div className="text-3xl font-extrabold text-emerald-600 mt-2">
            {stats.up || 0}
          </div>
          <span className="text-[11px] text-emerald-700/80 mt-1 block">HTTP 200 - Sağlıklı</span>
        </div>

        {/* Sorunlu / Erişilemeyen Siteler */}
        <div className="bg-white p-5 rounded-2xl border border-slate-200 shadow-2xs">
          <div className="flex items-center justify-between text-slate-500 text-xs font-semibold">
            <span>Uyarı / Erişilemeyen</span>
            <AlertTriangle className="w-4 h-4 text-amber-600" />
          </div>
          <div className="text-3xl font-extrabold text-amber-600 mt-2">
            {(stats.down || 0) + (stats.warning || 0)}
          </div>
          <span className="text-[11px] text-amber-700/80 mt-1 block">Müdahale gereken siteler</span>
        </div>

        {/* Ortalama Yanıt Süresi */}
        <div className="bg-white p-5 rounded-2xl border border-slate-200 shadow-2xs">
          <div className="flex items-center justify-between text-slate-500 text-xs font-semibold">
            <span>Ortalama Yanıt</span>
            <Clock className="w-4 h-4 text-purple-600" />
          </div>
          <div className="text-3xl font-extrabold text-slate-900 mt-2">
            {stats.avgResponseTime || 0}
            <span className="text-xs font-normal text-slate-400 ml-1">ms</span>
          </div>
          <span className="text-[11px] text-slate-400 mt-1 block">Tüm sitelerin ortalaması</span>
        </div>
      </div>

      {/* Ana Yönetim Kartı & Tablo */}
      <div className="bg-white rounded-2xl border border-slate-200 shadow-sm overflow-hidden">
        {/* Başlık ve Eylemler Barı */}
        <div className="p-6 border-b border-slate-200 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div>
            <h2 className="text-lg font-bold text-slate-900 tracking-tight flex items-center gap-2">
              <Server className="w-5 h-5 text-blue-600" />
              Yönetilen Web Siteleri
            </h2>
            <p className="text-xs text-slate-500 mt-0.5">
              Listenizdeki tüm sitelerin son durumlarını izleyin ve dilediğiniz zaman anlık kontrol başlatın.
            </p>
          </div>

          <div className="flex items-center gap-2.5 flex-wrap">
            {/* Canlı Takip / Auto-Refresh Seçici */}
            <div className="flex items-center gap-1.5 px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs">
              <span className="flex items-center gap-1.5 font-semibold text-slate-700">
                {autoRefreshInterval > 0 ? (
                  <span className="relative flex h-2 w-2">
                    <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-emerald-400 opacity-75"></span>
                    <span className="relative inline-flex rounded-full h-2 w-2 bg-emerald-500"></span>
                  </span>
                ) : (
                  <Radio className="w-3.5 h-3.5 text-slate-400" />
                )}
                <span className="hidden sm:inline">Canlı Takip:</span>
              </span>
              <select
                value={autoRefreshInterval}
                onChange={(e) => setAutoRefreshInterval(Number(e.target.value))}
                className="bg-transparent text-slate-800 font-semibold focus:outline-none cursor-pointer"
                title="Otomatik Yenileme Periyodu"
              >
                <option value={0}>Kapalı</option>
                <option value={30}>30 sn</option>
                <option value={60}>1 dk</option>
                <option value={300}>5 dk</option>
              </select>
              {autoRefreshInterval > 0 && (
                <span className="font-mono text-[10px] font-bold text-emerald-700 bg-emerald-100/70 px-1.5 py-0.5 rounded border border-emerald-300/60 ml-0.5">
                  {countdown}s
                </span>
              )}
            </div>

            <button
              onClick={() => exportWebsitesToCsv(websites)}
              disabled={websites.length === 0}
              className="inline-flex items-center gap-2 px-3.5 py-2.5 bg-white hover:bg-slate-50 active:bg-slate-100 text-slate-700 font-semibold rounded-xl text-xs border border-slate-200 transition shadow-2xs disabled:opacity-50"
              title="Tüm Sitelerin Durum Raporunu CSV Olarak İndir"
            >
              <Download className="w-3.5 h-3.5 text-slate-500" />
              <span>Rapor İndir (CSV)</span>
            </button>

            <button
              onClick={handleCheckAll}
              disabled={checkingAll || websites.length === 0}
              className="inline-flex items-center gap-2 px-4 py-2.5 bg-slate-100 hover:bg-slate-200 active:bg-slate-300 text-slate-700 font-semibold rounded-xl text-xs transition disabled:opacity-50"
            >
              <RefreshCw className={`w-3.5 h-3.5 ${checkingAll ? "animate-spin" : ""}`} />
              {checkingAll ? "Tümü Kontrol Ediliyor..." : "Tümünü Kontrol Et"}
            </button>

            <button
              onClick={() => setIsAddModalOpen(true)}
              className="inline-flex items-center gap-2 px-4 py-2.5 bg-blue-600 hover:bg-blue-700 active:bg-blue-800 text-white font-semibold rounded-xl text-xs transition shadow-sm shadow-blue-600/20"
            >
              <Plus className="w-4 h-4" />
              Yeni Site Ekle
            </button>
          </div>
        </div>

        {/* Canlı Takip Geri Sayım İlerleme Çubuğu */}
        {autoRefreshInterval > 0 && (
          <div className="w-full bg-slate-100 h-1 overflow-hidden">
            <div
              className="bg-emerald-500 h-full transition-all duration-1000 ease-linear"
              style={{
                width: `${Math.min(100, Math.max(0, ((autoRefreshInterval - countdown) / autoRefreshInterval) * 100))}%`,
              }}
            ></div>
          </div>
        )}

        {/* Web Siteleri Tablosu */}
        {loading ? (
          <div className="p-12 text-center text-slate-400 text-xs flex items-center justify-center gap-2">
            <RefreshCw className="w-4 h-4 animate-spin text-blue-600" />
            Siteler yükleniyor...
          </div>
        ) : websites.length > 0 ? (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs sm:text-sm">
              <thead className="bg-slate-50/80 text-slate-500 font-semibold border-b border-slate-200 text-xs uppercase tracking-wider">
                <tr>
                  <th className="py-3 px-5">Web Sitesi</th>
                  <th className="py-3 px-4">Durum</th>
                  <th className="py-3 px-4">HTTP Kodu</th>
                  <th className="py-3 px-4">Yanıt Süresi</th>
                  <th className="py-3 px-4">Son Kontrol</th>
                  <th className="py-3 px-5 text-right">Eylemler</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {websites.map((site) => {
                  const badge = getStatusBadge(site.status);
                  const isThisChecking = checkingSiteId === site.id;

                  return (
                    <tr key={site.id} className="hover:bg-slate-50/70 transition">
                      {/* Web Sitesi Adı ve URL */}
                      <td className="py-3.5 px-5">
                        <button
                          onClick={() => setSelectedWebsite(site)}
                          className="font-bold text-slate-900 hover:text-blue-600 transition text-left cursor-pointer flex items-center gap-1.5 group"
                          title="Detay ve İstatistikleri Görüntüle"
                        >
                          <span>{site.name}</span>
                          <BarChart3 className="w-3.5 h-3.5 opacity-0 group-hover:opacity-100 text-blue-500 transition" />
                        </button>
                        <div className="flex items-center gap-1.5 mt-0.5">
                          <a
                            href={site.url}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="text-xs text-slate-500 hover:text-blue-600 transition flex items-center gap-1 truncate max-w-[220px]"
                          >
                            {site.url}
                            <ExternalLink className="w-3 h-3 shrink-0" />
                          </a>
                        </div>
                      </td>

                      {/* Durum Rozeti */}
                      <td className="py-3.5 px-4 whitespace-nowrap">
                        <span
                          className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-semibold border ${badge.bg}`}
                        >
                          <span className={`w-1.5 h-1.5 rounded-full ${badge.dot}`}></span>
                          {badge.label}
                        </span>
                      </td>

                      {/* HTTP Kodu */}
                      <td className="py-3.5 px-4 font-mono whitespace-nowrap">
                        {site.statusCode ? (
                          <span
                            className={`font-semibold ${
                              site.statusCode >= 200 && site.statusCode < 300
                                ? "text-emerald-600"
                                : site.statusCode >= 400 && site.statusCode < 500
                                ? "text-amber-600"
                                : "text-rose-600"
                            }`}
                          >
                            {site.statusCode}
                          </span>
                        ) : (
                          <span className="text-slate-400">—</span>
                        )}
                      </td>

                      {/* Yanıt Süresi */}
                      <td className="py-3.5 px-4 font-mono whitespace-nowrap">
                        {site.responseTimeMs !== null && site.responseTimeMs !== undefined ? (
                          <span className="text-slate-800 font-medium">{site.responseTimeMs} ms</span>
                        ) : (
                          <span className="text-slate-400">—</span>
                        )}
                      </td>

                      {/* Son Kontrol Tarihi */}
                      <td className="py-3.5 px-4 text-slate-500 text-xs whitespace-nowrap">
                        {site.lastCheckedAt ? (
                          <span>
                            {formatDateTime(site.lastCheckedAt)}
                          </span>
                        ) : (
                          <span className="text-slate-400">Henüz yapılmadı</span>
                        )}
                      </td>

                      {/* Eylemler */}
                      <td className="py-3.5 px-5 text-right whitespace-nowrap">
                        <div className="flex items-center justify-end gap-2">
                          <button
                            onClick={() => setSelectedWebsite(site)}
                            className="p-1.5 rounded-lg text-slate-400 hover:text-blue-600 hover:bg-blue-50 transition"
                            title="Detay & Geçmiş İstatistikleri"
                          >
                            <BarChart3 className="w-4 h-4" />
                          </button>

                          <button
                            onClick={() => handleCheckSingle(site)}
                            disabled={isThisChecking}
                            className="p-1.5 rounded-lg text-slate-500 hover:text-blue-600 hover:bg-blue-50 transition"
                            title="Şimdi Kontrol Et"
                          >
                            <Zap className={`w-4 h-4 ${isThisChecking ? "animate-spin text-blue-600" : ""}`} />
                          </button>

                          <button
                            onClick={() => setEditingWebsite(site)}
                            className="p-1.5 rounded-lg text-slate-400 hover:text-amber-600 hover:bg-amber-50 transition"
                            title="Siteyi Düzenle"
                          >
                            <Pencil className="w-4 h-4" />
                          </button>

                          <button
                            onClick={() => handleDelete(site.id, site.name)}
                            className="p-1.5 rounded-lg text-slate-400 hover:text-rose-600 hover:bg-rose-50 transition"
                            title="Siteyi Sil"
                          >
                            <Trash2 className="w-4 h-4" />
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        ) : (
          <div className="py-16 text-center text-slate-400 text-xs space-y-3">
            <Globe className="w-10 h-10 text-slate-300 mx-auto" />
            <p className="text-sm font-semibold text-slate-700">Henüz web sitesi eklenmemiş.</p>
            <p className="text-slate-500">Yukarıdaki "Yeni Site Ekle" butonuna basarak ilk sitenizi ekleyin.</p>
          </div>
        )}
      </div>

      {/* Yeni Site Ekleme Modalı */}
      <AddWebsiteModal
        isOpen={isAddModalOpen}
        onClose={() => setIsAddModalOpen(false)}
        onWebsiteAdded={() => fetchWebsites()}
      />

      {/* Site Düzenleme Modalı */}
      <EditWebsiteModal
        isOpen={Boolean(editingWebsite)}
        website={editingWebsite}
        onClose={() => setEditingWebsite(null)}
        onWebsiteUpdated={(updated) => {
          setActionMessage(`"${updated.name}" başarıyla güncellendi.`);
          setTimeout(() => setActionMessage(null), 4000);
          fetchWebsites();
        }}
      />

      {/* Site Detay ve İstatistik Modalı */}
      <WebsiteDetailModal
        isOpen={Boolean(selectedWebsite)}
        website={selectedWebsite}
        onClose={() => setSelectedWebsite(null)}
        onWebsiteChecked={async (checkData) => {
          await fetchWebsites();
          setSelectedWebsite((prev) =>
            prev
              ? {
                  ...prev,
                  status: checkData.status,
                  statusCode: checkData.statusCode,
                  responseTimeMs: checkData.responseTimeMs,
                  lastCheckedAt: checkData.timestamp,
                  isAccessible: checkData.isAccessible,
                }
              : null
          );
        }}
      />
    </div>
  );
}

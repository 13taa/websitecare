"use client";

import { useState } from "react";
import { Activity, LayoutDashboard, TerminalSquare, ShieldCheck, Zap, Globe } from "lucide-react";
import Dashboard from "@/components/Dashboard";
import UptimeChecker from "@/components/UptimeChecker";

export default function HomePage() {
  const [activeTab, setActiveTab] = useState("dashboard"); // "dashboard" veya "tester"

  return (
    <div className="min-h-screen flex flex-col justify-between bg-slate-50">
      {/* Üst Navigasyon Menüsü */}
      <header className="border-b border-slate-200 bg-white/95 backdrop-blur sticky top-0 z-40">
        <div className="max-w-6xl mx-auto px-4 h-16 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="w-9 h-9 rounded-xl bg-blue-600 flex items-center justify-center text-white font-bold shadow-sm shadow-blue-500/25">
              <Activity className="w-5 h-5" />
            </div>
            <span className="font-bold text-xl tracking-tight text-slate-900">
              Website<span className="text-blue-600">Care</span>
            </span>
            <span className="hidden sm:inline-block text-[11px] font-semibold uppercase tracking-wider px-2 py-0.5 rounded bg-blue-50 text-blue-700 border border-blue-200">
              Micro-SaaS MVP
            </span>
          </div>

          {/* Sekme Değiştirici */}
          <div className="flex items-center bg-slate-100 p-1 rounded-xl border border-slate-200">
            <button
              onClick={() => setActiveTab("dashboard")}
              className={`flex items-center gap-2 px-3.5 py-1.5 rounded-lg text-xs font-semibold transition ${
                activeTab === "dashboard"
                  ? "bg-white text-blue-600 shadow-xs"
                  : "text-slate-600 hover:text-slate-900"
              }`}
            >
              <LayoutDashboard className="w-3.5 h-3.5" />
              SaaS Paneli
            </button>
            <button
              onClick={() => setActiveTab("tester")}
              className={`flex items-center gap-2 px-3.5 py-1.5 rounded-lg text-xs font-semibold transition ${
                activeTab === "tester"
                  ? "bg-white text-blue-600 shadow-xs"
                  : "text-slate-600 hover:text-slate-900"
              }`}
            >
              <TerminalSquare className="w-3.5 h-3.5" />
              Hızlı URL Testi
            </button>
          </div>
        </div>
      </header>

      {/* Ana İçerik */}
      <main className="flex-1 max-w-6xl mx-auto px-4 py-8 w-full space-y-8">
        {activeTab === "dashboard" ? (
          <div>
            <div className="mb-6">
              <h1 className="text-2xl font-extrabold text-slate-900 tracking-tight">
                Web Siteleri Yönetim Paneli
              </h1>
              <p className="text-xs sm:text-sm text-slate-500 mt-1">
                Yönettiğiniz web sitelerinin erişilebilirlik ve teknik sağlık durumunu tek bir ekrandan takip edin.
              </p>
            </div>
            <Dashboard />
          </div>
        ) : (
          <div>
            <div className="mb-6 text-center max-w-2xl mx-auto">
              <h1 className="text-2xl font-extrabold text-slate-900 tracking-tight">
                Anlık Uptime ve Güvenlik Test Laboratuvarı
              </h1>
              <p className="text-xs sm:text-sm text-slate-500 mt-1">
                Herhangi bir URL girerek doğrudan sunucu tarafı HTTP durumu, SSRF koruması ve yanıt süresi ölçümünü deneyin.
              </p>
            </div>
            <UptimeChecker />
          </div>
        )}
      </main>

      {/* Alt Bilgi (Footer) */}
      <footer className="border-t border-slate-200 bg-white py-6 text-center text-xs text-slate-500">
        WebsiteCare Micro-SaaS MVP &copy; {new Date().getFullYear()} — Tüm hakları saklıdır.
      </footer>
    </div>
  );
}

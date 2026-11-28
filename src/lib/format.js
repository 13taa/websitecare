/**
 * Tarih ve saat bilgisini gün adı (Pazartesi vb.) olmadan biçimlendirir.
 * Örnek çıktı: "22.11.2026 16:33"
 * 
 * @param {string | number | Date} dateInput
 * @param {boolean} [includeSeconds=false]
 * @returns {string}
 */
export function formatDateTime(dateInput, includeSeconds = false) {
  if (!dateInput) return "—";
  const d = new Date(dateInput);
  if (isNaN(d.getTime())) return "—";

  const day = String(d.getDate()).padStart(2, "0");
  const month = String(d.getMonth() + 1).padStart(2, "0");
  const year = d.getFullYear();
  const hours = String(d.getHours()).padStart(2, "0");
  const minutes = String(d.getMinutes()).padStart(2, "0");

  if (includeSeconds) {
    const seconds = String(d.getSeconds()).padStart(2, "0");
    return `${day}.${month}.${year} ${hours}:${minutes}:${seconds}`;
  }

  return `${day}.${month}.${year} ${hours}:${minutes}`;
}

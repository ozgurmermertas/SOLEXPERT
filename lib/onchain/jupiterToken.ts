// Jupiter Tokens API v2: token Jupiter'in doğrulanmış (verified) listesinde mi?
// Uç nokta (2026-11 doğrulandı): GET https://lite-api.jup.ag/tokens/v2/search?query=<mint>
// → [{ id, symbol, isVerified, tags: ["verified", ...], ... }]. Anahtar gerekmez.
// Not: "verified" bir dolandırıcılık garantisi değildir (ör. CWU da listede). Sadece köklü sayılmayı
// etkiler: eksik veri kuralı ve metadata puanı gevşer; tehlikeli bulgular ve skor tabanları aynen kalır.
import { fetchJson } from "../http";

interface JupToken {
  id: string;
  isVerified?: boolean;
  tags?: string[];
}

// Doğrulama durumu nadiren değişir: 6 saat tutulur, servis aksarsa son iyi değer kullanılır.
const TTL_MS = 6 * 60 * 60_000;
const cache = new Map<string, { at: number; value: boolean }>();

export async function getJupiterVerified(address: string): Promise<boolean> {
  const hit = cache.get(address);
  if (hit && Date.now() - hit.at < TTL_MS) return hit.value;
  try {
    const list = await fetchJson<JupToken[]>(
      `https://lite-api.jup.ag/tokens/v2/search?query=${address}`, {}, 6_000,
    );
    const t = Array.isArray(list) ? list.find((x) => x.id === address) : undefined;
    const value = !!t && (t.isVerified === true || (t.tags ?? []).includes("verified"));
    cache.set(address, { at: Date.now(), value });
    return value;
  } catch (e) {
    if (hit) return hit.value; // süresi geçmiş olsa da son iyi değer
    throw e;
  }
}

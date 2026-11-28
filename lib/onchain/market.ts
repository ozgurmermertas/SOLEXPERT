// Kontroller: likidite, token yaşı. Ayrıca DexScreener'daki resmi linkler.
// DexScreener API anahtar gerektirmez.
import { fetchJson } from "../http";
import { normalizeUrl } from "./metadata";
import type { MarketFacts } from "../facts";

interface Pair {
  chainId: string;
  dexId: string;
  pairAddress?: string;
  baseToken: { address: string };
  priceUsd?: string;
  liquidity?: { usd?: number };
  pairCreatedAt?: number;
  info?: {
    websites?: { url: string }[];
    socials?: { type: string; url: string }[];
  };
}

// Likidite ve yaş "köklü token" kararı için şart. DexScreener aksarsa bir kez tekrar denenir;
// yine olmazsa token'ın son iyi verisi (en fazla 6 saat önceki) kullanılır.
const LAST_GOOD_TTL_MS = 6 * 60 * 60_000;
const lastGood = new Map<string, { at: number; value: MarketFacts | null }>();

export async function getMarketFacts(address: string): Promise<MarketFacts | null> {
  try {
    let value: MarketFacts | null;
    try {
      value = await fetchMarket(address);
    } catch {
      await new Promise((r) => setTimeout(r, 700));
      value = await fetchMarket(address);
    }
    lastGood.set(address, { at: Date.now(), value });
    for (const [k, v] of lastGood) if (Date.now() - v.at >= LAST_GOOD_TTL_MS) lastGood.delete(k);
    return value;
  } catch (e) {
    const hit = lastGood.get(address);
    if (hit && Date.now() - hit.at < LAST_GOOD_TTL_MS) {
      console.warn("[market] DexScreener başarısız, son iyi veri kullanılıyor:", e instanceof Error ? e.message : e);
      return hit.value;
    }
    throw e;
  }
}

async function fetchMarket(address: string): Promise<MarketFacts | null> {
  const res = await fetchJson<{ pairs: Pair[] | null }>(
    `https://api.dexscreener.com/latest/dex/tokens/${address}`,
  );
  const pairs = (res.pairs ?? []).filter(
    (p) => p.chainId === "solana" && p.baseToken.address === address,
  );
  if (pairs.length === 0) return null; // Hiçbir DEX'te işlem görmüyor.

  const main = [...pairs].sort((a, b) => (b.liquidity?.usd ?? 0) - (a.liquidity?.usd ?? 0))[0];
  const firstCreated = Math.min(...pairs.map((p) => p.pairCreatedAt ?? Infinity));
  const withInfo = pairs.find((p) => p.info) ?? main;
  const social = (type: string) =>
    normalizeUrl(withInfo.info?.socials?.find((s) => s.type === type)?.url);

  return {
    priceUsd: main.priceUsd ? Number(main.priceUsd) : null,
    liquidityUsd: pairs.reduce((s, p) => s + (p.liquidity?.usd ?? 0), 0),
    pairCreatedAt: Number.isFinite(firstCreated) ? new Date(firstCreated).toISOString() : null,
    mainDexId: main.dexId,
    mainPairAddress: main.pairAddress ?? null,
    website: normalizeUrl(withInfo.info?.websites?.[0]?.url),
    twitter: social("twitter"),
    telegram: social("telegram"),
  };
}

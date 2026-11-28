// Kontrol modüllerinin topladığı HAM gerçekler.
// Puanlama bu gerçeklerden lib/scoring/score.ts içinde yapılır.
import type { HolderDistribution, HolderRow, WebsiteNote } from "./types";

export interface Token2022Flags {
  transferFeeBps: number;          // 0 = vergi yok
  permanentDelegate: string | null; // null = yok
  transferHook: string | null;      // null = yok
  nonTransferable: boolean;
  defaultFrozen: boolean;
  // Ayarı ileride değiştirebilecek yetkililer (null = yok / kapatılmış). Her biri "dikkat", 5 puan.
  transferFeeAuthority: string | null;   // transferFeeConfig yetkilisi: vergi %0 olsa bile yükseltebilir
  transferHookAuthority: string | null;  // transferHook yetkilisi: bağlı programı değiştirebilir
  defaultStateAuthority: string | null;  // defaultAccountState'i değiştirebilen (Token-2022'de dondurma yetkilisi)
}

export interface MintFacts {
  isToken2022: boolean;
  mintAuthority: string | null;
  freezeAuthority: string | null;
  supply: bigint;
  decimals: number;
  token2022: Token2022Flags | null; // sadece Token-2022 için
}

export interface MetadataFacts {
  name: string | null;
  symbol: string | null;
  imageUrl: string | null;
  website: string | null;
  twitter: string | null;
  telegram: string | null;
  /** Metadata güncelleme yetkilisi (ad, logo, linkler değiştirilebilir). null = değiştirilemez. undefined = bilinmiyor. */
  updateAuthority?: string | null;
}

export interface HolderFacts {
  top10Pct: number;   // 0–100
  largestPct: number; // en büyük tek hesap
  distribution: HolderDistribution;
  topHolders: HolderRow[]; // ilk 20 hesap tek tek (wallet/pool)
}

export interface CreatorFacts {
  creator: string;
  createdAt: string | null; // ISO
  creatorPct: number;       // 0–100
}

export interface BundleGroup {
  funder: string;    // cüzdanlara ilk SOL'u gönderen hesap
  wallets: string[]; // aynı kaynaktan fonlanan büyük holder cüzdanları (en az 2)
  pct: number;       // bu cüzdanların toplam payı, 0–100
}

export interface BundleFacts {
  walletsChecked: number; // ilk işlemi incelenen cüzdan sayısı
  skipped: number;        // çok aktif (1000+ işlem) veya okunamadığı için atlanan cüzdan
  groups: BundleGroup[];  // en kalabalık / en büyük pay önce
  partial?: boolean;      // süre doldu, sonuç sadece o ana kadar incelenen cüzdanlardan
}

export interface MarketFacts {
  priceUsd: number | null;
  liquidityUsd: number;      // tüm Solana havuzlarının toplamı
  pairCreatedAt: string | null;
  mainDexId: string | null;
  mainPairAddress: string | null; // en derin havuzun adresi (fiyat geçmişi için)
  website: string | null;
  twitter: string | null;
  telegram: string | null;
}

export interface SellFacts {
  routeFound: boolean;
  priceImpactPct: number | null;
}

export interface LpFacts {
  bondingCurve: boolean;     // pump.fun eğrisinde: LP çekilemez
  lockedPct: number | null;  // 0–100, bilinmiyorsa null
}

export interface WebsiteFacts {
  url: string | null;
  templateText: boolean;      // jenerik/şablon metin
  unrealisticPromises: boolean; // "garanti 100x" vb.
  contradictsChain: boolean;  // sitedeki iddia zincirle çelişiyor
  notes: WebsiteNote[];       // kısa gözlemler (TR + EN), "Web sitesinde bulunanlar" paneli
}

/** Her alan null olabilir: o kontrol başarısız olduysa "bilinmiyor" sayılır. */
export interface Facts {
  address: string;
  mint: MintFacts;
  metadata: MetadataFacts | null;
  holders: HolderFacts | null;
  /** Sahip sayısı çok büyük olduğu için en büyük hesaplar alınamadı (holders ve bundle null). */
  holdersTooMany?: boolean;
  creator: CreatorFacts | null;
  bundle: BundleFacts | null;
  market: MarketFacts | null;
  /** Jupiter doğrulanmış listesinde mi? (null = öğrenilemedi) */
  jupVerified: boolean | null;
  sell: SellFacts | null;
  lp: LpFacts | null;
  website: WebsiteFacts | null;
}

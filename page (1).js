import Link from "next/link";

export default function KosullarPage() {
  return (
    <div className="stack">
      <Link href="/" className="muted" style={{ fontWeight: 600 }}>
        ← Foruma dön
      </Link>

      <article className="card stack">
        <h1 style={{ margin: 0, fontSize: 22 }}>
          KVKK Aydınlatma Metni, Kullanım Koşulları ve Çerez Politikası
        </h1>

        <h2 style={{ margin: 0, fontSize: 17 }}>1. Kullanım Koşulları</h2>
        <p style={{ margin: 0, fontSize: 14 }}>
          deneyenesor forumunda paylaşılan konu ve yanıtların hukuki sorumluluğu içeriği giren
          kullanıcıya aittir. Spam, reklam, küfür, hakaret veya yasa dışı içerik paylaşımı
          yasaktır; uygunsuz içerikler moderasyon tarafından gizlenebilir.
        </p>

        <h2 style={{ margin: 0, fontSize: 17 }}>2. KVKK Aydınlatma Metni</h2>
        <p style={{ margin: 0, fontSize: 14 }}>
          6698 sayılı Kişisel Verilerin Korunması Kanunu kapsamında; konu ve yanıt formlarında
          yazdığınız takma ad/isim ve mesaj içerikleri yalnızca forum işlevinin sunulması ve
          moderasyon/güvenlik süreçlerinin yürütülmesi amacıyla işlenir. Şifre veya hassas
          kişisel veri paylaşmamanız önerilir.
        </p>

        <h2 style={{ margin: 0, fontSize: 17 }}>3. Çerez ve Yerel Depolama</h2>
        <p style={{ margin: 0, fontSize: 14 }}>
          Site; spam/bekleme süresi kontrolü ve temel oturum işlevleri için tarayıcı yerel
          depolama ve zorunlu teknik çerezlerden yararlanır.
        </p>
      </article>
    </div>
  );
}

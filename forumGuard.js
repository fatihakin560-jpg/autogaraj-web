const BLOCKED_WORDS = ["bahis", "kumar", "reklam-spam-kelime"];
const COOLDOWN_MS = 15000;

export function checkSpamAndCooldown({ title = "", body = "", honeypot = "" }) {
  if (honeypot && honeypot.trim().length > 0) {
    return { ok: false, silentBot: true };
  }

  const combined = `${title} ${body}`.toLowerCase();

  const linkMatches = combined.match(/https?:\/\/|www\./g) || [];
  if (linkMatches.length > 2) {
    return {
      ok: false,
      error: "Güvenlik nedeniyle tek gönderide en fazla 2 bağlantı paylaşılabilir.",
    };
  }

  const foundBlocked = BLOCKED_WORDS.some((word) => combined.includes(word));
  if (foundBlocked) {
    return {
      ok: false,
      error: "Gönderiniz forum kurallarına aykırı ifadeler içeriyor.",
    };
  }

  if (typeof window !== "undefined") {
    const lastSent = Number(localStorage.getItem("ds_last_post_at") || 0);
    const now = Date.now();
    if (now - lastSent < COOLDOWN_MS) {
      const kalan = Math.ceil((COOLDOWN_MS - (now - lastSent)) / 1000);
      return {
        ok: false,
        error: `Spam koruması: Yeni bir gönderi için ${kalan} saniye bekleyin.`,
      };
    }
  }

  return { ok: true };
}

export function markPostSent() {
  if (typeof window !== "undefined") {
    localStorage.setItem("ds_last_post_at", String(Date.now()));
  }
}

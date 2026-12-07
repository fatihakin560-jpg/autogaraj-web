"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { createClient } from "@supabase/supabase-js";
import { checkSpamAndCooldown, markPostSent } from "../lib/forumGuard";

const supabase =
  process.env.NEXT_PUBLIC_SUPABASE_URL && process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY
    ? createClient(
        process.env.NEXT_PUBLIC_SUPABASE_URL,
        process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY
      )
    : null;

const INITIAL_TOPICS = [
  {
    id: "ilk-konu",
    title: "deneyenesor forumuna hoş geldiniz",
    author: "Moderatör",
    category: "Genel",
    body: "Bu sade alanda sorularını sorabilir, deneyimini paylaşabilir veya başlıklara yanıt verebilirsin.",
    created_at: new Date().toISOString(),
    reported: false,
  },
];

const CATEGORIES = ["Tümü", "Genel", "Soru & Cevap", "Deneyim", "Öneri"];

export default function HomePage() {
  const [topics, setTopics] = useState([]);
  const [statsMap, setStatsMap] = useState({});
  const [loading, setLoading] = useState(true);
  const [selectedCategory, setSelectedCategory] = useState("Tümü");
  const [search, setSearch] = useState("");
  const [showForm, setShowForm] = useState(false);

  const [title, setTitle] = useState("");
  const [author, setAuthor] = useState("");
  const [category, setCategory] = useState("Genel");
  const [body, setBody] = useState("");
  const [websiteHp, setWebsiteHp] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");

  useEffect(() => {
    let active = true;
    async function load() {
      if (!supabase) {
        if (active) {
          setTopics(INITIAL_TOPICS);
          setLoading(false);
        }
        return;
      }

      const { data, error: dbErr } = await supabase
        .from("topics")
        .select("*")
        .eq("is_hidden", false)
        .order("created_at", { ascending: false })
        .limit(40);

      if (!active) return;

      if (dbErr || !data || data.length === 0) {
        setTopics(INITIAL_TOPICS);
      } else {
        setTopics(data);

        const { data: replyRows } = await supabase
          .from("replies")
          .select("topic_id, created_at")
          .eq("is_hidden", false);

        if (active && replyRows) {
          const map = {};
          replyRows.forEach((r) => {
            const prev = map[r.topic_id] || { count: 0, lastAt: null };
            const nextLast =
              !prev.lastAt || new Date(r.created_at) > new Date(prev.lastAt)
                ? r.created_at
                : prev.lastAt;
            map[r.topic_id] = { count: prev.count + 1, lastAt: nextLast };
          });
          setStatsMap(map);
        }
      }
      setLoading(false);
    }
    load();
    return () => {
      active = false;
    };
  }, []);

  async function handleCreate(e) {
    e.preventDefault();
    setError("");
    setNotice("");

    const guard = checkSpamAndCooldown({ title, body, honeypot: websiteHp });
    if (!guard.ok) {
      if (guard.silentBot) {
        setNotice("Gönderiniz alındı.");
      } else {
        setError(guard.error);
      }
      return;
    }

    if (title.trim().length < 4) {
      setError("Başlık en az 4 karakter olmalı.");
      return;
    }
    if (body.trim().length < 8) {
      setError("İçerik en az 8 karakter olmalı.");
      return;
    }

    setSubmitting(true);

    const newTopic = {
      id: `konu-${Date.now()}`,
      title: title.trim(),
      author: author.trim() || "Misafir",
      category,
      body: body.trim(),
      created_at: new Date().toISOString(),
      is_hidden: false,
      reported: false,
    };

    if (supabase) {
      const { data, error: insertErr } = await supabase
        .from("topics")
        .insert({
          title: newTopic.title,
          author: newTopic.author,
          category: newTopic.category,
          body: newTopic.body,
          is_hidden: false,
        })
        .select()
        .single();

      if (insertErr) {
        setError("Konu kaydedilemedi. Bağlantınızı kontrol edip tekrar deneyin.");
        setSubmitting(false);
        return;
      }
      setTopics((prev) => [data, ...prev]);
    } else {
      setTopics((prev) => [newTopic, ...prev]);
    }

    markPostSent();
    setTitle("");
    setBody("");
    setShowForm(false);
    setSubmitting(false);
    setNotice("Yeni konu forumda yayınlandı.");
  }

  async function handleReport(id) {
    setTopics((prev) =>
      prev.map((t) => (t.id === id ? { ...t, reported: true } : t))
    );
    if (supabase && !String(id).startsWith("konu-") && id !== "ilk-konu") {
      await supabase.rpc("report_topic", { target_id: id });
    }
    setNotice("Konu inceleme için bildirildi.");
  }

  const visibleTopics = topics.filter((t) => {
    const matchCat =
      selectedCategory === "Tümü" || t.category === selectedCategory;
    const q = search.trim().toLowerCase();
    const matchSearch =
      !q ||
      t.title.toLowerCase().includes(q) ||
      t.body.toLowerCase().includes(q);
    return matchCat && matchSearch;
  });

  return (
    <div className="stack">
      <div className="card stack">
        <div
          style={{
            display: "flex",
            justifyContent: "space-between",
            alignItems: "center",
            gap: 12,
            flexWrap: "wrap",
          }}
        >
          <div>
            <h1 style={{ margin: 0, fontSize: 22 }}>deneyenesor Forum</h1>
            <p className="muted" style={{ margin: "4px 0 0" }}>
              Sorunu sor, deneyimini paylaş, yanıt al.
            </p>
          </div>
          <button
            type="button"
            className="btn"
            onClick={() => setShowForm((v) => !v)}
          >
            {showForm ? "Kapat" : "+ Yeni Konu Aç"}
          </button>
        </div>

        <div style={{ display: "flex", gap: 10, flexWrap: "wrap" }}>
          <input
            type="search"
            className="input"
            placeholder="Konularda ara..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            style={{ flex: "1 1 220px" }}
          />
          <select
            className="select"
            value={selectedCategory}
            onChange={(e) => setSelectedCategory(e.target.value)}
            style={{ width: "auto", minWidth: 150 }}
          >
            {CATEGORIES.map((c) => (
              <option key={c} value={c}>
                {c}
              </option>
            ))}
          </select>
        </div>
      </div>

      {notice && <div className="ok-box">{notice}</div>}
      {error && <div className="error-box">{error}</div>}

      {showForm && (
        <form className="card stack" onSubmit={handleCreate}>
          <h2 style={{ margin: 0, fontSize: 18 }}>Yeni Konu Başlat</h2>
          <input
            type="text"
            className="input"
            placeholder="Konu başlığı"
            maxLength={140}
            value={title}
            onChange={(e) => setTitle(e.target.value)}
          />
          <div style={{ display: "flex", gap: 10, flexWrap: "wrap" }}>
            <input
              type="text"
              className="input"
              placeholder="Adınız (isteğe bağlı)"
              maxLength={50}
              value={author}
              onChange={(e) => setAuthor(e.target.value)}
              style={{ flex: "1 1 180px" }}
            />
            <select
              className="select"
              value={category}
              onChange={(e) => setCategory(e.target.value)}
              style={{ width: "auto", minWidth: 160 }}
            >
              {CATEGORIES.filter((c) => c !== "Tümü").map((c) => (
                <option key={c} value={c}>
                  {c}
                </option>
              ))}
            </select>
          </div>
          <textarea
            className="textarea"
            placeholder="Ne sormak veya paylaşmak istersin?"
            maxLength={4000}
            value={body}
            onChange={(e) => setBody(e.target.value)}
          />
          <input
            type="text"
            name="website"
            tabIndex={-1}
            autoComplete="off"
            className="hp-field"
            value={websiteHp}
            onChange={(e) => setWebsiteHp(e.target.value)}
          />
          <span className="muted">
            Gönder&apos;e basarak{" "}
            <Link href="/kosullar" style={{ textDecoration: "underline" }}>
              kullanım ve KVKK koşullarını
            </Link>{" "}
            kabul etmiş olursunuz.
          </span>
          <button type="submit" className="btn" disabled={submitting}>
            {submitting ? "Yayınlanıyor..." : "Konuyu Yayınla"}
          </button>
        </form>
      )}

      {loading ? (
        <div className="card" style={{ textAlign: "center" }}>
          <p className="muted" style={{ margin: 0 }}>
            Konular yükleniyor...
          </p>
        </div>
      ) : visibleTopics.length === 0 ? (
        <div className="card" style={{ textAlign: "center" }}>
          <p className="muted" style={{ margin: 0 }}>
            Filtreye uygun konu bulunamadı.
          </p>
        </div>
      ) : (
        visibleTopics.map((topic) => {
          const st = statsMap[topic.id] || { count: 0, lastAt: topic.created_at };
          const activityDate = st.lastAt || topic.created_at;

          return (
            <article key={topic.id} className="card stack">
              <div
                style={{
                  display: "flex",
                  justifyContent: "space-between",
                  alignItems: "center",
                  gap: 8,
                }}
              >
                <span className="pill">{topic.category || "Genel"}</span>
                <button
                  type="button"
                  className="btn btn-outline btn-sm"
                  onClick={() => handleReport(topic.id)}
                >
                  {topic.reported ? "Bildirildi" : "Bildir"}
                </button>
              </div>

              <Link href={`/forum/${topic.id}`} style={{ fontSize: 18, fontWeight: 700 }}>
                {topic.title}
              </Link>

              <p style={{ margin: 0, color: "#33483e", fontSize: 15, whiteSpace: "pre-wrap" }}>
                {topic.body}
              </p>

              <div
                style={{
                  display: "flex",
                  justifyContent: "space-between",
                  alignItems: "center",
                  gap: 8,
                  flexWrap: "wrap",
                }}
              >
                <span className="muted">
                  {topic.author} · {st.count} yanıt · Son hareket:{" "}
                  {new Date(activityDate).toLocaleDateString("tr-TR")}
                </span>
                <Link href={`/forum/${topic.id}`} className="btn btn-outline btn-sm">
                  Konuyu Aç ve Yanıtla →
                </Link>
              </div>
            </article>
          );
        })
      )}
    </div>
  );
}

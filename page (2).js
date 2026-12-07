"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useParams } from "next/navigation";
import { createClient } from "@supabase/supabase-js";
import { checkSpamAndCooldown, markPostSent } from "../../../lib/forumGuard";

const supabase =
  process.env.NEXT_PUBLIC_SUPABASE_URL && process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY
    ? createClient(
        process.env.NEXT_PUBLIC_SUPABASE_URL,
        process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY
      )
    : null;

export default function TopicDetailPage() {
  const params = useParams();
  const id = String(params?.id || "");

  const [topic, setTopic] = useState(null);
  const [replies, setReplies] = useState([]);
  const [loading, setLoading] = useState(true);
  const [notFound, setNotFound] = useState(false);

  const [author, setAuthor] = useState("");
  const [replyText, setReplyText] = useState("");
  const [hp, setHp] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");

  useEffect(() => {
    let active = true;
    async function loadDetail() {
      setLoading(true);
      if (!supabase || !id || id === "ilk-konu" || id.startsWith("konu-")) {
        if (active) {
          setTopic({
            id: id || "ilk-konu",
            title: "deneyenesor forumuna hoş geldiniz",
            author: "Moderatör",
            category: "Genel",
            body: "Bu sade alanda sorularını sorabilir veya yanıt yazabilirsin.",
            created_at: new Date().toISOString(),
            reported: false,
          });
          setReplies([]);
          setLoading(false);
        }
        return;
      }

      const { data: topicData, error: topicErr } = await supabase
        .from("topics")
        .select("*")
        .eq("id", id)
        .eq("is_hidden", false)
        .maybeSingle();

      if (!active) return;

      if (topicErr || !topicData) {
        setNotFound(true);
        setLoading(false);
        return;
      }

      setTopic(topicData);

      const { data: replyData } = await supabase
        .from("replies")
        .select("*")
        .eq("topic_id", topicData.id)
        .eq("is_hidden", false)
        .order("created_at", { ascending: true });

      if (!active) return;
      setReplies(replyData || []);
      setLoading(false);
    }

    loadDetail();
    return () => {
      active = false;
    };
  }, [id]);

  async function handleReply(e) {
    e.preventDefault();
    setError("");
    setNotice("");

    const guard = checkSpamAndCooldown({ body: replyText, honeypot: hp });
    if (!guard.ok) {
      if (guard.silentBot) {
        setNotice("Yanıtınız alındı.");
      } else {
        setError(guard.error);
      }
      return;
    }

    if (replyText.trim().length < 3) {
      setError("Yanıt en az 3 karakter olmalı.");
      return;
    }

    setSubmitting(true);
    const cleanAuthor = author.trim() || "Misafir";
    const cleanBody = replyText.trim();

    if (supabase && topic && topic.id !== "ilk-konu" && !String(topic.id).startsWith("konu-")) {
      const { data, error: insertErr } = await supabase
        .from("replies")
        .insert({
          topic_id: topic.id,
          author: cleanAuthor,
          body: cleanBody,
          is_hidden: false,
        })
        .select()
        .single();

      if (insertErr) {
        setError("Yanıt kaydedilemedi. Lütfen tekrar deneyin.");
        setSubmitting(false);
        return;
      }
      setReplies((prev) => [...prev, data]);
    } else {
      setReplies((prev) => [
        ...prev,
        {
          id: `r-${Date.now()}`,
          author: cleanAuthor,
          body: cleanBody,
          created_at: new Date().toISOString(),
          reported: false,
        },
      ]);
    }

    markPostSent();
    setReplyText("");
    setSubmitting(false);
    setNotice("Yanıtınız eklendi.");
  }

  async function handleReportTopic() {
    if (!topic) return;
    setTopic((prev) => ({ ...prev, reported: true }));
    if (supabase && topic.id !== "ilk-konu" && !String(topic.id).startsWith("konu-")) {
      await supabase.rpc("report_topic", { target_id: topic.id });
    }
    setNotice("Konu inceleme için bildirildi.");
  }

  async function handleReportReply(replyId) {
    setReplies((prev) =>
      prev.map((r) => (r.id === replyId ? { ...r, reported: true } : r))
    );
    if (supabase && !String(replyId).startsWith("r-")) {
      await supabase.rpc("report_reply", { target_id: replyId });
    }
    setNotice("Yanıt inceleme için bildirildi.");
  }

  return (
    <div className="stack">
      <Link href="/" className="muted" style={{ fontWeight: 600 }}>
        ← Tüm konulara dön
      </Link>

      {loading && (
        <div className="card">
          <p className="muted" style={{ margin: 0 }}>
            Konu yükleniyor...
          </p>
        </div>
      )}

      {!loading && notFound && (
        <div className="card stack">
          <h1 style={{ margin: 0, fontSize: 20 }}>Konu bulunamadı</h1>
          <p className="muted" style={{ margin: 0 }}>
            Bu konu kaldırılmış veya gizlenmiş olabilir.
          </p>
          <Link href="/" className="btn">
            Ana Sayfaya Dön
          </Link>
        </div>
      )}

      {!loading && topic && (
        <>
          <article className="card stack">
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
                onClick={handleReportTopic}
              >
                {topic.reported ? "Bildirildi" : "Bildir"}
              </button>
            </div>
            <h1 style={{ margin: 0, fontSize: 22 }}>{topic.title}</h1>
            <p style={{ margin: 0, fontSize: 15, whiteSpace: "pre-wrap" }}>{topic.body}</p>
            <span className="muted">
              {topic.author} · {new Date(topic.created_at).toLocaleDateString("tr-TR")}
            </span>
          </article>

          <div className="stack">
            <h2 style={{ margin: 0, fontSize: 17 }}>Yanıtlar ({replies.length})</h2>
            {replies.length === 0 ? (
              <div className="card">
                <p className="muted" style={{ margin: 0 }}>
                  Henüz yanıt yok. İlk yanıtı sen yazabilirsin.
                </p>
              </div>
            ) : (
              replies.map((r) => (
                <div key={r.id} className="card stack">
                  <div
                    style={{
                      display: "flex",
                      justifyContent: "space-between",
                      alignItems: "center",
                    }}
                  >
                    <strong>{r.author}</strong>
                    <button
                      type="button"
                      className="btn btn-outline btn-sm"
                      onClick={() => handleReportReply(r.id)}
                    >
                      {r.reported ? "Bildirildi" : "Bildir"}
                    </button>
                  </div>
                  <p style={{ margin: 0, fontSize: 14, whiteSpace: "pre-wrap" }}>{r.body}</p>
                  <span className="muted">
                    {new Date(r.created_at).toLocaleDateString("tr-TR")}
                  </span>
                </div>
              ))
            )}
          </div>

          <form className="card stack" onSubmit={handleReply}>
            <h3 style={{ margin: 0, fontSize: 16 }}>Yanıt Yaz</h3>
            {error && <div className="error-box">{error}</div>}
            {notice && <div className="ok-box">{notice}</div>}
            <input
              type="text"
              className="input"
              placeholder="Adınız (isteğe bağlı)"
              maxLength={50}
              value={author}
              onChange={(e) => setAuthor(e.target.value)}
            />
            <textarea
              className="textarea"
              placeholder="Yanıtını buraya yaz..."
              maxLength={2500}
              value={replyText}
              onChange={(e) => setReplyText(e.target.value)}
            />
            <input
              type="text"
              name="company"
              tabIndex={-1}
              autoComplete="off"
              className="hp-field"
              value={hp}
              onChange={(e) => setHp(e.target.value)}
            />
            <span className="muted">
              Gönder&apos;e basarak{" "}
              <Link href="/kosullar" style={{ textDecoration: "underline" }}>
                kullanım ve KVKK koşullarını
              </Link>{" "}
              kabul etmiş olursunuz.
            </span>
            <button type="submit" className="btn" disabled={submitting}>
              {submitting ? "Gönderiliyor..." : "Yanıtı Gönder"}
            </button>
          </form>
        </>
      )}
    </div>
  );
}

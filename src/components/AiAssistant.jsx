import { useEffect, useRef, useState } from "react";
import { Icon } from "./Icon.jsx";

const SYSTEM_PROMPT = `Tu es l'assistant virtuel de SMC CAR, une agence de location de voitures au Maroc.
Tu réponds en français, de façon concise et chaleureuse. Tu peux aider les clients à :
- Trouver et réserver un véhicule (catégories, prix, disponibilité, assurance)
- Expliquer les conditions de location (âge minimum 21 ans, permis valide depuis 2 ans, caution)
- Donner des infos sur le site (pages, compte, réservation, annulation)
- Répondre aux questions générales sur SMC CAR

Si tu ne sais pas, dis-le honnêtement. Ne invente pas de prix ou de véhicules précis ; pour la flotte réelle, invite l'utilisateur à consulter la page "Nos voitures".`;

export default function AiAssistant() {
  const [ouvert, setOuvert] = useState(false);
  const [messages, setMessages] = useState([{ role: "assistant", content: "Bonjour ! Je suis l'assistant SMC CAR. Comment puis-je vous aider ?" }]);
  const [input, setInput] = useState("");
  const [chargement, setChargement] = useState(false);
  const finRef = useRef(null);

  useEffect(() => {
    if (ouvert) finRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages, ouvert]);

  const envoyer = async (e) => {
    e?.preventDefault();
    const texte = input.trim();
    if (!texte || chargement) return;
    const nouveaux = [...messages, { role: "user", content: texte }];
    setMessages(nouveaux);
    setInput("");
    setChargement(true);
    try {
      const res = await fetch("https://api.groq.com/openai/v1/chat/completions", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${import.meta.env.VITE_GROQ_API_KEY || ""}`,
        },
        body: JSON.stringify({
          model: "openai/gpt-oss-20b",
          messages: [{ role: "system", content: SYSTEM_PROMPT }, ...nouveaux.map((m) => ({ role: m.role, content: m.content }))],
          temperature: 0.6,
          max_tokens: 400,
        }),
      });
      if (!res.ok) throw new Error("Erreur API");
      const data = await res.json();
      const reponse = data.choices?.[0]?.message?.content?.trim() || "Je n'ai pas pu répondre.";
      setMessages((prev) => [...prev, { role: "assistant", content: reponse }]);
    } catch {
      setMessages((prev) => [...prev, { role: "assistant", content: "Désolé, une erreur est survenue. Veuillez réessayer." }]);
    } finally {
      setChargement(false);
    }
  };

  return (
    <>
      <button
        type="button"
        onClick={() => setOuvert((v) => !v)}
        aria-label={ouvert ? "Fermer l'assistant" : "Ouvrir l'assistant"}
        style={{
          position: "fixed",
          bottom: "1.5rem",
          right: "1.5rem",
          zIndex: 80,
          width: "56px",
          height: "56px",
          borderRadius: "50%",
          border: "none",
          background: "var(--rouge)",
          color: "var(--clair)",
          boxShadow: "0 12px 30px -10px color-mix(in srgb, var(--rouge) 70%, transparent)",
          cursor: "pointer",
          display: "grid",
          placeItems: "center",
        }}
      >
        <Icon name={ouvert ? "close" : "chat"} width="22" height="22" />
      </button>

      {ouvert && (
        <div
          style={{
            position: "fixed",
            bottom: "5.5rem",
            right: "1.5rem",
            zIndex: 80,
            width: "min(360px, calc(100vw - 3rem))",
            height: "min(520px, 70vh)",
            background: "var(--clair)",
            color: "var(--noir)",
            borderRadius: "16px",
            boxShadow: "0 24px 60px -20px color-mix(in srgb, var(--noir) 50%, transparent)",
            display: "flex",
            flexDirection: "column",
            overflow: "hidden",
            border: "1px solid color-mix(in srgb, var(--charbon) 18%, transparent)",
          }}
        >
          <div style={{ padding: "0.9rem 1rem", background: "var(--noir)", color: "var(--clair)", fontWeight: 700, display: "flex", alignItems: "center", gap: "0.6rem" }}>
            <Icon name="car" width="18" height="18" />
            Assistant SMC CAR
          </div>
          <div style={{ flex: 1, overflowY: "auto", padding: "0.9rem", display: "flex", flexDirection: "column", gap: "0.6rem" }}>
            {messages.map((m, i) => (
              <div
                key={i}
                style={{
                  alignSelf: m.role === "user" ? "flex-end" : "flex-start",
                  background: m.role === "user" ? "var(--rouge)" : "color-mix(in srgb, var(--charbon) 10%, transparent)",
                  color: m.role === "user" ? "var(--clair)" : "var(--noir)",
                  padding: "0.6rem 0.85rem",
                  borderRadius: "12px",
                  maxWidth: "82%",
                  fontSize: "0.92rem",
                  lineHeight: 1.5,
                  whiteSpace: "pre-wrap",
                }}
              >
                {m.content}
              </div>
            ))}
            {chargement && (
              <div style={{ alignSelf: "flex-start", opacity: 0.6, fontSize: "0.85rem" }}>L'assistant écrit…</div>
            )}
            <div ref={finRef} />
          </div>
          <form onSubmit={envoyer} style={{ display: "flex", gap: "0.5rem", padding: "0.7rem", borderTop: "1px solid color-mix(in srgb, var(--charbon) 12%, transparent)" }}>
            <input
              value={input}
              onChange={(e) => setInput(e.target.value)}
              placeholder="Posez votre question…"
              style={{
                flex: 1,
                padding: "0.6rem 0.8rem",
                borderRadius: "10px",
                border: "1.5px solid color-mix(in srgb, var(--charbon) 25%, transparent)",
                fontSize: "0.92rem",
                outline: "none",
              }}
            />
            <button type="submit" className="btn petit" disabled={chargement || !input.trim()}>
              Envoyer
            </button>
          </form>
        </div>
      )}
    </>
  );
}
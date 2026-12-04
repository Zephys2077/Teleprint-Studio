import { useEffect, useRef, useState } from "react";
import type { FormEvent } from "react";
import { Icon } from "./Icons";
import { PunchTape } from "./PunchTape";
import "./artRequest.css";

const recipient = "fikmansyh@gmail.com";
const draftKey = "teleprint/art-request";
const sceneLimit = 600;
const movementLimit = 240;
type Draft = { scene: string; movement: string };
type Response = "email" | "gmail" | "copied" | "manual-copy" | "handoff-blocked" | "long-email" | "long-gmail";

function readDraft(suggestion: string): Draft {
  try {
    const saved = JSON.parse(sessionStorage.getItem(draftKey) ?? "null");
    if (typeof saved?.scene === "string" && typeof saved.movement === "string" &&
        (saved.scene.trim() || saved.movement.trim())) {
      return { scene: saved.scene.slice(0, sceneLimit), movement: saved.movement.slice(0, movementLimit) };
    }
  } catch { /* The form also works when tab storage is unavailable. */ }
  return { scene: suggestion.trim().slice(0, sceneLimit), movement: "" };
}

function emailDraft(draft: Draft) {
  const scene = draft.scene.trim();
  const heading = Array.from(scene.replace(/\s+/g, " "));
  const excerpt = heading.slice(0, 50).join("").trimEnd() + (heading.length > 50 ? "…" : "");
  const subject = "ASCII art request" + (excerpt ? " · " + excerpt : "");
  const paragraphs = ["Hello,", "I’d love to see this scene in Teleprint Studio.", scene];
  if (draft.movement.trim()) paragraphs.push("One detail to animate\n" + draft.movement.trim());
  return { subject, body: paragraphs.join("\n\n").replace(/\r\n|\r|\n/g, "\r\n") };
}

function emailLink(subject: string, body: string) {
  // Mail clients read literal spaces as %20. A plus in the user's text stays encoded as %2B.
  const query = new URLSearchParams({ subject, ...(body ? { body } : {}) });
  return "mailto:" + recipient + "?" + query.toString().replace(/\+/g, "%20");
}

function gmailLink(subject: string, body: string) {
  const query = new URLSearchParams({ view: "cm", fs: "1", to: recipient, su: subject, ...(body ? { body } : {}) });
  return "https://mail.google.com/mail/?" + query.toString();
}

export function ArtRequest({ suggestedScene = "" }: { suggestedScene?: string }) {
  const [draft, setDraft] = useState(() => readDraft(suggestedScene));
  const [searchIdea, setSearchIdea] = useState(() => {
    const idea = suggestedScene.trim().slice(0, sceneLimit);
    return idea !== draft.scene.trim() ? idea : "";
  });
  const [error, setError] = useState(false);
  const [response, setResponse] = useState<Response | null>(null);
  const [previousDraft, setPreviousDraft] = useState<Draft | null>(null);
  const actionNumber = useRef(0);
  const sceneField = useRef<HTMLTextAreaElement>(null);
  const copyField = useRef<HTMLTextAreaElement>(null);
  const manual = response === "manual-copy" || response === "handoff-blocked" || response === "long-email" || response === "long-gmail";
  const { subject, body } = emailDraft(draft);

  useEffect(() => {
    try {
      if (draft.scene || draft.movement) sessionStorage.setItem(draftKey, JSON.stringify(draft));
      else sessionStorage.removeItem(draftKey);
    } catch { /* Keep the in-memory draft when the browser declines storage. */ }
  }, [draft]);

  useEffect(() => {
    if (!manual) return;
    copyField.current?.focus();
    copyField.current?.select();
  }, [manual, response]);

  function edit(field: keyof Draft, value: string) {
    actionNumber.current++;
    setSearchIdea("");
    setPreviousDraft(null);
    setDraft(current => ({ ...current, [field]: value }));
    setResponse(null);
    if (field === "scene" && value.trim()) setError(false);
  }

  async function prepare(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const requestNumber = ++actionNumber.current;
    if (!draft.scene.trim()) {
      setError(true);
      setResponse(null);
      sceneField.current?.focus();
      return;
    }
    const submitter = (event.nativeEvent as SubmitEvent).submitter;
    const action = submitter instanceof HTMLButtonElement ? submitter.value : "email";
    if (action === "copy") {
      try {
        await navigator.clipboard.writeText(body);
        if (requestNumber === actionNumber.current) setResponse("copied");
      } catch {
        if (requestNumber === actionNumber.current) setResponse("manual-copy");
      }
      return;
    }
    if (action === "gmail") {
      const link = gmailLink(subject, body);
      if (link.length > 7000) {
        setResponse("long-gmail");
        return;
      }
      try {
        window.open(link, "_blank", "noopener,noreferrer");
        setResponse("gmail");
      } catch {
        setResponse("handoff-blocked");
      }
      return;
    }
    const link = emailLink(subject, body);
    if (link.length > 1800) {
      setResponse("long-email");
      return;
    }
    try {
      window.location.assign(link);
      setResponse("email");
    } catch {
      setResponse("handoff-blocked");
    }
  }

  return (
    <section className="request-page" aria-labelledby="request-heading">
      <header className="request-intro">
        <h1 id="request-heading">Request a scene</h1>
        <p>What would you love to see drawn in ASCII? Tell me about a place, a character, or a moment you remember.</p>
      </header>
      <form className="request-letter" aria-label="ASCII art request" noValidate onSubmit={prepare}>
        <div className="request-address">
          <div><span>To</span><strong>{recipient}</strong></div>
          <PunchTape text="Art requests" orientation="horizontal" />
        </div>
        <div className="request-fields">
          {searchIdea && (
            <div className="request-search-idea">
              <p>You have a draft in this tab. Use the idea you just searched for?</p>
              <blockquote>{searchIdea}</blockquote>
              <div>
                <button type="button" onClick={() => {
                  setPreviousDraft(draft);
                  setDraft({ scene: searchIdea, movement: "" });
                  setSearchIdea("");
                  setError(false);
                  setResponse(null);
                  sceneField.current?.focus();
                }}>Use search idea</button>
                <button type="button" onClick={() => {
                  setSearchIdea("");
                  sceneField.current?.focus();
                }}>Keep current draft</button>
              </div>
            </div>
          )}
          <div className="request-field">
            <div className="request-label"><label htmlFor="request-scene">Your scene</label><span>Required</span></div>
            <textarea id="request-scene" ref={sceneField} rows={4} required maxLength={sceneLimit}
              value={draft.scene} placeholder="A rooftop greenhouse just after a summer storm…"
              aria-invalid={error || undefined} aria-describedby={error ? "request-error request-scene-limit" : "request-scene-limit"}
              onChange={event => edit("scene", event.currentTarget.value)} />
            <div className="request-field-foot">
              {error && <p id="request-error" role="alert">Describe the scene you’d like me to draw.</p>}
              <span id="request-scene-limit" className="request-sr">Up to {sceneLimit} characters.</span>
              <span aria-hidden="true">{draft.scene.length} / {sceneLimit}</span>
            </div>
          </div>
          <div className="request-field">
            <div className="request-label"><label htmlFor="request-movement">A detail to bring it to life</label><span>Optional</span></div>
            <textarea id="request-movement" rows={2} maxLength={movementLimit} value={draft.movement}
              placeholder="A drop slides off a fern and sends a ripple across a puddle."
              aria-describedby="request-movement-limit"
              onChange={event => edit("movement", event.currentTarget.value)} />
            <div className="request-field-foot">
              <span id="request-movement-limit" className="request-sr">Up to {movementLimit} characters.</span>
              <span aria-hidden="true">{draft.movement.length} / {movementLimit}</span>
            </div>
          </div>
        </div>
        <div className="request-delivery">
          <p>You’ll review the draft and send it from your own email account.</p>
          <div className="request-actions">
            <button type="submit" value="email" className="request-primary">Open email draft <Icon name="arrow" size={15} /></button>
            <button type="submit" value="gmail" className="request-gmail">Compose in Gmail</button>
            <button type="submit" value="copy" className="request-copy"><Icon name="copy" size={15} /> Copy request</button>
          </div>
          <div className="request-feedback" role="status" aria-live="polite">
            {response === "copied" && "Request copied. Paste it into an email to " + recipient + "."}
            {response === "email" && "Review the draft in your email app. If it didn’t open, use Gmail or copy the request."}
            {response === "gmail" && "Review the draft in Gmail. If the tab didn’t open, copy the request or use your email app."}
            {response === "manual-copy" && "Select and copy the message below, then paste it into your email."}
            {response === "handoff-blocked" && "Your browser blocked the email draft. Copy the message below and email it to " + recipient + "."}
            {(response === "long-email" || response === "long-gmail") && "This request is longer than the email link can carry. Copy the full message below, then open an addressed draft and paste it in."}
            {previousDraft && !response && "You can still restore your previous request."}
          </div>
          {manual && (
            <div className="request-manual">
              <label htmlFor="request-copy-text">Full message</label>
              <textarea id="request-copy-text" ref={copyField} rows={4} readOnly value={body} />
              {response === "long-email" && <a href={emailLink(subject, "")}>Open addressed email draft <Icon name="arrow" size={14} /></a>}
              {response === "long-gmail" && <a href={gmailLink(subject, "")} target="_blank" rel="noopener noreferrer">Open addressed Gmail draft <Icon name="arrow" size={14} /></a>}
            </div>
          )}
          {response && !manual && (
            <button className="request-restart" type="button" onClick={() => {
              setPreviousDraft(draft);
              setSearchIdea("");
              setDraft({ scene: "", movement: "" });
              setResponse(null);
              sceneField.current?.focus();
            }}>Start another request</button>
          )}
          {previousDraft && (
            <button className="request-restart" type="button" onClick={() => {
              setDraft(previousDraft);
              setPreviousDraft(null);
              setResponse(null);
              setError(false);
              sceneField.current?.focus();
            }}>Restore previous request</button>
          )}
        </div>
      </form>
      <figure className="request-study">
        <img src="/covers/inkSwallow-gallery.webp" width="468" height="380" alt="ASCII drawing of a folded paper swallow lifting off a writing desk." />
        <figcaption><cite>Ink Swallow</cite><span>A letter folds into a bird. A stroke of blue ink on its wing carries one sister’s news to the other.</span></figcaption>
      </figure>
    </section>
  );
}

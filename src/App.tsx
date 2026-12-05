import { useEffect, useState } from "react";
import type { Analysis, CommunicationStyle, Profile } from "./types";

const emptyProfile = (): Profile => ({
  name: "",
  age: "",
  hobbies: "",
  interests: "",
  personality: "",
  communicationStyle: "A little of everything",
  communicationDetails: "",
  values: "",
  expectations: "",
  consent: false,
});

const initialForm = { personA: emptyProfile(), personB: emptyProfile() };
const styles: CommunicationStyle[] = [
  "Open and direct",
  "Gentle and reassuring",
  "Thoughtful and reflective",
  "Playful and light",
  "A little of everything",
];

const categories = [
  { key: "shared_interests", label: "Shared interests", weight: "15%", icon: "✳" },
  { key: "communication", label: "Communication", weight: "25%", icon: "↗" },
  { key: "personal_values", label: "Personal values", weight: "25%", icon: "♡" },
  { key: "relationship_expectations", label: "Expectations", weight: "25%", icon: "⌂" },
  { key: "personality_preferences", label: "Personality", weight: "10%", icon: "✧" },
] as const;

type Page = "home" | "about" | "privacy";

function isAnalysis(value: unknown): value is Analysis {
  if (!value || typeof value !== "object") return false;
  const result = value as Record<string, unknown>;
  const dimensions = result.dimensions;
  return (
    (result.mode === "ai" || result.mode === "demo") &&
    Number.isInteger(result.overall_score) &&
    Number(result.overall_score) >= 0 &&
    Number(result.overall_score) <= 100 &&
    typeof result.overall_explanation === "string" &&
    !!dimensions &&
    typeof dimensions === "object" &&
    categories.every((category) => {
      const score = (dimensions as Record<string, unknown>)[category.key];
      return Number.isInteger(score) && Number(score) >= 0 && Number(score) <= 100;
    }) &&
    ["strengths", "differences", "suggestions", "missing_information"].every(
      (key) => Array.isArray(result[key]) && (result[key] as unknown[]).every((item) => typeof item === "string"),
    )
  );
}

function App() {
  const [page, setPage] = useState<Page>("home");
  const [form, setForm] = useState(initialForm);
  const [analysis, setAnalysis] = useState<Analysis | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [demoMode, setDemoMode] = useState(false);

  useEffect(() => {
    fetch("/api/status")
      .then(async (response) => {
        if (!response.ok) throw new Error("Unable to check service status.");
        return response.json() as Promise<{ mode: "ai" | "demo" }>;
      })
      .then((status) => setDemoMode(status.mode === "demo"))
      .catch(() => setDemoMode(false));
  }, []);

  const updateProfile = (person: "personA" | "personB", field: keyof Profile, value: string | boolean) => {
    setForm((current) => ({
      ...current,
      [person]: { ...current[person], [field]: value },
    }));
  };

  const analyze = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setError("");
    setLoading(true);
    try {
      const response = await fetch("/api/analyze", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(form),
      });
      const payload: unknown = await response.json();
      if (!response.ok) {
        const message = payload && typeof payload === "object" && "error" in payload && typeof payload.error === "string"
          ? payload.error
          : "We couldn't complete the analysis. Please try again.";
        throw new Error(message);
      }
      if (!isAnalysis(payload)) throw new Error("The analysis returned an invalid response. Please try again.");
      setAnalysis(payload);
      setDemoMode(payload.mode === "demo");
      window.setTimeout(() => document.getElementById("results")?.scrollIntoView({ behavior: "smooth" }), 80);
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : "Something went wrong. Please try again.");
    } finally {
      setLoading(false);
    }
  };

  const startOver = () => {
    setForm({ personA: emptyProfile(), personB: emptyProfile() });
    setAnalysis(null);
    setError("");
    window.scrollTo({ top: 0, behavior: "smooth" });
  };

  return (
    <div className="app-shell">
      <header className="topbar">
        <button className="brand" onClick={() => setPage("home")} aria-label="RESHMA AI home">
          <span className="brand-mark">r<span>♡</span></span>
          <span className="brand-name">reshma<span>ai</span></span>
        </button>
        <nav className="nav-links" aria-label="Main navigation">
          <button className={page === "home" ? "nav-link active" : "nav-link"} onClick={() => setPage("home")}>Home</button>
          <button className={page === "about" ? "nav-link active" : "nav-link"} onClick={() => setPage("about")}>About</button>
          <button className={page === "privacy" ? "nav-link active" : "nav-link"} onClick={() => setPage("privacy")}>Privacy</button>
        </nav>
        <button className="nav-cta" onClick={() => { setPage("home"); document.getElementById("analysis-form")?.scrollIntoView({ behavior: "smooth" }); }}>
          Explore your connection <span aria-hidden="true">↗</span>
        </button>
      </header>

      {page === "home" && (
        <main>
          <section className="hero">
            <div className="hero-glow glow-one" />
            <div className="hero-glow glow-two" />
            <div className="hero-content">
              <div className="eyebrow"><span className="eyebrow-dot" /> A LITTLE MORE IN SYNC</div>
              <h1>Every connection<br />has its <em>own</em> kind of magic.</h1>
              <p className="hero-copy">A thoughtful space to explore what brings two people closer — and the little things worth understanding.</p>
              <button className="primary-button hero-button" onClick={() => document.getElementById("analysis-form")?.scrollIntoView({ behavior: "smooth" })}>
                Discover your connection <span aria-hidden="true">→</span>
              </button>
              <div className="hero-footnote"><span>♡</span> Made for curiosity, not predictions</div>
            </div>
            <div className="hero-art" aria-hidden="true">
              <div className="art-orbit orbit-outer" />
              <div className="art-orbit orbit-inner" />
              <div className="art-sun"><span>♡</span></div>
              <div className="art-spark spark-a">✦</div><div className="art-spark spark-b">✧</div>
              <div className="art-card card-a"><span className="card-icon">☼</span><span>your rhythm</span></div>
              <div className="art-card card-b"><span className="card-icon">♡</span><span>their world</span></div>
              <div className="art-caption">Two stories, one conversation.</div>
            </div>
            <div className="hero-bottom"><span>01 — A GENTLER WAY TO CONNECT</span><span>SCROLL TO EXPLORE ↓</span></div>
          </section>

          <section className="intro-section">
            <div className="section-label">A SPACE TO GET CURIOUS</div>
            <div className="intro-grid">
              <h2>Connection isn’t a<br />number. It’s a <em>conversation.</em></h2>
              <div className="intro-copy">
                <p>RESHMA brings two perspectives together to reflect on shared interests, communication, values, and the expectations that shape a relationship.</p>
                <p>No verdicts. No predictions. Just a little more room to understand each other.</p>
              </div>
            </div>
            <div className="feature-row">
              <article className="feature-card"><span className="feature-number">01</span><span className="feature-icon">⌕</span><h3>Look a little closer</h3><p>Share what matters to each of you, at your own pace.</p></article>
              <article className="feature-card"><span className="feature-number">02</span><span className="feature-icon">↔</span><h3>Find your common ground</h3><p>Explore the values, interests, and rhythms you share.</p></article>
              <article className="feature-card"><span className="feature-number">03</span><span className="feature-icon">✧</span><h3>Make space for growth</h3><p>Get gentle prompts for the conversations still ahead.</p></article>
            </div>
          </section>

          {!analysis ? (
            <section id="analysis-form" className="analysis-section">
              <div className="analysis-heading">
                <div className="section-label">YOUR SHARED STORY STARTS HERE</div>
                <h2>Two people. <em>One little exploration.</em></h2>
                <p>There’s no perfect answer. Share only what feels comfortable — you can leave any detail blank.</p>
              </div>
              {demoMode && <div className="mode-notice"><span>✦</span><div><strong>Demo mode is on</strong><p>Gemini isn’t configured yet. Your result will use transparent, rule-based estimates — not AI.</p></div></div>}
              <form className="profile-form" onSubmit={analyze}>
                <div className="people-grid">
                  <ProfileFormCard person="personA" title="PERSON ONE" subtitle="Your side of the story" profile={form.personA} onChange={updateProfile} />
                  <ProfileFormCard person="personB" title="PERSON TWO" subtitle="Their side of the story" profile={form.personB} onChange={updateProfile} />
                </div>
                {error && <div className="form-error" role="alert">{error}</div>}
                <div className="submit-row">
                  <span className="form-note"><span>♧</span> Your details are processed for this analysis only.</span>
                  <button className="primary-button submit-button" type="submit" disabled={loading}>
                    {loading ? <><span className="spinner" /> Finding your common ground...</> : <>Explore the connection <span aria-hidden="true">→</span></>}
                  </button>
                </div>
              </form>
            </section>
          ) : (
            <Results analysis={analysis} onStartOver={startOver} />
          )}

          <section className="closing-section">
            <span className="closing-heart">♡</span>
            <p>“The best connections leave room for both people to be fully themselves.”</p>
            <span className="closing-caption">A SMALL REMINDER FROM RESHMA</span>
          </section>
        </main>
      )}

      {page === "about" && <InfoPage kind="about" onStart={() => setPage("home")} />}
      {page === "privacy" && <InfoPage kind="privacy" onStart={() => setPage("home")} />}
      <footer className="footer">
        <button className="footer-brand" onClick={() => setPage("home")}>reshma<span>ai</span> <span className="footer-heart">♡</span></button>
        <span>Made for curiosity, grounded in care.</span>
        <span className="footer-right">A SELF-REFLECTION TOOL · NOT A PREDICTION</span>
      </footer>
    </div>
  );
}

function ProfileFormCard({ person, title, subtitle, profile, onChange }: {
  person: "personA" | "personB";
  title: string;
  subtitle: string;
  profile: Profile;
  onChange: (person: "personA" | "personB", field: keyof Profile, value: string | boolean) => void;
}) {
  const prefix = person === "personA" ? "a" : "b";
  return (
    <section className="profile-card">
      <div className="profile-card-head"><span className="profile-badge">{person === "personA" ? "01" : "02"}</span><div><div className="card-kicker">{title}</div><h3>{subtitle}</h3></div><span className="profile-flower" aria-hidden="true">✿</span></div>
      <div className="field-grid">
        <label className="field full-field"><span>Name or nickname <b>*</b></span><input required maxLength={60} value={profile.name} onChange={(e) => onChange(person, "name", e.target.value)} placeholder={person === "personA" ? "What should we call you?" : "What should we call them?"} /></label>
        <label className="field"><span>Age <small>optional</small></span><input type="number" min="13" max="120" value={profile.age} onChange={(e) => onChange(person, "age", e.target.value)} placeholder="e.g. 28" /></label>
        <label className="field"><span>Hobbies <small>optional</small></span><input maxLength={240} value={profile.hobbies} onChange={(e) => onChange(person, "hobbies", e.target.value)} placeholder="Cooking, cycling, reading..." /></label>
        <label className="field full-field"><span>Interests <small>optional</small></span><input maxLength={300} value={profile.interests} onChange={(e) => onChange(person, "interests", e.target.value)} placeholder="Topics, activities, or things you love" /></label>
        <label className="field full-field"><span>How would you describe your personality? <small>optional</small></span><textarea maxLength={500} rows={3} value={profile.personality} onChange={(e) => onChange(person, "personality", e.target.value)} placeholder="A few words about what makes you, you..." /></label>
        <label className="field full-field"><span>Communication style</span><select value={profile.communicationStyle} onChange={(e) => onChange(person, "communicationStyle", e.target.value)}>{styles.map((style) => <option key={style}>{style}</option>)}</select></label>
        <label className="field full-field"><span>What helps you feel heard? <small>optional</small></span><input maxLength={300} value={profile.communicationDetails} onChange={(e) => onChange(person, "communicationDetails", e.target.value)} placeholder="For example, time to think or a direct check-in" /></label>
        <label className="field full-field"><span>Values that matter to you <small>optional</small></span><input maxLength={300} value={profile.values} onChange={(e) => onChange(person, "values", e.target.value)} placeholder="Kindness, curiosity, family, independence..." /></label>
        <label className="field full-field"><span>What are you hoping for in a relationship? <small>optional</small></span><textarea maxLength={500} rows={3} value={profile.expectations} onChange={(e) => onChange(person, "expectations", e.target.value)} placeholder="Share only what feels right for you..." /></label>
      </div>
      <label className="consent-row"><input type="checkbox" checked={profile.consent} onChange={(e) => onChange(person, "consent", e.target.checked)} /><span><strong>I consent to sharing this information for this analysis.</strong><small>Both people must agree. Please only enter information they chose to share.</small></span></label>
      <span className="sr-only" id={`${prefix}-form-label`}>{title}</span>
    </section>
  );
}

function Results({ analysis, onStartOver }: { analysis: Analysis; onStartOver: () => void }) {
  const [displayScore, setDisplayScore] = useState(0);
  useEffect(() => {
    const timer = window.setTimeout(() => setDisplayScore(analysis.overall_score), 150);
    return () => window.clearTimeout(timer);
  }, [analysis.overall_score]);
  return (
    <section id="results" className="results-section">
      <div className="results-heading"><div className="section-label">A MOMENT TO REFLECT</div><h2>A little more in <em>sync.</em></h2><p>Here’s what stood out from the details you both chose to share.</p></div>
      {analysis.mode === "demo" && <div className="mode-notice results-mode"><span>✦</span><div><strong>Rule-based demo result</strong><p>This is an illustrative estimate from shared terms and preferences, not AI-generated insight.</p></div></div>}
      <div className="score-panel">
        <div className="score-circle-wrap"><div className="score-circle" style={{ "--score": `${displayScore * 3.6}deg` } as React.CSSProperties}><div className="score-circle-inner"><span className="score-number">{displayScore}</span><span className="score-outof">OUT OF 100</span></div></div><span className="score-spark spark-left">✧</span><span className="score-spark spark-right">✦</span></div>
        <div className="score-copy"><span className="score-label">YOUR CONNECTION SNAPSHOT</span><h3>Room to understand<br />each other <em>better.</em></h3><p>{analysis.overall_explanation}</p><div className="score-caveat">A reflection prompt, not a measure of love, worth, or relationship success.</div></div>
      </div>
      <div className="dimensions-panel"><div className="panel-title"><span>THE LITTLE DETAILS</span><small>Weighted score · interests 15% · communication, values & expectations 25% each · personality 10%</small></div>
        <div className="dimension-list">{categories.map((category) => <div className="dimension-row" key={category.key}><span className="dimension-icon">{category.icon}</span><span className="dimension-name">{category.label}<small>WEIGHT {category.weight}</small></span><div className="dimension-track"><div className="dimension-fill" style={{ width: `${analysis.dimensions[category.key]}%` }} /></div><strong className="dimension-score">{analysis.dimensions[category.key]}</strong></div>)}</div>
        <p className="dimension-footnote">When information is missing, that area uses a neutral midpoint. More detail may make your reflection more relevant.</p>
      </div>
      <div className="insights-grid">
        <InsightCard title="Where you meet" icon="♡" items={analysis.strengths} empty="As you share more, we'll look for common ground." />
        <InsightCard title="Room for curiosity" icon="✧" items={analysis.differences} empty="No specific differences stood out from what was shared." />
        <InsightCard title="A conversation to try" icon="↗" items={analysis.suggestions} empty="Try asking each other what helps you feel understood." />
        {analysis.missing_information.length > 0 && <InsightCard title="What we don't know yet" icon="…" items={analysis.missing_information} empty="" />}
      </div>
      <div className="results-actions"><button className="secondary-button" onClick={onStartOver}>Start another reflection <span>↻</span></button><span>Nothing is saved after you leave this page.</span></div>
    </section>
  );
}

function InsightCard({ title, icon, items, empty }: { title: string; icon: string; items: string[]; empty: string }) {
  return <article className="insight-card"><div className="insight-head"><span>{icon}</span><h3>{title}</h3></div>{items.length ? <ul>{items.map((item, index) => <li key={`${index}-${item}`}>{item}</li>)}</ul> : <p className="insight-empty">{empty}</p>}</article>;
}

function InfoPage({ kind, onStart }: { kind: "about" | "privacy"; onStart: () => void }) {
  const privacy = kind === "privacy";
  return <main className="info-page"><div className="section-label">{privacy ? "YOUR INFORMATION, YOUR CHOICE" : "A GENTLER WAY TO CONNECT"}</div><h1>{privacy ? <>Care, by<br /><em>design.</em></> : <>Curiosity is a<br /><em>beautiful start.</em></>}</h1>
    <p className="info-lede">{privacy ? "RESHMA is designed to work without keeping your personal details. Your story belongs to you." : "RESHMA is a self-reflection tool that brings two people's perspectives together — gently, without judgment."}</p>
    <div className="info-cards">
      {(privacy ? [
        ["No account, no database", "Your profiles are sent to the analysis service for this request. RESHMA does not save them to a database or retain them on its server."],
        ["Thoughtful AI processing", "When Gemini is configured, profile details are sent to Google's Gemini API to generate the analysis. Review Google's terms and privacy practices before enabling it."],
        ["Consent comes first", "Both people must consent. Only share details each person has chosen to provide. Don't include private conversations or sensitive personal information."],
        ["A note on server logs", "The app does not log submitted profile content. Your hosting provider or AI provider may process request metadata under its own policies."]
      ] : [
        ["Not a prediction", "No score can capture the whole of a relationship. RESHMA does not claim to know anyone's feelings or predict whether a relationship will succeed."],
        ["Two perspectives", "Each person fills in their own profile and gives consent before the analysis runs. Share only what you're both comfortable discussing."],
        ["A transparent reflection", "The score uses five weighted dimensions. It is an entertainment and self-reflection tool, not scientifically validated advice or a measure of anyone's worth."],
        ["An invitation, not a verdict", "Use the insights as a starting point for an honest conversation. People are more than the information in a form."]
      ]).map(([title, copy]) => <article className="info-card" key={title}><span className="info-card-icon">♡</span><h2>{title}</h2><p>{copy}</p></article>)}
    </div>
    <button className="primary-button" onClick={onStart}>{privacy ? "Back to RESHMA" : "Explore your connection"} <span>→</span></button>
  </main>;
}

export default App;

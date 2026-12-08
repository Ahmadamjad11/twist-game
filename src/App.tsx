import { useState } from "react";

export default function App() {
  const [nickname, setNickname] = useState("");

  function startSolo() {
    const playerName = nickname.trim() || "لاعب";
    alert(`أهلاً ${playerName}! تجهيز أول تحدي قيد العمل.`);
  }

  return (
    <main className="app-shell">
      <div className="glow glow-one" />
      <div className="glow glow-two" />

      <header className="topbar">
        <div className="brand-mark">T<span>W</span>IST</div>
        <span className="top-tag">لعبة التحديات</span>
      </header>

      <section className="hero">
        <div className="eyebrow"><span className="pulse" /> مستعد لشيء غير متوقع؟</div>
        <h1>كل جولة<br /><span>مفاجأة!</span></h1>
        <p className="subtitle">اختبر ذكاءك، سرعتك، وذاكرتك…<br />ولا تتوقع التحدي القادم.</p>

        <div className="play-panel">
          <label htmlFor="nickname">شو بنناديك؟</label>
          <input
            id="nickname"
            value={nickname}
            onChange={(event) => setNickname(event.target.value)}
            placeholder="اكتب اسمك المستعار"
            maxLength={18}
          />
          <button onClick={startSolo}>ابدأ اللعب <span>←</span></button>
          <div className="panel-foot">🎯  تحديات متنوعة · ⚡ جولات سريعة · 🏆 نافس أصحابك لاحقاً</div>
        </div>

        <div className="challenge-types">
          <span>🧠 معلومات</span>
          <span>⚡ سرعة</span>
          <span>👀 ملاحظة</span>
          <span>🧩 ألغاز</span>
          <span>🎨 إبداع</span>
        </div>
      </section>

      <footer>TWIST © {new Date().getFullYear()} <span>كل ثانية بتفرق.</span></footer>
    </main>
  );
}
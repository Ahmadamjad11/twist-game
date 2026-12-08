import { useEffect, useState } from "react";

type Challenge = {
  category: string;
  title: string;
  prompt: string;
  options: string[];
  answer: number;
  seconds: number;
  note: string;
};

const challenges: Challenge[] = [
  { category: "معلومات عامة", title: "تسخين سريع", prompt: "أي كوكب يُعرف بالكوكب الأحمر؟", options: ["الزهرة", "المريخ", "زحل", "عطارد"], answer: 1, seconds: 15, note: "المريخ يبدو أحمر بسبب أكاسيد الحديد على سطحه." },
  { category: "منطق", title: "فكّر فيها", prompt: "معك 3 تفاحات، أخذتَ منها 2. كم تفاحة أصبحت معك؟", options: ["1", "2", "3", "5"], answer: 1, seconds: 15, note: "أخذت تفاحتين، إذن معك تفاحتان." },
  { category: "ملاحظة", title: "عين الصقر", prompt: "أي رمز مختلف عن البقية؟", options: ["🔵", "🔵", "🟣", "🔵"], answer: 2, seconds: 12, note: "الدائرة البنفسجية هي المختلفة." },
  { category: "جغرافيا", title: "وين موقعها؟", prompt: "في أي قارة تقع دولة البرازيل؟", options: ["آسيا", "أفريقيا", "أوروبا", "أمريكا الجنوبية"], answer: 3, seconds: 15, note: "البرازيل أكبر دولة في أمريكا الجنوبية." },
  { category: "حساب", title: "بدون آلة حاسبة", prompt: "كم يساوي 12 × 3؟", options: ["30", "36", "32", "42"], answer: 1, seconds: 12, note: "12 × 3 = 36." },
  { category: "ذاكرة", title: "ركّز شوي", prompt: "أي كلمة كانت ضمن القائمة؟ قمر – باب – بحر – مفتاح", options: ["شمس", "مفتاح", "جبل", "كتاب"], answer: 1, seconds: 15, note: "الكلمة الموجودة هي مفتاح." },
  { category: "معلومات عامة", title: "معلومة على السريع", prompt: "كم عدد أضلاع الشكل السداسي؟", options: ["5", "6", "7", "8"], answer: 1, seconds: 12, note: "السداسي له ستة أضلاع." },
  { category: "ألغاز", title: "لغز صغير", prompt: "شيء كلما أخذت منه كبر، ما هو؟", options: ["العمر", "الحفرة", "الظل", "الصوت"], answer: 1, seconds: 18, note: "كلما أخذت من الحفرة تراباً أصبحت أكبر." },
  { category: "سرعة", title: "اختيار سريع", prompt: "أي رقم هو الأكبر؟", options: ["0.8", "0.08", "0.88", "0.808"], answer: 2, seconds: 10, note: "0.88 هو الأكبر." },
  { category: "معلومات عامة", title: "التحدي الأخير", prompt: "ما عاصمة اليابان؟", options: ["سيول", "بكين", "طوكيو", "بانكوك"], answer: 2, seconds: 15, note: "طوكيو هي عاصمة اليابان." }
];

type Result = { correct: boolean; points: number; choice: number; };

export default function App() {
  const [nickname, setNickname] = useState("");
  const [screen, setScreen] = useState<"home" | "game" | "results">("home");
  const [round, setRound] = useState(0);
  const [remaining, setRemaining] = useState(challenges[0].seconds);
  const [results, setResults] = useState<Result[]>([]);
  const [selected, setSelected] = useState<number | null>(null);
  const [highScore, setHighScore] = useState(() => Number(localStorage.getItem("twist-high-score") || 0));

  const current = challenges[round];
  const total = results.reduce((sum, item) => sum + item.points, 0);
  const answered = selected !== null;

  useEffect(() => {
    if (screen !== "game" || answered) return;
    const timer = window.setInterval(() => {
      setRemaining((value) => Math.max(0, value - 1));
    }, 1000);
    return () => window.clearInterval(timer);
  }, [screen, round, answered]);

  useEffect(() => {
    if (screen !== "game" || remaining !== 0 || answered) return;
    setResults((items) => [...items, { correct: false, points: 0, choice: -1 }]);
    setSelected(-1);
  }, [screen, remaining, answered]);

  useEffect(() => {
    if (screen !== "game" || !answered) return;
    const timeout = window.setTimeout(() => {
      if (round === challenges.length - 1) {
        setScreen("results");
      } else {
        setRound((value) => value + 1);
        setRemaining(challenges[round + 1].seconds);
        setSelected(null);
      }
    }, 1100);
    return () => window.clearTimeout(timeout);
  }, [screen, answered, round]);

  function startGame() {
    setRound(0);
    setResults([]);
    setSelected(null);
    setRemaining(challenges[0].seconds);
    setScreen("game");
  }

  function chooseOption(index: number) {
    if (answered || remaining === 0) return;
    const correct = index === current.answer;
    const timeBonus = correct ? Math.round((remaining / current.seconds) * 40) : 0;
    const points = correct ? 100 + timeBonus : 0;
    setResults((items) => [...items, { correct, points, choice: index }]);
    setSelected(index);
  }

  function finishRound() {
    const finalScore = total;
    if (finalScore > highScore) {
      setHighScore(finalScore);
      localStorage.setItem("twist-high-score", String(finalScore));
    }
  }

  useEffect(() => {
    if (screen === "results") finishRound();
  }, [screen]);

  function backHome() {
    setScreen("home");
    setSelected(null);
  }

  return (
    <main className="app-shell">
      <div className="glow glow-one" /><div className="glow glow-two" />
      <header className="topbar">
        <button className="brand-mark" onClick={backHome} aria-label="العودة للرئيسية">T<span>W</span>IST</button>
        <span className="top-tag">لعبة التحديات</span>
      </header>

      {screen === "home" && <section className="hero">
        <div className="eyebrow"><span className="pulse" /> مستعد لشيء غير متوقع؟</div>
        <h1>كل جولة<br /><span>مفاجأة!</span></h1>
        <p className="subtitle">اختبر ذكاءك، سرعتك، وذاكرتك…<br />ولا تتوقع التحدي القادم.</p>
        <div className="play-panel">
          <label htmlFor="nickname">شو بنناديك؟</label>
          <input id="nickname" value={nickname} onChange={(event) => setNickname(event.target.value)} placeholder="اكتب اسمك المستعار" maxLength={18} />
          <button onClick={startGame}>ابدأ اللعب <span>←</span></button>
          <div className="panel-foot">🎯 10 تحديات · ⚡ وقت محدود · 🏆 اجمع أعلى النقاط</div>
          {highScore > 0 && <p className="best-score">أفضل نتيجة إلك: <strong>{highScore}</strong> نقطة</p>}
        </div>
        <div className="challenge-types"><span>🧠 معلومات</span><span>⚡ سرعة</span><span>👀 ملاحظة</span><span>🧩 ألغاز</span><span>🌍 جغرافيا</span></div>
      </section>}

      {screen === "game" && <section className="game-wrap">
        <div className="game-heading"><span>أهلاً {nickname.trim() || "يا بطل"} 👋</span><span>التحدي {round + 1} / {challenges.length}</span></div>
        <div className="progress-track"><div className="progress-fill" style={{ width: `${((round + 1) / challenges.length) * 100}%` }} /></div>
        <article className="challenge-card">
          <div className="challenge-meta"><span className="category-pill">{current.category}</span><span className={remaining <= 5 ? "timer danger" : "timer"}>⏱ {remaining} ثانية</span></div>
          <div className="round-kicker">{current.title}</div>
          <h2>{current.prompt}</h2>
          <div className="options-grid">
            {current.options.map((option, index) => {
              let state = "";
              if (answered && index === current.answer) state = " correct";
              else if (answered && index === selected) state = " wrong";
              return <button key={option} className={`option-button${state}`} onClick={() => chooseOption(index)} disabled={answered}>{option}</button>;
            })}
          </div>
          {answered && <div className={selected === current.answer ? "feedback good" : "feedback"}>
            <strong>{selected === current.answer ? "إجابة صحيحة! +" + (results[results.length - 1]?.points ?? 0) + " نقطة" : selected === -1 ? "خلص الوقت!" : "مش هالمرة!"}</strong>
            <span>{current.note}</span>
          </div>}
        </article>
        <div className="game-foot"><span>النقاط الحالية</span><strong>{total}</strong></div>
      </section>}

      {screen === "results" && <section className="results-wrap">
        <div className="eyebrow"><span className="pulse" /> خلصت الجولة!</div>
        <h1 className="result-title">أحسنت<br /><span>{nickname.trim() || "يا بطل"}!</span></h1>
        <div className="score-card"><span>نتيجتك النهائية</span><strong>{total}</strong><small>من {challenges.length * 140} نقطة</small></div>
        <div className="result-stats"><div><strong>{results.filter((item) => item.correct).length}</strong><span>إجابات صحيحة</span></div><div><strong>{results.filter((item) => !item.correct).length}</strong><span>إجابات خاطئة</span></div><div><strong>{highScore}</strong><span>أفضل نتيجة</span></div></div>
        <div className="result-actions"><button onClick={startGame}>العب مرة ثانية ↻</button><button className="secondary-button" onClick={backHome}>الرئيسية</button></div>
      </section>}

      <footer>TWIST © {new Date().getFullYear()} <span>كل ثانية بتفرق.</span></footer>
    </main>
  );
}

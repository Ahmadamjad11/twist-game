import { useEffect, useState } from "react";
import type { FormEvent } from "react";
import type { Challenge } from "./App";

const PENDING_KEY = "twist-pending-challenges";
const APPROVED_KEY = "twist-approved-challenges";

function readChallenges(key: string): Challenge[] {
  try {
    const value = JSON.parse(localStorage.getItem(key) || "[]");
    return Array.isArray(value) ? value.filter((item) => item && typeof item.title === "string" && Array.isArray(item.options)) as Challenge[] : [];
  } catch {
    return [];
  }
}

type Props = { onClose: () => void };

export default function ChallengeStudio({ onClose }: Props) {
  const [title, setTitle] = useState("");
  const [prompt, setPrompt] = useState("");
  const [category, setCategory] = useState("معلومات عامة");
  const [options, setOptions] = useState(["", "", "", ""]);
  const [answer, setAnswer] = useState("0");
  const [note, setNote] = useState("");
  const [pending, setPending] = useState<Challenge[]>(() => readChallenges(PENDING_KEY));
  const [approved, setApproved] = useState<Challenge[]>(() => readChallenges(APPROVED_KEY));
  const [message, setMessage] = useState("");

  useEffect(() => {
    try {
      localStorage.setItem(PENDING_KEY, JSON.stringify(pending));
      localStorage.setItem(APPROVED_KEY, JSON.stringify(approved));
    } catch {
      setMessage("تعذر الحفظ على هذا الجهاز. تأكد من مساحة التخزين.");
    }
  }, [pending, approved]);

  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const cleanOptions = options.map((option) => option.trim());
    if (title.trim().length < 3 || prompt.trim().length < 8 || cleanOptions.some((option) => option.length < 1) || new Set(cleanOptions).size !== 4 || note.trim().length < 4) {
      setMessage("تأكد من العنوان والسؤال، وأدخل 4 خيارات مختلفة وشرحاً للإجابة.");
      return;
    }
    const challenge: Challenge = {
      category,
      title: title.trim(),
      prompt: prompt.trim(),
      options: cleanOptions,
      answer: Number(answer),
      seconds: 15,
      note: note.trim()
    };
    setPending((items) => [challenge, ...items]);
    setTitle("");
    setPrompt("");
    setOptions(["", "", "", ""]);
    setAnswer("0");
    setNote("");
    setMessage("وصل التحدي لقائمة المراجعة على جهازك.");
  }

  function approve(index: number) {
    const selected = pending[index];
    if (!selected) return;
    setApproved((items) => [selected, ...items]);
    setPending((items) => items.filter((_, itemIndex) => itemIndex !== index));
    setMessage("تم اعتماد التحدي وإضافته للجولات القادمة على هذا الجهاز.");
  }

  function reject(index: number) {
    setPending((items) => items.filter((_, itemIndex) => itemIndex !== index));
    setMessage("تم حذف التحدي من قائمة المراجعة.");
  }

  function removeApproved(index: number) {
    setApproved((items) => items.filter((_, itemIndex) => itemIndex !== index));
    setMessage("تم حذف التحدي من مكتبتك.");
  }

  return (
    <section className="studio-screen">
      <div className="studio-card">
        <div className="studio-head"><span>TWIST CREATOR</span><h2>اصنع تحدّيك بنفسك ✍️</h2><p>اكتب سؤالاً ممتعاً، وبعدها راجعه واعتمده قبل ما يدخل مكتبتك.</p></div>
        <form className="studio-form" onSubmit={submit}>
          <label>عنوان التحدي<input value={title} onChange={(event) => setTitle(event.target.value)} maxLength={45} placeholder="مثلاً: سؤال يدوّخ" required /></label>
          <label>السؤال<textarea value={prompt} onChange={(event) => setPrompt(event.target.value)} maxLength={180} placeholder="اكتب السؤال بشكل واضح..." required /></label>
          <label>التصنيف<select value={category} onChange={(event) => setCategory(event.target.value)}><option>معلومات عامة</option><option>منطق</option><option>جغرافيا</option><option>علوم</option><option>حساب</option><option>ألغاز</option><option>ملاحظة</option><option>ضحك</option></select></label>
          <div className="studio-options"><strong>الخيارات الأربعة</strong>{options.map((option, index) => <label key={index}>الخيار {index + 1}<input value={option} onChange={(event) => setOptions((items) => items.map((item, itemIndex) => itemIndex === index ? event.target.value : item))} maxLength={55} required /></label>)}</div>
          <label>الإجابة الصحيحة<select value={answer} onChange={(event) => setAnswer(event.target.value)}>{options.map((_, index) => <option key={index} value={index}>الخيار {index + 1}</option>)}</select></label>
          <label>شرح الإجابة<input value={note} onChange={(event) => setNote(event.target.value)} maxLength={150} placeholder="ليش هاي الإجابة صحيحة؟" required /></label>
          <button type="submit">إرسال للمراجعة</button>
        </form>
        {message && <p className="studio-message">{message}</p>}
        <div className="studio-review"><h3>قائمة المراجعة ({pending.length})</h3>{pending.length === 0 ? <p>ما في تحديات بانتظار المراجعة.</p> : pending.map((item, index) => <article className="studio-item" key={`${item.title}-${index}`}><strong>{item.title}</strong><small>{item.prompt}</small><div><button onClick={() => approve(index)}>اعتماد وإضافة</button><button className="studio-delete" onClick={() => reject(index)}>رفض</button></div></article>)}</div>
        <div className="studio-review"><h3>مكتبتي المعتمدة ({approved.length})</h3>{approved.length === 0 ? <p>التحديات التي تعتمدها ستظهر هنا وتدخل الجولات القادمة.</p> : approved.map((item, index) => <article className="studio-item" key={`${item.title}-approved-${index}`}><strong>{item.title}</strong><small>{item.prompt}</small><div><button className="studio-delete" onClick={() => removeApproved(index)}>حذف من المكتبة</button></div></article>)}</div>
        <p className="studio-local-note">ملاحظة: حالياً التحديات محفوظة محلياً على جهازك فقط. مشاركة التحديات بين جميع اللاعبين تحتاج خدمة قاعدة بيانات عامة.</p>
        <button className="studio-close" onClick={onClose}>رجوع للعبة</button>
      </div>
    </section>
  );
}

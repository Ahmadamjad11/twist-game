import { useEffect, useRef, useState } from "react";
import type { PointerEvent as ReactPointerEvent } from "react";
import Peer, { type DataConnection } from "peerjs";
import type { Challenge, TwistRule } from "./App";

export type RoomStartPayload = { challenges: Challenge[]; twistRule: TwistRule; twistRound: number };
export type RoomPlayer = { id: string; name: string; score?: number; correct?: number; finished?: boolean };
type Player = RoomPlayer;
type DrawRound = { artistId: string; artistName: string; word: string; options: string[]; answerIndex: number };
type GuessRecord = { id: string; name: string; choice: number };
type DrawGuessResult = { name: string; correct: boolean };
type Message =
  | { type: "join"; id: string; name: string }
  | { type: "welcome"; id: string; name: string; players: Player[] }
  | { type: "roster"; players: Player[] }
  | ({ type: "start" } & RoomStartPayload)
  | { type: "result"; id: string; name: string; score: number; correct: number }
  | { type: "leaderboard"; players: Player[] }
  | { type: "draw-start"; artistId: string; artistName: string; word: string; options: string[] }
  | { type: "draw-image"; image: string }
  | { type: "draw-guess"; id: string; name: string; choice: number }
  | { type: "draw-results"; players: Player[]; word: string; guesses: DrawGuessResult[] }
  | { type: "draw-cancel" }
  | { type: "error"; message: string };

type Props = {
  open: boolean;
  active: boolean;
  nickname: string;
  onClose: () => void;
  makeRound: () => RoomStartPayload;
  onStart: (payload: RoomStartPayload) => void;
  gameResult: { score: number; correct: number } | null;
  onLeaderboard: (players: RoomPlayer[]) => void;
};

export default function RoomLobby({ open, active, nickname, onClose, makeRound, onStart, gameResult, onLeaderboard }: Props) {
  const peerRef = useRef<Peer | null>(null);
  const connectionsRef = useRef<Map<string, DataConnection>>(new Map());
  const sentResultRef = useRef<string>("");
  const [role, setRole] = useState<"host" | "guest" | null>(null);
  const [code, setCode] = useState("");
  const [joinCode, setJoinCode] = useState("");
  const [status, setStatus] = useState("أنشئ غرفة أو أدخل رمز غرفة صديقك.");
  const [error, setError] = useState("");
  const [players, setPlayers] = useState<Player[]>([]);
  const [connected, setConnected] = useState(false);
  const [drawRound, setDrawRound] = useState<DrawRound | null>(null);
  const [drawPhase, setDrawPhase] = useState<"lobby" | "artist" | "waiting" | "guess" | "submitted" | "results">("lobby");
  const [drawImage, setDrawImage] = useState("");
  const [drawTimeLeft, setDrawTimeLeft] = useState(30);
  const [drawHasInk, setDrawHasInk] = useState(false);
  const [drawGuesses, setDrawGuesses] = useState<Record<string, GuessRecord>>({});
  const [drawResults, setDrawResults] = useState<{ word: string; guesses: DrawGuessResult[] } | null>(null);
  const drawCanvasRef = useRef<HTMLCanvasElement | null>(null);
  const drawingRef = useRef(false);
  const lastPointRef = useRef<{ x: number; y: number } | null>(null);
  const drawRoundRef = useRef<DrawRound | null>(null);
  const roleRef = useRef<"host" | "guest" | null>(null);
  const playersRef = useRef<Player[]>([]);
  const drawGuessesRef = useRef<Record<string, GuessRecord>>({});
  const roundActiveRef = useRef(false);
  drawRoundRef.current = drawRound;
  roleRef.current = role;
  playersRef.current = players;
  drawGuessesRef.current = drawGuesses;

  function broadcast(message: Message) {
    connectionsRef.current.forEach((connection) => {
      if (connection.open) connection.send(message);
    });
  }

    function resetDraw() {
    roundActiveRef.current = false;
    setDrawRound(null);
    drawRoundRef.current = null;
    setDrawImage("");
    setDrawPhase("lobby");
    setDrawGuesses({});
    drawGuessesRef.current = {};
    setDrawResults(null);
    setDrawTimeLeft(30);
    setDrawHasInk(false);
  }

  function cleanRoom() {
    resetDraw();
    connectionsRef.current.forEach((connection) => connection.close());
    connectionsRef.current.clear();
    peerRef.current?.destroy();
    peerRef.current = null;
    setRole(null);
    setCode("");
    setPlayers([]);
    setConnected(false);
    sentResultRef.current = "";
    roundActiveRef.current = false;
  }

  useEffect(() => { onLeaderboard(players); }, [players, onLeaderboard]);
  useEffect(() => { if (role === "host" && connected) broadcast({ type: "roster", players }); }, [players, role, connected]);

  useEffect(() => { if (!active && role) cleanRoom(); }, [active, role]);

  useEffect(() => () => {
    connectionsRef.current.forEach((connection) => connection.close());
    peerRef.current?.destroy();
  }, []);

  useEffect(() => {
    if (!gameResult) { sentResultRef.current = ""; return; }
    if (!role || !code) return;
    const key = `${code}:${gameResult.score}:${gameResult.correct}`;
    if (sentResultRef.current === key) return;
    sentResultRef.current = key;
    const id = peerRef.current?.id ?? "player";
    const name = nickname.trim() || "لاعب";
    if (role === "host") {
      setPlayers((current) => {
        const next = current.map((player) => player.id === id ? { ...player, score: gameResult.score, correct: gameResult.correct, finished: true } : player);
        const ranked = [...next].sort((a, b) => (b.score ?? -1) - (a.score ?? -1));
        if (ranked.length && ranked.every((player) => player.finished)) roundActiveRef.current = false;
        broadcast({ type: "leaderboard", players: ranked });
        return ranked;
      });
    } else {
      broadcast({ type: "result", id, name, score: gameResult.score, correct: gameResult.correct });
    }
  }, [gameResult, role, code, nickname]);

  function finishDrawRound(guesses: Record<string, GuessRecord>) {
    const activeRound = drawRoundRef.current;
    if (!activeRound || roleRef.current !== "host") return;
    const currentPlayers = playersRef.current;
    const correctCount = Object.values(guesses).filter((guess) => guess.choice === activeRound.answerIndex).length;
    const ranked = currentPlayers.map((player) => {
      const guess = guesses[player.id];
      const points = player.id === activeRound.artistId ? correctCount * 25 : guess?.choice === activeRound.answerIndex ? 100 : 0;
      return { ...player, score: points, correct: player.id === activeRound.artistId ? correctCount : (guess?.choice === activeRound.answerIndex ? 1 : 0), finished: true };
    }).sort((a, b) => (b.score ?? 0) - (a.score ?? 0));
    const resultGuesses = Object.values(guesses).map((guess) => ({ name: guess.name, correct: guess.choice === activeRound.answerIndex }));
    roundActiveRef.current = false;
    setPlayers(ranked);
    broadcast({ type: "leaderboard", players: ranked });
    const result = { word: activeRound.word, guesses: resultGuesses };
    setDrawResults(result);
    setDrawPhase("results");
    broadcast({ type: "draw-results", players: ranked, ...result });
  }

  function recordDrawGuess(guess: GuessRecord) {
    if (roleRef.current !== "host" || !drawRoundRef.current) return;
    const current = drawGuessesRef.current;
    if (current[guess.id]) return;
    const next = { ...current, [guess.id]: guess };
    drawGuessesRef.current = next;
    setDrawGuesses(next);
    const expected = playersRef.current.filter((player) => player.id !== drawRoundRef.current?.artistId).length;
    if (expected > 0 && Object.keys(next).length >= expected) finishDrawRound(next);
  }

  function handleHostMessage(data: unknown) {
    const message = data as Message;
    if (!message || typeof message !== "object") return;
    if (message.type === "join") {
      setPlayers((current) => {
        if (current.some((player) => player.id === message.id)) return current;
        if (roundActiveRef.current) {
          connectionsRef.current.get(message.id)?.send({ type: "error", message: "الجولة بدأت بالفعل. استنى الجولة الجاية حتى تنضم." });
          connectionsRef.current.get(message.id)?.close();
          return current;
        }
        if (current.length >= 8) {
          const connection = connectionsRef.current.get(message.id);
          connection?.send({ type: "error", message: "الغرفة ممتلئة. الحد الأقصى 8 لاعبين." });
          connection?.close();
          return current;
        }
        const reset = current.map((player) => ({ ...player, score: undefined, correct: undefined, finished: false }));
        const next = [...reset, { id: message.id, name: message.name || "لاعب" }];
        return next;
      });
    }
    if (message.type === "draw-image" && drawRoundRef.current?.artistId !== peerRef.current?.id) {
      setDrawImage(message.image);
      setDrawPhase("guess");
      broadcast({ type: "draw-image", image: message.image });
    }
    if (message.type === "draw-guess") recordDrawGuess({ id: message.id, name: message.name, choice: message.choice });
    if (message.type === "draw-cancel") resetDraw();
    if (message.type === "result") {
      setPlayers((current) => {
        const next = current.map((player) => player.id === message.id ? { ...player, name: message.name, score: message.score, correct: message.correct, finished: true } : player);
        const ranked = [...next].sort((a, b) => (b.score ?? -1) - (a.score ?? -1));
        if (ranked.length && ranked.every((player) => player.finished)) roundActiveRef.current = false;
        broadcast({ type: "leaderboard", players: ranked });
        return ranked;
      });
    }
  }

  function handleGuestMessage(data: unknown) {
    const message = data as Message;
    if (!message || typeof message !== "object") return;
    if (message.type === "welcome" || message.type === "roster" || message.type === "leaderboard") {
      setPlayers(message.players);
      setConnected(true);
      setStatus("متصل بالغرفة. استنى المضيف يبدأ الجولة.");
    }
    if (message.type === "draw-start") {
      const active: DrawRound = { artistId: message.artistId, artistName: message.artistName, word: message.word, options: message.options, answerIndex: -1 };
      setDrawRound(active);
      drawRoundRef.current = active;
      setDrawImage("");
      setDrawGuesses({});
      drawGuessesRef.current = {};
      setDrawResults(null);
      setDrawPhase(message.artistId === peerRef.current?.id ? "artist" : "waiting");
      setDrawTimeLeft(30);
      setDrawHasInk(false);
    }
    if (message.type === "draw-image") {
      setDrawImage(message.image);
      setDrawPhase(drawRoundRef.current?.artistId === peerRef.current?.id ? "waiting" : "guess");
    }
    if (message.type === "draw-results") {
      setPlayers(message.players);
      setDrawResults({ word: message.word, guesses: message.guesses });
      setDrawPhase("results");
    }
    if (message.type === "draw-cancel") resetDraw();
    if (message.type === "start") {
      setStatus("بدأت الجولة! بالتوفيق 🔥");
      onStart({ challenges: message.challenges, twistRule: message.twistRule, twistRound: message.twistRound });
    }
    if (message.type === "error") setError(message.message);
  }

  function createRoom() {
    cleanRoom();
    setError("");
    const roomCode = String(Math.floor(10000 + Math.random() * 90000));
    const peer = new Peer(`twist-${roomCode}`);
    peerRef.current = peer;
    setRole("host");
    setCode(roomCode);
    setStatus("جاري إنشاء الغرفة...");
    peer.on("open", () => {
      setConnected(true);
      setPlayers([{ id: peer.id, name: nickname.trim() || "المضيف" }]);
      setStatus("غرفتك جاهزة. شارك الرمز مع أصدقائك.");
    });
    peer.on("connection", (connection) => {
      connectionsRef.current.set(connection.peer, connection);
      connection.on("data", handleHostMessage);
      connection.on("close", () => {
        connectionsRef.current.delete(connection.peer);
        setPlayers((current) => current.filter((player) => player.id !== connection.peer));
      });
    });
    peer.on("error", (event) => {
      setError(event.type === "unavailable-id" ? "هذا الرمز مستخدم. جرّب إنشاء غرفة جديدة." : "تعذر إنشاء الغرفة. تأكد من اتصال الإنترنت وحاول مجدداً.");
      setConnected(false);
    });
  }

  function joinRoom() {
    const normalized = joinCode.replace(/\D/g, "").slice(0, 5);
    if (normalized.length !== 5) {
      setError("اكتب رمز الغرفة المكوّن من 5 أرقام.");
      return;
    }
    cleanRoom();
    setError("");
    const peer = new Peer();
    peerRef.current = peer;
    setRole("guest");
    setCode(normalized);
    setStatus("جاري الاتصال بالغرفة...");
    peer.on("open", () => {
      const connection = peer.connect(`twist-${normalized}`, { reliable: true });
      connectionsRef.current.set(`host-${normalized}`, connection);
      connection.on("open", () => {
        setConnected(true);
        connection.send({ type: "join", id: peer.id, name: nickname.trim() || "لاعب" });
        setStatus("تم الاتصال. جاري انتظار المضيف...");
      });
      connection.on("data", handleGuestMessage);
      connection.on("error", () => setError("انقطع الاتصال بالغرفة."));
      connection.on("close", () => {
        setConnected(false);
        setError("أغلق المضيف الغرفة أو انقطع الاتصال.");
      });
    });
    peer.on("error", () => {
      setError("ما قدرنا نوصل للغرفة. تأكد من الرمز وأن المضيف فاتح الغرفة.");
    });
  }

  function startDrawGuess() {
    if (role !== "host" || players.length < 2 || roundActiveRef.current) return;
    roundActiveRef.current = true;
    setPlayers((current) => current.map((player) => ({ ...player, score: undefined, correct: undefined, finished: false })));
    const artist = players[Math.floor(Math.random() * players.length)];
    const words = ["بيت", "قطة", "شمس", "سيارة", "شجرة", "سمكة", "تفاحة", "طائرة", "مفتاح", "قمر", "كتاب", "ساعة"];
    const word = words[Math.floor(Math.random() * words.length)];
    const options = [word, ...words.filter((item) => item !== word).sort(() => Math.random() - 0.5).slice(0, 3)].sort(() => Math.random() - 0.5);
    const active: DrawRound = { artistId: artist.id, artistName: artist.name, word, options, answerIndex: options.indexOf(word) };
    setDrawRound(active);
    drawRoundRef.current = active;
    setDrawImage("");
    setDrawGuesses({});
    drawGuessesRef.current = {};
    setDrawResults(null);
    setDrawPhase(artist.id === peerRef.current?.id ? "artist" : "waiting");
    setDrawTimeLeft(30);
    setDrawHasInk(false);
    connectionsRef.current.forEach((connection) => {
      if (connection.open) connection.send({ type: "draw-start", artistId: artist.id, artistName: artist.name, word: connection.peer === artist.id ? word : "", options });
    });
  }

  function canvasPoint(event: ReactPointerEvent<HTMLCanvasElement>) {
    const rect = event.currentTarget.getBoundingClientRect();
    return { x: (event.clientX - rect.left) * (event.currentTarget.width / rect.width), y: (event.clientY - rect.top) * (event.currentTarget.height / rect.height) };
  }

  function beginCanvas(event: ReactPointerEvent<HTMLCanvasElement>) {
    if (drawPhase !== "artist") return;
    event.currentTarget.setPointerCapture(event.pointerId);
    drawingRef.current = true;
    setDrawHasInk(true);
    lastPointRef.current = canvasPoint(event);
  }

  function moveCanvas(event: ReactPointerEvent<HTMLCanvasElement>) {
    if (!drawingRef.current || !lastPointRef.current) return;
    const context = event.currentTarget.getContext("2d");
    if (!context) return;
    const point = canvasPoint(event);
    context.beginPath();
    context.moveTo(lastPointRef.current.x, lastPointRef.current.y);
    context.lineTo(point.x, point.y);
    context.strokeStyle = "#f8fafc";
    context.lineWidth = 7;
    context.lineCap = "round";
    context.lineJoin = "round";
    context.stroke();
    lastPointRef.current = point;
  }

  function endCanvas() { drawingRef.current = false; lastPointRef.current = null; }

  function clearCanvas() {
    const canvas = drawCanvasRef.current;
    const context = canvas?.getContext("2d");
    if (canvas && context) context.clearRect(0, 0, canvas.width, canvas.height);
    setDrawHasInk(false);
  }

  function submitDrawing(force = false) {
    if (drawPhase !== "artist" || (!drawHasInk && !force)) return;
    const image = drawCanvasRef.current?.toDataURL("image/png");
    if (!image) return;
    setDrawImage(image);
    setDrawPhase("waiting");
    broadcast({ type: "draw-image", image });
  }

  function submitDrawGuess(choice: number) {
    if (drawPhase !== "guess" || !drawRound) return;
    const guess = { id: peerRef.current?.id ?? "player", name: nickname.trim() || "لاعب", choice };
    if (role === "host") {
      const expected = playersRef.current.filter((player) => player.id !== drawRound.artistId).length;
      const willFinish = Object.keys(drawGuessesRef.current).length + 1 >= expected;
      recordDrawGuess(guess);
      if (!willFinish) setDrawPhase("submitted");
    } else {
      broadcast({ type: "draw-guess", ...guess });
      setDrawPhase("submitted");
    }
  }

  function cancelDrawGame() {
    if (role === "host") broadcast({ type: "draw-cancel" });
    resetDraw();
  }

  useEffect(() => {
    if (drawPhase !== "artist") return;
    setDrawTimeLeft(30);
    const timer = window.setInterval(() => setDrawTimeLeft((value) => Math.max(0, value - 1)), 1000);
    return () => window.clearInterval(timer);
  }, [drawPhase]);

  useEffect(() => {
    if (drawPhase === "artist" && drawTimeLeft === 0) submitDrawing(true);
  }, [drawPhase, drawTimeLeft]);

  useEffect(() => {
    if (drawPhase !== "artist") return;
    const canvas = drawCanvasRef.current;
    const context = canvas?.getContext("2d");
    if (canvas && context) context.clearRect(0, 0, canvas.width, canvas.height);
  }, [drawRound, drawPhase]);

  function startRoomGame() {
    if (role !== "host" || players.length < 2 || roundActiveRef.current) return;
    roundActiveRef.current = true;
    setPlayers((current) => current.map((player) => ({ ...player, score: undefined, correct: undefined, finished: false })));
    const payload = makeRound();
    broadcast({ type: "start", ...payload });
    onStart(payload);
  }

  if (!open) return null;

  return (
    <section className="room-screen">
      <div className="room-card">
        <div className="room-heading"><span className="room-kicker">TWIST MULTIPLAYER</span><h2>اللعب مع الأصحاب</h2><p>غرف خاصة من 2 إلى 8 لاعبين، وكل واحد يلعب جولته وبعدين نقارن النتائج.</p></div>
        {drawRound && drawPhase !== "lobby" ? <div className="draw-game-panel">
          <div className="draw-game-top"><span>🎨 تحدي الرسم والتخمين</span><small>{drawPhase === "artist" ? `باقي ${drawTimeLeft} ثانية` : `الفنان: ${drawRound.artistName}`}</small></div>
          {drawPhase === "artist" && <><h3>ارسم: <strong>{drawRound.word}</strong></h3><p>ارسم بإصبعك وخلي أصحابك يخمنوا الكلمة. ممنوع تكتب حروف!</p><canvas ref={drawCanvasRef} className="room-draw-canvas" width={720} height={360} onPointerDown={beginCanvas} onPointerMove={moveCanvas} onPointerUp={endCanvas} onPointerCancel={endCanvas} /><div className="draw-controls"><button onClick={clearCanvas}>مسح</button><button onClick={() => submitDrawing()} disabled={!drawHasInk}>خلصت الرسم</button></div></>}
          {drawPhase === "waiting" && <div className="draw-waiting">{drawImage ? <img src={drawImage} alt="رسمة اللاعب" /> : <p>الفنان عم يرسم… استنوا شوي!</p>}</div>}
          {drawPhase === "guess" && <><p>خمن شو الرسمة؟</p><img className="draw-guess-image" src={drawImage} alt="رسمة للتخمين" /><div className="draw-guess-options">{drawRound.options.map((option, index) => <button key={option} onClick={() => submitDrawGuess(index)}>{option}</button>)}</div></>}
          {drawPhase === "submitted" && <p className="draw-waiting">تم تسجيل تخمينك. استنى باقي اللاعبين…</p>}
          {drawPhase === "results" && drawResults && <div className="draw-results"><h3>الكلمة كانت: <strong>{drawResults.word}</strong></h3>{drawResults.guesses.map((guess, index) => <p key={`${guess.name}-${index}`}>{guess.correct ? "✓" : "×"} {guess.name} — {guess.correct ? "صح! +100" : "مش صح"}</p>)}<button onClick={cancelDrawGame}>العودة للغرفة</button></div>}
          {drawPhase !== "results" && role === "host" && <button className="room-back" onClick={cancelDrawGame}>إلغاء التحدي والعودة</button>}
        </div> : !role ? <div className="room-actions">
          <button onClick={createRoom}>إنشاء غرفة جديدة</button>
          <div className="room-join"><input value={joinCode} onChange={(event) => setJoinCode(event.target.value.replace(/\D/g, "").slice(0, 5))} placeholder="رمز الغرفة (5 أرقام)" inputMode="numeric" maxLength={5} /><button onClick={joinRoom}>انضمام</button></div>
          <button className="room-back" onClick={onClose}>رجوع</button>
        </div> : <div className="room-lobby">
          <div className="room-code"><small>رمز الغرفة</small><strong>{code}</strong><button onClick={() => navigator.clipboard?.writeText(code)}>نسخ الرمز</button></div>
          <p className="room-status">{status}</p>
          {error && <p className="room-error">{error}</p>}
          <div className="room-player-list"><strong>اللاعبون ({players.length}/8)</strong>{players.map((player, index) => <div className="room-player" key={player.id}><span>{index === 0 ? "👑" : "🎮"} {player.name}</span><small>{player.finished ? `${player.score ?? 0} نقطة` : "جاهز"}</small></div>)}</div>
          {role === "host" && <><button className="room-start" onClick={startRoomGame} disabled={!connected || players.length < 2 || roundActiveRef.current}>ابدأ جولة التحديات ({players.length}/8)</button><button className="room-draw-start" onClick={startDrawGuess} disabled={!connected || players.length < 2 || roundActiveRef.current}>تحدي الرسم والتخمين 🎨</button></>}
          {role === "guest" && <p className="room-wait">المضيف رح يبدأ الجولة لما الكل يكون جاهز.</p>}
          <button className="room-back" onClick={() => { cleanRoom(); onClose(); }}>مغادرة الغرفة</button>
        </div>}
        {error && !role && <p className="room-error">{error}</p>}
        <small className="room-footnote">الاتصال مباشر بين الأجهزة عبر WebRTC. لا تشارك رمز الغرفة إلا مع أصدقائك.</small>
      </div>
    </section>
  );
}

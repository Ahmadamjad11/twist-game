import { useEffect, useRef, useState } from "react";
import type { PointerEvent as ReactPointerEvent } from "react";
import Peer, { type DataConnection } from "peerjs";
import type { Challenge, TwistRule } from "./App";

export type RoomStartPayload = { challenges: Challenge[]; twistRule: TwistRule; twistRound: number };
export type RoomPlayer = { id: string; name: string; score?: number; correct?: number; finished?: boolean };
type Player = RoomPlayer;
type DrawRound = { word: string };
type GuessRecord = { id: string; name: string; answer: string };
type DrawGuessResult = { name: string; artistName: string; answer: string; correct: boolean };
type LiarClue = { id: string; clue: string; label: string };
type LiarResultRow = { id: string; name: string; clue: string; votes: number; spy: boolean; points: number };
type Message =
  | { type: "join"; id: string; name: string }
  | { type: "welcome"; id: string; name: string; players: Player[] }
  | { type: "roster"; players: Player[] }
  | ({ type: "start" } & RoomStartPayload)
  | { type: "result"; id: string; name: string; score: number; correct: number }
  | { type: "leaderboard"; players: Player[] }
  | { type: "draw-start"; word: string }
  | { type: "draw-image"; id: string; name: string; image: string }
  | { type: "draw-assignment"; image: string }
  | { type: "draw-guess"; id: string; name: string; answer: string }
  | { type: "draw-results"; players: Player[]; guesses: DrawGuessResult[] }
  | { type: "draw-cancel" }
  | { type: "liar-private"; word: string }
  | { type: "liar-clue"; id: string; name: string; clue: string }
  | { type: "liar-clues"; clues: LiarClue[] }
  | { type: "liar-vote"; id: string; targetId: string }
  | { type: "liar-results"; players: Player[]; rows: LiarResultRow[]; citizenWord: string; spyWord: string; spyName: string }
  | { type: "liar-cancel" }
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
  const [drawGuessText, setDrawGuessText] = useState("");
  const [drawTimeLeft, setDrawTimeLeft] = useState(30);
  const [drawHasInk, setDrawHasInk] = useState(false);
  const [drawGuesses, setDrawGuesses] = useState<Record<string, GuessRecord>>({});
  const [drawResults, setDrawResults] = useState<{ guesses: DrawGuessResult[] } | null>(null);
  const [liarPhase, setLiarPhase] = useState<"lobby" | "clue" | "vote" | "results">("lobby");
  const [liarSecret, setLiarSecret] = useState("");
  const [liarTimeLeft, setLiarTimeLeft] = useState(35);
  const [liarClueText, setLiarClueText] = useState("");
  const [liarSubmitted, setLiarSubmitted] = useState(false);
  const [liarClues, setLiarClues] = useState<LiarClue[]>([]);
  const [liarVote, setLiarVote] = useState("");
  const [liarResults, setLiarResults] = useState<{ rows: LiarResultRow[]; citizenWord: string; spyWord: string; spyName: string } | null>(null);
  const drawCanvasRef = useRef<HTMLCanvasElement | null>(null);
  const drawingRef = useRef(false);
  const lastPointRef = useRef<{ x: number; y: number } | null>(null);
  const drawRoundRef = useRef<DrawRound | null>(null);
  const roleRef = useRef<"host" | "guest" | null>(null);
  const playersRef = useRef<Player[]>([]);
  const drawGuessesRef = useRef<Record<string, GuessRecord>>({});
  const drawImagesRef = useRef<Record<string, { id: string; name: string; image: string }>>({});
  const drawAssignmentsRef = useRef<Record<string, string>>({});
  const drawAnswersRef = useRef<Record<string, string>>({});
  const roundActiveRef = useRef(false);
  const liarPhaseRef = useRef<"lobby" | "clue" | "vote" | "results">("lobby");
  const liarCluesRef = useRef<Record<string, { id: string; name: string; clue: string }>>({});
  const liarVotesRef = useRef<Record<string, string>>({});
  const liarSpyIdRef = useRef("");
  const liarCitizenWordRef = useRef("");
  const liarSpyWordRef = useRef("");
  const liarFinishedRef = useRef(false);
  liarPhaseRef.current = liarPhase;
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
    setDrawGuessText("");
    drawImagesRef.current = {};
    drawAssignmentsRef.current = {};
    drawAnswersRef.current = {};
    setDrawPhase("lobby");
    setDrawGuesses({});
    drawGuessesRef.current = {};
    setDrawResults(null);
    setDrawTimeLeft(30);
    setDrawHasInk(false);
  }

  function resetLiar() {
    liarPhaseRef.current = "lobby";
    setLiarPhase("lobby");
    setLiarSecret("");
    setLiarClueText("");
    setLiarSubmitted(false);
    setLiarClues([]);
    setLiarVote("");
    setLiarResults(null);
    setLiarTimeLeft(35);
    liarCluesRef.current = {};
    liarVotesRef.current = {};
    liarSpyIdRef.current = "";
    liarCitizenWordRef.current = "";
    liarSpyWordRef.current = "";
    liarFinishedRef.current = false;
  }

  function cleanRoom() {
    resetDraw();
    resetLiar();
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

  function normalizeGuess(value: string) {
    return value.trim().toLocaleLowerCase("ar").replace(/[ًٌٍَُِّْـ]/g, "").replace(/[أإآ]/g, "ا").replace(/ة/g, "ه").replace(/\s+/g, " ");
  }

  function finishDrawRound(guesses: Record<string, GuessRecord>) {
    if (roleRef.current !== "host") return;
    const assignments = drawAssignmentsRef.current;
    const images = drawImagesRef.current;
    const answers = drawAnswersRef.current;
    const scoreDelta: Record<string, number> = {};
    const resultGuesses: DrawGuessResult[] = Object.values(guesses).map((guess) => {
      const artistId = assignments[guess.id];
      const correctAnswer = answers[artistId] ?? "";
      const correct = normalizeGuess(guess.answer) === normalizeGuess(correctAnswer);
      if (correct) {
        scoreDelta[guess.id] = (scoreDelta[guess.id] ?? 0) + 1;
        scoreDelta[artistId] = (scoreDelta[artistId] ?? 0) + 1;
      }
      return { name: guess.name, artistName: images[artistId]?.name ?? "لاعب", answer: correctAnswer, correct };
    });
    const ranked = playersRef.current.map((player) => ({
      ...player,
      score: (player.score ?? 0) + (scoreDelta[player.id] ?? 0),
      correct: scoreDelta[player.id] ?? 0,
      finished: true
    })).sort((a, b) => (b.score ?? 0) - (a.score ?? 0));
    roundActiveRef.current = false;
    setPlayers(ranked);
    broadcast({ type: "leaderboard", players: ranked });
    setDrawResults({ guesses: resultGuesses });
    setDrawPhase("results");
    broadcast({ type: "draw-results", players: ranked, guesses: resultGuesses });
  }

  function recordDrawGuess(guess: GuessRecord) {
    if (roleRef.current !== "host" || !drawAssignmentsRef.current[guess.id]) return;
    const current = drawGuessesRef.current;
    if (current[guess.id]) return;
    const next = { ...current, [guess.id]: guess };
    drawGuessesRef.current = next;
    setDrawGuesses(next);
    if (Object.keys(next).length >= Object.keys(drawAssignmentsRef.current).length) finishDrawRound(next);
  }

  function assignDrawings() {
    if (roleRef.current !== "host") return;
    const images = drawImagesRef.current;
    const ids = Object.keys(images);
    if (ids.length < 2) {
      setError("لازم يشارك لاعبان على الأقل بالرسم. جرّبوا مرة ثانية.");
      resetDraw();
      return;
    }
    let shuffled = [...ids];
    for (let attempt = 0; attempt < 40; attempt += 1) {
      shuffled = [...ids].sort(() => Math.random() - 0.5);
      if (shuffled.every((artistId, index) => artistId !== ids[index])) break;
    }
    if (shuffled.some((artistId, index) => artistId === ids[index])) shuffled = [...ids.slice(1), ids[0]];
    const assignments: Record<string, string> = {};
    ids.forEach((guesserId, index) => { assignments[guesserId] = shuffled[index]; });
    drawAssignmentsRef.current = assignments;
    ids.forEach((guesserId) => {
      const artistId = assignments[guesserId];
      const image = images[artistId].image;
      if (guesserId === peerRef.current?.id) {
        setDrawImage(image);
        setDrawGuessText("");
        setDrawPhase("guess");
      setDrawTimeLeft(25);
      } else {
        connectionsRef.current.get(guesserId)?.send({ type: "draw-assignment", image });
      }
    });
  }

  function recordDrawImage(entry: { id: string; name: string; image: string }) {
    if (roleRef.current !== "host" || drawImagesRef.current[entry.id]) return;
    drawImagesRef.current = { ...drawImagesRef.current, [entry.id]: entry };
    if (Object.keys(drawImagesRef.current).length >= playersRef.current.length) assignDrawings();
  }

  const liarWordPairs = [
    ["موز", "تفاح"], ["مطار", "محطة قطار"], ["قهوة", "شاي"], ["بحر", "مسبح"],
    ["عرس", "حفلة تخرج"], ["قطة", "كلب"], ["بيتزا", "برغر"], ["شتاء", "صيف"],
    ["مدرسة", "جامعة"], ["طائرة", "سفينة"], ["مفتاح", "ريموت"], ["طبيب", "ممرض"]
  ];

  function startLiarGame() {
    if (role !== "host" || players.length < 3 || roundActiveRef.current) return;
    roundActiveRef.current = true;
    const pair = liarWordPairs[Math.floor(Math.random() * liarWordPairs.length)];
    const spy = players[Math.floor(Math.random() * players.length)];
    liarCitizenWordRef.current = pair[0];
    liarSpyWordRef.current = pair[1];
    liarSpyIdRef.current = spy.id;
    liarCluesRef.current = {};
    liarVotesRef.current = {};
    liarFinishedRef.current = false;
    setLiarClues([]);
    setLiarResults(null);
    setLiarClueText("");
    setLiarVote("");
    setLiarSubmitted(false);
    setLiarTimeLeft(35);
    const hostId = peerRef.current?.id ?? players[0].id;
    setLiarSecret(spy.id === hostId ? pair[1] : pair[0]);
    liarPhaseRef.current = "clue";
    setLiarPhase("clue");
    setPlayers((current) => current.map((player) => ({ ...player, finished: false })));
    players.forEach((player) => {
      if (player.id !== hostId) connectionsRef.current.get(player.id)?.send({ type: "liar-private", word: player.id === spy.id ? pair[1] : pair[0] });
    });
  }

  function revealLiarClues() {
    if (roleRef.current !== "host" || liarPhaseRef.current !== "clue") return;
    const submitted = Object.values(liarCluesRef.current);
    if (submitted.length < 3) {
      setError("لازم 3 لاعبين على الأقل يرسلوا تلميحهم.");
      cancelLiarGame();
      return;
    }
    const anonymous = [...submitted].sort(() => Math.random() - 0.5).map((item, index) => ({
      id: item.id, clue: item.clue, label: String.fromCharCode(65 + index)
    }));
    setLiarClues(anonymous);
    setLiarVote("");
    setLiarSubmitted(false);
    setLiarTimeLeft(20);
    liarPhaseRef.current = "vote";
    setLiarPhase("vote");
    broadcast({ type: "liar-clues", clues: anonymous });
  }

  function finishLiarRound() {
    if (roleRef.current !== "host" || liarPhaseRef.current !== "vote" || liarFinishedRef.current) return;
    liarFinishedRef.current = true;
    const votes = liarVotesRef.current;
    const counts: Record<string, number> = {};
    Object.values(votes).forEach((targetId) => { counts[targetId] = (counts[targetId] ?? 0) + 1; });
    const spyId = liarSpyIdRef.current;
    const spyVotes = counts[spyId] ?? 0;
    const spyEscaped = spyVotes === 0;
    const clueById = liarCluesRef.current;
    const rows: LiarResultRow[] = playersRef.current.map((player) => {
      const isSpy = player.id === spyId;
      const points = isSpy ? (spyEscaped ? 4 : 0) : (votes[player.id] === spyId ? 2 : 0);
      return { id: player.id, name: player.name, clue: clueById[player.id]?.clue ?? "لم يرسل تلميحاً", votes: counts[player.id] ?? 0, spy: isSpy, points };
    });
    const ranked = playersRef.current.map((player) => {
      const row = rows.find((item) => item.id === player.id);
      return { ...player, score: (player.score ?? 0) + (row?.points ?? 0), correct: row?.points ?? 0, finished: true };
    }).sort((a, b) => (b.score ?? 0) - (a.score ?? 0));
    const spyName = playersRef.current.find((player) => player.id === spyId)?.name ?? "المخادع";
    const result = { rows, citizenWord: liarCitizenWordRef.current, spyWord: liarSpyWordRef.current, spyName };
    setPlayers(ranked);
    setLiarResults(result);
    setLiarPhase("results");
    liarPhaseRef.current = "results";
    roundActiveRef.current = false;
    broadcast({ type: "liar-results", players: ranked, ...result });
  }

  function recordLiarClue(entry: { id: string; name: string; clue: string }) {
    if (roleRef.current !== "host" || liarPhaseRef.current !== "clue" || liarCluesRef.current[entry.id]) return;
    const clue = entry.clue.trim().slice(0, 70);
    if (!clue) return;
    liarCluesRef.current = { ...liarCluesRef.current, [entry.id]: { ...entry, clue } };
    if (Object.keys(liarCluesRef.current).length >= playersRef.current.length) revealLiarClues();
  }

  function recordLiarVote(entry: { id: string; targetId: string }) {
    if (roleRef.current !== "host" || liarPhaseRef.current !== "vote" || liarVotesRef.current[entry.id]) return;
    if (!playersRef.current.some((player) => player.id === entry.targetId)) return;
    liarVotesRef.current = { ...liarVotesRef.current, [entry.id]: entry.targetId };
    if (Object.keys(liarVotesRef.current).length >= playersRef.current.length) finishLiarRound();
  }

  function submitLiarClue() {
    const clue = liarClueText.trim();
    if (liarPhase !== "clue" || liarSubmitted || !clue) return;
    const entry = { id: peerRef.current?.id ?? "player", name: nickname.trim() || "لاعب", clue };
    setLiarSubmitted(true);
    if (role === "host") recordLiarClue(entry);
    else broadcast({ type: "liar-clue", ...entry });
  }

  function submitLiarVote() {
    if (liarPhase !== "vote" || liarSubmitted || !liarVote) return;
    const entry = { id: peerRef.current?.id ?? "player", targetId: liarVote };
    setLiarSubmitted(true);
    if (role === "host") recordLiarVote(entry);
    else broadcast({ type: "liar-vote", ...entry });
  }

  function cancelLiarGame() {
    if (roleRef.current === "host") broadcast({ type: "liar-cancel" });
    resetLiar();
    roundActiveRef.current = false;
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
    if (message.type === "draw-image") recordDrawImage({ id: message.id, name: message.name, image: message.image });
    if (message.type === "draw-guess") recordDrawGuess({ id: message.id, name: message.name, answer: message.answer });
    if (message.type === "liar-clue") recordLiarClue({ id: message.id, name: message.name, clue: message.clue });
    if (message.type === "liar-vote") recordLiarVote({ id: message.id, targetId: message.targetId });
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
    if (message.type === "liar-private") {
      setLiarSecret(message.word);
      setLiarClueText("");
      setLiarSubmitted(false);
      setLiarTimeLeft(35);
      setLiarPhase("clue");
      liarPhaseRef.current = "clue";
    }
    if (message.type === "liar-clues") {
      setLiarClues(message.clues);
      setLiarVote("");
      setLiarSubmitted(false);
      setLiarTimeLeft(20);
      setLiarPhase("vote");
      liarPhaseRef.current = "vote";
    }
    if (message.type === "liar-results") {
      setPlayers(message.players);
      setLiarResults({ rows: message.rows, citizenWord: message.citizenWord, spyWord: message.spyWord, spyName: message.spyName });
      setLiarPhase("results");
      liarPhaseRef.current = "results";
      roundActiveRef.current = false;
    }
    if (message.type === "liar-cancel") {
      resetLiar();
      roundActiveRef.current = false;
    }
    if (message.type === "draw-start") {
      const active: DrawRound = { word: message.word };
      setDrawRound(active);
      drawRoundRef.current = active;
      setDrawImage("");
      setDrawGuessText("");
      setDrawGuesses({});
      drawGuessesRef.current = {};
      setDrawResults(null);
      setDrawPhase("artist");
      setDrawTimeLeft(30);
      setDrawHasInk(false);
    }
    if (message.type === "draw-assignment") {
      setDrawImage(message.image);
      setDrawGuessText("");
      setDrawPhase("guess");
    }
    if (message.type === "draw-results") {
      setPlayers(message.players);
      setDrawResults({ guesses: message.guesses });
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
    setPlayers((current) => current.map((player) => ({ ...player, score: 0, correct: 0, finished: false })));
    const words = ["بيت", "قطة", "شمس", "سيارة", "شجرة", "سمكة", "تفاحة", "طائرة", "مفتاح", "قمر", "كتاب", "ساعة", "نظارة", "مظلة", "دراجة", "فنجان", "حذاء", "ساعة رملية", "بالون", "سلحفاة"];
    const shuffledWords = [...words].sort(() => Math.random() - 0.5);
    const answers: Record<string, string> = {};
    players.forEach((player, index) => { answers[player.id] = shuffledWords[index % shuffledWords.length]; });
    drawAnswersRef.current = answers;
    drawImagesRef.current = {};
    drawAssignmentsRef.current = {};
    drawGuessesRef.current = {};
    setDrawGuesses({});
    setDrawRound({ word: answers[peerRef.current?.id ?? players[0].id] });
    drawRoundRef.current = { word: answers[peerRef.current?.id ?? players[0].id] };
    setDrawImage("");
    setDrawGuessText("");
    setDrawResults(null);
    setDrawPhase("artist");
    setDrawTimeLeft(30);
    setDrawHasInk(false);
    connectionsRef.current.forEach((connection) => {
      if (connection.open) connection.send({ type: "draw-start", word: answers[connection.peer] ?? shuffledWords[0] });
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
    const entry = { id: peerRef.current?.id ?? "player", name: nickname.trim() || "لاعب", image };
    if (role === "host") recordDrawImage(entry);
    else broadcast({ type: "draw-image", ...entry });
  }

  function submitDrawGuess(force = false) {
    if (drawPhase !== "guess" || (!drawGuessText.trim() && !force)) return;
    const guess = { id: peerRef.current?.id ?? "player", name: nickname.trim() || "لاعب", answer: drawGuessText.trim() };
    if (role === "host") recordDrawGuess(guess);
    else broadcast({ type: "draw-guess", ...guess });
    setDrawPhase("submitted");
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
    if (drawPhase !== "guess") return;
    const timer = window.setInterval(() => setDrawTimeLeft((value) => Math.max(0, value - 1)), 1000);
    return () => window.clearInterval(timer);
  }, [drawPhase]);

  useEffect(() => {
    if (drawPhase !== "guess" || drawTimeLeft !== 0) return;
    if (roleRef.current === "host") finishDrawRound(drawGuessesRef.current);
    else submitDrawGuess(true);
  }, [drawPhase, drawTimeLeft]);

  useEffect(() => {
    if (drawPhase !== "artist") return;
    const canvas = drawCanvasRef.current;
    const context = canvas?.getContext("2d");
    if (canvas && context) context.clearRect(0, 0, canvas.width, canvas.height);
  }, [drawRound, drawPhase]);

  useEffect(() => {
    if (liarPhase !== "clue" && liarPhase !== "vote") return;
    const timer = window.setInterval(() => setLiarTimeLeft((value) => Math.max(0, value - 1)), 1000);
    return () => window.clearInterval(timer);
  }, [liarPhase]);

  useEffect(() => {
    if (liarTimeLeft !== 0 || roleRef.current !== "host") return;
    if (liarPhaseRef.current === "clue") revealLiarClues();
    else if (liarPhaseRef.current === "vote") finishLiarRound();
  }, [liarTimeLeft]);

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
        {liarPhase !== "lobby" ? <div className="liar-game-panel">
          <div className="liar-top"><span>🕵️ مين الكذّاب؟</span><strong>{liarPhase === "clue" ? `وقت التلميح: ${liarTimeLeft}ث` : liarPhase === "vote" ? `وقت التصويت: ${liarTimeLeft}ث` : "انكشفت الأوراق"}</strong></div>
          {liarPhase === "clue" && <div className="liar-secret-card">
            <small>كلمتك السرية — لا تفرجيها لحدا!</small><strong>{liarSecret}</strong>
            <p>كل اللاعبين معهم كلمة قريبة من بعض، لكن لاعب واحد معه كلمة مختلفة. اكتب تلميحاً قصيراً يثبت إنك فاهم الكلمة بدون ما تكشفها مباشرة.</p>
            {!liarSubmitted ? <><input value={liarClueText} onChange={(event) => setLiarClueText(event.target.value)} onKeyDown={(event) => { if (event.key === "Enter") submitLiarClue(); }} maxLength={70} placeholder="اكتب تلميحك..." /><button onClick={submitLiarClue} disabled={!liarClueText.trim()}>إرسال التلميح</button></> : <p className="liar-waiting">وصل تلميحك. استنى باقي اللاعبين…</p>}
          </div>}
          {liarPhase === "vote" && <div className="liar-vote-area">
            <h3>مين صاحب الكلمة المختلفة؟</h3><p>اقرأ التلميحات بدون أسماء، وحاول تكتشف مين الكذّاب.</p>
            <div className="liar-clue-list">{liarClues.map((item) => <button key={item.id} className={liarVote === item.id ? "selected" : ""} onClick={() => { if (!liarSubmitted) setLiarVote(item.id); }} disabled={liarSubmitted}><strong>اللاعب {item.label}</strong><span>{item.clue}</span></button>)}</div>
            {!liarSubmitted ? <button className="liar-submit-vote" onClick={submitLiarVote} disabled={!liarVote}>صوّت على الكذّاب</button> : <p className="liar-waiting">تم تسجيل تصويتك بسرية…</p>}
          </div>}
          {liarPhase === "results" && liarResults && <div className="liar-results-area">
            <h3>انكشفت الحقيقة!</h3><p>الكذّاب كان <strong>{liarResults.spyName}</strong>، وكلمته كانت <strong>{liarResults.spyWord}</strong> بينما كلمة البقية <strong>{liarResults.citizenWord}</strong>.</p>
            {liarResults.rows.map((row) => <div className="liar-result-row" key={row.id}><span>{row.spy ? "🕵️" : "🎭"} {row.name} — {row.clue}</span><strong>{row.votes} صوت · +{row.points}</strong></div>)}
            <p className="liar-scoring-note">اكتشاف الكذّاب = نقطتين. هروبه بدون أي صوت = 4 نقاط إله.</p>
            <button onClick={cancelLiarGame}>العودة للغرفة</button>
          </div>}
          {liarPhase !== "results" && role === "host" && <button className="room-back" onClick={cancelLiarGame}>إلغاء الجولة</button>}
        </div> : null}
        {liarPhase !== "lobby" ? null : drawRound && drawPhase !== "lobby" ? <div className="draw-game-panel">
          <div className="draw-game-top"><span>🎨 الكل يرسم بنفس الوقت</span><small>{drawPhase === "artist" ? `باقي ${drawTimeLeft} ثانية` : drawPhase === "guess" ? `باقي ${drawTimeLeft} ثانية للتخمين` : "تحدي جماعي"}</small></div>
          {drawPhase === "artist" && <><h3>ارسم: <strong>{drawRound.word}</strong></h3><p>كل لاعب عنده كلمة سرية مختلفة. ارسمها خلال 30 ثانية بدون كتابة حروف!</p><canvas ref={drawCanvasRef} className="room-draw-canvas" width={720} height={360} onPointerDown={beginCanvas} onPointerMove={moveCanvas} onPointerUp={endCanvas} onPointerCancel={endCanvas} /><div className="draw-controls"><button onClick={clearCanvas}>مسح</button><button onClick={() => submitDrawing()} disabled={!drawHasInk}>إرسال رسمتي</button></div></>}
          {drawPhase === "waiting" && <div className="draw-waiting"><p>وصل رسمك! جاري توزيع الرسومات عشوائياً بدون أسماء أصحابها…</p></div>}
          {drawPhase === "guess" && <><p>وصلتك رسمة لاعب آخر. شو الكلمة اللي رسمها؟</p><img className="draw-guess-image" src={drawImage} alt="رسمة مجهولة للتخمين" /><input className="draw-guess-input" value={drawGuessText} onChange={(event) => setDrawGuessText(event.target.value)} onKeyDown={(event) => { if (event.key === "Enter") submitDrawGuess(); }} placeholder="اكتب تخمينك هون" maxLength={50} /><button className="draw-guess-submit" onClick={() => submitDrawGuess()} disabled={!drawGuessText.trim()}>تأكيد التخمين</button></>}
          {drawPhase === "submitted" && <p className="draw-waiting">تم تسجيل تخمينك. استنى باقي اللاعبين…</p>}
          {drawPhase === "results" && drawResults && <div className="draw-results"><h3>نتائج الرسم والتخمين</h3>{drawResults.guesses.map((guess, index) => <p key={`${guess.name}-${index}`}>{guess.correct ? "✓" : "×"} {guess.name} خمن رسمة {guess.artistName}: <strong>{guess.answer}</strong> — {guess.correct ? "نقطة إلك ونقطة للرسام!" : "ما زبطت هالمرة"}</p>)}<button onClick={cancelDrawGame}>العودة للغرفة</button></div>}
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
          {role === "host" && <><button className="room-start" onClick={startRoomGame} disabled={!connected || players.length < 2 || roundActiveRef.current}>ابدأ جولة التحديات ({players.length}/8)</button><button className="room-draw-start" onClick={startDrawGuess} disabled={!connected || players.length < 2 || roundActiveRef.current}>تحدي الرسم والتخمين 🎨</button><button className="liar-start-button" onClick={startLiarGame} disabled={!connected || players.length < 3 || roundActiveRef.current}>مين الكذّاب؟ 🕵️ <small>3–8 لاعبين</small></button></>}
          {role === "guest" && <p className="room-wait">المضيف رح يبدأ الجولة لما الكل يكون جاهز.</p>}
          <button className="room-back" onClick={() => { cleanRoom(); onClose(); }}>مغادرة الغرفة</button>
        </div>}
        {error && !role && <p className="room-error">{error}</p>}
        <small className="room-footnote">الاتصال مباشر بين الأجهزة عبر WebRTC. لا تشارك رمز الغرفة إلا مع أصدقائك.</small>
      </div>
    </section>
  );
}

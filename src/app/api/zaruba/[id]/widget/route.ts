import { NextRequest, NextResponse } from 'next/server'
import { requireStaff } from '@/lib/auth'
import { updateWidgetStyle } from '@/lib/zaruba'

export const dynamic = 'force-dynamic'

/** Update widget styling (staff only). */
export async function PATCH(
  req: NextRequest,
  { params }: { params: Promise<{ id: string }> },
) {
  const staff = await requireStaff()
  if (!staff) {
    return NextResponse.json({ error: 'Доступ запрещён' }, { status: 403 })
  }
  const { id } = await params

  let body: { accent?: string; bg?: string }
  try {
    body = await req.json()
  } catch {
    return NextResponse.json({ error: 'Неверный формат запроса' }, { status: 400 })
  }

  try {
    await updateWidgetStyle(id, { accent: body.accent, bg: body.bg })
  } catch {
    return NextResponse.json({ error: 'Не удалось сохранить стиль' }, { status: 400 })
  }
  return NextResponse.json({ ok: true })
}

/* ------------------------------------------------------------------ */
/* OBS widget: self-contained HTML page polling the state endpoint.    */
/* ------------------------------------------------------------------ */

function esc(s: string): string {
  return s
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
}

const WIDGET_CSS = `
  :root { --accent: #FFDD00; --bg: #000000; }
  * { margin: 0; padding: 0; box-sizing: border-box; }
  html, body { width: 100%; height: 100%; overflow: hidden; }
  body {
    font-family: 'Chakra Petch', 'Segoe UI', sans-serif;
    background: var(--bg);
    color: #F5F6F8;
    user-select: none;
  }
  .wrap { position: relative; width: 100%; height: 100%; display: flex; }
  .content {
    flex: 1; display: flex; flex-direction: column; justify-content: center;
    gap: 8px; padding: 12px 14px; transition: filter .45s ease;
  }
  .content.dimmed { filter: grayscale(1) brightness(.45); }

  .guilds { display: flex; align-items: stretch; gap: 10px; }
  .guild {
    flex: 1; min-width: 0; border: 1px solid rgba(255,255,255,.14);
    background: rgba(255,255,255,.045); padding: 8px 10px;
  }
  .guild .gname {
    font-size: 17px; font-weight: 700; letter-spacing: .06em;
    text-transform: uppercase; white-space: nowrap; overflow: hidden; text-overflow: ellipsis;
  }
  .guild .gstats {
    margin-top: 3px; font-size: 10.5px; letter-spacing: .04em; color: #9BA2AC;
    white-space: nowrap; overflow: hidden; text-overflow: ellipsis;
  }

  /* Final zaruba: winner glows gold, loser goes gray with a red strike. */
  .guild.winner {
    position: relative; overflow: hidden;
    border-color: #FFD700;
    background:
      linear-gradient(135deg, rgba(255,215,0,.20) 0%, rgba(255,215,0,.06) 46%, rgba(255,150,0,.14) 100%),
      rgba(255,255,255,.03);
    animation: goldPulse 1.9s ease-in-out infinite;
  }
  .guild.winner .gname {
    color: #FFD700;
    text-shadow: 0 0 14px rgba(255,215,0,.45);
  }
  .guild.loser {
    position: relative; overflow: hidden;
    border-color: rgba(255,255,255,.08);
    background: rgba(255,255,255,.015);
  }
  .guild.loser .gname, .guild.loser .gstats { filter: grayscale(1); }
  .guild.loser .gname { color: #8E939B; text-shadow: none; }
  .guild.loser .gstats { color: #6A7078; }
  .guild.loser::after {
    content: ""; position: absolute; left: -6%; top: 50%;
    width: 112%; height: 3px;
    background: #FF2E3E;
    box-shadow: 0 0 10px rgba(255,46,62,.85), 0 0 3px rgba(255,46,62,.9);
    transform: rotate(-8deg);
  }
  @keyframes goldPulse {
    0%, 100% { box-shadow: 0 0 10px rgba(255,215,0,.30), 0 0 22px rgba(255,180,0,.12), inset 0 0 16px rgba(255,215,0,.10); }
    50% { box-shadow: 0 0 24px rgba(255,215,0,.70), 0 0 48px rgba(255,160,0,.30), inset 0 0 24px rgba(255,215,0,.18); }
  }
  .gscore {
    display: flex; align-items: center; gap: 8px;
    font-size: 34px; font-weight: 700; font-variant-numeric: tabular-nums;
  }
  .gscore .sep { color: var(--accent); font-size: 26px; }
  .gscore .num {
    min-width: 44px; text-align: center; padding: 0 6px;
    background: rgba(255,255,255,.07); border: 1px solid rgba(255,255,255,.16);
  }
  .gscore .num.num-gold {
    color: #FFD700; border-color: rgba(255,215,0,.6);
    background: rgba(255,215,0,.10);
    text-shadow: 0 0 16px rgba(255,215,0,.55);
  }
  .gscore .num.num-dim {
    color: #7A808A; border-color: rgba(255,255,255,.10);
    background: rgba(255,255,255,.03);
    text-shadow: none;
  }

  .players { display: flex; align-items: stretch; gap: 8px; }
  .pcard {
    flex: 1; min-width: 0; display: flex; align-items: center; gap: 10px;
    border: 1px solid rgba(255,255,255,.14); background: rgba(255,255,255,.045);
    padding: 8px 10px;
  }
  .pcard.empty { justify-content: center; color: #6A7078; font-size: 12px; letter-spacing: .12em; text-transform: uppercase; }
  .pcard .ava { width: 42px; height: 42px; border-radius: 50%; overflow: hidden; flex-shrink: 0; border: 1px solid rgba(255,255,255,.18); background: #2A2E34; }
  .pcard .ava img { width: 100%; height: 100%; object-fit: cover; }
  .pcard .who { min-width: 0; flex: 1; }
  .pcard .nick {
    font-size: 15px; font-weight: 700; letter-spacing: .04em; text-transform: uppercase;
    white-space: nowrap; overflow: hidden; text-overflow: ellipsis;
  }
  .pcard .sub { margin-top: 2px; font-size: 10px; color: #9BA2AC; letter-spacing: .03em; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
  .pcard .sub b { color: #E8EAEE; font-weight: 600; }
  .pcard .spark { flex-shrink: 0; opacity: .9; }
  .rscore {
    align-self: center; flex-shrink: 0; display: flex; flex-direction: column; align-items: center; gap: 2px;
    padding: 6px 12px; border: 1px solid var(--accent); background: color-mix(in srgb, var(--accent) 12%, transparent);
  }
  .rscore .rnum { font-size: 26px; font-weight: 700; font-variant-numeric: tabular-nums; line-height: 1; }
  .rscore .rlab { font-size: 8.5px; letter-spacing: .22em; text-transform: uppercase; color: var(--accent); }

  .booyah {
    position: absolute; inset: 0; display: none;
    flex-direction: column; align-items: center; justify-content: center; gap: 6px;
    background: radial-gradient(ellipse at center, rgba(10,10,12,.42) 0%, rgba(0,0,0,.86) 100%);
    pointer-events: none;
  }
  .booyah.show { display: flex; }
  .boo-text {
    font-size: 64px; font-weight: 700; font-style: italic; letter-spacing: .04em;
    background: linear-gradient(180deg, #FFF3B0 0%, var(--accent) 55%, #FF8A00 100%);
    -webkit-background-clip: text; background-clip: text; color: transparent;
    text-shadow: 0 0 34px color-mix(in srgb, var(--accent) 55%, transparent);
    animation: booIn .55s cubic-bezier(.16, 1.2, .3, 1) both;
  }
  .boo-winner {
    font-size: 20px; font-weight: 700; letter-spacing: .1em; text-transform: uppercase; color: #22DD55;
    text-shadow: 0 0 18px rgba(34,221,85,.5);
    animation: fadeUp .5s .22s ease-out both;
  }
  .boo-tp {
    font-size: 11.5px; letter-spacing: .06em; color: #FFDD00;
    animation: fadeUp .5s .32s ease-out both;
  }
  @keyframes booIn {
    0% { transform: scale(2.4) rotate(-6deg); opacity: 0; }
    60% { transform: scale(.94) rotate(1deg); opacity: 1; }
    100% { transform: scale(1) rotate(0deg); opacity: 1; }
  }
  @keyframes fadeUp {
    from { transform: translateY(10px); opacity: 0; }
    to { transform: translateY(0); opacity: 1; }
  }

  /* DOMINATING! finale overlay (finished zaruba, persistent). */
  .dominating {
    position: absolute; inset: 0; z-index: 6; display: none;
    flex-direction: column; align-items: center; justify-content: center; gap: 12px;
    background: radial-gradient(ellipse at center, rgba(10,10,12,.88) 0%, rgba(0,0,0,.97) 100%);
    pointer-events: none;
  }
  .dominating.show { display: flex; }
  .dom-text {
    font-size: 92px; font-weight: 700; font-style: italic; letter-spacing: .02em; line-height: 1;
    background: linear-gradient(180deg, #FFF6C2 0%, #FFD700 40%, #FF7A1A 72%, #E01B1B 100%);
    -webkit-background-clip: text; background-clip: text; color: transparent;
    text-shadow: 0 0 40px rgba(255,190,0,.55), 0 0 90px rgba(255,70,0,.32);
    animation: domIn .7s cubic-bezier(.17,.9,.28,1.04) both, domShake .45s .74s ease-out both;
  }
  .dom-guild {
    font-size: 34px; font-weight: 700; letter-spacing: .12em; text-transform: uppercase;
    color: #FFD700; text-shadow: 0 0 24px rgba(255,215,0,.55);
    animation: fadeUp .5s .5s ease-out both;
  }
  .dom-score {
    font-size: 19px; font-weight: 600; letter-spacing: .16em; text-transform: uppercase; color: #C9CED6;
    animation: fadeUp .5s .64s ease-out both;
  }
  .dom-score b { color: #FFD700; font-weight: 700; }
  @keyframes domIn {
    0% { transform: scale(2.6) rotate(-7deg); opacity: 0; filter: blur(16px); }
    55% { transform: scale(.95) rotate(1.6deg); opacity: 1; filter: blur(0); }
    74% { transform: scale(1.05) rotate(-.6deg); }
    100% { transform: scale(1) rotate(0deg); filter: blur(0); }
  }
  @keyframes domShake {
    0%, 100% { transform: translate(0, 0); }
    22% { transform: translate(-7px, 3px); }
    44% { transform: translate(6px, -3px); }
    66% { transform: translate(-4px, 2px); }
    84% { transform: translate(3px, -1px); }
  }
`

function widgetHtml(id: string): string {
  return `<!DOCTYPE html>
<html lang="ru">
<head>
<meta charset="UTF-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>FFCL Виджет зарубы</title>
<link rel="preconnect" href="https://fonts.googleapis.com">
<link href="https://fonts.googleapis.com/css2?family=Chakra+Petch:ital,wght@0,400;0,600;0,700;1,700&display=swap" rel="stylesheet">
<style>${WIDGET_CSS}</style>
</head>
<body>
<div class="wrap">
  <div class="content" id="content">
    <div class="guilds" id="guilds"></div>
    <div class="players" id="players"></div>
  </div>
  <div class="booyah" id="booyah">
    <div class="boo-text">BOOYAH!</div>
    <div class="boo-winner" id="booWinner"></div>
    <div class="boo-tp" id="booTp"></div>
  </div>
  <div class="dominating" id="dominating">
    <div class="dom-text">DOMINATING!</div>
    <div class="dom-guild" id="domGuild"></div>
    <div class="dom-score" id="domScore"></div>
  </div>
</div>
<script>
  const ID = ${JSON.stringify(id)};
  const ROOM_WIN = 4;

  const esc = (s) => String(s ?? "").replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");
  const fmt = (n) => Number(n || 0).toLocaleString("ru-RU");

  const SILHOUETTE =
    '<svg viewBox="0 0 100 100" style="width:100%;height:100%"><circle cx="50" cy="50" r="50" fill="#2A2E34"/><circle cx="50" cy="37" r="16" fill="#5E656F"/><path d="M23 100v-11c0-15 12.1-27 27-27s27 12 27 27v11H23z" fill="#5E656F"/></svg>';

  function sparkline(points, accent) {
    if (!points || points.length < 2) return "";
    const w = 64, h = 26, min = Math.min(...points), max = Math.max(...points);
    const span = max - min || 1;
    const step = w / (points.length - 1);
    const d = points.map((p, i) => (i * step).toFixed(1) + "," + (h - 2 - ((p - min) / span) * (h - 4)).toFixed(1)).join(" ");
    return '<svg class="spark" width="' + w + '" height="' + h + '" viewBox="0 0 ' + w + " " + h + '">' +
      '<polyline points="' + d + '" fill="none" stroke="' + accent + '" stroke-width="1.6" opacity=".85"/></svg>';
  }

  function guildCard(g, side, score, winnerGuildId, status) {
    let cls = "guild";
    if (status === "finished" && winnerGuildId) {
      cls += winnerGuildId === g.id ? " winner" : " loser";
    }
    const wr = g.winrate === null ? "—" : g.winrate + "%";
    return '<div class="' + cls + '">' +
      '<div class="gname">' + esc(g.name) + '</div>' +
      '<div class="gstats">WR ' + wr + ' · ЭЛО ' + fmt(g.avgElo) + ' · СЕРИЯ ' + g.streak + ' · ' + g.membersCount + ' участников</div>' +
      '</div>';
  }

  function playerCard(p, side) {
    if (!p) return '<div class="pcard empty">Комната не открыта</div>';
    const ava = p.hasAvatar
      ? '<img src="/api/players/' + esc(p.id) + '/avatar?v=' + (p.avatarVersion || 0) + '" alt="">'
      : SILHOUETTE;
    const wr = p.winrate === null ? "—" : p.winrate + "%";
    const top = p.rank ? "#" + p.rank : "—";
    return '<div class="pcard">' +
      '<div class="ava">' + ava + '</div>' +
      '<div class="who">' +
        '<div class="nick">' + esc(p.nickname) + '</div>' +
        '<div class="sub">WR <b>' + wr + '</b> · ПОБЕД <b>' + fmt(p.wins) + '</b> · СЕРИЯ <b>' + p.winStreak + '</b> · ТОП <b>' + top + '</b></div>' +
      '</div>' +
      sparkline(p.eloHistory, getAccent()) +
      '</div>';
  }

  function getAccent() { return getComputedStyle(document.documentElement).getPropertyValue("--accent").trim() || "#FFDD00"; }

  let lastRoomKey = null;
  let booTimer = null;

  function showBooyah(winnerName, tpText) {
    const el = document.getElementById("booyah");
    document.getElementById("content").classList.add("dimmed");
    document.getElementById("booWinner").textContent = winnerName;
    const tp = document.getElementById("booTp");
    tp.textContent = tpText || "";
    tp.style.display = tpText ? "block" : "none";
    el.classList.remove("show");
    void el.offsetWidth;
    el.classList.add("show");
    clearTimeout(booTimer);
    booTimer = setTimeout(() => {
      el.classList.remove("show");
      document.getElementById("content").classList.remove("dimmed");
    }, 5200);
  }

  function render(s) {
    const root = document.documentElement;
    root.style.setProperty("--accent", /^#[0-9A-Fa-f]{6}$/.test(s.widget.accent) ? s.widget.accent : "#FFDD00");
    root.style.setProperty("--bg", s.widget.bg === "transparent" ? "transparent" : (s.widget.bg || "#000000"));

    const fin = s.status === "finished" && !!s.winnerGuildId;
    const numClsA = fin ? (s.winnerGuildId === s.guildA.id ? " num-gold" : " num-dim") : "";
    const numClsB = fin ? (s.winnerGuildId === s.guildB.id ? " num-gold" : " num-dim") : "";

    // Re-render only when the markup actually changed, so CSS animations on the
    // cards (gold winner pulse, red strike) are not restarted every poll.
    const gHtml =
      guildCard(s.guildA, "A", s.scoreA, s.winnerGuildId, s.status) +
      '<div class="gscore"><span class="num' + numClsA + '">' + s.scoreA + '</span><span class="sep">:</span><span class="num' + numClsB + '">' + s.scoreB + '</span></div>' +
      guildCard(s.guildB, "B", s.scoreB, s.winnerGuildId, s.status);
    const gEl = document.getElementById("guilds");
    if (gEl.__html !== gHtml) { gEl.innerHTML = gHtml; gEl.__html = gHtml; }

    const pHtml =
      playerCard(s.room.playerA, "A") +
      '<div class="rscore"><div class="rnum">' + s.room.scoreA + '<span style="opacity:.4"> : </span>' + s.room.scoreB + '</div><div class="rlab">РАУНДЫ</div></div>' +
      playerCard(s.room.playerB, "B");
    const pEl = document.getElementById("players");
    if (pEl.__html !== pHtml) { pEl.innerHTML = pHtml; pEl.__html = pHtml; }

    // DOMINATING! finale: persistent overlay while the zaruba is finished.
    const domEl = document.getElementById("dominating");
    if (fin) {
      const wIsA = s.winnerGuildId === s.guildA.id;
      const wGuild = wIsA ? s.guildA : s.guildB;
      const lGuild = wIsA ? s.guildB : s.guildA;
      const wScore = wIsA ? s.scoreA : s.scoreB;
      const lScore = wIsA ? s.scoreB : s.scoreA;
      document.getElementById("domGuild").textContent = wGuild.name;
      document.getElementById("domScore").innerHTML =
        esc(wGuild.name) + ' <b>' + wScore + '</b> : <b>' + lScore + '</b> ' + esc(lGuild.name);
      domEl.classList.add("show");
      pEl.style.display = "none";
      // DOMINATING takes over: kill any room BOOYAH and undim the content.
      clearTimeout(booTimer);
      document.getElementById("booyah").classList.remove("show");
      document.getElementById("content").classList.remove("dimmed");
    } else {
      domEl.classList.remove("show");
      pEl.style.display = "";
    }

    // BOOYAH on room completion — live zaruba only (skipped on the very first
    // load unless the room just ended; never fires once the zaruba is finished).
    if (!fin) {
      const lr = s.lastRoom;
      if (lr) {
        const key = lr.id + "|" + lr.endedAt;
        const fresh = Date.now() - new Date(lr.endedAt).getTime() < 6000;
        if ((lastRoomKey !== null && key !== lastRoomKey) || (lastRoomKey === null && fresh)) {
          showBooyah(
            lr.winnerNickname || findName(s, lr.winnerId),
            lr.tpPlayerId ? "ТП: " + (lr.tpReason || "") : ""
          );
        }
        lastRoomKey = key;
      }
    }
  }

  function findName(s, userId) {
    if (s.room.playerA && s.room.playerA.id === userId) return s.room.playerA.nickname;
    if (s.room.playerB && s.room.playerB.id === userId) return s.room.playerB.nickname;
    return "Победа";
  }

  async function tick() {
    try {
      const res = await fetch("/api/zaruba/" + ID + "/state", { cache: "no-store" });
      if (res.ok) render(await res.json());
    } catch (e) { /* keep last frame */ }
  }

  // Real-time: poll every second through a Web Worker. Worker timers are not
  // throttled in hidden tabs and OBS browser sources, where setInterval is
  // slowed down to a fraction (or once a minute) — that made the widget lag
  // behind the console. Falls back to setInterval if Workers are blocked.
  const POLL_MS = 1000;
  function startPolling() {
    try {
      const src =
        "let t=null;onmessage=(e)=>{if(t===null&&e.data==='start'){t=setInterval(()=>postMessage(0)," +
        POLL_MS +
        ")}};";
      const w = new Worker(URL.createObjectURL(new Blob([src], { type: "text/javascript" })));
      w.onmessage = () => tick();
      w.postMessage("start");
      return;
    } catch (e) {
      setInterval(tick, POLL_MS);
    }
  }

  tick();
  startPolling();
  // Catch up instantly when the page becomes visible again.
  document.addEventListener("visibilitychange", function () {
    if (!document.hidden) tick();
  });
</script>
</body>
</html>`
}

/** OBS widget page (public). */
export async function GET(
  _req: NextRequest,
  { params }: { params: Promise<{ id: string }> },
) {
  const { id } = await params
  return new NextResponse(widgetHtml(id), {
    headers: {
      'Content-Type': 'text/html; charset=utf-8',
      'Cache-Control': 'no-store',
    },
  })
}

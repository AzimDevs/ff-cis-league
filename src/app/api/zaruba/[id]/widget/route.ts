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

  let body: { accent?: string; bg?: string; scale?: number }
  try {
    body = await req.json()
  } catch {
    return NextResponse.json({ error: 'Неверный формат запроса' }, { status: 400 })
  }

  try {
    await updateWidgetStyle(id, {
      accent: body.accent,
      bg: body.bg,
      scale: typeof body.scale === 'number' ? body.scale : undefined,
    })
  } catch {
    return NextResponse.json({ error: 'Не удалось сохранить стиль' }, { status: 400 })
  }
  return NextResponse.json({ ok: true })
}

/* ------------------------------------------------------------------ */
/* OBS widget: self-contained HTML page polling the state endpoint.    */
/*                                                                     */
/* The overlay is composed of SEPARATE widgets, each absolutely        */
/* positioned on a transparent stage:                                  */
/*   guildA / guildB — guild name cards                                */
/*   score           — guild score counter (optional)                  */
/*   playerA/playerB — detailed player cards (independent, draggable)  */
/*   rounds          — room rounds counter (optional)                  */
/*   anim            — BOOYAH! + DOMINATING! overlays (optional)       */
/* Every card is draggable (pointer events), positions and visibility  */
/* persist in localStorage. URL params: ?only=key1,key2 / ?hide=key.   */
/* ------------------------------------------------------------------ */

const WIDGET_CSS = `
  :root {
    --accent: #FFDD00;
    --accent-soft: rgba(255,221,0,.14);
    --accent-mid: rgba(255,221,0,.45);
    --cardbg: rgba(10,11,14,.94);
    --line: rgba(255,255,255,.18);
    --muted: #9BA2AC;
    --bright: #E8EAEE;
    --wscale: 1.25;
    --font-display: 'Russo One', 'Chakra Petch', 'Segoe UI', sans-serif;
  }
  * { margin: 0; padding: 0; box-sizing: border-box; }
  /* 1rem scales with the OBS source width: 1rem = 16px at 1920 (x --wscale). */
  html { font-size: calc(.83333vw * var(--wscale)); }
  html, body { width: 100%; height: 100%; overflow: hidden; background: transparent; }
  body {
    font-family: 'Roboto Condensed', 'Chakra Petch', 'Segoe UI', sans-serif;
    color: #F5F6F8;
    user-select: none; -webkit-user-select: none;
    -webkit-font-smoothing: antialiased;
    text-rendering: optimizeLegibility;
  }
  #stage { position: fixed; inset: 0; }

  /* ----- widget box: dark translucent card, readable over gameplay ----- */
  .wg {
    position: absolute; z-index: 1;
    border: 1px solid var(--line);
    border-top: .14rem solid var(--accent);
    background: var(--cardbg);
    box-shadow: 0 .55rem 1.7rem rgba(0,0,0,.55);
  }
  .wg.drag { cursor: move; touch-action: none; }
  .wg.drag.dragging { cursor: grabbing; }
  .wg.rebuilt .wg-in { animation: wgIn .45s ease-out; }
  .wg-in, .wg-in > * { width: 100%; }
  @keyframes wgIn {
    from { opacity: 0; transform: translateY(.5rem); }
    to { opacity: 1; transform: none; }
  }

  /* corner resize handle: drag it to change the block width */
  .rsz {
    position: absolute; right: 0; bottom: 0; z-index: 3;
    width: 1.6rem; height: 1.6rem;
    cursor: nwse-resize; touch-action: none;
    background: linear-gradient(135deg, transparent 48%, var(--accent) 50%);
    opacity: .45;
  }
  .rsz:hover { opacity: 1; }

  /* default layout (percent coords survive any canvas size) */
  #wg-guildA { left: 9%; top: 4%; width: 32%; }
  #wg-score { left: 43%; top: 4%; width: 14%; }
  #wg-guildB { left: 59%; top: 4%; width: 32%; }
  #wg-playerA { left: 3%; top: 17%; width: 40%; }
  #wg-rounds { left: 45%; top: 17%; width: 10%; }
  #wg-playerB { left: 57%; top: 17%; width: 40%; }

  /* change pop for numbers */
  .pop { animation: popIn .38s cubic-bezier(.2,.85,.3,1.25); }
  @keyframes popIn {
    0% { transform: scale(1); }
    40% { transform: scale(1.28); }
    100% { transform: scale(1); }
  }

  /* ----- guild card ----- */
  .gcard { padding: .7rem .9rem .75rem; }
  .gname {
    font-family: var(--font-display);
    font-size: 1.4rem; font-weight: 400; letter-spacing: .05em; text-transform: uppercase;
    text-shadow: 0 1px 3px rgba(0,0,0,.7);
    white-space: nowrap; overflow: hidden; text-overflow: ellipsis;
  }
  .gstats {
    margin-top: .3rem; font-size: .78rem; letter-spacing: .03em; color: var(--muted);
    white-space: nowrap; overflow: hidden; text-overflow: ellipsis;
  }
  .gstats b { color: var(--bright); font-weight: 600; }
  .gstats.dim { margin-top: .18rem; color: #6A7078; font-size: .7rem; }

  /* final zaruba: winner glows gold, loser goes gray with a red strike */
  .gcard { position: relative; overflow: hidden; }
  .gcard.winner {
    border-color: #FFD700;
    background:
      linear-gradient(135deg, rgba(255,215,0,.20) 0%, rgba(255,215,0,.06) 46%, rgba(255,150,0,.14) 100%),
      var(--cardbg);
    animation: goldPulse 1.9s ease-in-out infinite;
  }
  .gcard.winner .gname { color: #FFD700; text-shadow: 0 0 .9rem rgba(255,215,0,.45); }
  .gcard.loser { border-color: rgba(255,255,255,.08); }
  .gcard.loser .gname, .gcard.loser .gstats { filter: grayscale(1); }
  .gcard.loser .gname { color: #8E939B; text-shadow: none; }
  .gcard.loser .gstats, .gcard.loser .gstats b { color: #6A7078; }
  .gcard.loser::after {
    content: ""; position: absolute; left: -6%; top: 50%;
    width: 112%; height: .2rem;
    background: #FF2E3E;
    box-shadow: 0 0 .65rem rgba(255,46,62,.85), 0 0 .2rem rgba(255,46,62,.9);
    transform: rotate(-8deg);
  }
  @keyframes goldPulse {
    0%, 100% { box-shadow: 0 0 .65rem rgba(255,215,0,.30), 0 0 1.4rem rgba(255,180,0,.12), inset 0 0 1rem rgba(255,215,0,.10); }
    50% { box-shadow: 0 0 1.5rem rgba(255,215,0,.70), 0 0 3rem rgba(255,160,0,.30), inset 0 0 1.5rem rgba(255,215,0,.18); }
  }

  /* ----- score card (guild counter) ----- */
  .scorecard { padding: .7rem .8rem .65rem; text-align: center; }
  .srow { display: flex; align-items: center; justify-content: center; gap: .7rem; }
  .srow .num {
    flex: 1; font-family: var(--font-display); font-size: 2.6rem; font-weight: 400; line-height: 1;
    font-variant-numeric: tabular-nums;
    background: rgba(255,255,255,.07); border: 1px solid rgba(255,255,255,.16);
    padding: .3rem 0 .35rem;
  }
  .srow .sep { color: var(--accent); font-size: 2rem; }
  .num-gold {
    color: #FFD700; border-color: rgba(255,215,0,.6) !important;
    background: rgba(255,215,0,.10) !important;
    text-shadow: 0 0 1rem rgba(255,215,0,.55);
  }
  .num-dim { color: #7A808A; background: rgba(255,255,255,.03) !important; text-shadow: none; }
  .slab { margin-top: .45rem; font-size: .68rem; letter-spacing: .16em; color: var(--muted); text-transform: uppercase; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }

  /* ----- rounds card (room counter) ----- */
  .roundscard { padding: .6rem .6rem .5rem; text-align: center; background: var(--accent-soft); }
  .roundscard .srow .num {
    flex: 1; font-family: var(--font-display); font-size: 1.7rem; font-weight: 400; line-height: 1;
    font-variant-numeric: tabular-nums;
    background: rgba(0,0,0,.4); border: 1px solid rgba(255,255,255,.14);
    padding: .22rem 0 .26rem;
  }
  .roundscard .srow .sep { color: var(--accent); font-size: 1.3rem; }
  .roundscard .slab { margin-top: .4rem; font-size: .6rem; letter-spacing: .22em; color: var(--accent); }

  /* ----- player card ----- */
  .pcard { position: relative; display: flex; align-items: center; gap: .8rem; padding: .7rem .9rem; }
  .pcard.empty {
    justify-content: center; color: #6A7078; font-size: .85rem;
    letter-spacing: .14em; text-transform: uppercase; padding: 1.55rem .9rem;
  }
  .ava {
    width: 3.6rem; height: 3.6rem; border-radius: 50%; overflow: hidden; flex-shrink: 0;
    border: 1px solid rgba(255,255,255,.2); background: #2A2E34;
  }
  .ava img { width: 100%; height: 100%; object-fit: cover; display: block; }
  .pmain { min-width: 0; flex: 1; }
  .prow { display: flex; align-items: baseline; gap: .5rem; min-width: 0; }
  .nick {
    font-family: var(--font-display);
    font-size: 1.25rem; font-weight: 400; letter-spacing: .04em; text-transform: uppercase;
    text-shadow: 0 1px 3px rgba(0,0,0,.7);
    white-space: nowrap; overflow: hidden; text-overflow: ellipsis;
  }
  .psub {
    margin-top: .12rem; font-size: .72rem; color: var(--muted); letter-spacing: .05em;
    white-space: nowrap; overflow: hidden; text-overflow: ellipsis;
  }
  .pgrid { display: flex; gap: .5rem; margin-top: .45rem; }
  .pstat {
    min-width: 3.3rem; padding: .22rem .5rem .3rem; text-align: center;
    background: rgba(255,255,255,.06); border: 1px solid rgba(255,255,255,.1);
  }
  .pstat .pv { display: block; font-size: 1rem; font-weight: 700; line-height: 1.1; font-variant-numeric: tabular-nums; }
  .pstat .pl { display: block; font-size: .56rem; letter-spacing: .14em; color: var(--muted); text-transform: uppercase; margin-top: .1rem; }
  .pstat.hot { border-color: rgba(255,180,60,.55); background: rgba(255,160,40,.12); }
  .pstat.hot .pv { color: #FFB24A; }
  .pright { flex-shrink: 0; display: flex; flex-direction: column; align-items: flex-end; gap: .35rem; }
  .elo { text-align: center; padding: .3rem .6rem .35rem; border: 1px solid var(--accent); background: var(--accent-soft); min-width: 4.2rem; }
  .elo .ev {
    display: block; font-family: var(--font-display); font-size: 1.25rem; font-weight: 400;
    line-height: 1.05; font-variant-numeric: tabular-nums;
  }
  .elo .el { display: block; font-size: .55rem; letter-spacing: .22em; color: var(--accent); margin-top: .05rem; }
  .sparkwrap { height: 1.7rem; opacity: .9; }

  /* room finished: winner card gold, loser card grayed out */
  .pcard.roomwin {
    border-color: rgba(255,215,0,.65);
    box-shadow: 0 0 1.2rem rgba(255,215,0,.28), inset 0 0 1.4rem rgba(255,215,0,.08);
  }
  .pcard.roomwin .nick { color: #FFD700; text-shadow: 0 0 1rem rgba(255,215,0,.45); }
  .pcard.roomlose .nick, .pcard.roomlose .psub, .pcard.roomlose .pgrid,
  .pcard.roomlose .ava, .pcard.roomlose .elo, .pcard.roomlose .sparkwrap {
    filter: grayscale(1); opacity: .5;
  }
  .ribbon {
    position: absolute; top: 0; right: 0; z-index: 2;
    font-family: var(--font-display);
    font-size: .6rem; font-weight: 400; letter-spacing: .18em; text-transform: uppercase;
    padding: .24rem .55rem .26rem; background: #FFD700; color: #141414;
  }

  /* ----- overlays (BOOYAH / DOMINATING) ----- */
  #wg-anim {
    position: fixed; inset: 0; width: auto; z-index: 30;
    border: none; background: transparent; box-shadow: none;
    pointer-events: none;
  }
  .booyah {
    position: absolute; inset: 0; display: none;
    flex-direction: column; align-items: center; justify-content: center; gap: .4rem;
    background: radial-gradient(ellipse at center, rgba(10,10,12,.45) 0%, rgba(0,0,0,.88) 100%);
  }
  .booyah.show { display: flex; }
  .boo-text {
    font-family: var(--font-display);
    font-size: 4rem; font-weight: 400; font-style: normal; letter-spacing: .06em;
    background: linear-gradient(180deg, #FFF3B0 0%, var(--accent) 55%, #FF8A00 100%);
    -webkit-background-clip: text; background-clip: text; color: transparent;
    text-shadow: 0 0 2.1rem var(--accent-mid);
    animation: booIn .55s cubic-bezier(.16, 1.2, .3, 1) both;
  }
  .boo-winner {
    font-family: var(--font-display);
    font-size: 1.25rem; font-weight: 400; letter-spacing: .1em; text-transform: uppercase; color: #22DD55;
    text-shadow: 0 0 1.1rem rgba(34,221,85,.5);
    animation: fadeUp .5s .22s ease-out both;
  }
  .boo-tp {
    font-size: .72rem; letter-spacing: .06em; color: #FFDD00;
    animation: fadeUp .5s .32s ease-out both;
  }
  @keyframes booIn {
    0% { transform: scale(2.4) rotate(-6deg); opacity: 0; }
    60% { transform: scale(.94) rotate(1deg); opacity: 1; }
    100% { transform: scale(1) rotate(0deg); opacity: 1; }
  }
  @keyframes fadeUp {
    from { transform: translateY(.65rem); opacity: 0; }
    to { transform: translateY(0); opacity: 1; }
  }

  .dominating {
    position: absolute; inset: 0; display: none;
    flex-direction: column; align-items: center; justify-content: center; gap: .75rem;
    background: radial-gradient(ellipse at center, rgba(10,10,12,.94) 0%, rgba(0,0,0,.985) 100%);
  }
  .dominating.show { display: flex; }
  .dom-text {
    font-family: var(--font-display);
    font-size: 5.5rem; font-weight: 400; font-style: normal; letter-spacing: .04em; line-height: 1;
    background: linear-gradient(180deg, #FFF6C2 0%, #FFD700 40%, #FF7A1A 72%, #E01B1B 100%);
    -webkit-background-clip: text; background-clip: text; color: transparent;
    text-shadow: 0 0 2.5rem rgba(255,190,0,.55), 0 0 5.6rem rgba(255,70,0,.32);
    animation: domIn .7s cubic-bezier(.17,.9,.28,1.04) both, domShake .45s .74s ease-out both;
  }
  .dom-guild {
    font-family: var(--font-display);
    font-size: 2.1rem; font-weight: 400; letter-spacing: .12em; text-transform: uppercase;
    color: #FFD700; text-shadow: 0 0 1.5rem rgba(255,215,0,.55);
    animation: fadeUp .5s .5s ease-out both;
  }
  .dom-score {
    font-size: 1.2rem; font-weight: 600; letter-spacing: .16em; text-transform: uppercase; color: #C9CED6;
    animation: fadeUp .5s .64s ease-out both;
  }
  .dom-score b { color: #FFD700; font-weight: 700; }
  @keyframes domIn {
    0% { transform: scale(2.6) rotate(-7deg); opacity: 0; filter: blur(1rem); }
    55% { transform: scale(.95) rotate(1.6deg); opacity: 1; filter: blur(0); }
    74% { transform: scale(1.05) rotate(-.6deg); }
    100% { transform: scale(1) rotate(0deg); filter: blur(0); }
  }
  @keyframes domShake {
    0%, 100% { transform: translate(0, 0); }
    22% { transform: translate(-.45rem, .2rem); }
    44% { transform: translate(.4rem, -.2rem); }
    66% { transform: translate(-.25rem, .12rem); }
    84% { transform: translate(.2rem, -.06rem); }
  }

  /* ----- control panel (hidden in OBS until mouse moves / P pressed) ----- */
  #panel {
    position: fixed; top: 14px; right: 14px; z-index: 60; width: 240px;
    background: rgba(10,11,14,.96); border: 1px solid rgba(255,255,255,.18);
    padding: 12px 14px; box-shadow: 0 12px 34px rgba(0,0,0,.6);
    font-size: 13px;
  }
  #panel[hidden] { display: none; }
  #panel .ptitle {
    font-size: 11px; font-weight: 700; letter-spacing: .2em; text-transform: uppercase;
    color: var(--accent); margin-bottom: 8px;
  }
  #panel .prow { display: flex; align-items: center; gap: 8px; padding: 3px 0; cursor: pointer; color: #E8EAEE; }
  #panel .prow input { accent-color: var(--accent); width: 14px; height: 14px; flex-shrink: 0; }
  #panel #posReset {
    margin-top: 8px; width: 100%; background: transparent;
    border: 1px solid rgba(255,255,255,.2); color: #E8EAEE;
    font: inherit; font-size: 11px; padding: 6px; cursor: pointer;
    letter-spacing: .08em; text-transform: uppercase;
  }
  #panel #posReset:hover { border-color: var(--accent); color: var(--accent); }
  #panel .phint { margin-top: 8px; font-size: 10px; line-height: 1.55; color: #8A9098; }
`

function widgetHtml(id: string): string {
  return `<!DOCTYPE html>
<html lang="ru">
<head>
<meta charset="UTF-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>FFCL Виджет зарубы</title>
<link rel="preconnect" href="https://fonts.googleapis.com">
<link href="https://fonts.googleapis.com/css2?family=Russo+One&family=Roboto+Condensed:wght@400;600;700&display=swap" rel="stylesheet">
<style>${WIDGET_CSS}</style>
</head>
<body>
<div id="stage">
  <div class="wg drag" id="wg-guildA" data-w="guildA"><div class="wg-in">
    <div class="gcard" id="guildA-card">
      <div class="gname" id="guildA-name">—</div>
      <div class="gstats" id="guildA-l1">—</div>
      <div class="gstats dim" id="guildA-l2">—</div>
    </div>
  </div><div class="rsz"></div></div>

  <div class="wg drag" id="wg-score" data-w="score"><div class="wg-in">
    <div class="scorecard">
      <div class="srow">
        <span class="num" id="score-a">0</span>
        <span class="sep">:</span>
        <span class="num" id="score-b">0</span>
      </div>
      <div class="slab" id="score-lab">ЗАГРУЗКА…</div>
    </div>
  </div><div class="rsz"></div></div>

  <div class="wg drag" id="wg-guildB" data-w="guildB"><div class="wg-in">
    <div class="gcard" id="guildB-card">
      <div class="gname" id="guildB-name">—</div>
      <div class="gstats" id="guildB-l1">—</div>
      <div class="gstats dim" id="guildB-l2">—</div>
    </div>
  </div><div class="rsz"></div></div>

  <div class="wg drag" id="wg-playerA" data-w="playerA"><div class="wg-in" id="playerA-holder"></div><div class="rsz"></div></div>

  <div class="wg drag" id="wg-rounds" data-w="rounds"><div class="wg-in">
    <div class="roundscard">
      <div class="srow">
        <span class="num" id="rounds-a">0</span>
        <span class="sep">:</span>
        <span class="num" id="rounds-b">0</span>
      </div>
      <div class="slab">РАУНДЫ</div>
    </div>
  </div><div class="rsz"></div></div>

  <div class="wg drag" id="wg-playerB" data-w="playerB"><div class="wg-in" id="playerB-holder"></div><div class="rsz"></div></div>

  <div id="wg-anim" data-w="anim">
    <div class="booyah" id="booyah">
      <div class="boo-text">ПОБЕДА!</div>
      <div class="boo-winner" id="booWinner"></div>
      <div class="boo-tp" id="booTp"></div>
    </div>
    <div class="dominating" id="dominating">
      <div class="dom-text">ПОБЕДА!</div>
      <div class="dom-guild" id="domGuild"></div>
      <div class="dom-score" id="domScore"></div>
    </div>
  </div>
</div>

<div id="panel" hidden>
  <div class="ptitle">Виджеты зарубы</div>
  <label class="prow"><input type="checkbox" data-vis="guildA"><span>Гильдия 1</span></label>
  <label class="prow"><input type="checkbox" data-vis="guildB"><span>Гильдия 2</span></label>
  <label class="prow"><input type="checkbox" data-vis="score"><span>Счёт гильдий</span></label>
  <label class="prow"><input type="checkbox" data-vis="playerA"><span>Игрок 1</span></label>
  <label class="prow"><input type="checkbox" data-vis="playerB"><span>Игрок 2</span></label>
  <label class="prow"><input type="checkbox" data-vis="rounds"><span>Счёт раундов</span></label>
  <label class="prow"><input type="checkbox" data-vis="anim"><span>Анимации победы</span></label>
  <button id="posReset" type="button">Сбросить позиции</button>
  <div class="phint">Перетаскивай карточки мышью, тяни за угол — размер блока. P — панель, R — сброс. Отдельные источники OBS: ?only=playerA</div>
</div>

<script>
  var ID = ${JSON.stringify(id)};
  var ROOM_WIN = 4;
  var KEYS = ["guildA","guildB","score","playerA","playerB","rounds","anim"];

  var params = new URLSearchParams(location.search);
  var onlyParam = params.get("only");
  var hideParam = params.get("hide");

  function lsGet(k) { try { return window.localStorage.getItem(k); } catch (e) { return null; } }
  function lsSet(k, v) { try { window.localStorage.setItem(k, v); } catch (e) {} }

  var POS_KEY = "ffclw:" + ID + ":pos";
  var VIS_KEY = "ffclw:" + ID + ":vis";

  var positions = {};
  try { positions = JSON.parse(lsGet(POS_KEY) || "{}") || {}; } catch (e) { positions = {}; }
  var vis = {};
  try { vis = JSON.parse(lsGet(VIS_KEY) || "{}") || {}; } catch (e) { vis = {}; }

  // URL params are static overrides: ?only=playerA (single-source mode), ?hide=score,rounds
  if (onlyParam) {
    var allow = onlyParam.split(",");
    vis = {};
    KEYS.forEach(function (k) { vis[k] = allow.indexOf(k) >= 0; });
  } else if (hideParam) {
    hideParam.split(",").forEach(function (k) { vis[k] = false; });
  }

  function byId(x) { return document.getElementById(x); }
  function esc(s) { return String(s == null ? "" : s).replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;"); }
  function fmt(n) { return Number(n || 0).toLocaleString("ru-RU"); }

  /* Field-level DOM updates: nothing is touched unless the value changed,
     so CSS animations (gold pulse, pops, ribbons) never restart mid-frame. */
  function setTxt(el, v) { if (el && el.__v !== v) { el.__v = v; el.textContent = v; } }
  function setHtml(el, v) { if (el && el.__v !== v) { el.__v = v; el.innerHTML = v; } }
  function setNum(el, v) {
    if (el && el.__v !== v) {
      el.__v = v; el.textContent = v;
      el.classList.remove("pop"); void el.offsetWidth; el.classList.add("pop");
    }
  }

  var SILHOUETTE =
    '<svg viewBox="0 0 100 100" style="width:100%;height:100%"><circle cx="50" cy="50" r="50" fill="#2A2E34"/><circle cx="50" cy="37" r="16" fill="#5E656F"/><path d="M23 100v-11c0-15 12.1-27 27-27s27 12 27 27v11H23z" fill="#5E656F"/></svg>';

  var curAccent = "#FFDD00";
  var scaleOverride = parseFloat(params.get("scale") || "");
  if (!scaleOverride || scaleOverride < .5 || scaleOverride > 2.5) scaleOverride = 0;

  function sparkline(points, accent) {
    if (!points || points.length < 2) return "";
    var w = 64, h = 26, min = Math.min.apply(null, points), max = Math.max.apply(null, points);
    var span = max - min || 1;
    var step = w / (points.length - 1);
    var d = [];
    for (var i = 0; i < points.length; i++) {
      d.push((i * step).toFixed(1) + "," + (h - 2 - ((points[i] - min) / span) * (h - 4)).toFixed(1));
    }
    return '<svg width="' + w + '" height="' + h + '" viewBox="0 0 ' + w + " " + h + '">' +
      '<polyline points="' + d.join(" ") + '" fill="none" stroke="' + accent + '" stroke-width="1.6" opacity=".85"/></svg>';
  }

  function hexA(hex, a) {
    var m = /^#([0-9A-Fa-f]{6})$/.exec(hex || "");
    if (!m) return "rgba(8,10,12," + a + ")";
    var n = parseInt(m[1], 16);
    return "rgba(" + ((n >> 16) & 255) + "," + ((n >> 8) & 255) + "," + (n & 255) + "," + a + ")";
  }

  var lastBg = "";
  var lastScale = "";
  function applyStyle(w) {
    if (!w) return;
    var acc = /^#[0-9A-Fa-f]{6}$/.test(w.accent) ? w.accent : "#FFDD00";
    curAccent = acc;
    var root = document.documentElement.style;
    root.setProperty("--accent", acc);
    root.setProperty("--accent-soft", hexA(acc, .14));
    root.setProperty("--accent-mid", hexA(acc, .45));
    // Block scale: DB setting (slider on the site) or ?scale= URL override.
    var sc = scaleOverride || (typeof w.scale === "number" && w.scale >= .5 && w.scale <= 2.5 ? w.scale : 1.25);
    if (String(sc) !== lastScale) {
      lastScale = String(sc);
      root.setProperty("--wscale", String(sc));
    }
    if (w.bg !== lastBg) {
      lastBg = w.bg;
      root.setProperty("--cardbg", w.bg === "transparent" ? "rgba(0,0,0,0)" : hexA(w.bg, .94));
    }
  }

  /* ---------- visibility & positions ---------- */
  function applyVis() {
    KEYS.forEach(function (k) {
      var el = byId("wg-" + k);
      if (el) el.style.display = vis[k] === false ? "none" : "";
    });
    var cbs = document.querySelectorAll("#panel input[data-vis]");
    for (var i = 0; i < cbs.length; i++) {
      cbs[i].checked = vis[cbs[i].getAttribute("data-vis")] !== false;
    }
  }
  function saveVis() { lsSet(VIS_KEY, JSON.stringify(vis)); }

  function applyPositions() {
    KEYS.forEach(function (k) {
      var el = byId("wg-" + k);
      var p = positions[k];
      if (!el || !p) return;
      if (typeof p.x === "number" && typeof p.y === "number") {
        el.style.left = p.x + "%";
        el.style.top = p.y + "%";
      }
      if (typeof p.w === "number") el.style.width = p.w + "%";
    });
  }
  function savePos() { lsSet(POS_KEY, JSON.stringify(positions)); }
  function resetPositions() {
    positions = {};
    lsSet(POS_KEY, "{}");
    KEYS.forEach(function (k) {
      var el = byId("wg-" + k);
      if (el) { el.style.left = ""; el.style.top = ""; el.style.width = ""; }
    });
  }

  /* ---------- dragging (pointer events; positions in % of the stage) ---------- */
  var stage = byId("stage");
  var drag = null;
  function bindDrag(el) {
    el.addEventListener("pointerdown", function (e) {
      if (e.button !== 0 || e.target.closest("#panel") || e.target.closest(".rsz")) return;
      drag = { el: el, ox: e.clientX - el.offsetLeft, oy: e.clientY - el.offsetTop };
      try { el.setPointerCapture(e.pointerId); } catch (err) {}
      el.classList.add("dragging");
      e.preventDefault();
    });
    el.addEventListener("pointermove", function (e) {
      if (!drag || drag.el !== el) return;
      var r = stage.getBoundingClientRect();
      var xPct = el.offsetWidth / r.width * 100;
      var yPct = el.offsetHeight / r.height * 100;
      var x = (e.clientX - drag.ox) / r.width * 100;
      var y = (e.clientY - drag.oy) / r.height * 100;
      x = Math.max(0, Math.min(100 - xPct, x));
      y = Math.max(0, Math.min(100 - yPct, y));
      el.style.left = x + "%";
      el.style.top = y + "%";
      positions[el.getAttribute("data-w")] = positions[el.getAttribute("data-w")] || {};
      positions[el.getAttribute("data-w")].x = x;
      positions[el.getAttribute("data-w")].y = y;
    });
    function end() {
      if (!drag || drag.el !== el) return;
      drag = null;
      el.classList.remove("dragging");
      savePos();
    }
    el.addEventListener("pointerup", end);
    el.addEventListener("pointercancel", end);
  }

  /* Corner handle: drag to change the block width (persisted too). */
  function bindResize(el) {
    var h = el.querySelector(".rsz");
    if (!h) return;
    var rz = null;
    h.addEventListener("pointerdown", function (e) {
      if (e.button !== 0) return;
      var r = stage.getBoundingClientRect();
      rz = { sx: e.clientX, swPct: el.offsetWidth / r.width * 100 };
      try { h.setPointerCapture(e.pointerId); } catch (err) {}
      e.preventDefault();
      e.stopPropagation();
    });
    h.addEventListener("pointermove", function (e) {
      if (rz === null) return;
      var r = stage.getBoundingClientRect();
      var w = Math.max(8, Math.min(95, rz.swPct + (e.clientX - rz.sx) / r.width * 100));
      el.style.width = w + "%";
      positions[el.getAttribute("data-w")] = positions[el.getAttribute("data-w")] || {};
      positions[el.getAttribute("data-w")].w = w;
    });
    function end() {
      if (rz === null) return;
      rz = null;
      savePos();
    }
    h.addEventListener("pointerup", end);
    h.addEventListener("pointercancel", end);
  }
  KEYS.forEach(function (k) {
    var el = byId("wg-" + k);
    if (!el) return;
    if (el.classList.contains("drag")) { bindDrag(el); bindResize(el); }
  });

  /* ---------- control panel ---------- */
  var panel = byId("panel");
  var panelTimer = null;
  function flashPanel(ms) {
    panel.hidden = false;
    clearTimeout(panelTimer);
    panelTimer = setTimeout(function () { panel.hidden = true; }, ms || 3500);
  }
  if (!onlyParam) {
    document.addEventListener("pointermove", function () { flashPanel(3500); });
    document.addEventListener("keydown", function (e) {
      var k = String(e.key || "").toLowerCase();
      if (k === "p" || k === "з") {
        if (panel.hidden) flashPanel(8000); else panel.hidden = true;
      } else if (k === "r" || k === "к") {
        resetPositions();
      }
    });
  }
  var panelCbs = document.querySelectorAll("#panel input[data-vis]");
  for (var ci = 0; ci < panelCbs.length; ci++) {
    panelCbs[ci].addEventListener("change", function () {
      vis[this.getAttribute("data-vis")] = this.checked;
      saveVis();
      applyVis();
    });
  }
  byId("posReset").addEventListener("click", resetPositions);

  /* ---------- renderers ---------- */
  function renderScore(s) {
    var a = byId("score-a"), b = byId("score-b");
    setNum(a, String(s.scoreA));
    setNum(b, String(s.scoreB));
    var fin = s.status === "finished" && !!s.winnerGuildId;
    a.classList.toggle("num-gold", fin && s.winnerGuildId === s.guildA.id);
    a.classList.toggle("num-dim", fin && s.winnerGuildId !== s.guildA.id);
    b.classList.toggle("num-gold", fin && s.winnerGuildId === s.guildB.id);
    b.classList.toggle("num-dim", fin && s.winnerGuildId !== s.guildB.id);
    var f = fmt(s.format);
    setTxt(byId("score-lab"), fin
      ? "ФИНАЛ · " + f + "v" + f
      : "ЭТАП " + s.stage + " · " + f + "v" + f + " · ДО " + f);
  }

  function renderRounds(s) {
    setNum(byId("rounds-a"), String(s.room.scoreA));
    setNum(byId("rounds-b"), String(s.room.scoreB));
  }

  function renderGuild(key, g, s) {
    var fin = s.status === "finished" && !!s.winnerGuildId;
    var card = byId(key + "-card");
    setTxt(byId(key + "-name"), g.name);
    setHtml(byId(key + "-l1"),
      'WR <b>' + (g.winrate === null || g.winrate === undefined ? "—" : g.winrate + "%") + '</b>' +
      ' · ЭЛО <b>' + fmt(g.avgElo) + '</b>' +
      ' · СЕРИЯ <b>' + fmt(g.streak) + '</b>');
    setHtml(byId(key + "-l2"),
      'ЗАРУБЫ <b>' + fmt(g.zarubaWins) + '/' + fmt(g.zarubaTotal) + '</b>' +
      ' · <b>' + fmt(g.membersCount) + '</b> УЧ.');
    card.classList.toggle("winner", fin && s.winnerGuildId === g.id);
    card.classList.toggle("loser", fin && s.winnerGuildId !== g.id);
  }

  function playerSkeletonFull(key) {
    return '<div class="pcard" id="' + key + '-card">' +
      '<div class="ava" id="' + key + '-ava"></div>' +
      '<div class="pmain">' +
        '<div class="prow"><span class="nick" id="' + key + '-nick">—</span></div>' +
        '<div class="psub" id="' + key + '-sub">—</div>' +
        '<div class="pgrid">' +
          '<div class="pstat"><span class="pv" id="' + key + '-wr">—</span><span class="pl">WR</span></div>' +
          '<div class="pstat"><span class="pv" id="' + key + '-wins">—</span><span class="pl">ПОБЕД</span></div>' +
          '<div class="pstat"><span class="pv" id="' + key + '-losses">—</span><span class="pl">ПОРАЖ</span></div>' +
          '<div class="pstat" id="' + key + '-stbox"><span class="pv" id="' + key + '-st">—</span><span class="pl">СЕРИЯ</span></div>' +
        '</div>' +
      '</div>' +
      '<div class="pright">' +
        '<div class="elo"><span class="ev" id="' + key + '-elo">—</span><span class="el">ЭЛО</span></div>' +
        '<div class="sparkwrap" id="' + key + '-spark"></div>' +
      '</div>' +
      '<div class="ribbon" id="' + key + '-rib" style="display:none">ПОБЕДА</div>' +
      '</div>';
  }
  function playerSkeletonEmpty(key) {
    return '<div class="pcard empty" id="' + key + '-card"><div>ОЖИДАНИЕ ПАРЫ</div></div>';
  }

  function renderPlayer(key, p, s) {
    var holder = byId(key + "-holder");
    var box = byId("wg-" + key);
    var pid = p ? p.id : "";
    if (holder.__pid !== pid) {
      holder.__pid = pid;
      holder.innerHTML = p ? playerSkeletonFull(key) : playerSkeletonEmpty(key);
      box.classList.remove("rebuilt"); void box.offsetWidth; box.classList.add("rebuilt");
    }
    if (!p) return;
    setTxt(byId(key + "-nick"), p.nickname);
    setNum(byId(key + "-elo"), fmt(p.elo));
    setTxt(byId(key + "-wr"), p.winrate === null || p.winrate === undefined ? "—" : p.winrate + "%");
    setNum(byId(key + "-wins"), fmt(p.wins));
    setNum(byId(key + "-losses"), fmt(p.losses));
    setNum(byId(key + "-st"), String(p.winStreak || 0));
    var stBox = byId(key + "-stbox");
    if (stBox) stBox.classList.toggle("hot", (p.winStreak || 0) >= 2);
    setTxt(byId(key + "-sub"), (p.rank ? "ТОП #" + p.rank : "ТОП —") + " · УР. " + (p.level || 1));
    setHtml(byId(key + "-spark"), sparkline(p.eloHistory, curAccent));
    setHtml(byId(key + "-ava"), p.hasAvatar
      ? '<img src="/api/players/' + esc(p.id) + '/avatar?v=' + (p.avatarVersion || 0) + '" alt="">'
      : SILHOUETTE);
    // Room finished: winner gold + ribbon, loser grayed.
    var roomFin = s.room.open && (s.room.scoreA >= ROOM_WIN || s.room.scoreB >= ROOM_WIN);
    var mine = key === "playerA" ? s.room.scoreA : s.room.scoreB;
    var card = byId(key + "-card");
    var won = !!(roomFin && mine >= ROOM_WIN);
    var lost = !!(roomFin && mine < ROOM_WIN);
    card.classList.toggle("roomwin", won);
    card.classList.toggle("roomlose", lost);
    var rib = byId(key + "-rib");
    if (rib) rib.style.display = won ? "block" : "none";
  }

  /* ---------- overlays ---------- */
  var lastRoomKey = null;
  var booTimer = null;

  function showBooyah(winnerName, tpText) {
    var el = byId("booyah");
    byId("booWinner").textContent = winnerName;
    var tp = byId("booTp");
    tp.textContent = tpText || "";
    tp.style.display = tpText ? "block" : "none";
    el.classList.remove("show");
    void el.offsetWidth;
    el.classList.add("show");
    clearTimeout(booTimer);
    booTimer = setTimeout(function () { el.classList.remove("show"); }, 5200);
  }

  function findName(s, userId) {
    if (s.room.playerA && s.room.playerA.id === userId) return s.room.playerA.nickname;
    if (s.room.playerB && s.room.playerB.id === userId) return s.room.playerB.nickname;
    return "Победа";
  }

  function renderOverlay(s) {
    var fin = s.status === "finished" && !!s.winnerGuildId;
    var animOn = vis.anim !== false;
    var dom = byId("dominating");
    var boo = byId("booyah");

    if (fin) {
      var wIsA = s.winnerGuildId === s.guildA.id;
      var wGuild = wIsA ? s.guildA : s.guildB;
      var lGuild = wIsA ? s.guildB : s.guildA;
      var wScore = wIsA ? s.scoreA : s.scoreB;
      var lScore = wIsA ? s.scoreB : s.scoreA;
      setTxt(byId("domGuild"), wGuild.name);
      setHtml(byId("domScore"), esc(wGuild.name) + ' <b>' + wScore + '</b> : <b>' + lScore + '</b> ' + esc(lGuild.name));
      if (animOn) {
        if (!dom.classList.contains("show")) {
          dom.classList.remove("show"); void dom.offsetWidth; dom.classList.add("show");
        }
      } else {
        dom.classList.remove("show");
      }
      clearTimeout(booTimer);
      boo.classList.remove("show");
      return;
    }

    dom.classList.remove("show");
    // BOOYAH on room completion — live zaruba only; never on the very first
    // load unless the room just ended (fresh < 6s).
    var lr = s.lastRoom;
    if (lr) {
      var key = lr.id + "|" + lr.endedAt;
      var fresh = Date.now() - new Date(lr.endedAt).getTime() < 6000;
      if (animOn && ((lastRoomKey !== null && key !== lastRoomKey) || (lastRoomKey === null && fresh))) {
        showBooyah(lr.winnerNickname || findName(s, lr.winnerId), lr.tpPlayerId ? "ТП: " + (lr.tpReason || "") : "");
      }
      lastRoomKey = key;
    }
  }

  function render(s) {
    applyStyle(s.widget);
    renderScore(s);
    renderRounds(s);
    renderGuild("guildA", s.guildA, s);
    renderGuild("guildB", s.guildB, s);
    renderPlayer("playerA", s.room && s.room.playerA, s);
    renderPlayer("playerB", s.room && s.room.playerB, s);
    renderOverlay(s);
  }

  async function tick() {
    try {
      var res = await fetch("/api/zaruba/" + ID + "/state", { cache: "no-store" });
      if (res.ok) render(await res.json());
    } catch (e) { /* keep last frame */ }
  }

  // Real-time: poll every second through a Web Worker. Worker timers are not
  // throttled in hidden tabs and OBS browser sources, where setInterval is
  // slowed down to a fraction (or once a minute) — that made the widget lag
  // behind the console. Falls back to setInterval if Workers are blocked.
  var POLL_MS = 1000;
  function startPolling() {
    try {
      var src =
        "let t=null;onmessage=(e)=>{if(t===null&&e.data==='start'){t=setInterval(()=>postMessage(0)," +
        POLL_MS +
        ")}};";
      var w = new Worker(URL.createObjectURL(new Blob([src], { type: "text/javascript" })));
      w.onmessage = function () { tick(); };
      w.postMessage("start");
      return;
    } catch (e) {
      setInterval(tick, POLL_MS);
    }
  }

  applyVis();
  applyPositions();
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

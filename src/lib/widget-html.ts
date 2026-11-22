const WIDGET_CSS = `
  :root {
    --accent: #FFDD00;
    --accent-soft: rgba(255,221,0,.14);
    --accent-mid: rgba(255,221,0,.45);
    --cardbg: rgba(8,10,12,.94);
    --line: rgba(255,255,255,.18);
    --muted: #9BA2AC;
    --bright: #E8EAEE;
    --anim-dur: 600ms;
    --pop-dur: 360ms;
    --font-display: 'Russo One', 'Chakra Petch', 'Segoe UI', sans-serif;
  }
  * { margin: 0; padding: 0; box-sizing: border-box; }
  /* FIXED-PIXEL base: no vw/rem scaling — an OBS source sized exactly
     WxH renders 1:1 (sharp). Scaling is done with CSS zoom, which
     re-rasterizes text instead of stretching pixels. */
  html { font-size: 16px; }
  html, body { width: 100%; height: 100%; overflow: hidden; background: transparent; }
  body {
    font-family: 'Roboto Condensed', 'Chakra Petch', 'Segoe UI', sans-serif;
    color: #F5F6F8;
    user-select: none; -webkit-user-select: none;
    -webkit-font-smoothing: antialiased;
    text-rendering: optimizeLegibility;
    cursor: default;
  }
  body.edit { cursor: move; }
  #stage { position: fixed; inset: 0; }

  /* ----- widget box: dark translucent card, readable over gameplay -----
     Outer .wg keeps the position + px box (w * zoom); the inner .wg-in
     carries CSS zoom, so all content is re-rasterized at full size. */
  .wg {
    position: absolute; z-index: 1;
    font-size: calc(16px * var(--ws, 1));
    border: 1px solid var(--line);
    border-top: .15em solid var(--accent);
    border-radius: var(--border-radius, 6px);
    background: var(--cardbg);
    box-shadow: 0 .55em 1.7em rgba(0,0,0,.55);
  }
  body.edit .wg.dragging { cursor: grabbing; }
  .wg-in, .wg-in > * { width: 100%; }

  /* per-widget animation config (classes set from the stored layout) */
  .wg.rebuilt .wg-in { animation: wgIn var(--anim-dur, 600ms) ease-out; }
  .wg.rebuilt.anim-slide .wg-in { animation: slideIn var(--anim-dur, 600ms) ease-out; }
  .wg.rebuilt.anim-pop .wg-in { animation: popIn var(--anim-dur, 600ms) cubic-bezier(.2,.85,.3,1.25); }
  .wg.rebuilt.anim-fade .wg-in { animation: fadeIn var(--anim-dur, 600ms) ease-out; }
  .wg.rebuilt.anim-bounce .wg-in { animation: bounceIn var(--anim-dur, 600ms) cubic-bezier(.2,.85,.3,1.25); }
  .wg.rebuilt.anim-zoom .wg-in { animation: zoomIn var(--anim-dur, 600ms) ease-out; }
  .wg.rebuilt.anim-tilt .wg-in { animation: tiltIn var(--anim-dur, 600ms) ease-out; }
  .wg.rebuilt.anim-flash { animation: flashCard var(--anim-dur, 600ms) ease-out; }
  .wg.anim-glow { animation: accentGlow var(--glow-speed, 2.8s) ease-in-out infinite; }
  .wg.anim-rgb { animation: rgbGlow var(--rgb-speed, 7s) linear infinite; }
  .pcard.winflash { animation: flashCard var(--anim-dur, 600ms) ease-out; }
  .wg.anim-none, .wg.anim-none *, #wg-anim.anim-none, #wg-anim.anim-none *,
  body.no-anim, body.no-anim * { animation: none !important; }
  @keyframes wgIn {
    from { opacity: 0; transform: translateY(.5em); }
    to { opacity: 1; transform: none; }
  }
  @keyframes flashCard {
    0% { filter: brightness(2.1); }
    100% { filter: brightness(1); }
  }
  @keyframes slideIn {
    from { opacity: 0; transform: translateX(-.8em); }
    to { opacity: 1; transform: none; }
  }
  @keyframes bounceIn {
    0% { opacity: 0; transform: translateY(.6em) scale(.82); }
    65% { opacity: 1; transform: translateY(-.08em) scale(1.03); }
    100% { transform: none; }
  }
  @keyframes zoomIn {
    from { opacity: 0; transform: scale(.78); }
    to { opacity: 1; transform: scale(1); }
  }
  @keyframes tiltIn {
    from { opacity: 0; transform: rotate(-3deg) translateY(.3em); }
    to { opacity: 1; transform: none; }
  }
  @keyframes accentGlow {
    0%, 100% {
      box-shadow: 0 .55em 1.7em rgba(0,0,0,.55), 0 0 var(--glow-soft, 4px) var(--accent-mid);
      filter: drop-shadow(0 0 var(--glow-soft, 4px) var(--accent-mid));
    }
    50% {
      box-shadow: 0 .55em 1.7em rgba(0,0,0,.55), 0 0 var(--glow-strong, 12px) var(--accent-mid);
      filter: drop-shadow(0 0 var(--glow-strong, 12px) var(--accent-mid));
    }
  }
  @keyframes rgbGlow {
    0%, 100% {
      border-color: #ff4868;
      box-shadow: 0 .55em 1.7em rgba(0,0,0,.55), 0 0 var(--rgb-glow, 6px) rgba(255,72,104,.65);
      filter: drop-shadow(0 0 var(--rgb-glow, 6px) rgba(255,72,104,.65));
    }
    25% {
      border-color: #b64dff;
      box-shadow: 0 .55em 1.7em rgba(0,0,0,.55), 0 0 var(--rgb-glow, 6px) rgba(182,77,255,.65);
      filter: drop-shadow(0 0 var(--rgb-glow, 6px) rgba(182,77,255,.65));
    }
    50% {
      border-color: #3d9bff;
      box-shadow: 0 .55em 1.7em rgba(0,0,0,.55), 0 0 var(--rgb-glow, 6px) rgba(61,155,255,.65);
      filter: drop-shadow(0 0 var(--rgb-glow, 6px) rgba(61,155,255,.65));
    }
    75% {
      border-color: #35e58e;
      box-shadow: 0 .55em 1.7em rgba(0,0,0,.55), 0 0 var(--rgb-glow, 6px) rgba(53,229,142,.65);
      filter: drop-shadow(0 0 var(--rgb-glow, 6px) rgba(53,229,142,.65));
    }
  }
  @keyframes textGlow {
    0%, 100% { filter: drop-shadow(0 0 .3em var(--accent)); }
    50% { filter: drop-shadow(0 0 .85em var(--accent)); }
  }
  @keyframes rgbText {
    from { filter: hue-rotate(0deg) drop-shadow(0 0 .45em #ff4868); }
    to { filter: hue-rotate(360deg) drop-shadow(0 0 .45em #ff4868); }
  }

  /* corner resize handle: exists only in the editor (?edit=1), never in OBS */
  .rsz {
    position: absolute; right: 0; bottom: 0; z-index: 3;
    width: 1.7em; height: 1.7em;
    cursor: nwse-resize; touch-action: none;
    background: linear-gradient(135deg, transparent 48%, var(--accent) 50%);
    opacity: .5;
  }
  .rsz:hover { opacity: 1; }
  body:not(.edit) .rsz { display: none !important; }

  /* default composition for 1920x1080 (percent anchors; px boxes come
     from the default config via JS — this CSS is the pre-script fallback) */
  #wg-guildA  { left: 2.5%;  top: 4.6%; }
  #wg-score   { left: 40.8%; top: 4.6%; }
  #wg-guildB  { left: 66.7%; top: 4.6%; }
  #wg-playerA { left: 2.5%;  top: 17.4%; }
  #wg-rounds  { left: 43.3%; top: 18.3%; }
  #wg-playerB { left: 58.2%; top: 17.4%; }

  /* change pop for numbers */
  .pop { animation: popIn var(--pop-dur, 360ms) cubic-bezier(.2,.85,.3,1.25); }
  .pop-fade { animation: fadeIn var(--anim-dur, 600ms) ease-out; }
  .pop-flash { animation: flashTxt var(--anim-dur, 600ms) ease-out; }
  .pop-slide { animation: slideIn var(--anim-dur, 600ms) ease-out; }
  .pop-bounce { animation: bounceIn var(--anim-dur, 600ms) cubic-bezier(.2,.85,.3,1.25); }
  .pop-zoom { animation: zoomIn var(--anim-dur, 600ms) ease-out; }
  .pop-tilt { animation: tiltIn var(--anim-dur, 600ms) ease-out; }
  @keyframes popIn {
    0% { transform: scale(1); }
    40% { transform: scale(1.28); }
    100% { transform: scale(1); }
  }
  @keyframes fadeIn {
    from { opacity: 0; }
    to { opacity: 1; }
  }
  @keyframes flashTxt {
    0% { color: var(--accent); text-shadow: 0 0 .6em var(--accent-mid); }
    100% { filter: none; }
  }

  /* ----- guild card ----- */
  .gcard { padding: .75em .95em .8em; position: relative; overflow: hidden; }
  .gname {
    font-family: var(--font-display);
    font-size: 1.5em; font-weight: 400; letter-spacing: .05em; text-transform: uppercase;
    text-shadow: 0 1px 2px rgba(0,0,0,.7);
    white-space: nowrap; overflow: hidden; text-overflow: ellipsis;
  }
  .gstats {
    margin-top: .32em; font-size: .85em; letter-spacing: .03em; color: var(--muted);
    white-space: nowrap; overflow: hidden; text-overflow: ellipsis;
  }
  .gstats b { color: var(--bright); font-weight: 600; }
  .gstats.dim { margin-top: .2em; color: #6A7078; font-size: .75em; }

  /* final zaruba: winner glows gold, loser goes gray with a red strike */
  .gcard.winner {
    border-color: #FFD700;
    background:
      linear-gradient(135deg, rgba(255,215,0,.20) 0%, rgba(255,215,0,.06) 46%, rgba(255,150,0,.14) 100%),
      var(--cardbg);
    animation: goldPulse 1.9s ease-in-out infinite;
  }
  .gcard.winner .gname { color: #FFD700; text-shadow: 0 0 .9em rgba(255,215,0,.45); }
  .gcard.loser { border-color: rgba(255,255,255,.08); }
  .gcard.loser .gname, .gcard.loser .gstats { filter: grayscale(1); }
  .gcard.loser .gname { color: #8E939B; text-shadow: none; }
  .gcard.loser .gstats, .gcard.loser .gstats b { color: #6A7078; }
  .gcard.loser::after {
    content: ""; position: absolute; left: -6%; top: 50%;
    width: 112%; height: .22em;
    background: #FF2E3E;
    box-shadow: 0 0 .65em rgba(255,46,62,.85), 0 0 .2em rgba(255,46,62,.9);
    transform: rotate(-8deg);
  }
  @keyframes goldPulse {
    0%, 100% { box-shadow: 0 0 .65em rgba(255,215,0,.30), 0 0 1.4em rgba(255,180,0,.12), inset 0 0 1em rgba(255,215,0,.10); }
    50% { box-shadow: 0 0 1.5em rgba(255,215,0,.70), 0 0 3em rgba(255,160,0,.30), inset 0 0 1.5em rgba(255,215,0,.18); }
  }

  /* ----- score card (guild counter) ----- */
  .scorecard { padding: .75em .9em .7em; text-align: center; }
  .srow { display: flex; align-items: center; justify-content: center; gap: .7em; }
  .srow .num {
    flex: 1; font-family: var(--font-display); font-size: 2.7em; font-weight: 400; line-height: 1;
    font-variant-numeric: tabular-nums;
    background: rgba(255,255,255,.07); border: 1px solid rgba(255,255,255,.16);
    padding: .3em 0 .35em;
  }
  .srow .sep { color: var(--accent); font-size: 2.1em; }
  .num-gold {
    color: #FFD700; border-color: rgba(255,215,0,.6) !important;
    background: rgba(255,215,0,.10) !important;
    text-shadow: 0 0 1em rgba(255,215,0,.55);
  }
  .num-dim { color: #7A808A; background: rgba(255,255,255,.03) !important; text-shadow: none; }
  .slab { margin-top: .5em; font-size: .75em; letter-spacing: .16em; color: var(--muted); text-transform: uppercase; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }

  /* ----- rounds card (room counter) ----- */
  .roundscard { padding: .65em .65em .55em; text-align: center; background: var(--accent-soft); }
  .roundscard .srow .num {
    flex: 1; font-family: var(--font-display); font-size: 1.9em; font-weight: 400; line-height: 1;
    font-variant-numeric: tabular-nums;
    background: rgba(0,0,0,.4); border: 1px solid rgba(255,255,255,.14);
    padding: .22em 0 .26em;
  }
  .roundscard .srow .sep { color: var(--accent); font-size: 1.4em; }
  .roundscard .slab { margin-top: .45em; font-size: .68em; letter-spacing: .22em; color: var(--accent); }

  /* ----- player card ----- */
  .pcard { position: relative; display: flex; align-items: center; gap: .85em; padding: .75em .95em; }
  .pcard.empty {
    justify-content: center; color: #6A7078; font-size: .95em;
    letter-spacing: .14em; text-transform: uppercase; padding: 1.7em .95em;
  }
  .ava {
    width: 3.8em; height: 3.8em; border-radius: 50%; overflow: hidden; flex-shrink: 0;
    border: 1px solid rgba(255,255,255,.2); background: #2A2E34;
  }
  .ava img { width: 100%; height: 100%; object-fit: cover; display: block; }
  .pmain { min-width: 0; flex: 1; }
  .prow { display: flex; align-items: baseline; gap: .5em; min-width: 0; }
  .nick {
    font-family: var(--font-display);
    font-size: 1.3em; font-weight: 400; letter-spacing: .04em; text-transform: uppercase;
    text-shadow: 0 1px 2px rgba(0,0,0,.7);
    white-space: nowrap; overflow: hidden; text-overflow: ellipsis;
  }
  .psub {
    display: flex; align-items: center; flex-wrap: wrap; gap: .3em;
    margin-top: .14em; font-size: .8em; color: var(--muted); letter-spacing: .05em;
    min-height: 1em;
  }
  .rank-chip {
    display: inline-flex; align-items: center; justify-content: center; gap: .22em;
    height: 2.25em; min-width: 6.1em; padding: 0 .6em;
    border: 1px solid rgba(0,0,0,.4); border-radius: 999px;
    box-shadow: inset 0 1px 0 rgba(255,255,255,.5), inset 0 -2px 0 rgba(0,0,0,.28), 0 1px 3px rgba(0,0,0,.55);
    font-weight: 700; font-size: 1.08em; line-height: 1; letter-spacing: 0;
  }
  .rank-chip img {
    width: 1.8em; height: 1.8em; flex-shrink: 0;
    object-fit: contain;
  }
  .rank-gold { background: #FFD400; color: #231A00; }
  .rank-silver { background: #F4F6F9; color: #161A20; }
  .rank-bronze { background: #FF8A1E; color: #2B1000; }
  .rank-other { background: #FF2735; color: #2E0509; }
  .level-badge { display: inline-flex; align-items: center; gap: .15em; height: 2.7em; }
  .level-badge img { display: block; width: 2.8em; height: 2.8em; object-fit: contain; }
  .level-badge span { font-size: .8em; font-weight: 700; color: var(--bright); }
  .sub-separator { color: #6A7078; }
  .pgrid { display: flex; flex-wrap: wrap; gap: .5em; margin-top: .5em; }
  .pstat {
    min-width: 3.4em; padding: .24em .55em .32em; text-align: center;
    background: rgba(255,255,255,.06); border: 1px solid rgba(255,255,255,.1);
  }
  .pstat .pv { display: block; font-size: 1.1em; font-weight: 700; line-height: 1.1; font-variant-numeric: tabular-nums; }
  .pstat .pl { display: block; font-size: .62em; letter-spacing: .14em; color: var(--muted); text-transform: uppercase; margin-top: .12em; }
  .pstat.hot { border-color: rgba(255,72,104,.65); background: rgba(255,39,53,.12); }
  .pstat.hot .pv { color: #FF5364; }
  .pstat.streak { min-width: 4.1em; }
  .pright { width: 5.4em; min-width: 5.4em; flex-shrink: 0; display: flex; flex-direction: column; align-items: flex-end; gap: .4em; }
  .elo { text-align: center; padding: .32em .65em .38em; border: 1px solid var(--accent); background: var(--accent-soft); min-width: 4.4em; }
  .elo .ev {
    display: block; font-family: var(--font-display); font-size: 1.3em; font-weight: 400;
    line-height: 1.05; font-variant-numeric: tabular-nums;
  }
  .elo .el { display: block; font-size: .6em; letter-spacing: .22em; color: var(--accent); margin-top: .06em; }
  .sparkwrap { width: 5em; min-width: 5em; height: 2em; opacity: .9; }
  .sparkwrap svg { width: 100%; height: 100%; display: block; }

  /* room finished: winner card gold, loser card grayed out */
  .pcard.roomwin {
    border-color: rgba(255,215,0,.65);
    box-shadow: 0 0 1.2em rgba(255,215,0,.28), inset 0 0 1.4em rgba(255,215,0,.08);
  }
  .pcard.roomwin .nick { color: #FFD700; text-shadow: 0 0 1em rgba(255,215,0,.45); }
  .pcard.roomlose .nick, .pcard.roomlose .psub, .pcard.roomlose .pgrid,
  .pcard.roomlose .ava, .pcard.roomlose .elo, .pcard.roomlose .sparkwrap {
    filter: grayscale(1); opacity: .5;
  }
  .ribbon {
    position: absolute; top: 0; right: 0; z-index: 2;
    font-family: var(--font-display);
    font-size: .65em; font-weight: 400; letter-spacing: .18em; text-transform: uppercase;
    padding: .26em .6em .28em; background: #FFD700; color: #141414;
  }

  /* ----- overlays (ПОБЕДА! per room / final) ----- */
  #wg-anim {
    position: fixed; inset: 0; width: auto; z-index: 30;
    font-size: calc(16px * var(--ws, 1));
    border: none; background: transparent; box-shadow: none;
    pointer-events: none;
  }
  .booyah {
    position: absolute; inset: 0; display: none;
    flex-direction: column; align-items: center; justify-content: center; gap: .5em;
    background: radial-gradient(ellipse at center, rgba(10,10,12,.45) 0%, rgba(0,0,0,.88) 100%);
  }
  .booyah.show { display: flex; }
  .boo-text {
    font-family: var(--font-display);
    font-size: 4.6em; font-weight: 400; font-style: normal; letter-spacing: .06em;
    background: linear-gradient(180deg, #FFF3B0 0%, var(--accent) 55%, #FF8A00 100%);
    -webkit-background-clip: text; background-clip: text; color: transparent;
    text-shadow: 0 0 2.1em var(--accent-mid);
    animation: booIn var(--anim-dur, 600ms) cubic-bezier(.16, 1.2, .3, 1) both;
  }
  .boo-winner {
    font-family: var(--font-display);
    font-size: 1.5em; font-weight: 400; letter-spacing: .1em; text-transform: uppercase; color: #22DD55;
    text-shadow: 0 0 1.1em rgba(34,221,85,.5);
    animation: fadeUp var(--anim-dur, 600ms) .22s ease-out both;
  }
  .boo-tp {
    font-size: .85em; letter-spacing: .06em; color: #FFDD00;
    animation: fadeUp var(--anim-dur, 600ms) .32s ease-out both;
  }
  @keyframes booIn {
    0% { transform: scale(2.4) rotate(-6deg); opacity: 0; }
    60% { transform: scale(.94) rotate(1deg); opacity: 1; }
    100% { transform: scale(1) rotate(0deg); opacity: 1; }
  }
  @keyframes fadeUp {
    from { transform: translateY(.65em); opacity: 0; }
    to { transform: translateY(0); opacity: 1; }
  }

  .dominating {
    position: absolute; inset: 0; display: none;
    flex-direction: column; align-items: center; justify-content: center; gap: .75em;
    background: radial-gradient(ellipse at center, rgba(10,10,12,.94) 0%, rgba(0,0,0,.985) 100%);
  }
  .dominating.show { display: flex; }
  .victory-burst {
    position: absolute;
    inset: 4%;
    opacity: 0;
    background-image:
      radial-gradient(circle, #B9E8FF 0 2px, transparent 3px),
      radial-gradient(circle, #55AFFF 0 2px, transparent 3px),
      radial-gradient(circle, #FFD966 0 2px, transparent 3px),
      radial-gradient(circle, #FFFFFF 0 1px, transparent 2px);
    background-size: 83px 97px, 131px 113px, 173px 139px, 53px 61px;
    background-position: 8px 12px, 41px 27px, 73px 58px, 19px 31px;
    mask-image: radial-gradient(ellipse at center, #000 0%, transparent 76%);
    pointer-events: none;
  }
  .booyah.show .victory-burst,
  .dominating.show .victory-burst {
    animation: victoryBurst 2.4s ease-out both;
  }
  @keyframes victoryBurst {
    0% { opacity: 0; transform: scale(.3) rotate(-8deg); }
    18% { opacity: .95; }
    72% { opacity: .72; }
    100% { opacity: 0; transform: scale(1.25) rotate(8deg); }
  }
  .dom-text {
    font-family: var(--font-display);
    font-size: 6em; font-weight: 400; font-style: normal; letter-spacing: .04em; line-height: 1;
    background: linear-gradient(180deg, #FFF6C2 0%, #FFD700 40%, #FF7A1A 72%, #E01B1B 100%);
    -webkit-background-clip: text; background-clip: text; color: transparent;
    text-shadow: 0 0 2.5em rgba(255,190,0,.55), 0 0 5.6em rgba(255,70,0,.32);
    animation: domIn var(--anim-dur, 600ms) cubic-bezier(.17,.9,.28,1.04) both,
      domShake calc(var(--anim-dur, 600ms) * .75) .74s ease-out both;
  }
  #wg-anim.anim-slide .boo-text, #wg-anim.anim-slide .dom-text {
    animation: slideIn var(--anim-dur, 600ms) ease-out both;
  }
  #wg-anim.anim-pop .boo-text, #wg-anim.anim-pop .dom-text {
    animation: popIn var(--anim-dur, 600ms) cubic-bezier(.2,.85,.3,1.25) both;
  }
  #wg-anim.anim-fade .boo-text, #wg-anim.anim-fade .dom-text {
    animation: fadeIn var(--anim-dur, 600ms) ease-out both;
  }
  #wg-anim.anim-flash .boo-text, #wg-anim.anim-flash .dom-text {
    animation: flashCard var(--anim-dur, 600ms) ease-out both;
  }
  #wg-anim.anim-bounce .boo-text, #wg-anim.anim-bounce .dom-text {
    animation: bounceIn var(--anim-dur, 600ms) cubic-bezier(.2,.85,.3,1.25) both;
  }
  #wg-anim.anim-zoom .boo-text, #wg-anim.anim-zoom .dom-text {
    animation: zoomIn var(--anim-dur, 600ms) ease-out both;
  }
  #wg-anim.anim-tilt .boo-text, #wg-anim.anim-tilt .dom-text {
    animation: tiltIn var(--anim-dur, 600ms) ease-out both;
  }
  #wg-anim.anim-glow .boo-text {
    animation: booIn var(--anim-dur, 600ms) cubic-bezier(.16, 1.2, .3, 1) both,
      textGlow 2.8s ease-in-out infinite;
  }
  #wg-anim.anim-glow .dom-text {
    animation: domIn var(--anim-dur, 600ms) cubic-bezier(.17,.9,.28,1.04) both,
      domShake calc(var(--anim-dur, 600ms) * .75) .74s ease-out both,
      textGlow 2.8s ease-in-out infinite;
  }
  #wg-anim.anim-rgb .boo-text {
    animation: booIn var(--anim-dur, 600ms) cubic-bezier(.16, 1.2, .3, 1) both,
      rgbText 7s linear infinite;
  }
  #wg-anim.anim-rgb .dom-text {
    animation: domIn var(--anim-dur, 600ms) cubic-bezier(.17,.9,.28,1.04) both,
      domShake calc(var(--anim-dur, 600ms) * .75) .74s ease-out both,
      rgbText 7s linear infinite;
  }
  .dom-guild {
    font-family: var(--font-display);
    font-size: 2.3em; font-weight: 400; letter-spacing: .12em; text-transform: uppercase;
    color: #FFD700; text-shadow: 0 0 1.5em rgba(255,215,0,.55);
    animation: fadeUp var(--anim-dur, 600ms) .5s ease-out both;
  }
  .dom-score {
    font-size: 1.3em; font-weight: 600; letter-spacing: .16em; text-transform: uppercase; color: #C9CED6;
    animation: fadeUp var(--anim-dur, 600ms) .64s ease-out both;
  }
  .dom-score b { color: #FFD700; font-weight: 700; }
  .round-win {
    position: absolute;
    inset: 0;
    display: none;
    align-items: center;
    justify-content: center;
    background: radial-gradient(ellipse at center, rgba(5,12,24,.76), rgba(0,0,0,.12) 62%, transparent 76%);
    overflow: hidden;
  }
  .round-win.show { display: flex; }
  .round-win__burst {
    position: absolute;
    inset: 4%;
    opacity: 0;
    background-image:
      radial-gradient(circle, #D9F3FF 0 3px, transparent 4px),
      radial-gradient(circle, #45AEFF 0 2px, transparent 3px),
      radial-gradient(circle, #8B70FF 0 2px, transparent 3px),
      radial-gradient(circle, #FFFFFF 0 1px, transparent 2px);
    background-size: 79px 87px, 113px 103px, 149px 127px, 41px 47px;
    background-position: 6px 11px, 34px 26px, 57px 49px, 13px 22px;
    mask-image: radial-gradient(ellipse at center, #000 0%, transparent 76%);
  }
  .round-win.show .round-win__burst {
    animation: roundBurst 1.8s ease-out both;
  }
  .round-win__content {
    position: relative;
    display: flex;
    flex-direction: column;
    align-items: center;
    gap: .28em;
    padding: .65em 1.3em 1em;
    border: 1px solid rgba(98,185,255,.62);
    background: linear-gradient(135deg, rgba(4,17,35,.92), rgba(7,11,24,.72));
    box-shadow: 0 0 2em rgba(42,151,255,.32), inset 0 0 1.6em rgba(45,133,255,.12);
    text-align: center;
    animation: roundWinEnter .65s cubic-bezier(.15,1.3,.3,1) both;
  }
  .round-win__label {
    color: #A9DCFF;
    font-family: var(--font-display);
    font-size: 1.15em;
    letter-spacing: .3em;
    text-transform: uppercase;
    text-shadow: 0 0 1em rgba(63,169,255,.9);
  }
  .round-win__winner {
    color: #FFFFFF;
    font-family: var(--font-display);
    font-size: 3.2em;
    letter-spacing: .05em;
    text-transform: uppercase;
    text-shadow: 0 .08em .7em rgba(55,157,255,.85);
  }
  .round-win__score {
    color: #C3D7E8;
    font-size: 1.1em;
    letter-spacing: .18em;
  }
  @keyframes roundBurst {
    0% { opacity: 0; transform: scale(.25) rotate(-12deg); }
    20% { opacity: 1; }
    100% { opacity: 0; transform: scale(1.18) rotate(12deg); }
  }
  @keyframes roundWinEnter {
    0% { opacity: 0; transform: translateY(.7em) scale(.72); filter: blur(.3em); }
    70% { opacity: 1; transform: translateY(-.05em) scale(1.04); filter: blur(0); }
    100% { transform: none; }
  }
  #wg-anim.anim-slide .round-win__content { animation: slideIn var(--anim-dur, 600ms) ease-out both; }
  #wg-anim.anim-pop .round-win__content { animation: popIn var(--anim-dur, 600ms) cubic-bezier(.2,.85,.3,1.25) both; }
  #wg-anim.anim-fade .round-win__content { animation: fadeIn var(--anim-dur, 600ms) ease-out both; }
  #wg-anim.anim-flash .round-win__content { animation: flashCard var(--anim-dur, 600ms) ease-out both; }
  #wg-anim.anim-bounce .round-win__content { animation: bounceIn var(--anim-dur, 600ms) cubic-bezier(.2,.85,.3,1.25) both; }
  #wg-anim.anim-zoom .round-win__content { animation: zoomIn var(--anim-dur, 600ms) ease-out both; }
  #wg-anim.anim-tilt .round-win__content { animation: tiltIn var(--anim-dur, 600ms) ease-out both; }
  #wg-anim.anim-glow .round-win__winner { animation: textGlow 2.8s ease-in-out infinite; }
  #wg-anim.anim-rgb .round-win__winner { animation: rgbText 7s linear infinite; }
  @keyframes domIn {
    0% { transform: scale(2.6) rotate(-7deg); opacity: 0; filter: blur(1em); }
    55% { transform: scale(.95) rotate(1.6deg); opacity: 1; filter: blur(0); }
    74% { transform: scale(1.05) rotate(-.6deg); }
    100% { transform: scale(1) rotate(0deg); filter: blur(0); }
  }
  @keyframes domShake {
    0%, 100% { transform: translate(0, 0); }
    22% { transform: translate(-.45em, .2em); }
    44% { transform: translate(.4em, -.2em); }
    66% { transform: translate(-.25em, .12em); }
    84% { transform: translate(.2em, -.06em); }
  }

  /* ----- editor panel (?edit=1 only; invisible in OBS by CSS) ----- */
  #panel {
    position: fixed; top: 12px; right: 12px; z-index: 60; width: 250px;
    background: rgba(10,11,14,.97); border: 1px solid rgba(255,255,255,.2);
    padding: 12px 14px; box-shadow: 0 12px 34px rgba(0,0,0,.6);
    font: 13px/1.4 'Roboto Condensed', sans-serif; color: #E8EAEE;
  }
  #panel[hidden] { display: none; }
  body:not(.edit) #panel { display: none !important; }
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

/**
 * Полная страница OBS-виджета (все карточки на одной прозрачной сцене).
 * BOOT задаёт режим: zaruba (страница конкретной зарубы) или token
 * (стабильная ссылка стримера: live-заруба подхватывается сама, без зарубы
 * висят idle-подписи «Имя гильдии / игрок»). Один и тот же HTML обслуживает
 * обе ссылки и оба состояния.
 */
export function widgetHtml(bootJson: string): string {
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
  <div class="wg" id="wg-guildA" data-w="guildA"><div class="wg-in">
    <div class="gcard" id="guildA-card">
      <div class="gname" id="guildA-name">—</div>
      <div class="gstats" id="guildA-l1">—</div>
      <div class="gstats dim" id="guildA-l2">—</div>
    </div>
  </div><div class="rsz" title="Размер карточки"></div></div>

  <div class="wg" id="wg-score" data-w="score"><div class="wg-in">
    <div class="scorecard">
      <div class="srow">
        <span class="num" id="score-a">0</span>
        <span class="sep">:</span>
        <span class="num" id="score-b">0</span>
      </div>
      <div class="slab" id="score-lab">ЗАГРУЗКА…</div>
    </div>
  </div><div class="rsz" title="Размер карточки"></div></div>

  <div class="wg" id="wg-guildB" data-w="guildB"><div class="wg-in">
    <div class="gcard" id="guildB-card">
      <div class="gname" id="guildB-name">—</div>
      <div class="gstats" id="guildB-l1">—</div>
      <div class="gstats dim" id="guildB-l2">—</div>
    </div>
  </div><div class="rsz" title="Размер карточки"></div></div>

  <div class="wg" id="wg-playerA" data-w="playerA"><div class="wg-in" id="playerA-holder"></div><div class="rsz" title="Размер карточки"></div></div>

  <div class="wg" id="wg-rounds" data-w="rounds"><div class="wg-in">
    <div class="roundscard">
      <div class="srow">
        <span class="num" id="rounds-a">0</span>
        <span class="sep">:</span>
        <span class="num" id="rounds-b">0</span>
      </div>
      <div class="slab">РАУНДЫ</div>
    </div>
  </div><div class="rsz" title="Размер карточки"></div></div>

  <div class="wg" id="wg-playerB" data-w="playerB"><div class="wg-in" id="playerB-holder"></div><div class="rsz" title="Размер карточки"></div></div>

  <div id="wg-anim" data-w="anim">
      <div class="round-win" id="roundWin">
        <div class="round-win__burst"></div>
        <div class="round-win__content">
          <div class="round-win__label">РАУНД ЗАБРАН</div>
          <div class="round-win__winner" id="roundWinner"></div>
          <div class="round-win__score" id="roundScore"></div>
        </div>
      </div>
    <div class="booyah" id="booyah">
        <div class="victory-burst"></div>
      <div class="boo-text">ПОБЕДА!</div>
      <div class="boo-winner" id="booWinner"></div>
      <div class="boo-tp" id="booTp"></div>
    </div>
    <div class="dominating" id="dominating">
      <div class="victory-burst"></div>
      <div class="dom-text">ПОБЕДА!</div>
      <div class="dom-guild" id="domGuild"></div>
      <div class="dom-score" id="domScore"></div>
    </div>
  </div>
</div>

<div id="panel" hidden>
  <div class="ptitle">Редактор виджета</div>
  <label class="prow"><input type="checkbox" data-vis="guildA"><span>Гильдия 1</span></label>
  <label class="prow"><input type="checkbox" data-vis="guildB"><span>Гильдия 2</span></label>
  <label class="prow"><input type="checkbox" data-vis="score"><span>Счёт гильдий</span></label>
  <label class="prow"><input type="checkbox" data-vis="playerA"><span>Игрок 1</span></label>
  <label class="prow"><input type="checkbox" data-vis="playerB"><span>Игрок 2</span></label>
  <label class="prow"><input type="checkbox" data-vis="rounds"><span>Счёт раундов</span></label>
  <label class="prow"><input type="checkbox" data-vis="anim"><span>Анимации победы</span></label>
  <button id="posReset" type="button">Сбросить раскладку</button>
  <div class="phint">Тяни карточку мышью — позиция сохранится на сервере и подхватится в OBS. Уголок карточки — размер (текст растёт вместе с рамкой и остаётся чётким). Тонкая настройка каждой карточки (зум, фон, акцент, анимации) — в панели «Виджет для OBS» на сайте. P — панель, R — сброс. Отдельный источник OBS: ?only=playerA — задай размер источника ровно WxH (показывается в заголовке вкладки).</div>
</div>

<script>
  var BOOT = ${bootJson};
  var ID = BOOT.id;              // id зарубы или токен — только для postMessage
  var TOKEN = BOOT.token || null;
  var PATCH_URL = BOOT.patchUrl || "/api/widget/config";
  var IDLE_BOOT = BOOT.idle || null;
  var ROOM_WIN = 4;
  var KEYS = ["guildA","guildB","score","playerA","playerB","rounds","anim"];

  var params = new URLSearchParams(location.search);
  var onlyParam = params.get("only");
  var hideParam = params.get("hide");
  var onlyList = onlyParam ? onlyParam.split(",") : null;
  var hideList = hideParam ? hideParam.split(",") : null;
  var ONLY = !!(onlyList && onlyList.length);
  var EDIT = params.get("edit") === "1";
  if (EDIT) document.body.classList.add("edit");

  /* Default composition for 1920x1080: percent anchors + fixed px card
     boxes (at zoom 1). The OBS source sized exactly WxH renders 1:1. */
  var DEF_BG = 0.94;
  var DEF = {
    guildA:  { x: 2.5,  y: 4.6,  ws: 1, on: true, w: 360, h: 0, zoom: 1, bgOpacity: DEF_BG, accent: "", borderWidth: 1, borderRadius: 6, glowIntensity: .6, glowSpeed: 2.8, rgbSpeed: 7, anim: "default", animSpeed: 600 },
    guildB:  { x: 66.7, y: 4.6,  ws: 1, on: true, w: 360, h: 0, zoom: 1, bgOpacity: DEF_BG, accent: "", borderWidth: 1, borderRadius: 6, glowIntensity: .6, glowSpeed: 2.8, rgbSpeed: 7, anim: "default", animSpeed: 600 },
    score:   { x: 40.8, y: 4.6,  ws: 1, on: true, w: 220, h: 0, zoom: 1, bgOpacity: DEF_BG, accent: "", borderWidth: 1, borderRadius: 6, glowIntensity: .6, glowSpeed: 2.8, rgbSpeed: 7, anim: "default", animSpeed: 600 },
    playerA: { x: 2.5,  y: 17.4, ws: 1, on: true, w: 440, h: 0, zoom: 1, bgOpacity: DEF_BG, accent: "", borderWidth: 1, borderRadius: 6, glowIntensity: .6, glowSpeed: 2.8, rgbSpeed: 7, anim: "default", animSpeed: 600 },
    playerB: { x: 58.2, y: 17.4, ws: 1, on: true, w: 440, h: 0, zoom: 1, bgOpacity: DEF_BG, accent: "", borderWidth: 1, borderRadius: 6, glowIntensity: .6, glowSpeed: 2.8, rgbSpeed: 7, anim: "default", animSpeed: 600 },
    rounds:  { x: 43.3, y: 18.3, ws: 1, on: true, w: 170, h: 0, zoom: 1, bgOpacity: DEF_BG, accent: "", borderWidth: 1, borderRadius: 6, glowIntensity: .6, glowSpeed: 2.8, rgbSpeed: 7, anim: "default", animSpeed: 600 },
    anim:    { x: 0,    y: 0,    ws: 1, on: true, w: 0,   h: 0, zoom: 1, bgOpacity: DEF_BG, accent: "", borderWidth: 1, borderRadius: 6, glowIntensity: .6, glowSpeed: 2.8, rgbSpeed: 7, anim: "default", animSpeed: 600 }
  };
  var ANIM_TYPES = ["default", "none", "pop", "slide", "fade", "flash", "bounce", "zoom", "tilt", "glow", "rgb"];

  var srvCfg = null;      // { keys, animGlobal, animPopScore } from the server state
  var localEdits = {};    // editor changes (partial; edit mode keeps them over polls)
  var GLOBAL_ANIM = true; // master animation switch (server global config)
  var POP_SCORE = true;   // score number pop (server global config)

  function layoutItem(k) {
    var it = DEF[k];
    var srv = srvCfg && srvCfg.keys;
    if (srv && srv[k]) it = srv[k];
    var e = localEdits[k];
    if (e) {
      it = Object.assign({}, it, e);
    }
    return it;
  }
  function visOn(k) {
    if (onlyList) return onlyList.indexOf(k) >= 0;
    if (hideList && hideList.indexOf(k) >= 0) return false;
    return layoutItem(k).on !== false;
  }
  function animType(k) {
    if (!GLOBAL_ANIM) return "none";
    var t = layoutItem(k).anim || "default";
    return ANIM_TYPES.indexOf(t) >= 0 ? t : "default";
  }
  function animEnabled(k) { return animType(k) !== "none"; }
  function fieldOn(k, f) {
    var fl = layoutItem(k).fields;
    return !fl || fl[f] !== false;
  }
  function clamp(v, min, max) { return Math.max(min, Math.min(max, v)); }
  function r2(v) { return Math.round(v * 100) / 100; }

  /* Effective visual zoom: per-card zoom x global scale (DB setting or
     ?scale= URL override). Applied with CSS zoom on the card body —
     Chromium re-rasterizes text, so any zoom stays perfectly sharp. */
  function effZoom(k) {
    var it = layoutItem(k);
    var z = (typeof it.zoom === "number" ? it.zoom : 1) * (scaleOverride || curScale);
    return clamp(z, 0.3, 6);
  }

  function applyLayout() {
    document.body.classList.toggle("no-anim", !GLOBAL_ANIM);
    KEYS.forEach(function (k) {
      var el = byId("wg-" + k);
      if (!el) return;
      var it = layoutItem(k);
      if (k !== "anim") {
        el.style.left = it.x + "%";
        el.style.top = it.y + "%";
        var z = effZoom(k);
        var inn = el.querySelector(".wg-in");
        if (inn) inn.style.zoom = String(z);
        el.style.width = it.w > 0 ? Math.round(it.w * z) + "px" : "";
        el.style.height = it.h > 0 ? Math.round(it.h * z) + "px" : "";
        /* per-card background opacity (default inherits the global bg mode) */
        var transparent = curBg === "transparent";
        var op = typeof it.bgOpacity === "number" ? it.bgOpacity : DEF_BG;
        var alpha = transparent && Math.abs(op - DEF_BG) < 0.001 ? 0 : clamp(op, 0, 1);
        el.style.setProperty("--cardbg", hexA(transparent ? "#000000" : curBg, alpha));
        el.style.borderWidth = clamp(it.borderWidth ?? 1, 0, 8) + "px";
        el.style.borderRadius = clamp(it.borderRadius ?? 6, 0, 32) + "px";
        var glow = clamp(it.glowIntensity ?? .6, 0, 2);
        el.style.setProperty("--glow-soft", 10 * glow + "px");
        el.style.setProperty("--glow-strong", 28 * glow + "px");
        el.style.setProperty("--rgb-glow", 14 * glow + "px");
        el.style.setProperty("--glow-speed", clamp(it.glowSpeed ?? 2.8, .5, 12) + "s");
        el.style.setProperty("--rgb-speed", clamp(it.rgbSpeed ?? 7, 1, 20) + "s");
        /* per-card accent override ('' = inherit the global accent) */
        var acc = it.accent && /^#[0-9A-Fa-f]{6}$/i.test(it.accent) ? it.accent : "";
        if (acc) {
          el.style.setProperty("--accent", acc);
          el.style.setProperty("--accent-soft", hexA(acc, 0.14));
          el.style.setProperty("--accent-mid", hexA(acc, 0.45));
        } else {
          el.style.removeProperty("--accent");
          el.style.removeProperty("--accent-soft");
          el.style.removeProperty("--accent-mid");
        }
      } else {
        /* victory overlays: zoom the fullscreen composition (sharp text) */
        var za = effZoom("anim");
        var boo = byId("booyah"), dom = byId("dominating");
        if (boo) boo.style.zoom = String(za);
        if (dom) dom.style.zoom = String(za);
      }
      /* animation type/speed for this card */
      var t = animType(k);
      for (var ti = 1; ti < ANIM_TYPES.length; ti++) {
        el.classList.toggle("anim-" + ANIM_TYPES[ti], ANIM_TYPES[ti] === t);
      }
      var dur = typeof it.animSpeed === "number" ? it.animSpeed : 600;
      el.style.setProperty("--anim-dur", dur + "ms");
      el.style.setProperty("--pop-dur", Math.round(dur * 0.6) + "ms");
      /* legacy per-card font multiplier (drag-resize of old layouts) */
      el.style.setProperty("--ws", String(it.ws || 1));
      el.style.display = visOn(k) ? "" : "none";
    });
    var cbs = document.querySelectorAll("#panel input[data-vis]");
    for (var i = 0; i < cbs.length; i++) {
      cbs[i].checked = visOn(cbs[i].getAttribute("data-vis"));
    }
    postSizes();
  }

  /* ?only mode: pin the card at 0,0 with its exact px box, so the OBS
     browser source can be set to exactly WxH for a perfect 1:1 render.
     The measured size is also reported in the page title. */
  function applyOnlyMode() {
    var title = "";
    KEYS.forEach(function (k) {
      if (k === "anim") return;
      var el = byId("wg-" + k);
      if (!el || !visOn(k)) return;
      el.style.left = "0";
      el.style.top = "0";
      var it = layoutItem(k);
      var z = effZoom(k);
      if (it.w > 0) el.style.width = Math.round(it.w * z) + "px";
      if (it.h > 0) el.style.height = Math.round(it.h * z) + "px";
      title = Math.round(el.offsetWidth) + "x" + Math.round(el.offsetHeight);
    });
    if (title) document.title = title + " — размер источника OBS";
  }

  /* Report the exact rendered card sizes to the site panel (postMessage)
     and keep the ?only page title up to date. rAF-throttled. */
  var sizeRaf = 0;
  function postSizes() {
    if (sizeRaf) return;
    sizeRaf = requestAnimationFrame(function () {
      sizeRaf = 0;
      if (ONLY) applyOnlyMode();
      var sizes = {};
      KEYS.forEach(function (k) {
        var el = byId("wg-" + k);
        if (!el) return;
        sizes[k] = { w: Math.round(el.offsetWidth) || 0, h: Math.round(el.offsetHeight) || 0 };
      });
      try {
        if (window.parent && window.parent !== window) {
          window.parent.postMessage({ source: "zaruba-widget", id: ID, sizes: sizes }, "*");
        }
      } catch (e) {}
    });
  }

  function patchWidget(body) {
    try {
      fetch(PATCH_URL, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(body)
      }).catch(function () {});
    } catch (e) {}
  }
  function saveKey(k) {
    var el = byId("wg-" + k);
    var it = layoutItem(k);
    var keys = {};
    if (el && k !== "anim") {
      // Read the actual on-screen position (works for CSS defaults too).
      var r = stage.getBoundingClientRect();
      keys[k] = {
        x: r2(clamp(el.offsetLeft / r.width * 100, 0, 100)),
        y: r2(clamp(el.offsetTop / r.height * 100, 0, 100)),
        ws: it.ws, on: it.on, w: it.w, h: it.h, zoom: it.zoom,
        bgOpacity: it.bgOpacity, accent: it.accent, anim: it.anim, animSpeed: it.animSpeed
      };
    } else {
      keys[k] = {
        x: it.x, y: it.y, ws: it.ws, on: it.on, w: it.w, h: it.h, zoom: it.zoom,
        bgOpacity: it.bgOpacity, accent: it.accent, anim: it.anim, animSpeed: it.animSpeed
      };
    }
    patchWidget({ keys: keys });
  }
  function resetLayout() {
    localEdits = {};
    srvCfg = null;
    GLOBAL_ANIM = true;
    POP_SCORE = true;
    lastLayoutSig = "";
    applyLayout();
    patchWidget({ reset: true });
  }

  function byId(x) { return document.getElementById(x); }
  function esc(s) { return String(s == null ? "" : s).replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;"); }
  function fmt(n) { return Number(n || 0).toLocaleString("ru-RU"); }

  /* Field-level DOM updates: nothing is touched unless the value changed,
     so CSS animations (gold pulse, pops, ribbons) never restart mid-frame. */
  function setTxt(el, v) { if (el && el.__v !== v) { el.__v = v; el.textContent = v; } }
  function setHtml(el, v) { if (el && el.__v !== v) { el.__v = v; el.innerHTML = v; } }
  /* Number change animation respects the per-card anim type + speed,
     the score-pop master switch and the global animation switch. */
  function setNum(el, v, k) {
    if (el && el.__v !== v) {
      el.__v = v; el.textContent = v;
      if (!animEnabled(k)) return;
      if ((k === "score" || k === "rounds") && !POP_SCORE) return;
      var t = animType(k);
      var numberAnimations = {
        fade: "pop-fade",
        flash: "pop-flash",
        slide: "pop-slide",
        bounce: "pop-bounce",
        zoom: "pop-zoom",
        tilt: "pop-tilt"
      };
      var cls = numberAnimations[t] || "pop";
      el.classList.remove("pop", "pop-fade", "pop-flash", "pop-slide", "pop-bounce", "pop-zoom", "pop-tilt");
      void el.offsetWidth;
      el.classList.add(cls);
    }
  }

  var SILHOUETTE =
    '<svg viewBox="0 0 100 100" style="width:100%;height:100%"><circle cx="50" cy="50" r="50" fill="#2A2E34"/><circle cx="50" cy="37" r="16" fill="#5E656F"/><path d="M23 100v-11c0-15 12.1-27 27-27s27 12 27 27v11H23z" fill="#5E656F"/></svg>';

  var curAccent = "#FFDD00";
  var curBg = "#000000";   // global card background color ("transparent" for chroma)
  var curScale = 1.25;     // global zoom multiplier (DB scale or ?scale= override)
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
    return '<svg viewBox="0 0 ' + w + " " + h + '" preserveAspectRatio="none">' +
      '<polyline points="' + d.join(" ") + '" fill="none" stroke="' + accent + '" stroke-width="1.6" opacity=".85"/></svg>';
  }

  function hexA(hex, a) {
    var m = /^#([0-9A-Fa-f]{6})$/.exec(hex || "");
    if (!m) return "rgba(8,10,12," + a + ")";
    var n = parseInt(m[1], 16);
    return "rgba(" + ((n >> 16) & 255) + "," + ((n >> 8) & 255) + "," + (n & 255) + "," + a + ")";
  }

  /* Accent of a specific card: per-card override or the global accent. */
  function widgetAccent(k) {
    var a = layoutItem(k).accent;
    return a && /^#[0-9A-Fa-f]{6}$/i.test(a) ? a : curAccent;
  }

  var lastBg = null;
  function applyStyle(w) {
    if (!w) return;
    var acc = /^#[0-9A-Fa-f]{6}$/.test(w.accent) ? w.accent : "#FFDD00";
    curAccent = acc;
    var root = document.documentElement.style;
    root.setProperty("--accent", acc);
    root.setProperty("--accent-soft", hexA(acc, .14));
    root.setProperty("--accent-mid", hexA(acc, .45));
    // Global zoom multiplier: DB setting (site slider) or ?scale= URL override.
    var sc = scaleOverride || (typeof w.scale === "number" && w.scale >= .5 && w.scale <= 2.5 ? w.scale : 1.25);
    curScale = sc;
    if (w.bg !== lastBg) {
      lastBg = w.bg;
      curBg = w.bg === "transparent" ? "transparent" : (/^#[0-9A-Fa-f]{6}$/.test(w.bg || "") ? w.bg : "#000000");
      root.setProperty("--cardbg", curBg === "transparent" ? "rgba(0,0,0,0)" : hexA(curBg, .94));
    }
  }

  /* ---------- dragging & resizing: editor only (?edit=1) ---------- */
  var stage = byId("stage");
  var drag = null;

  function bindDrag(el) {
    el.addEventListener("pointerdown", function (e) {
      if (e.button !== 0 || e.target.closest(".rsz")) return;
      var k = el.getAttribute("data-w");
      if (!k || k === "anim") return;
      drag = { el: el, k: k, ox: e.clientX - el.offsetLeft, oy: e.clientY - el.offsetTop };
      try { el.setPointerCapture(e.pointerId); } catch (err) {}
      el.classList.add("dragging");
      e.preventDefault();
    });
    el.addEventListener("pointermove", function (e) {
      if (!drag || drag.el !== el) return;
      var r = stage.getBoundingClientRect();
      var wPct = el.offsetWidth / r.width * 100;
      var hPct = el.offsetHeight / r.height * 100;
      var x = clamp((e.clientX - drag.ox) / r.width * 100, 0, 100 - wPct);
      var y = clamp((e.clientY - drag.oy) / r.height * 100, 0, 100 - hPct);
      el.style.left = x + "%";
      el.style.top = y + "%";
      localEdits[drag.k] = { x: r2(x), y: r2(y) };
    });
    function end() {
      if (!drag || drag.el !== el) return;
      drag = null;
      el.classList.remove("dragging");
      saveKey(el.getAttribute("data-w"));
    }
    el.addEventListener("pointerup", end);
    el.addEventListener("pointercancel", end);
  }

  /* Corner handle: drag to scale the card. Font and the px box grow
     together (same em proportions, real text — stays sharp), anchored at
     the top-left corner; per-card zoom is untouched. */
  function bindResize(el) {
    var h = el.querySelector(".rsz");
    if (!h) return;
    var rz = null;
    h.addEventListener("pointerdown", function (e) {
      if (e.button !== 0) return;
      var k = el.getAttribute("data-w");
      rz = {
        k: k,
        sx: e.clientX,
        w0: el.offsetWidth,
        ws0: layoutItem(k).ws || 1,
        wIn0: layoutItem(k).w || 0
      };
      try { h.setPointerCapture(e.pointerId); } catch (err) {}
      e.preventDefault();
      e.stopPropagation();
    });
    h.addEventListener("pointermove", function (e) {
      if (!rz) return;
      var f = (rz.w0 + (e.clientX - rz.sx)) / rz.w0;
      f = clamp(f, .1, 6);
      var ws = r2(clamp(rz.ws0 * f, .4, 3));
      var ed = { ws: ws };
      if (rz.wIn0 > 0) ed.w = clamp(Math.round(rz.wIn0 * f), 40, 2000);
      localEdits[rz.k] = Object.assign({}, localEdits[rz.k] || {}, ed);
      var it = layoutItem(rz.k);
      el.style.setProperty("--ws", String(it.ws || 1));
      var z = effZoom(rz.k);
      el.style.width = it.w > 0 ? Math.round(it.w * z) + "px" : "";
    });
    function end() {
      if (!rz) return;
      var k = rz.k;
      rz = null;
      saveKey(k);
    }
    h.addEventListener("pointerup", end);
    h.addEventListener("pointercancel", end);
  }

  if (EDIT) {
    KEYS.forEach(function (k) {
      var el = byId("wg-" + k);
      if (el && k !== "anim") { bindDrag(el); bindResize(el); }
    });
  }

  /* ---------- editor panel ---------- */
  var panel = byId("panel");
  var panelTimer = null;
  function flashPanel(ms) {
    panel.hidden = false;
    clearTimeout(panelTimer);
    panelTimer = setTimeout(function () { panel.hidden = true; }, ms || 4000);
  }
  if (EDIT) {
    document.addEventListener("pointermove", function () { flashPanel(); });
    document.addEventListener("keydown", function (e) {
      var k = String(e.key || "").toLowerCase();
      if (k === "p" || k === "з") {
        if (panel.hidden) flashPanel(8000); else panel.hidden = true;
      } else if (k === "r" || k === "к") {
        resetLayout();
      }
    });
    flashPanel(6000);
  }
  var panelCbs = document.querySelectorAll("#panel input[data-vis]");
  for (var ci = 0; ci < panelCbs.length; ci++) {
    panelCbs[ci].addEventListener("change", function () {
      var k = this.getAttribute("data-vis");
      localEdits[k] = { on: this.checked };
      applyLayout();
      saveKey(k);
    });
  }
  byId("posReset").addEventListener("click", resetLayout);

  /* ---------- renderers ---------- */
  function renderScore(s) {
    var a = byId("score-a"), b = byId("score-b");
    setNum(a, String(s.scoreA), "score");
    setNum(b, String(s.scoreB), "score");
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
    var scoreA = Number(s.room.scoreA) || 0;
    var scoreB = Number(s.room.scoreB) || 0;
    setNum(byId("rounds-a"), String(scoreA), "rounds");
    setNum(byId("rounds-b"), String(scoreB), "rounds");
    if (lastRoundScore && s.room.open && visOn("anim") && animEnabled("anim")) {
      var wonA = scoreA > lastRoundScore.a;
      var wonB = scoreB > lastRoundScore.b;
      if (wonA || wonB) {
        var winner = wonA ? s.room.playerA : s.room.playerB;
        showRoundWin(winner ? winner.nickname : (wonA ? "ИГРОК 1" : "ИГРОК 2"), scoreA + " : " + scoreB);
      }
    }
    lastRoundScore = { a: scoreA, b: scoreB };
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

  /* Player card skeleton respects per-widget field visibility. */
  function playerSkeletonFull(key) {
    var grid = "";
    if (fieldOn(key, "wr")) {
      grid += '<div class="pstat"><span class="pv" id="' + key + '-wr">—</span><span class="pl">WR</span></div>';
    }
    if (fieldOn(key, "wins")) {
      grid += '<div class="pstat"><span class="pv" id="' + key + '-wins">—</span><span class="pl">ПОБЕД</span></div>';
    }
    if (fieldOn(key, "losses")) {
      grid += '<div class="pstat"><span class="pv" id="' + key + '-losses">—</span><span class="pl">ПОРАЖ</span></div>';
    }
    if (fieldOn(key, "matches")) {
      grid += '<div class="pstat"><span class="pv" id="' + key + '-matches">—</span><span class="pl">МАТЧИ FFCL</span></div>';
    }
    if (fieldOn(key, "hsPerMatch")) {
      grid += '<div class="pstat"><span class="pv" id="' + key + '-hsrate">—</span><span class="pl">HS / МАТЧ</span></div>';
    }
    grid += '<div class="pstat streak" id="' + key + '-stbox"><span class="pv" id="' + key + '-st">—</span><span class="pl">СТРИК</span></div>';
    var right = "";
    if (fieldOn(key, "elo")) {
      right += '<div class="elo"><span class="ev" id="' + key + '-elo">—</span><span class="el">ЭЛО</span></div>';
    }
    if (fieldOn(key, "spark")) {
      right += '<div class="sparkwrap" id="' + key + '-spark"></div>';
    }
    if (right) right = '<div class="pright">' + right + '</div>';
    return '<div class="pcard" id="' + key + '-card">' +
      '<div class="ava" id="' + key + '-ava"></div>' +
      '<div class="pmain">' +
        '<div class="prow"><span class="nick" id="' + key + '-nick">—</span></div>' +
        '<div class="psub" id="' + key + '-sub">—</div>' +
        (grid ? '<div class="pgrid">' + grid + '</div>' : "") +
      '</div>' + right +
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
    // Rebuild the card when the player OR the field-visibility config changes.
    var fsig = JSON.stringify(layoutItem(key).fields || null);
    if (holder.__pid !== pid || holder.__fsig !== fsig) {
      holder.__pid = pid;
      holder.__fsig = fsig;
      holder.innerHTML = p ? playerSkeletonFull(key) : playerSkeletonEmpty(key);
      if (animEnabled(key)) {
        box.classList.remove("rebuilt"); void box.offsetWidth; box.classList.add("rebuilt");
      }
    }
    if (!p) return;
    setTxt(byId(key + "-nick"), p.nickname);
    if (fieldOn(key, "elo")) setNum(byId(key + "-elo"), fmt(p.elo), key);
    if (fieldOn(key, "wr")) {
      setTxt(byId(key + "-wr"), p.winrate === null || p.winrate === undefined ? "—" : p.winrate + "%");
    }
    if (fieldOn(key, "wins")) setNum(byId(key + "-wins"), fmt(p.wins), key);
    if (fieldOn(key, "losses")) setNum(byId(key + "-losses"), fmt(p.losses), key);
    var matches = (Number(p.wins) || 0) + (Number(p.losses) || 0);
    if (fieldOn(key, "matches")) setNum(byId(key + "-matches"), fmt(matches), key);
    if (fieldOn(key, "hsPerMatch")) {
      var hsRate = matches > 0 ? ((Number(p.headshots) || 0) / matches).toFixed(1) : "—";
      setNum(byId(key + "-hsrate"), hsRate, key);
    }
    var streak = Number.isFinite(p.winStreak) ? Math.max(0, p.winStreak) : 0;
    setNum(byId(key + "-st"), String(streak), key);
    var stBox = byId(key + "-stbox");
    if (stBox) stBox.classList.toggle("hot", streak >= 2);
    var sub = byId(key + "-sub");
    if (sub) {
      var parts = [];
      if (fieldOn(key, "rank") && Number.isInteger(p.rank) && p.rank > 0) {
        var rankClass = p.rank === 1 ? "rank-gold" : p.rank === 2 ? "rank-silver" : p.rank === 3 ? "rank-bronze" : "rank-other";
        parts.push(
          '<span class="rank-chip ' + rankClass + '" aria-label="Место в топе ' + p.rank + '">' +
            '<span>#' + p.rank + '</span>' +
            '<img src="/ffcl-mark.svg" alt="" aria-hidden="true">' +
          '</span>',
        );
      }
      if (fieldOn(key, "level")) {
        var level = Number.isInteger(p.level) ? clamp(p.level, 1, 10) : 1;
        parts.push(
          '<span class="level-badge" aria-label="Уровень ' + level + '" title="Уровень ' + level + '">' +
            '<img src="/levels/level-' + level + '.png" alt="Уровень ' + level + '">' +
          '</span>',
        );
      }
      if (fieldOn(key, "hs")) parts.push('<span>HS ' + fmt(p.headshots || 0) + "</span>");
      setHtml(sub, parts.join('<span class="sub-separator">·</span>'));
    }
    if (fieldOn(key, "spark")) setHtml(byId(key + "-spark"), sparkline(p.eloHistory, widgetAccent(key)));
    setHtml(byId(key + "-ava"), p.hasAvatar
      ? '<img src="/api/players/' + esc(p.id) + '/avatar?v=' + (p.avatarVersion || 0) + '" alt="">'
      : SILHOUETTE);
    // Room finished: winner gold + ribbon + flash, loser grayed.
    var roomFin = s.room.open && (s.room.scoreA >= ROOM_WIN || s.room.scoreB >= ROOM_WIN);
    var mine = key === "playerA" ? s.room.scoreA : s.room.scoreB;
    var card = byId(key + "-card");
    var won = !!(roomFin && mine >= ROOM_WIN);
    var lost = !!(roomFin && mine < ROOM_WIN);
    card.classList.toggle("roomwin", won);
    card.classList.toggle("roomlose", lost);
    var rib = byId(key + "-rib");
    if (rib) rib.style.display = won ? "block" : "none";
    if (won && !card.__won && animEnabled(key)) {
      card.classList.remove("winflash"); void card.offsetWidth; card.classList.add("winflash");
    }
    card.__won = won;
  }

  /* ---------- overlays ---------- */
  var lastRoomKey = null;
  var booTimer = null;
  var roundTimer = null;
  var lastRoundScore = null;

  function hideRoundWin() {
    clearTimeout(roundTimer);
    var el = byId("roundWin");
    if (el) el.classList.remove("show");
  }

  function showRoundWin(winnerName, score) {
    var el = byId("roundWin");
    if (!el) return;
    byId("roundWinner").textContent = winnerName;
    byId("roundScore").textContent = score;
    el.classList.remove("show");
    void el.offsetWidth;
    el.classList.add("show");
    clearTimeout(roundTimer);
    roundTimer = setTimeout(function () { el.classList.remove("show"); }, 2400);
  }

  function showBooyah(winnerName, tpText) {
    hideRoundWin();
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

  var domKey = null;      // какой финал уже показан (s.id|updatedAt)
  var domTimer = null;

  /** Финальная ПОБЕДА! — показывается один раз и сама исчезает через 8с,
      чтобы оверлей не висел на весь стрим после конца зарубы. */
  function showDominating() {
    hideRoundWin();
    var dom = byId("dominating");
    dom.classList.remove("show");
    void dom.offsetWidth;
    dom.classList.add("show");
    clearTimeout(domTimer);
    domTimer = setTimeout(function () { dom.classList.remove("show"); }, 8000);
  }

  function renderOverlay(s) {
    var fin = s.status === "finished" && !!s.winnerGuildId;
    var animOn = visOn("anim");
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
      var finKey = s.id + "|" + (s.updatedAt || "");
      if (domKey === null) {
        // Страница открылась уже на завершённой зарубе: показываем только
        // если финал случился только что (< 12с), иначе не мешаем.
        var fresh = Date.now() - new Date(s.updatedAt || Date.now()).getTime() < 12000;
        if (animOn && fresh) showDominating();
        domKey = finKey;
      } else if (finKey !== domKey) {
        if (animOn) showDominating();
        domKey = finKey;
      }
      clearTimeout(booTimer);
      boo.classList.remove("show");
      return;
    }

    dom.classList.remove("show");
    // ПОБЕДА! on room completion — live zaruba only; never on the very first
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

  /** Общий стиль + раскладка (акцент/фон/масштаб/анимации) — работает и
      в live-, и в idle-режиме: стример правит конфиг на сайте, OBS
      подхватывает за секунду. */
  function applyWidgetCfg(w) {
    applyStyle(w);
    var cfg = (w && w.layout) || null;
    var sig = JSON.stringify(cfg);
    if (sig !== lastLayoutSig) {
      lastLayoutSig = sig;
      srvCfg = cfg;
      GLOBAL_ANIM = !cfg || cfg.animGlobal !== false;
      POP_SCORE = !cfg || cfg.animPopScore !== false;
      applyLayout();
    }
  }

  /* ----- idle-режим стабильной ссылки: зарубы нет, карточки висят с
     подписями стримера (имя гильдии / имя игрока) и сами оживают, когда
     заруба открывается. ----- */
  function fillIdlePlayer(key, nick) {
    var holder = byId(key + "-holder");
    if (!holder) return;
    if (holder.__idleNick === nick) return;
    holder.__idleNick = nick;
    holder.__pid = null;
    holder.innerHTML = '<div class="pcard" id="' + key + '-card">' +
      '<div class="ava">' + SILHOUETTE + '</div>' +
      '<div class="pmain">' +
        '<div class="prow"><span class="nick">' + esc(nick) + '</span></div>' +
        '<div class="psub">ОЖИДАНИЕ ЗАРУБЫ</div>' +
      '</div></div>';
  }

  function fillIdle(names) {
    names = names || {};
    setTxt(byId("guildA-name"), names.guildA || "ИМЯ ГИЛЬДИИ 1");
    setTxt(byId("guildB-name"), names.guildB || "ИМЯ ГИЛЬДИИ 2");
    setHtml(byId("guildA-l1"), 'ОЖИДАНИЕ <b>ЗАРУБЫ</b>');
    setHtml(byId("guildB-l1"), 'ОЖИДАНИЕ <b>ЗАРУБЫ</b>');
    setHtml(byId("guildA-l2"), 'виджет готов · старт — сам');
    setHtml(byId("guildB-l2"), 'виджет готов · старт — сам');
    var ca = byId("guildA-card"), cb = byId("guildB-card");
    if (ca) ca.classList.remove("winner", "loser");
    if (cb) cb.classList.remove("winner", "loser");
    setTxt(byId("score-a"), "0");
    setTxt(byId("score-b"), "0");
    setTxt(byId("score-lab"), "ОЖИДАНИЕ ЗАРУБЫ");
    setTxt(byId("rounds-a"), "0");
    setTxt(byId("rounds-b"), "0");
    fillIdlePlayer("playerA", names.playerA || "ИГРОК 1");
    fillIdlePlayer("playerB", names.playerB || "ИГРОК 2");
    var dom = byId("dominating"), boo = byId("booyah");
    if (dom) dom.classList.remove("show");
    if (boo) boo.classList.remove("show");
    domKey = null;
    lastRoomKey = null;
  }

  function render(s) {
    applyWidgetCfg(s.widget);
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
      if (TOKEN) {
        // Стабильная ссылка: состояние берём по токену — сервис сам решает,
        // какая заруба сейчас live, и переключает карточки автоматически.
        var tRes = await fetch("/api/widget/" + TOKEN + "/state", { cache: "no-store" });
        if (!tRes.ok) return;
        var tData = await tRes.json();
        if (tData.live && tData.state) {
          render(tData.state);
        } else if (tData.widget) {
          applyWidgetCfg(tData.widget);
          fillIdle(tData.idle);
        }
        return;
      }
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

  var lastLayoutSig = "";
  applyLayout();
  if (BOOT.state) {
    render(BOOT.state);
  } else if (IDLE_BOOT) {
    applyWidgetCfg(IDLE_BOOT.widget);
    fillIdle(IDLE_BOOT.names);
  }
  startPolling();
  // Catch up instantly when the page becomes visible again.
  document.addEventListener("visibilitychange", function () {
    if (!document.hidden) tick();
  });
</script>
</body>
</html>`
}


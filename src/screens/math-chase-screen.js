import { getLevel, generateMathQuestion } from "../data/math-levels.js";
import { getHero } from "../data/heroes.js";
import { gameAudio } from "../audio.js";
import { gameTts } from "../tts.js";
import { drawHeroSprite, drawMonsterSprite, drawStarIcon } from "../sprites.js";
import { updateProfile, MAX_HEARTS } from "../storage.js";
import { launchFlyingStar, launchConfettiShower } from "../effects.js";

function esc(s) {
  return String(s ?? "").replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");
}

function renderCoinStrip(coins) {
  if (!coins || coins.length === 0) return "";
  return `<div style="display:flex;align-items:center;justify-content:center;gap:10px;flex-wrap:wrap;margin:6px 0 10px;">${coins
    .map((c) => {
      if (c.isBill) {
        return `<div style="width:94px;height:48px;background:${c.bg};border:3px solid ${c.ring};border-radius:8px;display:flex;align-items:center;justify-content:center;font-family:var(--font-mono);font-weight:900;font-size:20px;color:${c.ring};box-shadow:0 3px 0 ${c.ring};">💵 ${esc(c.label)}</div>`;
      }
      const sz = c.size || 46;
      return `<div style="width:${sz}px;height:${sz}px;background:${c.bg};border:3px solid ${c.ring};border-radius:50%;display:flex;align-items:center;justify-content:center;font-family:var(--font-mono);font-weight:900;font-size:13px;color:#1b2a4a;box-shadow:0 3px 0 ${c.ring};">${esc(c.label)}</div>`;
    })
    .join("")}</div>`;
}

export function renderMathChaseScreen(rootEl, ctx, levelId, monsterObj, openingQuip) {
  const profile = ctx.getActiveProfile();
  if (!profile) { ctx.goHome(); return () => {}; }
  const level = getLevel(levelId);
  const hero = getHero(profile.heroId);
  const tpl = monsterObj.template;

  gameAudio.playBgm(monsterObj.isBoss ? "./assets/music/boss.mp3" : "./assets/music/chase.mp3");

  const needed = level.questionsNeeded || 5;
  let solved = 0;
  let errors = 0;
  let streak = 0;
  let typedBuffer = "";
  let startedAt = Date.now();
  let finished = false;
  let caughtState = false;
  let rafId = null;
  let currentQ = generateMathQuestion(level.id);

  function getPaceSec() {
    const friendly = ctx.getState().settings.friendlyPace === true;
    return (level.paceSec || 30) * (friendly ? 2.4 : 1.35);
  }

  function getRace() {
    const runnerPct = Math.min(100, (solved / needed) * 100);
    const elapsed = (Date.now() - startedAt) / 1000;
    const rawChaser = (elapsed / getPaceSec()) * 100 - 28;
    const chaserPct = Math.min(100, Math.max(0, rawChaser));
    const caught = !finished && elapsed > 8 && rawChaser >= runnerPct && runnerPct < 100;
    const won = runnerPct >= 100 && !caught;
    return { runnerPct, chaserPct, caught: caughtState || caught, won };
  }

  function buildHtml() {
    const state = ctx.getState();
    const prof = ctx.getActiveProfile();
    const heartsStr = "❤️".repeat(Math.max(0, prof.hearts ?? MAX_HEARTS)) || "💔";
    const sfxLabel = state.settings.sfxMuted ? "🔇" : "🔊";
    const bgmLabel = state.settings.bgmEnabled ? "🎵ON" : "🎵OFF";
    const voiceLabel = state.settings.voiceEnabled !== false ? "🗣️ON" : "🗣️OFF";

    rootEl.innerHTML = `
      <div class="hud-bar">
        <div class="hud-group">
          <span class="hud-title">${monsterObj.isBoss ? "👑" : "👾"} ${esc(monsterObj.name.toUpperCase())}</span>
        </div>
        <div class="hud-group">
          <span class="hud-pill" id="hudStep">0 / ${needed}</span>
          <span class="hud-pill hud-hearts-pill" id="hudHearts">${heartsStr}</span>
          <span class="hud-pill hud-star-pill" id="hudStarCounter">★ ${prof.totalStars}</span>
          <button type="button" class="btn btn-icon" id="btnVoice">${voiceLabel}</button>
          <button type="button" class="btn btn-icon" id="btnSfx">${sfxLabel}</button>
          <button type="button" class="btn btn-icon" id="btnBgm">${bgmLabel}</button>
        </div>
      </div>

      <div class="pixel-panel chase-arena-wrap">
        <canvas id="chaseCanvas" class="chase-canvas" width="840" height="170"></canvas>
      </div>

      <div class="pixel-panel" style="padding:14px;text-align:center;margin-bottom:10px;">
        <div style="display:flex;align-items:center;justify-content:center;gap:10px;flex-wrap:wrap;margin-bottom:6px;">
          <span id="qPrompt" style="font-family:var(--font-mono);font-size:clamp(18px,3.2vw,25px);font-weight:900;"></span>
          <button type="button" class="btn btn-gold btn-sm" id="btnHearAgain">🔊 Hear Again</button>
        </div>
        <div id="qVisual" style="font-size:clamp(22px,4.5vw,32px);margin:4px 0 10px;min-height:36px;"></div>
        <div id="qChoices" style="display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:10px;max-width:480px;margin:0 auto 8px;"></div>
        <div id="typedHint" style="font-family:var(--font-mono);font-size:12px;color:var(--ink-muted);min-height:18px;"></div>
      </div>
    `;
  }

  buildHtml();
  const canvas = rootEl.querySelector("#chaseCanvas");
  const gctx = canvas.getContext("2d");
  const hudStep = rootEl.querySelector("#hudStep");
  const hudHearts = rootEl.querySelector("#hudHearts");
  const hudStarCounter = rootEl.querySelector("#hudStarCounter");
  const qPrompt = rootEl.querySelector("#qPrompt");
  const qVisual = rootEl.querySelector("#qVisual");
  const qChoices = rootEl.querySelector("#qChoices");
  const typedHint = rootEl.querySelector("#typedHint");

  function renderQuestion() {
    typedBuffer = "";
    hudStep.textContent = `${solved} / ${needed}`;
    qPrompt.textContent = currentQ.prompt;
    qVisual.innerHTML = currentQ.coins ? renderCoinStrip(currentQ.coins) : esc(currentQ.visual || "");
    typedHint.textContent = currentQ.numericAnswer ? "Tap an answer OR type the number + Enter!" : "Tap the matching answer!";
    qChoices.innerHTML = currentQ.choices
      .map(
        (ch) => `<button type="button" class="btn btn-gold" data-choice="${esc(ch)}" style="font-size:clamp(18px,3.5vw,24px);padding:14px 10px;justify-content:center;font-weight:900;">${esc(ch)}</button>`
      )
      .join("");
    qChoices.querySelectorAll("[data-choice]").forEach((btn) => {
      btn.addEventListener("click", () => handleChoice(btn.dataset.choice, btn));
    });
    gameTts.speak(currentQ.spoken || currentQ.prompt);
  }

  function handleChoice(val, btnEl) {
    if (finished) return;
    const isCorrect = val === currentQ.answer || (currentQ.numericAnswer && val === currentQ.numericAnswer);
    if (isCorrect) {
      solved += 1;
      streak += 1;
      gameAudio.playKeyHit(streak);
      if (btnEl) {
        btnEl.style.background = "var(--teal)";
        btnEl.style.color = "#fff";
      }
      if (solved >= needed) {
        handleWin();
      } else {
        currentQ = generateMathQuestion(level.id);
        renderQuestion();
      }
    } else {
      errors += 1;
      streak = 0;
      gameAudio.playKeyMiss();
      if (btnEl) {
        btnEl.style.background = "var(--coral)";
        btnEl.style.color = "#fff";
        setTimeout(() => { btnEl.style.background = ""; btnEl.style.color = ""; }, 320);
      }
      gameTts.speak("Oops, try another one!");
    }
  }

  function onKeyDown(e) {
    if (finished || !currentQ.numericAnswer) return;
    if (/^[0-9]$/.test(e.key)) {
      typedBuffer = (typedBuffer + e.key).slice(0, 4);
      typedHint.textContent = `Typed: ${typedBuffer} (press Enter!)`;
      if (typedBuffer === currentQ.numericAnswer) {
        handleChoice(typedBuffer, null);
      }
    } else if (e.key === "Backspace") {
      typedBuffer = typedBuffer.slice(0, -1);
      typedHint.textContent = typedBuffer ? `Typed: ${typedBuffer}` : "Tap an answer OR type the number + Enter!";
    } else if (e.key === "Enter" && typedBuffer) {
      handleChoice(typedBuffer, null);
      typedBuffer = "";
    }
  }
  window.addEventListener("keydown", onKeyDown);

  rootEl.querySelector("#btnHearAgain")?.addEventListener("click", () => {
    gameAudio.playClick();
    gameTts.speak(currentQ.spoken || currentQ.prompt);
  });
  rootEl.querySelector("#btnVoice")?.addEventListener("click", (e) => {
    const st = ctx.toggleVoice();
    e.currentTarget.textContent = st.settings.voiceEnabled !== false ? "🗣️ON" : "🗣️OFF";
  });
  rootEl.querySelector("#btnSfx")?.addEventListener("click", (e) => {
    const st = ctx.toggleSfx();
    e.currentTarget.textContent = st.settings.sfxMuted ? "🔇" : "🔊";
  });
  rootEl.querySelector("#btnBgm")?.addEventListener("click", (e) => {
    const st = ctx.toggleBgm(monsterObj.isBoss ? "./assets/music/boss.mp3" : "./assets/music/chase.mp3");
    e.currentTarget.textContent = st.settings.bgmEnabled ? "🎵ON" : "🎵OFF";
  });

  function handleWin() {
    finished = true;
    gameAudio.playEscapeFanfare();
    launchConfettiShower(40);
    const rewardStars = monsterObj.isBoss ? 2 : 1;
    const acc = Math.round((solved / Math.max(1, solved + errors)) * 100);
    let newTotal = profile.totalStars;

    updateProfile(profile.id, (p) => {
      const lv = p.levels[level.id];
      if (!lv.clearedMonsterIds.includes(monsterObj.uid)) {
        lv.clearedMonsterIds.push(monsterObj.uid);
        lv.monsterStars = (lv.monsterStars || 0) + rewardStars;
      }
      lv.bestAcc = Math.max(lv.bestAcc || 0, acc);
      newTotal = p.totalStars + rewardStars;
    });
    ctx.refreshState();

    const cRect = canvas.getBoundingClientRect();
    const sRect = hudStarCounter.getBoundingClientRect();
    for (let i = 0; i < rewardStars; i++) {
      setTimeout(() => {
        launchFlyingStar(cRect.left + cRect.width * 0.8, cRect.top + cRect.height * 0.5, sRect.left + sRect.width / 2, sRect.top + sRect.height / 2, () => {
          hudStarCounter.textContent = `★ ${ctx.getActiveProfile()?.totalStars ?? newTotal}`;
          hudStarCounter.classList.remove("star-pop");
          void hudStarCounter.offsetWidth;
          hudStarCounter.classList.add("star-pop");
        });
      }, i * 180);
    }

    const defeatQuip = tpl.defeatQuips[Math.floor(Math.random() * tpl.defeatQuips.length)];
    gameTts.speak(`You escaped! ${defeatQuip}`);

    const modalRoot = document.getElementById("modalRoot");
    modalRoot.innerHTML = `
      <div class="modal-backdrop">
        <div class="modal-card" style="text-align:center;">
          <h2 style="font-family:var(--font-mono);color:var(--teal-dark);margin:0 0 6px;">★ YOU ESCAPED! ★</h2>
          <p style="font-size:13.5px;color:var(--ink-muted);margin:0 0 10px;">
            <strong>${esc(monsterObj.name)}:</strong> "${esc(defeatQuip)}"
          </p>
          <div class="pixel-panel-soft" style="padding:10px;font-family:var(--font-mono);font-size:14px;font-weight:900;margin-bottom:12px;">
            ACCURACY: ${acc}% · +${rewardStars} ★ STAR${rewardStars > 1 ? "S" : ""}!
          </div>
          <div class="modal-actions" style="justify-content:center;">
            <button type="button" class="btn btn-primary" id="btnBackToMaze" style="font-size:15px;">▶ BACK TO MAZE</button>
          </div>
        </div>
      </div>
    `;
    const backBtn = modalRoot.querySelector("#btnBackToMaze");
    backBtn?.addEventListener("click", () => { gameAudio.playClick(); modalRoot.innerHTML = ""; ctx.goMaze(level.id); });
    setTimeout(() => backBtn?.focus(), 40);
  }

  function handleCaught() {
    finished = true;
    caughtState = true;
    gameAudio.playCaught();

    let remainingHearts = 0;
    updateProfile(profile.id, (p) => {
      p.hearts = Math.max(0, (p.hearts ?? MAX_HEARTS) - 1);
      remainingHearts = p.hearts;
    });
    ctx.refreshState();
    hudHearts.textContent = "❤️".repeat(remainingHearts) || "💔";

    const gags = [
      `${monsterObj.name} dropped a giant piggy bank of confetti on your head!`,
      `${monsterObj.name} tickled your toes with a giant foam calculator!`,
      `${monsterObj.name} handed you a silly math hat and giggled!`
    ];
    const gag = gags[Math.floor(Math.random() * gags.length)];
    gameTts.speak(gag);

    const modalRoot = document.getElementById("modalRoot");
    modalRoot.innerHTML = `
      <div class="modal-backdrop">
        <div class="modal-card" style="text-align:center;">
          <h2 style="font-family:var(--font-mono);color:var(--coral);margin:0 0 6px;">🎈 SILLY CATCH! 🎈</h2>
          <p style="font-size:13.5px;color:var(--ink-muted);margin:0 0 10px;">${esc(gag)}</p>
          <div class="pixel-panel-soft" style="padding:10px;font-family:var(--font-mono);font-size:14px;font-weight:900;margin-bottom:12px;">
            HEARTS LEFT: ${"❤️".repeat(remainingHearts) || "💔 NONE"}
          </div>
          <div class="modal-actions" style="justify-content:center;">
            ${
              remainingHearts > 0
                ? `<button type="button" class="btn btn-primary" id="btnRetryChase">🔄 TRY AGAIN!</button>
                   <button type="button" class="btn" id="btnFleeMaze">🗺 Back to Maze</button>`
                : `<button type="button" class="btn btn-gold" id="btnEnterHof">🏆 ENTER HALL OF FAME</button>`
            }
          </div>
        </div>
      </div>
    `;
    modalRoot.querySelector("#btnRetryChase")?.addEventListener("click", () => {
      modalRoot.innerHTML = "";
      ctx.goChase(level.id, monsterObj, openingQuip);
    });
    modalRoot.querySelector("#btnFleeMaze")?.addEventListener("click", () => { modalRoot.innerHTML = ""; ctx.goMaze(level.id); });
    modalRoot.querySelector("#btnEnterHof")?.addEventListener("click", () => { modalRoot.innerHTML = ""; ctx.openHallOfFameEntryModal("caught", level); });
  }

  function drawArena(ts) {
    const t = ts / 1000;
    const race = getRace();
    if (!finished && race.caught) handleCaught();

    const W = canvas.width, H = canvas.height, groundY = H - 36;
    gctx.fillStyle = level.palette.floorA;
    gctx.fillRect(0, 0, W, groundY);
    const scroll = (t * 85) % 48;
    gctx.fillStyle = level.palette.floorB;
    for (let x = -48; x < W + 48; x += 48) gctx.fillRect(x - scroll, 0, 22, groundY);
    gctx.fillStyle = level.palette.wallTop;
    gctx.fillRect(0, groundY, W, H - groundY);
    gctx.fillStyle = level.palette.wallStroke;
    gctx.fillRect(0, groundY, W, 3);

    const finishX = W - 76;
    gctx.fillStyle = "#1b2a4a";
    gctx.fillRect(finishX, groundY - 82, 5, 82);
    gctx.fillStyle = "#ffd94a";
    gctx.fillRect(finishX + 5, groundY - 82, 34, 24);
    drawStarIcon(gctx, finishX + 22, groundY - 70, 9);

    const startX = 130;
    const heroX = startX + (finishX - startX - 24) * (race.runnerPct / 100);
    const chaserX = Math.max(46, heroX - Math.max(24, (race.runnerPct - race.chaserPct) * 5.2 + 78));

    if (streak >= 2) {
      const colors = ["#ef4444", "#f59e0b", "#10b981", "#3b82f6", "#a855f7"];
      colors.forEach((c, i) => {
        gctx.fillStyle = c;
        gctx.fillRect(heroX - 42 - i * 8, groundY - 26 + i * 3, 28, 4);
      });
    }

    drawMonsterSprite(gctx, tpl, chaserX, groundY + 4, monsterObj.isBoss ? 78 : 66, { time: t, chasing: true });
    drawHeroSprite(gctx, hero, heroX, groundY + 4, 68, { time: t, mode: finished && !caughtState ? "cheer" : "run", dir: "right" });

    rafId = requestAnimationFrame(drawArena);
  }

  renderQuestion();
  rafId = requestAnimationFrame(drawArena);
  return () => {
    window.removeEventListener("keydown", onKeyDown);
    if (rafId) cancelAnimationFrame(rafId);
  };
}

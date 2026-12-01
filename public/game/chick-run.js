(() => {
  'use strict';

  const $ = id => document.getElementById(id);
  const dom = {
    body: document.body, stage: $('stage'), chickPosition: $('chickPosition'), chick: $('chick'),
    bubble: $('bubble'), monster: $('monster'), monsterPupils: $('monsterPupils'),
    ropeLeft: $('ropeLeft'), ropeRight: $('ropeRight'), nest: $('nest'), effects: $('effects'),
    hudA: $('hudA'), iteration: $('iterationCount'), conditionValue: $('conditionValue'),
    conditionChip: $('conditionChip'), conditionChipText: $('conditionChipText'),
    programState: $('programState'), executionStatus: $('executionStatus'), manuscriptStatus: $('manuscriptStatus'), console: $('consoleOut'),
    result: $('stageResult'), resultMark: $('resultMark'), resultTitle: $('resultTitle'), resultText: $('resultText'),
    limit: $('limitInput'), inputError: $('inputError'), inputHelpText: $('inputHelpText'), successInput: $('successInput'), successCode: $('successCode'),
    run: $('runBtn'), pause: $('pauseBtn'), reset: $('resetBtn'), speed: $('speedBtn'), mute: $('muteBtn'),
    spikePath: $('spikePath'), labels: $('positionLabels'), codeBody: $('codeBody'),
    obstacleLayer: $('obstacleLayer'),
    missionIndex: $('missionIndex'), missionTitle: $('missionTitle'), missionText: $('missionText'),
    missionTarget: $('missionTarget'), levelBadge: $('levelBadge'),
    hudCaption: $('hudCaption'), hudName: $('hudName'), hudExtra: $('hudExtra'),
    playerDialog: $('playerDialog'), playerForm: $('playerForm'), playerName: $('playerName'),
    nameError: $('nameError'), cancelPlayer: $('cancelPlayer'), playerLevel: $('playerLevel'),
    playerRecords: $('playerRecords'), playerList: $('playerList'), recordCount: $('recordCount')
  };

  const POSITION = { start: 8, nest: 68, mouth: 74, monster: 86, ropeEnd: 80 };
  const HEIGHT = { rope: 42, nest: 14, spikes: 16 };
  const BASE_STEP = 380;
  const MAX_LIMIT = 20;
  const STATE_LABELS = {
    ready: 'READY', running: 'RUNNING', paused: 'PAUSED', success: 'RETURN 0 · SUCCESS',
    dead: 'RETURN -2 · TRAPPED', eaten: 'RETURN -1 · EATEN',
    ground: 'RETURN -1 · GROUND HIT', air: 'RETURN -2 · AIR HIT', door: 'RETURN -1 · DOOR CLOSED',
    door1: 'RETURN -1 · DOOR 1', door2: 'RETURN -2 · DOOR 2', door3: 'RETURN -3 · DOOR 3'
  };
  const game = {
    level: 1, state: 'ready', a: 0, limit: null, iteration: 0, busy: false, paused: false, completed: false,
    speed: 1, currentLine: null, effectCount: 0, logCount: 0,
    sequence: '', index: 0, answer: '', door: 1, key: true, day: true, yellow: false, revealedReturns: new Set()
  };
  const levelOneEditor = dom.codeBody.innerHTML;
  const LEVEL3_OBSTACLES = '1011010100';

  const LEVEL3_EDITOR = `
    <div class="code-line"><span class="line-no">01</span><span><span class="kw">#include</span> <span class="str">&lt;iostream&gt;</span></span></div>
    <div class="code-line"><span class="line-no">02</span><span><span class="kw">#include</span> <span class="str">&lt;string&gt;</span></span></div>
    <div class="code-line"><span class="line-no">03</span><span><span class="kw">using namespace</span> std;</span></div>
    <div class="code-line"><span class="line-no">04</span><span><span class="kw">extern</span> string obstacles; <span class="code-comment">// 由舞台障碍初始化</span></span></div>
    <div class="code-line"><span class="line-no">05</span><span><span class="kw">bool</span> <span class="fn">isAir</span>(<span class="kw">int</span> i) { <span class="kw">return</span> obstacles[i] == <span class="char">'V'</span>; }</span></div>
    <div class="code-line"><span class="line-no">06</span><span><span class="kw">bool</span> <span class="fn">isGround</span>(<span class="kw">int</span> i) { <span class="kw">return</span> obstacles[i] == <span class="char">'R'</span>; }</span></div>
    <div class="code-line"><span class="line-no">07</span><span></span></div>
    <div class="code-line" id="line-main"><span class="line-no">08</span><span><span class="kw">int</span> <span class="fn">main</span>() {</span></div>
    <div class="code-line indent-1" id="line-decl"><span class="line-no">09</span><span>string jumps = <span class="str">"</span><input id="limitInput" class="code-input sequence-input" type="text" inputmode="numeric" maxlength="10" autocomplete="off" spellcheck="false" aria-label="10 位跳跃序列，只能包含 0 和 1"><span class="str">"</span>;</span></div>
    <div class="code-line"><span class="line-no">10</span><span></span></div>
    <div class="code-line indent-1" id="line-for"><span class="line-no">11</span><span><span class="kw">for</span> (<span class="kw">int</span> i = <span class="num">0</span>; i &lt; <span class="num">10</span>; i++) {</span></div>
    <div class="code-line indent-2" id="line-cout"><span class="line-no">12</span><span>cout &lt;&lt; <span class="str">"i = "</span> &lt;&lt; i &lt;&lt; <span class="str">", jump = "</span> &lt;&lt; jumps[i] &lt;&lt; endl;</span></div>
    <div class="code-line indent-2" id="line-jump-if"><span class="line-no">13</span><span><span class="kw">if</span> (jumps[i] == <span class="char">'1'</span>) {</span></div>
    <div class="code-line indent-3" id="line-air-if"><span class="line-no">14</span><span><span class="kw">if</span> (isAir(i)) <span class="kw">return</span> <span class="num lost-fragment" data-return="-2" aria-hidden="true"><span class="fragment-text">-2</span></span>;</span></div>
    <div class="code-line indent-2" id="line-else"><span class="line-no">15</span><span>} <span class="kw">else</span> {</span></div>
    <div class="code-line indent-3" id="line-ground-if"><span class="line-no">16</span><span><span class="kw">if</span> (isGround(i)) <span class="kw">return</span> <span class="num lost-fragment" data-return="-1" aria-hidden="true"><span class="fragment-text">-1</span></span>;</span></div>
    <div class="code-line indent-2" id="line-endfor"><span class="line-no">17</span><span>}</span></div>
    <div class="code-line"><span class="line-no">18</span><span></span></div>
    <div class="code-line indent-1" id="line-success"><span class="line-no">19</span><span>cout &lt;&lt; <span class="str">"<span id="successCode">我成功了</span>"</span> &lt;&lt; endl;</span></div>
    <div class="code-line indent-1" id="line-ret-success"><span class="line-no">20</span><span><span class="kw">return</span> <span class="num lost-fragment" data-return="0" aria-hidden="true"><span class="fragment-text">0</span></span>;</span></div>
    <div class="code-line" id="line-endmain"><span class="line-no">21</span><span>}</span></div>`;

  const LEVEL2_EDITOR = `
    <div class="code-line"><span class="line-no">01</span><span><span class="kw">#include</span> <span class="str">&lt;cstdio&gt;</span></span></div>
    <div class="code-line"><span class="line-no">02</span><span><span class="kw">#include</span> <span class="str">&lt;string&gt;</span></span></div>
    <div class="code-line"><span class="line-no">03</span><span><span class="kw">using namespace</span> std;</span></div>
    <div class="code-line"><span class="line-no">04</span><span></span></div>
    <div class="code-line" id="line-main"><span class="line-no">05</span><span><span class="kw">int</span> <span class="fn">main</span>() {</span></div>
    <div class="code-line indent-1" id="line-decl"><span class="line-no">06</span><span>string birds[3] = {<span class="str">"dododo"</span>, <span class="str">"rerere"</span>, <span class="str lost-fragment" aria-hidden="true"><span class="fragment-text">"mimimi"</span></span>};</span></div>
    <div class="code-line indent-1" id="line-answer"><span class="line-no">07</span><span>string answer = <span class="str">"</span><input id="limitInput" class="code-input answer-input" type="text" maxlength="16" autocomplete="off" spellcheck="false" aria-label="第三只鸟对应的字符串"><span class="str">"</span>;</span></div>
    <div class="code-line"><span class="line-no">08</span><span></span></div>
    <div class="code-line indent-1" id="line-print-do"><span class="line-no">09</span><span>printf(<span class="str">"do,do,do\\n"</span>);</span></div>
    <div class="code-line indent-1" id="line-print-re"><span class="line-no">10</span><span>printf(<span class="str">"re,re,re\\n"</span>);</span></div>
    <div class="code-line indent-1" id="line-print-answer"><span class="line-no">11</span><span>printf(<span class="str">"%s\\n"</span>, answer.c_str());</span></div>
    <div class="code-line"><span class="line-no">12</span><span></span></div>
    <div class="code-line indent-1" id="line-if"><span class="line-no">13</span><span><span class="kw">if</span> (answer == birds[<span class="num">2</span>]) {</span></div>
    <div class="code-line indent-2" id="line-success"><span class="line-no">14</span><span>printf(<span class="str">"%s\\n"</span>, <span class="str">"<span id="successCode">我成功了</span>"</span>);</span></div>
    <div class="code-line indent-2" id="line-ret-success"><span class="line-no">15</span><span><span class="kw">return</span> <span class="num lost-fragment" data-return="0" aria-hidden="true"><span class="fragment-text">0</span></span>;</span></div>
    <div class="code-line indent-1" id="line-else"><span class="line-no">16</span><span>} <span class="kw">else</span> {</span></div>
    <div class="code-line indent-2" id="line-failure"><span class="line-no">17</span><span>printf(<span class="str">"门关上了\\n"</span>);</span></div>
    <div class="code-line indent-2" id="line-ret-failure"><span class="line-no">18</span><span><span class="kw">return</span> <span class="num lost-fragment" data-return="-1" aria-hidden="true"><span class="fragment-text">-1</span></span>;</span></div>
    <div class="code-line indent-1" id="line-endif"><span class="line-no">19</span><span>}</span></div>
    <div class="code-line" id="line-endmain"><span class="line-no">20</span><span>}</span></div>`;

  const LEVEL4_EDITOR = `
    <div class="code-line"><span class="line-no">01</span><span><span class="kw">#include</span> <span class="str">&lt;iostream&gt;</span></span></div>
    <div class="code-line"><span class="line-no">02</span><span><span class="kw">using namespace</span> std;</span></div>
    <div class="code-line"><span class="line-no">03</span><span></span></div>
    <div class="code-line" id="line-main"><span class="line-no">04</span><span><span class="kw">int</span> <span class="fn">main</span>() {</span></div>
    <div class="code-line indent-1" id="line-key"><span class="line-no">05</span><span><span class="kw">bool</span> hasKey = <select id="limitInput" class="code-input bool-input" data-bool="key" aria-label="hasKey 的值"><option value="true" selected>true</option><option value="false">false</option></select>;</span></div>
    <div class="code-line indent-1" id="line-day"><span class="line-no">06</span><span><span class="kw">bool</span> isDay = <select id="boolDay" class="code-input bool-input" data-bool="day" aria-label="isDay 的值"><option value="true" selected>true</option><option value="false">false</option></select>;</span></div>
    <div class="code-line indent-1" id="line-small"><span class="line-no">07</span><span><span class="kw">bool</span> isYellow = <select id="boolYellow" class="code-input bool-input" data-bool="yellow" aria-label="isYellow 的值"><option value="false" selected>false</option><option value="true">true</option></select>;</span></div>
    <div class="code-line"><span class="line-no">08</span><span></span></div>
    <div class="code-line indent-1" id="line-door1"><span class="line-no">09</span><span><span class="kw">if</span> (hasKey &amp;&amp; (isDay || isYellow)) {</span></div>
    <div class="code-line indent-2" id="line-open1"><span class="line-no">10</span><span>cout &lt;&lt; <span class="str">"第一道门开了"</span>;</span></div>
    <div class="code-line indent-2" id="line-return1"><span class="line-no">11</span><span>} <span class="kw">else</span> { <span class="kw">return</span> <span class="num lost-fragment" data-return="-1" aria-hidden="true"><span class="fragment-text">-1</span></span>; }</span></div>
    <div class="code-line indent-1" id="line-door2"><span class="line-no">12</span><span><span class="kw">if</span> (!isDay || hasKey) {</span></div>
    <div class="code-line indent-2" id="line-open2"><span class="line-no">13</span><span>cout &lt;&lt; <span class="str">"第二道门开了"</span>;</span></div>
    <div class="code-line indent-2" id="line-return2"><span class="line-no">14</span><span>} <span class="kw">else</span> { <span class="kw">return</span> <span class="num lost-fragment" data-return="-2" aria-hidden="true"><span class="fragment-text">-2</span></span>; }</span></div>
    <div class="code-line indent-1" id="line-door3"><span class="line-no">15</span><span><span class="kw">if</span> (!isDay &amp;&amp; isYellow) {</span></div>
    <div class="code-line indent-2" id="line-open3"><span class="line-no">16</span><span>cout &lt;&lt; <span class="str">"第三道门开了"</span>;</span></div>
    <div class="code-line indent-2" id="line-return3"><span class="line-no">17</span><span>} <span class="kw">else</span> { <span class="kw">return</span> <span class="num lost-fragment" data-return="-3" aria-hidden="true"><span class="fragment-text">-3</span></span>; }</span></div>
    <div class="code-line"><span class="line-no">18</span><span></span></div>
    <div class="code-line indent-1" id="line-success"><span class="line-no">19</span><span>cout &lt;&lt; <span class="str">"<span id="successCode">我成功了</span>"</span>;</span></div>
    <div class="code-line indent-1" id="line-ret-success"><span class="line-no">20</span><span><span class="kw">return</span> <span class="num lost-fragment" data-return="0" aria-hidden="true"><span class="fragment-text">0</span></span>;</span></div>
    <div class="code-line" id="line-endmain"><span class="line-no">21</span><span>}</span></div>`;

  function storageRead(key, fallback) {
    try {
      const value = window.localStorage.getItem(key);
      return value === null ? fallback : value;
    } catch (_) { return fallback; }
  }
  function storageWrite(key, value) {
    try { window.localStorage.setItem(key, String(value)); } catch (_) { /* Optional storage. */ }
  }
  let playerRecords = [];
  let totalRecords = 0;
  let recordsError = '';

  async function recordRequest(path, options = {}) {
    let response;
    try {
      response = await window.fetch(path, {
        ...options,
        credentials: 'same-origin',
        headers: {
          Accept: 'application/json',
          ...(options.body ? { 'Content-Type': 'application/json' } : {}),
          ...(options.headers || {})
        }
      });
    } catch (_) {
      throw new Error('无法连接通关记录服务');
    }
    let data = {};
    try { data = await response.json(); }
    catch (_) { throw new Error('通关记录服务返回了无效内容'); }
    if (!response.ok) throw new Error(data.error || `记录请求失败（${response.status}）`);
    return data;
  }

  async function loadPlayerRecords() {
    try {
      const data = await recordRequest('/api/game/records?limit=10');
      if (!Array.isArray(data.records)) throw new Error('记录列表格式无效');
      playerRecords = data.records.filter(record => record && typeof record.name === 'string' &&
        typeof record.created_at === 'string' && Number.isInteger(record.level) &&
        record.level >= 1 && record.level <= 4);
      totalRecords = Number.isInteger(data.total) ? data.total : playerRecords.length;
      recordsError = '';
    } catch (error) {
      playerRecords = [];
      totalRecords = 0;
      recordsError = error.message || '记录读取失败';
    }
    renderPlayerRecords();
  }

  function renderPlayerRecords() {
    dom.recordCount.textContent = String(totalRecords);
    dom.playerRecords.hidden = totalRecords === 0 && !recordsError;
    dom.playerList.replaceChildren();
    if (recordsError) {
      const item = document.createElement('li');
      item.textContent = `通关记录暂时无法读取：${recordsError}`;
      dom.playerList.appendChild(item);
      return;
    }
    for (const record of playerRecords) {
      const item = document.createElement('li');
      item.textContent = `${record.name} · 第 ${record.level} 关 · ${record.created_at}`;
      dom.playerList.appendChild(item);
    }
  }

  function offerPlayerName() {
    if (dom.playerDialog.open) return;
    dom.playerName.value = '';
    dom.nameError.textContent = '';
    dom.playerLevel.textContent = `第 ${LEVEL_CONTENT[game.level].number} 关 · 可以留下本次通关记录`;
    dom.playerDialog.showModal();
    window.setTimeout(() => dom.playerName.focus(), 50);
  }

  async function savePlayerRecord(event) {
    event.preventDefault();
    const name = dom.playerName.value.trim();
    if (!name) {
      dom.nameError.textContent = '请输入姓名，或点击取消。';
      dom.playerName.focus();
      return;
    }
    const saveButton = dom.playerForm.querySelector('.save-player');
    saveButton.disabled = true;
    dom.cancelPlayer.disabled = true;
    dom.nameError.textContent = '正在保存到本项目数据库…';
    try {
      await recordRequest('/api/game/records', {
        method: 'POST',
        body: JSON.stringify({ name, level: LEVEL_CONTENT[game.level].number })
      });
      await loadPlayerRecords();
      dom.playerDialog.close();
      dom.nameError.textContent = '';
    } catch (error) {
      dom.nameError.textContent = error.message || '保存失败，请稍后重试。';
    } finally {
      saveButton.disabled = false;
      dom.cancelPlayer.disabled = false;
    }
  }

  const SPEED_OPTIONS = [0.5, 1, 2, 4];
  const DEFAULT_LEVEL_SPEED = { 1: 1, 2: 0.5, 3: 1, 4: 1 };

  function speedForLevel(level) {
    const stored = Number(storageRead(`chickRun.speed.${level}`, ''));
    if (SPEED_OPTIONS.includes(stored)) return stored;
    if (level === 2) return DEFAULT_LEVEL_SPEED[level];
    const legacy = Number(storageRead('chickRun.speed', '1'));
    return SPEED_OPTIONS.includes(legacy) ? legacy : DEFAULT_LEVEL_SPEED[level];
  }

  let seed = 0x9e3779b9;
  function random() {
    seed |= 0;
    seed = seed + 0x6d2b79f5 | 0;
    let t = seed;
    t = Math.imul(t ^ t >>> 15, t | 1);
    t ^= t + Math.imul(t ^ t >>> 7, t | 61);
    return ((t ^ t >>> 14) >>> 0) / 4294967296;
  }

  class AudioEngine {
    constructor() {
      this.context = null;
      this.master = null;
      this.musicBus = null;
      this.musicTimer = null;
      this.musicStep = 0;
      this.muted = storageRead('chickRun.muted', 'false') === 'true';
    }
    init() {
      if (!this.context) {
        const AudioContextClass = window.AudioContext || window.webkitAudioContext;
        if (!AudioContextClass) return false;
        this.context = new AudioContextClass();
        this.master = this.context.createGain();
        this.musicBus = this.context.createGain();
        this.master.gain.value = this.muted ? 0 : 1;
        this.musicBus.gain.value = 1;
        this.musicBus.connect(this.master);
        this.master.connect(this.context.destination);
      }
      if (this.context.state === 'suspended') {
        const promise = this.context.resume();
        if (promise && promise.catch) promise.catch(() => {});
      }
      return true;
    }
    setMuted(value) {
      this.muted = value;
      storageWrite('chickRun.muted', value);
      if (this.master && this.context) this.master.gain.setTargetAtTime(value ? 0 : 1, this.context.currentTime, .015);
    }
    setPaused(value) {
      if (this.musicBus && this.context) this.musicBus.gain.setTargetAtTime(value ? 0 : 1, this.context.currentTime, .04);
    }
    tone(f0, f1, duration, volume, type = 'sine', delay = 0, music = false) {
      if (this.muted || !this.init()) return;
      const t = this.context.currentTime + delay;
      const oscillator = this.context.createOscillator();
      const gain = this.context.createGain();
      oscillator.type = type;
      oscillator.frequency.setValueAtTime(Math.max(1, f0), t);
      oscillator.frequency.exponentialRampToValueAtTime(Math.max(1, f1), t + duration);
      gain.gain.setValueAtTime(0, t);
      gain.gain.linearRampToValueAtTime(volume, t + Math.min(.018, duration / 4));
      gain.gain.exponentialRampToValueAtTime(.0001, t + duration);
      oscillator.connect(gain).connect(music ? this.musicBus : this.master);
      oscillator.start(t);
      oscillator.stop(t + duration + .02);
    }
    noise(duration = .14, volume = .18) {
      if (this.muted || !this.init()) return;
      const length = Math.floor(this.context.sampleRate * duration);
      const buffer = this.context.createBuffer(1, length, this.context.sampleRate);
      const data = buffer.getChannelData(0);
      for (let i = 0; i < length; ++i) data[i] = (random() * 2 - 1) * Math.pow(1 - i / length, 3);
      const source = this.context.createBufferSource();
      const gain = this.context.createGain();
      source.buffer = buffer;
      gain.gain.setValueAtTime(volume, this.context.currentTime);
      gain.gain.exponentialRampToValueAtTime(.0001, this.context.currentTime + duration);
      source.connect(gain).connect(this.master);
      source.start();
    }
    chirp() {
      this.tone(1050, 1750, .075, .035, 'square');
      this.tone(1450, 1080, .08, .03, 'square', .085);
    }
    footstep() { this.tone(170, 95, .055, .026, 'triangle'); }
    snap() { this.noise(.14, .22); this.tone(460, 90, .12, .05, 'square'); }
    splat() { this.tone(250, 52, .34, .11, 'sawtooth'); }
    boing() { this.tone(380, 880, .18, .08, 'sine'); this.tone(880, 530, .2, .07, 'sine', .17); }
    roar() { this.tone(92, 42, .6, .09, 'sawtooth'); this.tone(184, 66, .55, .035, 'square'); }
    gulp() { this.tone(310, 100, .3, .11, 'sine'); }
    happy() { [523.25, 659.25, 783.99, 1046.5].forEach((note, i) => this.tone(note, note * 1.01, .3, .045, 'triangle', i * .09)); }
    branch(good) { this.tone(good ? 660 : 240, good ? 880 : 170, .16, .028, 'sine'); }
    startMusic() {
      this.stopMusic();
      if (!this.init()) return;
      const notes = [261.63, 329.63, 392, 329.63, 293.66, 392, 440, 392];
      this.musicStep = 0;
      this.musicTimer = window.setInterval(() => {
        if (game.state !== 'running' || game.paused || this.muted) return;
        const lift = Math.pow(2, Math.min(game.a, 10) / 48);
        const note = notes[this.musicStep++ % notes.length] * lift;
        this.tone(note, note, .42, .014, 'triangle', 0, true);
      }, 460);
    }
    stopMusic() {
      if (this.musicTimer !== null) window.clearInterval(this.musicTimer);
      this.musicTimer = null;
      this.setPaused(false);
    }
  }
  const audio = new AudioEngine();

  const rawSleep = ms => new Promise(resolve => window.setTimeout(resolve, ms));
  async function wait(ms) {
    let remaining = ms / game.speed;
    while (remaining > 0) {
      if (game.paused) {
        await rawSleep(60);
        continue;
      }
      const slice = Math.min(remaining, 70);
      await rawSleep(slice);
      remaining -= slice;
    }
  }

  function positionOf(a) {
    if (a <= 10) return POSITION.start + a / 10 * (POSITION.nest - POSITION.start);
    return POSITION.mouth;
  }

  const LEVEL_CONTENT = {
    1: { number: 1, title: '读懂这段循环', text: '只提供输入范围；程序如何走，由你运行后观察。', target: 'N = ?', help: '输入 0–20 的整数。' },
    2: { number: 2, title: '听懂三只鸟，再走向第三道门', text: '听叫声，再读手稿。', target: 'printf', help: '输入一串字母，然后运行。' },
    3: { number: 3, title: '写出你推演的 10 位序列', text: '1 = 跳，0 = 不跳。障碍和返回值会告诉你哪里错了。', target: 'jumps[i]', help: '恰好 10 位，只能包含 0 和 1。' },
    4: { number: 4, title: '让三道门同时认可你', text: '填写三个 bool。钥匙、昼夜和颜色会随代码立即改变，但不告诉你答案。', target: '&& · || · !', help: '每个空只能选择 true 或 false。' }
  };

  function buildObstacles() {
    dom.obstacleLayer.replaceChildren();
    [...LEVEL3_OBSTACLES].forEach((value, index) => {
      const obstacle = document.createElement('div');
      const ground = value === '1';
      obstacle.className = `obstacle ${ground ? 'ground' : 'air'}`;
      obstacle.dataset.index = String(index);
      obstacle.dataset.kind = ground ? 'ground' : 'air';
      obstacle.style.left = `${positionOf(index)}%`;
      obstacle.title = ground ? '地面石头' : '空中藤蔓';
      obstacle.innerHTML = ground ? `
        <svg viewBox="0 0 80 100"><title>地面石头</title><path d="M10 76Q5 51 22 32Q42 6 63 32Q79 50 70 77Z" fill="#8f8875" stroke="#4e4b43" stroke-width="3"/><path d="M22 42l17 9 9-18M38 51l-7 18M51 55l12 10" fill="none" stroke="#5f5a4c" stroke-width="3" stroke-linecap="round"/><ellipse cx="40" cy="80" rx="34" ry="7" fill="rgba(54,55,38,.24)"/><text class="obstacle-index" x="40" y="94">${index}</text></svg>` : `
        <svg viewBox="0 0 80 110"><title>空中藤蔓</title><g class="vine-strand" fill="none" stroke-linecap="round"><path d="M40 0C16 22 67 34 37 55C12 74 57 81 35 98" stroke="#3e773e" stroke-width="9"/><path d="M40 0C25 24 60 35 39 54C23 72 54 82 35 98" stroke="#8bb95c" stroke-width="4"/><path d="M31 29Q5 15 12 42Q29 48 35 34M45 55Q72 42 66 68Q51 73 43 61M32 79Q9 69 15 94Q29 99 36 87" fill="#6da34d" stroke="#3e773e" stroke-width="2"/></g><text class="obstacle-index" x="40" y="108">${index}</text></svg>`;
      dom.obstacleLayer.appendChild(obstacle);
    });
  }

  function applyBoolScene() {
    dom.body.dataset.key = String(game.key);
    dom.body.dataset.day = String(game.day);
    dom.body.dataset.yellow = String(game.yellow);
  }

  function unlockWithKey(number) {
    if (!game.key) return;
    const door = dom.obstacleLayer.querySelector(`.door[data-door="${number}"]`);
    if (door) door.classList.add('unlocked');
    const key = document.createElement('span');
    key.className = 'flying-key';
    key.innerHTML = '<svg viewBox="0 0 40 40" aria-hidden="true"><circle cx="12" cy="12" r="9" fill="none" stroke="currentColor" stroke-width="5"/><path d="M18 18l17 17m-6-6 5 2m-1-7 5 2" fill="none" stroke="currentColor" stroke-width="5" stroke-linecap="round"/></svg>';
    key.style.left = `${positionOf([2, 5, 8][number - 1])}%`;
    key.style.bottom = `${currentBaseHeight() + 12}%`;
    trackEffect(key, 1100);
    requestAnimationFrame(() => key.classList.add('unlocking'));
  }

  function buildDoors() {
    dom.obstacleLayer.replaceChildren();
    const rules = ['hasKey && (isDay || isYellow)', '!isDay || hasKey', '!isDay && isYellow'];
    [2, 5, 8].forEach((position, index) => {
      const door = document.createElement('div');
      door.className = 'door bool-door';
      door.dataset.door = String(index + 1);
      door.style.left = `${positionOf(position)}%`;
      door.innerHTML = `
        <code class="door-rule">${rules[index]}</code>
        <span class="door-number">0${index + 1}</span>
        <div class="door-frame"><div class="door-panel"><span></span><span></span><span></span></div><div class="door-lintel"></div></div>`;
      dom.obstacleLayer.appendChild(door);
    });
  }

  function previewBird(index) {
    if (game.busy) return;
    const syllables = ['do', 're', 'mi'];
    const notes = [261.63, 293.66, 329.63];
    const door = dom.obstacleLayer.querySelector(`.door[data-door="${index + 1}"]`);
    if (!door) return;
    const bird = door.querySelector('.bird');
    bird.classList.remove('singing');
    void bird.offsetWidth;
    bird.classList.add('singing');
    audio.init();
    for (let i = 0; i < 3; ++i) audio.tone(notes[index], notes[index] * 1.015, .18, .055, 'triangle', i * .2);
    window.setTimeout(() => bird.classList.remove('singing'), 900);
  }

  function buildBirdDoors() {
    dom.obstacleLayer.replaceChildren();
    const colors = ['#e6a45d', '#80b8ce', '#d5a0cf'];
    [2, 5, 8].forEach((position, index) => {
      const door = document.createElement('div');
      door.className = 'door';
      door.dataset.door = String(index + 1);
      door.style.left = `${positionOf(position)}%`;
      door.innerHTML = `
        <button class="bird-listen" type="button" data-bird="${index}" aria-label="试听第 ${index + 1} 只鸟">
          <svg class="bird" viewBox="0 0 110 90">
            <path d="M36 64l-4 16M60 64l5 16M29 81l-12 3M68 81l12 3" fill="none" stroke="#755132" stroke-width="4" stroke-linecap="round"/>
            <path d="M25 48Q4 37 11 27Q27 29 38 40" fill="${colors[index]}" stroke="#654f3c" stroke-width="2"/>
            <ellipse cx="52" cy="48" rx="32" ry="28" fill="${colors[index]}" stroke="#654f3c" stroke-width="2"/>
            <ellipse class="bird-wing" cx="48" cy="52" rx="17" ry="14" fill="#fff2c2" stroke="#806345" stroke-width="2"/>
            <path d="M46 20Q37 2 50 6M55 19Q59 2 67 11" fill="none" stroke="${colors[index]}" stroke-width="5" stroke-linecap="round"/>
            <circle cx="65" cy="38" r="7" fill="#fffdf2"/><circle cx="67" cy="39" r="4" fill="#293138"/><circle cx="68" cy="37" r="1.5" fill="#fff"/>
            <path d="M82 45l20 8-20 8Z" fill="#e8893e" stroke="#8c4f2b" stroke-width="2"/>
            <path class="bird-beak" d="M82 54l20-1-18 9Z" fill="#cc6536"/>
          </svg>
        </button>
        <div class="door-frame"><div class="door-panel"><span></span><span></span><span></span></div><div class="door-lintel"></div></div>`;
      door.querySelector('.bird-listen').addEventListener('click', () => previewBird(index));
      dom.obstacleLayer.appendChild(door);
    });
  }


  function bindLimitInput() {
    dom.limit = $('limitInput');
    const inputs = game.level === 4 ? [dom.limit, $('boolDay'), $('boolYellow')] : [dom.limit];
    inputs.forEach(input => {
      const eventName = input.tagName === 'SELECT' ? 'change' : 'input';
      input.addEventListener(eventName, () => {
        input.removeAttribute('aria-invalid');
        dom.inputError.textContent = '';
        const raw = dom.limit.value.trim();
        if (game.level === 3) game.sequence = raw;
        else if (game.level === 4) {
          game.key = dom.limit.value === 'true';
          game.day = $('boolDay').value === 'true';
          game.yellow = $('boolYellow').value === 'true';
          applyBoolScene();
        } else game.limit = /^\d+$/.test(raw) ? Number(raw) : null;
        updateHUD();
      });
      input.addEventListener('keydown', event => {
        if (event.key === 'Enter') {
          event.preventDefault();
          runProgram();
        }
      });
    });
  }

  function renderEditor(level) {
    dom.codeBody.innerHTML = level === 1 ? levelOneEditor : level === 2 ? LEVEL2_EDITOR : level === 3 ? LEVEL3_EDITOR : LEVEL4_EDITOR;
    bindLimitInput();
    dom.successCode = $('successCode');
    dom.successCode.textContent = dom.successInput.value.trim() || '我成功了';
  }

  function switchLevel(level) {
    if (game.busy) return;
    game.level = level;
    game.completed = false;
    game.revealedReturns.clear();
    game.key = true;
    game.day = true;
    game.yellow = false;
    dom.body.dataset.level = String(level);
    const content = LEVEL_CONTENT[level];
    dom.missionIndex.textContent = `0${content.number}`;
    dom.missionTitle.textContent = content.title;
    dom.missionText.textContent = content.text;
    dom.missionTarget.textContent = content.target;
    dom.levelBadge.textContent = `TEST · LEVEL 0${content.number}`;
    dom.inputHelpText.textContent = content.help;
    document.querySelectorAll('button[data-level]').forEach(button => {
      button.setAttribute('aria-pressed', String(Number(button.dataset.level) === level));
    });
    renderEditor(level);
    if (level === 2) buildBirdDoors();
    else if (level === 3) buildObstacles();
    else if (level === 4) buildDoors();
    else dom.obstacleLayer.replaceChildren();
    applyBoolScene();
    game.speed = speedForLevel(level);
    resetAll();
    updateSpeedButton();
  }

  function buildScene() {
    let path = 'M0 600';
    const count = 44;
    const step = 1000 / count;
    for (let i = 0; i < count; ++i) {
      path += ` L${(i * step + step / 2).toFixed(1)} 535 L${((i + 1) * step).toFixed(1)} 600`;
    }
    dom.spikePath.setAttribute('d', `${path} Z`);
    for (let i = 0; i <= 11; ++i) {
      const label = document.createElement('span');
      label.className = 'position-label' + (i === 10 ? ' target' : i === 11 ? ' danger' : '');
      label.style.left = `${i === 11 ? POSITION.monster : positionOf(i)}%`;
      label.textContent = String(i);
      dom.labels.appendChild(label);
    }
    dom.nest.style.left = `${POSITION.nest}%`;
    dom.monster.style.left = `${POSITION.monster}%`;
    resetRope();
  }

  function resetRope() {
    for (const rope of [dom.ropeLeft, dom.ropeRight]) {
      rope.style.transition = 'none';
      rope.classList.remove('broken-left', 'broken-right');
    }
    dom.ropeLeft.style.width = `${POSITION.ropeEnd}%`;
    dom.ropeRight.style.left = `${POSITION.ropeEnd}%`;
    dom.ropeRight.style.width = `${100 - POSITION.ropeEnd}%`;
  }

  function setState(state) {
    game.state = state;
    dom.body.dataset.state = state;
    const label = STATE_LABELS[state] || state.toUpperCase();
    dom.programState.textContent = label;
    dom.executionStatus.textContent = label;
  }

  function showEvaluation(expression, result) {
    const text = `${expression} → ${result ? 'true' : 'false'}`;
    dom.conditionValue.textContent = text;
    dom.conditionChipText.textContent = text;
    dom.conditionChip.classList.remove('true', 'false');
    dom.conditionChip.classList.add(result ? 'true' : 'false');
  }

  function showInstruction(text) {
    dom.conditionValue.textContent = text;
    dom.conditionChipText.textContent = text;
    dom.conditionChip.classList.remove('true', 'false');
  }

  function currentBaseHeight() {
    return game.level === 1 ? HEIGHT.rope : 24;
  }

  function updateHUD(condition = null) {
    const display = game.level === 2 ? (game.answer || '?') : game.level === 3 ? game.index : game.level === 4 ? game.door : game.a;
    dom.hudName.textContent = game.level === 2 ? 'answer' : game.level === 3 ? 'i' : game.level === 4 ? 'door' : 'a';
    dom.hudCaption.textContent = game.level === 2 ? 'PRINTF STRING' : game.level === 3 ? 'STRING INDEX' : game.level === 4 ? 'BOOL STATE' : 'VARIABLE';
    dom.hudA.textContent = String(display);
    dom.iteration.textContent = String(game.iteration);
    dom.hudExtra.hidden = game.level === 1;
    if (game.level === 3) {
      if (game.index >= 10) dom.hudExtra.textContent = '10 格已完成';
      else {
        const symbol = game.sequence[game.index] || '?';
        dom.hudExtra.textContent = `jumps[i] = '${symbol}'`;
      }
    }
    if (game.level === 2) dom.hudExtra.textContent = `door = ${game.door} · birds[2]`;
    if (game.level === 4) dom.hudExtra.textContent = `key=${game.key} · day=${game.day} · yellow=${game.yellow}`;
    dom.conditionChip.classList.remove('true', 'false');
    if (condition === null) {
      dom.conditionChipText.textContent = game.busy ? '正在执行' : game.state === 'ready' ? '等待运行' : '本次运行结束';
      if (game.level === 2) dom.conditionValue.textContent = `door = ${game.door} · 3 道门`;
      else if (game.level === 3) dom.conditionValue.textContent = `i = ${game.index} · 10 格障碍`;
      else if (game.level === 4) dom.conditionValue.textContent = `key=${game.key} · day=${game.day} · yellow=${game.yellow}`;
      else dom.conditionValue.textContent = `a = ${game.a} · ${game.limit === null ? 'a < N' : `a < ${game.limit}`}`;
      if (!game.busy && game.state !== 'ready') {
        dom.conditionValue.textContent = game.level === 4 ? `door = ${game.door} · 执行结束` :
          `${game.level === 3 ? 'i' : game.level === 2 ? 'door' : 'a'} = ${display} · 执行结束`;
      }
    } else {
      showEvaluation(`${display} < ${game.limit}`, condition);
    }
  }

  function highlight(id) {
    document.querySelectorAll('.code-line.active').forEach(line => {
      line.classList.remove('active');
      line.classList.add('executed');
    });
    game.currentLine = id;
    if (id) $(id).classList.add('active');
  }

  function clearLog() {
    dom.console.replaceChildren();
    game.logCount = 0;
  }

  function log(text, type = 'system') {
    const placeholder = dom.console.querySelector('.console-placeholder');
    if (placeholder) placeholder.remove();
    const line = document.createElement('div');
    line.className = `log-line ${type}`;
    const number = document.createElement('span');
    number.className = 'log-number';
    number.textContent = String(++game.logCount).padStart(2, '0');
    const content = document.createElement('span');
    content.textContent = text;
    line.append(number, content);
    dom.console.appendChild(line);
    dom.console.scrollTop = dom.console.scrollHeight;
  }

  function showBubble(text, type = '') {
    dom.bubble.textContent = text;
    dom.bubble.className = 'speech-bubble';
    void dom.bubble.offsetWidth;
    dom.bubble.classList.add('pop');
    if (type) dom.bubble.classList.add(type);
  }

  function trackEffect(element, lifetime) {
    game.effectCount += 1;
    dom.effects.appendChild(element);
    window.setTimeout(() => {
      if (!element.isConnected) return;
      element.remove();
      game.effectCount = Math.max(0, game.effectCount - 1);
    }, lifetime);
  }

  function spawnNote(position) {
    const note = document.createElement('span');
    note.className = 'music-note';
    note.style.left = `${position + random() * 5 - 2.5}%`;
    note.style.bottom = `${currentBaseHeight() + 19 + random() * 5}%`;
    trackEffect(note, 1100);
  }

  function spawnFootstep(position) {
    const footprint = document.createElement('span');
    footprint.className = 'footprint';
    footprint.style.left = `${position - .6}%`;
    footprint.style.bottom = `${currentBaseHeight() - 2}%`;
    trackEffect(footprint, 1500);
    for (let i = 0; i < 3; ++i) {
      const dust = document.createElement('span');
      dust.className = 'dust';
      dust.style.left = `${position}%`;
      dust.style.bottom = `${currentBaseHeight()}%`;
      dust.style.setProperty('--dx', `${Math.round(random() * 50 - 25)}px`);
      dust.style.setProperty('--dy', `${Math.round(-10 - random() * 25)}px`);
      trackEffect(dust, 750);
    }
  }

  function setPosition(a, effects = false) {
    const position = positionOf(a);
    dom.chickPosition.style.left = `${position}%`;
    const look = Math.max(-7, Math.min(9, (position - POSITION.monster) / 7));
    dom.monsterPupils.style.transform = `translateX(${look.toFixed(1)}px)`;
    if (effects) spawnFootstep(position);
  }

  function confetti() {
    const colors = ['#ffe383','#a9dc85','#f2a29a','#8fd5ee','#d2b6ef','#fff8dc'];
    for (let i = 0; i < 38; ++i) {
      const piece = document.createElement('span');
      piece.className = 'confetti-piece';
      piece.style.left = `${POSITION.nest - 15 + random() * 30}%`;
      piece.style.top = `${18 + random() * 30}%`;
      piece.style.background = colors[Math.floor(random() * colors.length)];
      piece.style.setProperty('--drift', `${Math.round(random() * 160 - 80)}px`);
      piece.style.animationDelay = `${(random() * .32).toFixed(2)}s`;
      if (i % 3 === 0) piece.style.borderRadius = '50%';
      trackEffect(piece, 2300);
    }
    const ring = document.createElement('span');
    ring.className = 'spark-ring';
    ring.style.left = `${POSITION.nest}%`;
    ring.style.top = '55%';
    trackEffect(ring, 800);
  }

  function resetManuscript() {
    dom.body.classList.remove('manuscript-restored');
    const total = game.level === 1 ? 5 : game.level === 4 ? 4 : 3;
    let remaining = 0;
    document.querySelectorAll('.lost-fragment').forEach(fragment => {
      fragment.classList.remove('fragment-revealed');
      const value = fragment.dataset.return;
      const revealed = [2, 3, 4].includes(game.level) && (game.completed || (value !== undefined && game.revealedReturns.has(value)));
      if (revealed) {
        fragment.classList.add('fragment-revealed');
        fragment.removeAttribute('aria-hidden');
      } else {
        fragment.setAttribute('aria-hidden', 'true');
        remaining += 1;
      }
    });
    dom.manuscriptStatus.textContent = remaining ? `残卷 · ${remaining} 处缺损` : '手稿完整';
  }

  function restoreManuscript() {
    game.completed = true;
    dom.body.classList.add('manuscript-restored');
    dom.manuscriptStatus.textContent = '手稿已补全';
    document.querySelectorAll('.lost-fragment').forEach(fragment => {
      fragment.classList.add('fragment-revealed');
      fragment.removeAttribute('aria-hidden');
    });
  }

  function revealReturnFragment(value) {
    if (![2, 3, 4].includes(game.level)) return;
    game.revealedReturns.add(value);
    const fragment = document.querySelector(`.lost-fragment[data-return="${value}"]`);
    if (fragment) {
      fragment.classList.add('fragment-revealed');
      fragment.removeAttribute('aria-hidden');
    }
    const total = game.level === 1 ? 5 : game.level === 4 ? 4 : 3;
    const remaining = total - game.revealedReturns.size;
    dom.manuscriptStatus.textContent = `已揭示 return ${value} · 剩余 ${remaining} 处`;
  }

  function showResult(kind, title, text, mark) {
    dom.result.className = `stage-result ${kind}`;
    dom.resultMark.textContent = mark;
    dom.resultTitle.textContent = title;
    dom.resultText.textContent = text;
    dom.result.hidden = false;
  }

  function breakRope(position) {
    for (const rope of [dom.ropeLeft, dom.ropeRight]) {
      rope.style.transition = 'none';
    }
    dom.ropeLeft.style.width = `${position}%`;
    dom.ropeRight.style.left = `${position}%`;
    dom.ropeRight.style.width = `${100 - position}%`;
    void dom.ropeLeft.offsetWidth;
    for (const rope of [dom.ropeLeft, dom.ropeRight]) {
      rope.style.transition = 'transform .75s cubic-bezier(.4,0,1,1),opacity .75s';
    }
    dom.ropeLeft.classList.add('broken-left');
    dom.ropeRight.classList.add('broken-right');
    audio.snap();
  }

  async function dropChick(target) {
    dom.chick.classList.remove('walking');
    dom.chickPosition.classList.add('falling');
    dom.chickPosition.style.bottom = `${target}%`;
    await wait(650);
    dom.chickPosition.classList.remove('falling');
  }

  async function swallowChick() {
    dom.chick.classList.remove('walking');
    dom.chick.classList.add('scared');
    breakRope(POSITION.mouth);
    dom.monster.classList.add('open');
    audio.roar();
    await wait(430);
    dom.bubble.style.opacity = '0';
    dom.chickPosition.style.left = `${POSITION.monster - 2}%`;
    dom.chickPosition.style.transform = 'translateX(-50%) scale(.08) rotate(360deg)';
    dom.chickPosition.style.opacity = '.2';
    await wait(560);
    dom.chickPosition.style.visibility = 'hidden';
    dom.monster.classList.remove('open');
    dom.monster.classList.add('chew');
    audio.gulp();
    await wait(980);
    dom.monster.classList.remove('chew');
  }

  function resetVisuals() {
    resetManuscript();
    dom.chickPosition.className = 'chick-position';
    dom.chickPosition.style.transition = 'none';
    dom.chickPosition.style.left = `${POSITION.start}%`;
    dom.chickPosition.style.bottom = `${currentBaseHeight()}%`;
    dom.chickPosition.style.transform = 'translateX(-50%)';
    dom.chickPosition.style.opacity = '1';
    dom.chickPosition.style.visibility = 'visible';
    dom.chick.setAttribute('class', 'chick');
    dom.monster.className = 'monster pasta-god';
    dom.monster.style.bottom = game.level === 1 ? '30%' : '15%';
    dom.monsterPupils.style.transform = '';
    dom.nest.className = 'nest';
    dom.obstacleLayer.querySelectorAll('.obstacle.hit').forEach(obstacle => obstacle.classList.remove('hit'));
    dom.obstacleLayer.querySelectorAll('.door').forEach(door => door.classList.remove('open', 'closed', 'unlocked'));
    dom.obstacleLayer.querySelectorAll('.bird').forEach(bird => bird.classList.remove('singing'));
    dom.stage.classList.remove('shaking');
    dom.result.hidden = true;
    dom.effects.replaceChildren();
    game.effectCount = 0;
    resetRope();
    document.querySelectorAll('.code-line').forEach(line => line.classList.remove('active', 'executed'));
    game.currentLine = null;
    showBubble(game.level === 3 ? 'i = 0' : game.level === 4 ? 'true / false' : 'a = 0');
    void dom.chickPosition.offsetWidth;
    dom.chickPosition.style.transition = '';
  }

  function showConsolePlaceholder() {
    const placeholder = document.createElement('div');
    placeholder.className = 'console-placeholder';
    placeholder.textContent = '程序输出将在这里显示。';
    dom.console.replaceChildren(placeholder);
    game.logCount = 0;
  }

  function resetAll() {
    if (game.busy) return;
    game.a = 0;
    game.limit = null;
    game.iteration = 0;
    game.sequence = '';
    game.index = 0;
    game.answer = '';
    game.door = 1;
    game.paused = false;
    resetVisuals();
    showConsolePlaceholder();
    setState('ready');
    updateHUD();
    dom.limit.removeAttribute('aria-invalid');
    dom.inputError.textContent = '';
    dom.pause.querySelector('span').textContent = '暂停';
    dom.pause.disabled = true;
    audio.setPaused(false);
    audio.stopMusic();
  }

  function validateLimit() {
    const raw = dom.limit.value.trim();
    let message = '';
    if (!/^\d{1,2}$/.test(raw)) message = '请输入 0–20 的整数。';
    else if (Number(raw) > MAX_LIMIT) message = '为保证演示节奏，N 不能超过 20。';
    dom.inputError.textContent = message;
    dom.limit.setAttribute('aria-invalid', message ? 'true' : 'false');
    if (message) {
      dom.limit.focus();
      return null;
    }
    return Number(raw);
  }

  function setRunningControls(running) {
    game.busy = running;
    dom.run.disabled = running;
    dom.reset.disabled = running;
    dom.limit.readOnly = running;
    dom.successInput.readOnly = running;
    dom.pause.disabled = !running;
    document.querySelectorAll('button[data-level]').forEach(button => { button.disabled = running; });
    document.querySelectorAll('.bool-input').forEach(input => { input.disabled = running; });
    document.querySelectorAll('.bird-listen').forEach(button => { button.disabled = running; });
  }

  function finishRun(result) {
    // A return exits immediately; closing braces are not separately executed.
    highlight(null);
    setState(result);
    setRunningControls(false);
    updateHUD();
    dom.pause.querySelector('span').textContent = '暂停';
    if (result === 'success') offerPlayerName();
  }

  async function runLevelOne() {
    if (game.busy) return;
    const limit = validateLimit();
    if (limit === null) return;
    setRunningControls(true);
    game.a = 0;
    game.limit = limit;
    game.iteration = 0;
    game.paused = false;
    resetVisuals();
    clearLog();
    setState('running');
    updateHUD();
    dom.pause.querySelector('span').textContent = '暂停';
    audio.init();
    audio.startMusic();
    log(`main() 开始，N = ${limit}`);
    highlight('line-main');
    await wait(BASE_STEP * .45);
    highlight('line-decl');
    log('int a = 0;');
    updateHUD();
    await wait(BASE_STEP);
    dom.chick.classList.add('walking');

    while (true) {
      highlight('line-for');
      const condition = game.a < game.limit;
      updateHUD(condition);
      await wait(BASE_STEP);
      if (!condition) break;

      highlight('line-cout');
      setPosition(game.a);
      showBubble(`a = ${game.a}`);
      dom.chick.classList.remove('chirp');
      void dom.chick.offsetWidth;
      dom.chick.classList.add('chirp');
      audio.chirp();
      spawnNote(positionOf(game.a));
      log(`a = ${game.a}`, 'output');
      await wait(BASE_STEP);

      highlight('line-increment');
      showInstruction('a++ · 循环体内递增');
      game.a += 1;
      game.iteration += 1;
      setPosition(game.a, true);
      audio.footstep();
      updateHUD();
      await wait(BASE_STEP * .65);

      highlight('line-monster-if');
      const eaten = game.a > 10;
      showEvaluation('a > 10', eaten);
      await wait(BASE_STEP * .5);
      if (eaten) {
        highlight('line-eat');
        showBubble('被意面神吃掉！', 'sad');
        log('被意面神吃掉！', 'failure');
        await wait(BASE_STEP * .55);
        highlight('line-ret-eat');
        showInstruction('return -1 · 循环体内返回');
        log('程序在 for 循环内返回 -1：被意面神吞掉。', 'failure');
        await swallowChick();
        showResult('failure', '循环体内触发意面神分支', `a = ${game.a} > 10；立即 return -1。`, '-1');
        finishRun('eaten');
        return;
      }
      highlight('line-monster-end');
      await wait(BASE_STEP * .25);
      highlight('line-endfor');
      await wait(BASE_STEP * .3);
    }

    dom.chick.classList.remove('walking', 'chirp');
    audio.stopMusic();
    const result = game.a === 10 ? 'success' : 'dead';
    if (result === 'success') {
      highlight('line-if');
      showEvaluation('a == 10', true);
      audio.branch(true);
      await wait(BASE_STEP * .55);
      highlight('line-success');
      const message = dom.successInput.value.trim() || '我成功了';
      showBubble(message, 'good');
      log(message, 'success');
      dom.chick.classList.add('chirp');
      await wait(BASE_STEP);
      highlight('line-ret-success');
      showInstruction('return 0 · 成功');
      log('程序返回 0：成功。', 'success');
      await wait(BASE_STEP * .5);
      breakRope(POSITION.nest);
      await wait(170);
      await dropChick(HEIGHT.nest);
      audio.boing();
      dom.nest.classList.add('wiggle');
      dom.chick.classList.add('happy');
      dom.monster.classList.add('foiled');
      confetti();
      audio.happy();
      restoreManuscript();
      showResult('success', '成功落入鸡窝，残卷已补全', `循环执行 10 次，return 0；${message}`, '0');
      await wait(700);
    } else {
      highlight('line-if');
      showEvaluation('a == 10', false);
      await wait(BASE_STEP * .4);
      highlight('line-else');
      audio.branch(false);
      await wait(BASE_STEP * .45);
      highlight('line-dead');
      showBubble('dead', 'sad');
      log('dead', 'failure');
      await wait(BASE_STEP);
      highlight('line-ret-dead');
      showInstruction('return -2 · 陷阱');
      log('程序返回 -2：落入陷阱。', 'failure');
      await wait(BASE_STEP * .45);
      breakRope(positionOf(game.a));
      await wait(170);
      await dropChick(HEIGHT.spikes);
      audio.splat();
      dom.chickPosition.classList.add('dead');
      dom.stage.classList.add('shaking');
      showResult('failure', '落入陷阱', `a = ${game.a}；执行 return -2，只有 a == 10 才安全。`, '-2');
      await wait(700);
      dom.stage.classList.remove('shaking');
    }
    finishRun(result);
  }

  function togglePause() {
    if (!game.busy) return;
    game.paused = !game.paused;
    setState(game.paused ? 'paused' : 'running');
    dom.pause.querySelector('span').textContent = game.paused ? '继续' : '暂停';
    audio.setPaused(game.paused);
    updateHUD();
  }

  function updateSpeedButton() {
    dom.speed.textContent = `速度 ×${game.speed}`;
    dom.speed.setAttribute('aria-label', `当前 ${game.speed} 倍速，点击切换`);
    dom.stage.style.setProperty('--move-ms', `${420 / game.speed}ms`);
    dom.stage.style.setProperty('--fall-ms', `${580 / game.speed}ms`);
    dom.stage.style.setProperty('--suck-ms', `${500 / game.speed}ms`);
    dom.stage.style.setProperty('--walk-ms', `${340 / game.speed}ms`);
    dom.stage.style.setProperty('--leg-ms', `${320 / game.speed}ms`);
    dom.stage.style.setProperty('--wing-ms', `${380 / game.speed}ms`);
  }

  function updateMuteButton() {
    dom.mute.textContent = audio.muted ? '音效：关' : '音效：开';
    dom.mute.setAttribute('aria-pressed', String(audio.muted));
  }

  dom.run.addEventListener('click', runProgram);
  dom.pause.addEventListener('click', togglePause);
  dom.reset.addEventListener('click', () => {
    resetAll();
    if (dom.limit.tagName !== 'SELECT') dom.limit.value = '';
    dom.limit.focus();
  });
  dom.speed.addEventListener('click', () => {
    game.speed = SPEED_OPTIONS[(SPEED_OPTIONS.indexOf(game.speed) + 1) % SPEED_OPTIONS.length];
    storageWrite('chickRun.speed', game.speed);
    storageWrite(`chickRun.speed.${game.level}`, game.speed);
    updateSpeedButton();
  });
  dom.mute.addEventListener('click', () => {
    if (audio.muted) audio.init();
    audio.setMuted(!audio.muted);
    updateMuteButton();
  });
  dom.successInput.addEventListener('input', () => {
    dom.successCode.textContent = dom.successInput.value.trim() || '我成功了';
  });
  document.addEventListener('keydown', event => {
    if (event.key.toLowerCase() === 'p' && game.busy) {
      event.preventDefault();
      togglePause();
    }
  });
  document.addEventListener('visibilitychange', () => {
    if (document.hidden && game.busy && !game.paused) togglePause();
  });

  function validateSequence() {
    const raw = dom.limit.value.trim();
    const valid = /^[01]{10}$/.test(raw);
    dom.inputError.textContent = valid ? '' : '需要恰好 10 位，只能包含 0 和 1。';
    dom.limit.setAttribute('aria-invalid', valid ? 'false' : 'true');
    if (!valid) {
      dom.limit.focus();
      return null;
    }
    return raw;
  }

  function currentObstacle() {
    return dom.obstacleLayer.querySelector(`.obstacle[data-index="${game.index}"]`);
  }

  async function runLevelThree() {
    if (game.busy) return;
    const sequence = validateSequence();
    if (sequence === null) return;
    setRunningControls(true);
    game.sequence = sequence;
    game.a = 0;
    game.index = 0;
    game.iteration = 0;
    game.paused = false;
    resetVisuals();
    clearLog();
    setState('running');
    updateHUD();
    dom.pause.querySelector('span').textContent = '暂停';
    audio.init();
    audio.startMusic();
    log('10 位跳跃序列已载入，开始逐格执行。');

    highlight('line-main');
    await wait(BASE_STEP * .35);
    highlight('line-decl');
    showInstruction('string jumps = 玩家序列');
    await wait(BASE_STEP * .55);

    for (let i = 0; i < 10; ++i) {
      game.index = i;
      updateHUD();
      highlight('line-for');
      showEvaluation('i < 10', true);
      await wait(BASE_STEP * .55);

      const choice = game.sequence[i];
      highlight('line-cout');
      showBubble(`i = ${i} · jump = '${choice}'`);
      log(`i = ${i}, jump = '${choice}'`, 'output');
      audio.chirp();
      await wait(BASE_STEP * .55);

      if (choice === '1') {
        highlight('line-jump-if');
        showEvaluation(`jumps[${i}] == '1'`, true);
        await wait(BASE_STEP * .45);
        highlight('line-air-if');
        const collision = LEVEL3_OBSTACLES[i] === '0';
        showEvaluation(`isAir(${i})`, collision);
        dom.chickPosition.classList.add('hopping');
        dom.chickPosition.style.bottom = '49%';
        setPosition(i, true);
        audio.footstep();
        await wait(BASE_STEP * .65);
        if (collision) {
          highlight('line-air-if');
          showInstruction('return -2 · 撞上空中的藤蔓');
          log('程序返回 -2：撞上空中藤蔓。', 'failure');
          audio.stopMusic();
          audio.roar();
          dom.chickPosition.classList.remove('hopping');
          dom.chickPosition.classList.add('hit-air');
          dom.monster.classList.add('open');
          const obstacle = currentObstacle();
          if (obstacle) obstacle.classList.add('hit');
          revealReturnFragment('-2');
          await wait(700);
          showResult('failure', `第 ${i} 格：后仰撞藤`, `跳到空中时 isAir(${i}) 为 true，立即 return -2。`, '-2');
          finishRun('air');
          return;
        }
      } else {
        highlight('line-jump-if');
        showEvaluation(`jumps[${i}] == '1'`, false);
        await wait(BASE_STEP * .4);
        highlight('line-else');
        showInstruction('else · 保持在地面层');
        await wait(BASE_STEP * .35);
        highlight('line-ground-if');
        const collision = LEVEL3_OBSTACLES[i] === '1';
        showEvaluation(`isGround(${i})`, collision);
        dom.chick.classList.add('walking');
        dom.chickPosition.style.bottom = `${currentBaseHeight()}%`;
        setPosition(i, true);
        audio.footstep();
        await wait(BASE_STEP * .65);
        if (collision) {
          highlight('line-ground-if');
          showInstruction('return -1 · 地面石头绊倒');
          log('程序返回 -1：撞上地面石头。', 'failure');
          audio.stopMusic();
          audio.splat();
          dom.chick.classList.remove('walking');
          dom.chickPosition.classList.add('trip-ground');
          dom.stage.classList.add('shaking');
          const obstacle = currentObstacle();
          if (obstacle) obstacle.classList.add('hit');
          revealReturnFragment('-1');
          await wait(650);
          dom.stage.classList.remove('shaking');
          showResult('failure', `第 ${i} 格：前扑绊倒`, `不跳时 isGround(${i}) 为 true，立即 return -1。`, '-1');
          finishRun('ground');
          return;
        }
      }

      dom.chickPosition.classList.remove('hopping');
      dom.chick.classList.remove('walking');
      dom.chickPosition.style.bottom = `${currentBaseHeight()}%`;
      highlight('line-endfor');
      showInstruction('i++ · 进入下一格');
      game.iteration += 1;
      updateHUD();
      await wait(BASE_STEP * .45);
    }

    game.index = 10;
    setPosition(10, true);
    updateHUD();
    audio.stopMusic();
    highlight('line-for');
    showEvaluation('i < 10', false);
    await wait(BASE_STEP * .45);
    highlight('line-success');
    const message = dom.successInput.value.trim() || '我成功了';
    showBubble(message, 'good');
    log(message, 'success');
    audio.branch(true);
    await wait(BASE_STEP * .55);
    highlight('line-ret-success');
    showInstruction('return 0 · 全部障碍通过');
    log('程序返回 0：全部 10 格通过。', 'success');
    await dropChick(HEIGHT.nest);
    audio.boing();
    dom.nest.classList.add('wiggle');
    dom.chick.classList.add('happy');
    dom.monster.classList.add('foiled');
    confetti();
    audio.happy();
    game.revealedReturns = new Set(['0', '-1', '-2']);
    restoreManuscript();
    showResult('success', '十格全部正确，残卷完整修复', `string 下标与嵌套分支均执行正确；return 0。`, '0');
    finishRun('success');
  }

  async function runLevelFour() {
    if (game.busy) return;
    setRunningControls(true);
    game.door = 1;
    game.iteration = 0;
    game.paused = false;
    resetVisuals();
    clearLog();
    setState('running');
    updateHUD();
    dom.pause.querySelector('span').textContent = '暂停';
    audio.init();
    audio.startMusic();
    log(`bool 状态：hasKey=${game.key}，isDay=${game.day}，isYellow=${game.yellow}`);

    highlight('line-main');
    await wait(BASE_STEP * .35);
    highlight('line-key');
    showInstruction(`hasKey = ${game.key}`);
    await wait(BASE_STEP * .4);
    highlight('line-day');
    showInstruction(`isDay = ${game.day}`);
    await wait(BASE_STEP * .4);
    highlight('line-small');
    showInstruction(`isYellow = ${game.yellow}`);
    await wait(BASE_STEP * .45);

    const rules = [
      { expression: 'hasKey && (isDay || isYellow)', pass: game.key && (game.day || game.yellow), position: 2 },
      { expression: '!isDay || hasKey', pass: !game.day || game.key, position: 5 },
      { expression: '!isDay && isYellow', pass: !game.day && game.yellow, position: 8 }
    ];

    for (let index = 0; index < rules.length; ++index) {
      const number = index + 1;
      const rule = rules[index];
      game.door = number;
      setPosition(rule.position, true);
      updateHUD();
      highlight(`line-door${number}`);
      showEvaluation(rule.expression, rule.pass);
      await wait(BASE_STEP * .6);

      if (!rule.pass) {
        highlight(`line-return${number}`);
        showInstruction(`return -${number} · 第 ${number} 道门拒绝`);
        showBubble('门纹丝不动', 'sad');
        log(`第 ${number} 道门纹丝不动。`, 'failure');
        audio.stopMusic();
        audio.splat();
        const door = dom.obstacleLayer.querySelector(`.door[data-door="${number}"]`);
        if (door) door.classList.add('closed');
        dom.chickPosition.classList.add('door-crush');
        dom.stage.classList.add('shaking');
        revealReturnFragment(`-${number}`);
        await wait(650);
        dom.stage.classList.remove('shaking');
        showResult('failure', `第 ${number} 道门拒绝了你`, `${rule.expression} 为 false；立即 return -${number}。`, `-${number}`);
        finishRun(`door${number}`);
        return;
      }

      highlight(`line-open${number}`);
      showBubble(`第 ${number} 道门开了`, 'good');
      log(`第 ${number} 道门开了。`, 'success');
      const door = dom.obstacleLayer.querySelector(`.door[data-door="${number}"]`);
      if (door) door.classList.add('open');
      unlockWithKey(number);
      audio.branch(true);
      game.iteration += 1;
      updateHUD();
      await wait(BASE_STEP * .65);
    }

    audio.stopMusic();
    highlight('line-success');
    const message = dom.successInput.value.trim() || '我成功了';
    showBubble(message, 'good');
    log(message, 'success');
    await wait(BASE_STEP * .45);
    highlight('line-ret-success');
    showInstruction('return 0 · 三道门全部通过');
    log('程序返回 0：三道门全部通过。', 'success');
    setPosition(10, true);
    await dropChick(HEIGHT.nest);
    audio.boing();
    dom.nest.classList.add('wiggle');
    dom.chick.classList.add('happy');
    confetti();
    audio.happy();
    restoreManuscript();
    showResult('success', '三道门全部打开，残卷补全', '三个布尔条件均为 true；return 0。', '0');
    finishRun('success');
  }

  function singBirdDoor(index) {
    const syllables = ['do', 're', 'mi'];
    const notes = [261.63, 293.66, 329.63];
    const door = dom.obstacleLayer.querySelector(`.door[data-door="${index + 1}"]`);
    if (!door) return;
    const bird = door.querySelector('.bird');
    bird.classList.remove('singing');
    void bird.offsetWidth;
    bird.classList.add('singing');
    for (let i = 0; i < 3; ++i) audio.tone(notes[index], notes[index] * 1.015, .18, .055, 'triangle', i * .2);
    window.setTimeout(() => bird.classList.remove('singing'), 900);
  }

  function validateBirdAnswer() {
    const raw = dom.limit.value.trim();
    const valid = /^[A-Za-z]+$/.test(raw);
    dom.inputError.textContent = valid ? '' : '输入一串字母后再运行。';
    dom.limit.setAttribute('aria-invalid', valid ? 'false' : 'true');
    if (!valid) {
      dom.limit.focus();
      return null;
    }
    return raw;
  }

  async function runLevelTwo() {
    if (game.busy) return;
    const answer = validateBirdAnswer();
    if (answer === null) return;
    setRunningControls(true);
    game.answer = answer;
    game.door = 1;
    game.iteration = 0;
    game.paused = false;
    resetVisuals();
    clearLog();
    setState('running');
    updateHUD();
    dom.pause.querySelector('span').textContent = '暂停';
    audio.init();
    audio.startMusic();

    highlight('line-main');
    await wait(BASE_STEP * .4);
    highlight('line-decl');
    showInstruction('birds[0] · birds[1] · birds[2]');
    await wait(BASE_STEP * .55);
    highlight('line-answer');
    showInstruction('answer = 玩家输入');
    await wait(BASE_STEP * .45);

    highlight('line-print-do');
    singBirdDoor(0);
    showBubble('do,do,do');
    log('do,do,do', 'output');
    dom.obstacleLayer.querySelector('.door[data-door="1"]').classList.add('open');
    setPosition(2, true);
    audio.footstep();
    game.iteration += 1;
    updateHUD();
    await wait(BASE_STEP * .8);

    highlight('line-print-re');
    singBirdDoor(1);
    showBubble('re,re,re');
    log('re,re,re', 'output');
    dom.obstacleLayer.querySelector('.door[data-door="2"]').classList.add('open');
    game.door = 2;
    setPosition(5, true);
    audio.footstep();
    game.iteration += 1;
    updateHUD();
    await wait(BASE_STEP * .8);

    highlight('line-print-answer');
    singBirdDoor(2);
    showBubble(answer);
    log(answer, 'output');
    game.door = 3;
    setPosition(8, true);
    audio.footstep();
    game.iteration += 1;
    updateHUD();
    await wait(BASE_STEP * .7);

    audio.stopMusic();
    const correct = answer === 'mimimi';
    highlight('line-if');
    showEvaluation('answer == birds[2]', correct);
    await wait(BASE_STEP * .55);
    if (correct) {
      highlight('line-success');
      const message = dom.successInput.value.trim() || '我成功了';
      showBubble(message, 'good');
      log(message, 'success');
      audio.branch(true);
      await wait(BASE_STEP * .5);
      highlight('line-ret-success');
      showInstruction('return 0 · 第三道门打开');
      log('程序返回 0：字符串匹配，门已打开。', 'success');
      dom.obstacleLayer.querySelector('.door[data-door="3"]').classList.add('open');
      setPosition(10, true);
      await dropChick(HEIGHT.nest);
      audio.boing();
      dom.nest.classList.add('wiggle');
      dom.chick.classList.add('happy');
      confetti();
      audio.happy();
      restoreManuscript();
      showResult('success', '第三道门打开，残卷补全', 'printf 输出与第三只鸟的字符串完全一致；return 0。', '0');
      finishRun('success');
      return;
    }

    highlight('line-else');
    showInstruction('else · 字符串不一致');
    await wait(BASE_STEP * .35);
    highlight('line-failure');
    showBubble('门关上了', 'sad');
    log('门关上了', 'failure');
    await wait(BASE_STEP * .45);
    highlight('line-ret-failure');
    showInstruction('return -1 · 门关闭');
    log('程序返回 -1：第三道门关闭。', 'failure');
    dom.obstacleLayer.querySelector('.door[data-door="3"]').classList.add('closed');
    dom.chickPosition.classList.add('door-crush');
    dom.stage.classList.add('shaking');
    audio.splat();
    revealReturnFragment('-1');
    await wait(650);
    dom.stage.classList.remove('shaking');
    showResult('failure', '门关上了，小鸡被夹住', 'answer 与 birds[2] 不一致；立即 return -1。', '-1');
    finishRun('door');
  }


  async function runProgram() {
    if (game.busy) return;
    if (game.level === 1) await runLevelOne();
    else if (game.level === 2) await runLevelTwo();
    else if (game.level === 3) await runLevelThree();
    else await runLevelFour();
  }

  dom.playerForm.addEventListener('submit', savePlayerRecord);
  dom.cancelPlayer.addEventListener('click', () => dom.playerDialog.close());
  dom.playerName.addEventListener('input', () => { dom.nameError.textContent = ''; });
  dom.playerDialog.addEventListener('cancel', () => { dom.nameError.textContent = ''; });

  loadPlayerRecords();
  renderPlayerRecords();

  document.querySelectorAll('button[data-level]').forEach(button => {
    button.addEventListener('click', () => switchLevel(Number(button.dataset.level)));
  });

  buildScene();
  switchLevel(1);
  updateSpeedButton();
  updateMuteButton();
  window.__gameProbe = () => ({
    level: game.level, state: game.state, a: game.a, limit: game.limit, iteration: game.iteration,
    index: game.index,
    answer: game.answer, door: game.door, key: game.key, day: game.day, yellow: game.yellow, completed: game.completed,
    dialogOpen: dom.playerDialog.open, recordCount: totalRecords,
    recordsError, recordsOnServer: true,
    revealedReturns: [...game.revealedReturns],
    busy: game.busy, paused: game.paused, speed: game.speed, currentLine: game.currentLine,
    effectCount: game.effectCount, logCount: game.logCount, bubble: dom.bubble.textContent,
    chickClass: dom.chick.getAttribute('class'), chickPositionClass: dom.chickPosition.className,
    monsterClass: dom.monster.className, resultVisible: !dom.result.hidden,
    manuscriptRestored: dom.body.classList.contains('manuscript-restored'),
    damagedFragments: document.querySelectorAll('.lost-fragment[aria-hidden="true"]').length,
    renderer: 'SVG/DOM', entityCount: document.querySelectorAll('svg *').length
  });
  window.__GAME_READY__ = true;
})();

// Movimento da página: entrada ao rolar, abas, capítulos com a tela presa e o símbolo. Sem JavaScript tudo aparece.
// Os roteiros das cenas são do scene-player.js.
const calm = matchMedia('(prefers-reduced-motion:reduce)').matches
const all = (selector, root = document) => [...root.querySelectorAll(selector)]

// Entrada: irmãos chegam um depois do outro, uma vez só. No fim o atributo sai, para o mouse ter a transição do cartão.
const enter = el => {
  if (el.hasAttribute('data-draw')) el.classList.add('drawn')
  if (!el.hasAttribute('data-reveal')) return
  const order = all(':scope > [data-reveal], :scope > [data-came]', el.parentElement).indexOf(el)
  const delay = Math.min(2, Math.max(0, order)) * 70
  el.style.transitionDelay = `${delay}ms`
  el.classList.add('in')
  setTimeout(() => { el.removeAttribute('data-reveal'); el.setAttribute('data-came', ''); el.classList.remove('in'); el.style.transitionDelay = '' }, delay + 500)
}
const eye = new IntersectionObserver(seen => { for (const s of seen) if (s.isIntersecting) { eye.unobserve(s.target); enter(s.target) } }, { threshold: 0.12 })
for (const el of all('[data-reveal],[data-draw]')) eye.observe(el)

const come = el => { if (!calm) el.animate([{ opacity: 0, transform: 'translateY(14px)' }, { opacity: 1, transform: 'none' }], { duration: 280, easing: 'cubic-bezier(.22,1,.36,1)' }) }

// Abas: clique e setas do teclado.
function startTabs(list, onSelect) {
  const buttons = all('[role=tab]', list)
  const panelOf = b => document.getElementById(b.getAttribute('aria-controls'))
  const select = (button, isUser) => {
    for (const b of buttons) { const on = b === button; b.setAttribute('aria-selected', on); b.tabIndex = on ? 0 : -1; panelOf(b).hidden = !on }
    if (isUser) come(panelOf(button))
    onSelect?.(button)
  }
  for (const b of buttons) b.addEventListener('click', () => select(b, true))
  list.addEventListener('keydown', e => {
    const move = { ArrowRight: 1, ArrowDown: 1, ArrowLeft: -1, ArrowUp: -1 }[e.key]
    if (!move) return
    e.preventDefault()
    const next = buttons[(buttons.indexOf(document.activeElement) + move + buttons.length) % buttons.length]
    next.focus()
    select(next, true)
  })
  select(buttons[0], false)
}
for (const list of all('[data-tabs]')) startTabs(list)

// Capítulos. No computador a tela fica presa ao lado e troca conforme o texto passa; no celular os capítulos viram abas,
// para a página não ter uma tela inteira por capítulo.
for (const story of all('[data-story]')) {
  const wide = matchMedia('(min-width: 1000px)')
  const chapters = all('.chapter', story), stage = story.querySelector('.stage'), list = story.querySelector('.chapter-tabs')
  const figures = chapters.map(c => c.querySelector('.shot'))
  let active = -1, hasTabs = false
  const show = index => {
    if (index === active) return
    active = index
    chapters.forEach((c, i) => c.classList.toggle('is-active', i === index))
    figures.forEach((f, i) => { f.hidden = i !== index })
    come(figures[index])
  }
  const watch = new IntersectionObserver(seen => { for (const s of seen) if (s.isIntersecting) show(chapters.indexOf(s.target)) }, { rootMargin: '-48% 0px -48% 0px' })
  const lay = () => {
    active = -1
    watch.disconnect()
    if (wide.matches) {
      figures.forEach(f => stage.append(f))
      chapters.forEach(c => { c.hidden = false; c.removeAttribute('role'); watch.observe(c) })
      show(0)
    } else {
      figures.forEach((f, i) => { f.hidden = false; chapters[i].append(f) })
      chapters.forEach(c => c.setAttribute('role', 'tabpanel'))
      if (hasTabs) list.querySelector('[role=tab]').click()
      else { hasTabs = true; startTabs(list) }
    }
  }
  wide.addEventListener('change', lay)
  lay()
}

// "Reduzir movimento": cada cena para no momento que ela conta (a pergunta na tela), em vez de no fim vazio.
if (calm) for (const script of all('script[data-still]')) script.textContent = script.dataset.still

// Menu do celular: fecha ao escolher.
const menu = document.querySelector('.menu')
menu?.addEventListener('click', e => { if (e.target.closest('a')) menu.open = false })
document.addEventListener('keydown', e => { if (e.key === 'Escape' && menu?.open) { menu.open = false; menu.querySelector('summary').focus() } })

;
// O símbolo do ShellNod: quando toca e em que fase está. Vem depois de page.js (usa calm e all).
/* cópia de shellnod-desktop/src/symbol-motion.js: não mexa aqui, traga o arquivo de lá */
;
// Motor do movimento do símbolo do ShellNod (25/12/2026, opção "B · Junta e toca" escolhida pelo Danilo). Um ciclo só conta tudo:
//   T alguém trabalha (as três bolinhas andam e juntam) · E alguém espera você (duas ondas) · F terminou e você não viu (um pulo)
// As letras se somam: "TEF" anda, junta, toca, pula e recomeça. A mesma peça roda na Ilha e no site (shellnod-site,
// landing/source/shell-symbol.js traz uma cópia deste arquivo): mudou aqui, copie lá. Falta copiar a de 28/12/2026 (aro parado
// sem cortar as bolinhas): no site ela só muda o desenho de "reduzir movimento", porque lá a pergunta toca sempre.
// Só transform e opacidade; quem liga cada símbolo da tela é brand-symbol.js.
(root => {
  const LAP = 2400, JOINED = 2064, HOP = 800, SETTLE = 260;
  const pose = (x = 0, y = 0, sx = 1, sy = sx, opacity = 1) => ({ transform: `translate(${x}px, ${y}px) scale(${sx}, ${sy})`, opacity });
  const REST = pose(), HIDDEN = pose(0, 0, 1, 1, 0), OUT = [-19, 0, 19].map(y => pose(0, y, .62)), AHEAD = [-19, 0, 19].map(y => pose(8, y, .62));
  const SPLIT = 'cubic-bezier(.4, 0, .2, 1)', JOIN = 'cubic-bezier(.6, 0, .3, 1)', FALL = 'cubic-bezier(.5, 0, .9, .5)', RIPPLE = 'cubic-bezier(0, 0, .2, 1)';
  // Peças do desenho: [seletor, some quando parado?]
  const PARTS = { chevron: '.icon-motion__chevron', wave1: '.brand-symbol__wave', wave2: '.brand-symbol__wave.late', dot1: '.icon-motion__agent-1', dot2: '.icon-motion__agent-2', dot3: '.icon-motion__agent-3', floor: '.brand-symbol__floor' };
  const isHiddenAtRest = part => part.startsWith('wave') || part === 'floor';

  // Quadros: [ms, pose, curva até o próximo]
  const dots = list => ({ dot1: list, dot2: list, dot3: list });
  const lap = start => Object.fromEntries([[24, 33, 42], [36, 45, 54], [48, 57, 66]].map(([wait, ahead, back], i) => [`dot${i + 1}`,
    [[start, REST, SPLIT], [start + 432, OUT[i]], [start + wait * 24, OUT[i]], [start + ahead * 24, AHEAD[i]], [start + back * 24, OUT[i]], [start + 1728, OUT[i], JOIN], [start + JOINED, REST]]]));
  // O aro é desenhado no tamanho final e nasce em 1/3. Antes a linha tinha espessura fixa (non-scaling-stroke), e cada quadro
  // refazia o layout.
  const wave = start => [[start, HIDDEN], [start, pose(0, 0, .3333, .3333, .9), RIPPLE], [start + 1320, pose(0, 0, 1, 1, 0)]];
  const CALL = { ...dots([[0, REST], [240, pose(0, 0, 1.25)], [576, REST]]), wave1: wave(0), wave2: wave(450) };
  const hop = start => dots([[start, REST], [start + 130, pose(0, 2, 1.12, .84)], [start + 400, pose(0, -17, .96, 1.06), FALL], [start + 650, pose(0, 2, 1.15, .8)], [start + HOP, REST]]);
  const JUMP = dots([[0, REST], [160, REST], [320, pose(0, 3, 1.15, .8)], [720, pose(0, -22, .95, 1.08), FALL], [1120, pose(0, 3, 1.2, .75)], [1360, pose(0, -6)], [1600, REST]]);
  const nudge = start => ({ chevron: [[start, REST], [start + 110, pose(4)], [start + 330, REST]] });
  const merge = (...parts) => { const all = {}; for (const part of parts) for (const [name, list] of Object.entries(part)) (all[name] ||= []).push(...list); return all; };

  // hop/hopMs: onde o pulo começa e quanto dura. lap: onde as bolinhas voltam a andar. pause: parado depois do pulo, sem animação ligada.
  const MOTIONS = {
    T: { ms: LAP, parts: merge(lap(0), { chevron: [[1920, REST], [2112, pose(4)], [2352, REST]] }) },
    E: { ms: LAP, parts: CALL },
    F: { ms: 1600, pause: 4400, hop: 0, hopMs: 1600, parts: JUMP },
    TE: { ms: 1800 + JOINED, lap: 1800, parts: merge(nudge(0), CALL, lap(1800)) },
    TF: { ms: 1000 + JOINED, hop: 0, hopMs: HOP, lap: 1000, parts: merge(nudge(0), hop(0), lap(1000)) },
    EF: { ms: 3000, hop: 1400, hopMs: HOP, parts: merge(CALL, hop(1400)) },
    TEF: { ms: 2260 + JOINED, hop: 1400, hopMs: HOP, lap: 2260, parts: merge(nudge(0), CALL, hop(1400), lap(2260)) },
  };
  const framesOf = (parts, ms, edgeOf) => Object.fromEntries(Object.entries(parts).map(([part, list]) => {
    const edge = edgeOf(part), full = [...list];
    if (full[0][0] > 0) full.unshift([0, edge]); if (full.at(-1)[0] < ms) full.push([ms, edge]);
    return [part, full.map(([at, frame, easing = 'ease']) => ({ ...frame, offset: at / ms, easing }))];
  }));
  for (const motion of Object.values(MOTIONS)) motion.frames = framesOf(motion.parts, motion.ms, part => (isHiddenAtRest(part) ? HIDDEN : REST));

  // Pergunta antiga, com o aro parado em volta da bolinha do meio (28/12/2026, print do Danilo: o aro cortava as de cima e de baixo).
  // Nada passa por ele: trabalhando, só a de cima e a de baixo andam, menores e mais afastadas, sem juntar no meio; terminou, o aro
  // pula junto com o que está dentro. A seta não avança, porque encostaria nele. Os tempos do ciclo são os mesmos.
  const RING = { wave1: pose(0, 0, .5), dot1: pose(0, 0, .62), dot2: pose(0, 0, .62), dot3: pose(0, 0, .62) };
  const RING_WORK = { wave1: pose(0, 0, .45), dot1: pose(0, -21, .5), dot2: pose(0, 0, .62), dot3: pose(0, 21, .5) };
  const RING_AHEAD = { dot1: pose(8, -21, .5), dot3: pose(8, 21, .5) };
  const ringOf = key => (key.includes('T') ? RING_WORK : RING);
  const ringLap = start => Object.fromEntries([['dot1', 240], ['dot3', 1440]].map(([part, wait]) => [part,
    [[start + wait, RING_WORK[part], SPLIT], [start + wait + 288, RING_AHEAD[part], SPLIT], [start + wait + 576, RING_WORK[part]]]]));
  const lifted = ({ transform, opacity }, y) => ({ transform: `translateY(${y}px) ${transform}`, opacity });
  const ringHop = (ring, steps) => Object.fromEntries(Object.entries(ring).map(([part, frame]) => [part, steps.map(([at, y, easing]) => [at, lifted(frame, y), easing])]));
  const QUIET = {
    T: ringLap(0),
    F: ringHop(RING, [[0, 0], [320, 2], [720, -16, FALL], [1120, 2], [1360, -4], [1600, 0]]),
    TF: merge(ringHop(RING_WORK, [[0, 0], [130, 1], [400, -10, FALL], [650, 1], [HOP, 0]]), ringLap(1000)),
  };
  for (const [key, parts] of Object.entries(QUIET)) MOTIONS[key].quietFrames = framesOf(parts, MOTIONS[key].ms, part => ringOf(key)[part]);

  // "Reduzir movimento": desenho parado, e as marcas também se somam. Três pontos = trabalhando; aro = espera; traço = terminou.
  function stillOf(key) {
    const T = key.includes('T'), E = key.includes('E'), F = key.includes('F'), lift = F ? -8 : 0, still = {};
    if (T && E) Object.assign(still, F ? { wave1: pose(0, lift, .36), dot1: pose(0, lift - 18, .45), dot2: pose(0, lift, .45), dot3: pose(0, lift + 18, .45) } : RING_WORK);
    else if (T) for (const i of [0, 1, 2]) still[`dot${i + 1}`] = F ? pose(0, lift + (i - 1) * 16, .52) : OUT[i];
    else if (E || F) Object.assign(still, dots(pose(0, lift, E ? .62 : 1)));
    if (E && !T) still.wave1 = pose(0, lift, .5);
    if (F) still.floor = REST;
    return still;
  }

  // Um relógio para todos os símbolos de uma tela. Trocou o estado no meio do movimento: tudo volta ao lugar em 260 ms, de onde
  // está, e o novo começa dali (sem salto).
  // callFor: por quanto tempo uma pergunta toca a onda. Depois a onda vira o aro parado, até vir pergunta nova; trabalho e terminado
  // seguem andando com o aro ali (25/12/2026, pedido do Danilo: esperando por horas, a onda custava 15% do processador). O site não
  // passa nada e toca sempre.
  function createMotion({ isReduced = () => false, callFor = Infinity } = {}) {
    const symbols = new Map(); // desenho -> animações dele
    // asked: o que acontece. target: o que se move (sem o E, quando a pergunta já chamou o tempo dela).
    let asked = '', callUntil = 0, isQuiet = false, callTimer = 0;
    let target = '', current = null, last = '', wantsJump = false, isStopped = false, hopTimer = 0, pauseTimer = 0;
    const elapsed = () => performance.now() - current.origin;
    const partOf = (symbol, part) => symbol.querySelector(PARTS[part]);
    const cancel = symbol => { for (const animation of symbols.get(symbol) || []) animation.cancel(); };

    // O aro parado no lugar da onda. Só esperando, é o desenho inteiro do "reduzir movimento".
    const quietOf = () => (isQuiet ? ringOf(target) : {});
    function aim() {
      clearTimeout(callTimer);
      const left = asked.includes('E') ? callUntil - performance.now() : 0;
      isQuiet = asked.includes('E') && left <= 0; target = isQuiet ? asked.replace('E', '') : asked;
      if (left > 0 && left < Infinity && !isStopped && !isReduced()) callTimer = setTimeout(() => { aim(); change(); }, left);
    }

    function mount(symbol) {
      cancel(symbol); const animations = [], still = isReduced() ? stillOf(asked) : current?.kind === 'settle' ? {} : quietOf(), isMoving = !isReduced() && current?.frames;
      for (const part of Object.keys(PARTS)) {
        const el = partOf(symbol, part); if (!el) continue;
        el.style.transform = still[part]?.transform || ''; el.style.opacity = still[part] ? '1' : '';
        if (!isMoving || !current.frames[part]) continue;
        const animation = el.animate(current.frames[part], { duration: current.ms, iterations: current.isOnce ? 1 : Infinity, fill: 'both' });
        animation.currentTime = elapsed(); animations.push(animation);
      }
      symbols.set(symbol, animations);
    }
    const mountAll = () => { for (const symbol of symbols.keys()) mount(symbol); };
    function play(kind, frames, ms, { isOnce = false, at = 0, then } = {}) {
      clearTimeout(pauseTimer); clearTimeout(hopTimer);
      current = { kind, frames, ms, isOnce, isQuiet, origin: performance.now() - at }; mountAll();
      if (then) pauseTimer = setTimeout(then, ms - at);
    }
    function halt() { clearTimeout(pauseTimer); clearTimeout(hopTimer); current = null; mountAll(); }
    const rest = () => play('pause', null, MOTIONS.F.pause, { isOnce: true, then: () => start('F') });
    function start(kind, at = 0) {
      const { frames, quietFrames, ms, pause } = MOTIONS[kind];
      play(kind, isQuiet ? quietFrames : frames, ms, { at, isOnce: Boolean(pause), then: pause && (() => (target === 'F' ? rest() : begin())) });
    }
    function begin() {
      const before = last, isJump = wantsJump, isNewQuestion = target.includes('E') && !before.includes('E'); last = ''; wantsJump = false;
      // Quem já foi visto na hora em que terminou (a tela aberta era a dele) ainda ganha um pulo, uma vez.
      const kind = isJump && !isNewQuestion && !target.includes('F') ? MOTIONS[`${target}F`] && `${target}F` : target, motion = MOTIONS[kind];
      if (!motion) { halt(); return; }
      if (kind === 'F' && before && !isJump) { rest(); return; }
      start(kind, isNewQuestion ? 0 : isJump ? motion.hop : motion.lap ?? 0);
      if (kind !== target) change();
    }
    function change() {
      if (isStopped) return;
      if (isReduced()) { wantsJump = false; halt(); return; }
      const kind = current?.kind || '';
      if (kind === 'settle') return; // começa o que valer quando acabar
      if (!kind || kind === 'pause') { if (kind && target === 'F' && !wantsJump) return; last = kind && 'F'; begin(); return; }
      const motion = MOTIONS[kind], spent = elapsed() % motion.ms - motion.hop, isHopping = spent >= 0 && spent < motion.hopMs;
      if (isHopping) wantsJump = false;
      if (kind === target && !wantsJump && current.isQuiet === isQuiet) { clearTimeout(hopTimer); return; }
      // Só foi visto: o pulo que está no ar termina antes de sair do ciclo.
      if (isHopping && kind.replace('F', '') === target) { clearTimeout(hopTimer); hopTimer = setTimeout(change, motion.hopMs - spent); return; }
      last = kind;
      const model = [...symbols.keys()].find(symbol => symbols.get(symbol).length); if (!model) { begin(); return; }
      // Com o aro parado, a de cima e a de baixo não atravessam o aro: somem onde estão e aparecem no lugar novo.
      const frames = {}, quiet = quietOf(), wasQuiet = current.isQuiet, isOutside = wasQuiet && kind.includes('T') && target.includes('T');
      for (const part of Object.keys(PARTS)) {
        const { transform, opacity } = getComputedStyle(partOf(model, part)), from = transform === 'none' ? 'matrix(1, 0, 0, 1, 0, 0)' : transform;
        const isLeaving = isQuiet && !isOutside && (part === 'dot1' || part === 'dot3'), isRingGone = wasQuiet && !isQuiet && isHiddenAtRest(part);
        frames[part] = [{ transform: from, opacity: isRingGone ? 0 : opacity, easing: SPLIT }, isLeaving ? { transform: from, opacity: 0 } : quiet[part] ? { ...quiet[part] } : isHiddenAtRest(part) ? { transform: from, opacity: 0 } : { transform: 'matrix(1, 0, 0, 1, 0, 0)', opacity: 1 }];
      }
      play('settle', frames, SETTLE, { isOnce: true, then: begin });
    }
    return {
      add: mount, has: symbol => symbols.has(symbol),
      remove(symbol) { cancel(symbol); symbols.delete(symbol); },
      // key: '' ou as letras do que acontece; hasFinished: um terminou agora, pula já.
      // hasNewQuestion: a onda ganha o tempo dela de novo. A mesma pergunta aberta não ganha.
      show(key, hasFinished = false, hasNewQuestion = false) {
        const wasQuiet = isQuiet;
        if (!key.includes('E')) callUntil = 0; else if (hasNewQuestion || !callUntil) callUntil = performance.now() + callFor;
        asked = key; if (hasFinished) wantsJump = true;
        aim(); if (wasQuiet && !isQuiet) mountAll(); change();
      },
      // Tela escondida: nenhuma animação nem relógio. Ao voltar, começa do que vale agora.
      stop() { isStopped = true; clearTimeout(callTimer); wantsJump = false; last = ''; halt(); },
      resume() { if (!isStopped) return; isStopped = false; wantsJump = false; aim(); change(); },
      refresh() { aim(); halt(); last = ''; change(); },
      get playing() { return current?.kind || ''; },
    };
  }
  root.SymbolMotion = { MOTIONS, stillOf, createMotion };
})(typeof window === 'undefined' ? globalThis : window);
/* fim da cópia */

// Estado vivo das cenas. O símbolo do ShellNod segue os agentes com a regra do app: alguém trabalha, as três bolinhas andam;
// alguém espera, o ponto toca; alguém terminou, ele pula. As três coisas se somam num ciclo só.
function followStates(scene) {
  const motion = window.SymbolMotion.createMotion({ isReduced: () => calm })
  let marks = [], before = new Map()
  const read = () => {
    const main = all('.capsule .av, .bar .av', scene)
    const rings = main.length ? main : all('.av', scene).filter(ring => !ring.closest('[hidden]'))
    const has = state => rings.some(ring => ring.dataset.st === state)
    const hasFinished = rings.some(ring => ring.dataset.st === 'done' && before.has(ring) && before.get(ring) !== 'done')
    before = new Map(rings.map(ring => [ring, ring.dataset.st]))
    motion.show((has('work') ? 'T' : '') + (has('wait') ? 'E' : '') + (has('done') ? 'F' : ''), hasFinished)
  }
  // A cena que recomeça ou volta à vista parte do zero, com os símbolos que estão nela agora.
  const restart = () => {
    motion.stop()
    for (const mark of marks) motion.remove(mark)
    marks = [...all('.mark', scene)]
    for (const mark of marks) motion.add(mark)
    before = new Map(); read()
    if (!scene.classList.contains('asleep')) motion.resume()
  }
  new MutationObserver(changes => { if (changes.some(c => c.target === scene && c.type === 'childList' && [...c.addedNodes].some(n => n.nodeType === 1 && !n.matches('.scene-cursor, .scene-ripple')))) restart(); else if (changes.some(c => c.type === 'attributes')) read() }).observe(scene, { subtree: true, childList: true, attributes: true, attributeFilter: ['data-st', 'hidden'] })
  // Os anéis giram juntos, e o que aparece no meio entra na volta dos outros.
  scene.addEventListener('animationstart', e => {
    if (e.animationName !== 'state-spin') return
    for (const animation of e.target.getAnimations({ subtree: true })) if (animation.animationName === 'state-spin' && animation.playState === 'running') animation.startTime = 0
  })
  new IntersectionObserver(records => {
    const isAway = !records.at(-1).isIntersecting // podem chegar vários de uma vez; vale o último
    if (isAway === scene.classList.contains('asleep')) return
    scene.classList.toggle('asleep', isAway)
    if (isAway) motion.stop(); else restart()
  }).observe(scene)
  scene.classList.add('asleep'); motion.stop()
}
for (const scene of all('[data-scene]')) followStates(scene)

// Fora das cenas (topo, abertura, fechamento e rodapé): o mesmo ciclo, repetindo enquanto está à vista.
for (const mark of all('[data-cycle]')) {
  const motion = window.SymbolMotion.createMotion({ isReduced: () => calm })
  motion.add(mark); motion.stop(); motion.show(mark.dataset.cycle)
  new IntersectionObserver(records => { if (records.at(-1).isIntersecting) motion.resume(); else motion.stop() }).observe(mark)
}

;
/*
 * Cenas do produto em uso (skill landing-page, scenes.md): a tela real do produto, copiada em HTML com dados de
 * demonstração, conta um uso sozinha. Uma seta branca desliza até cada botão, clica (onda roxa), digita, arrasta e a
 * tela muda. Sem vídeo: leve, nítido em qualquer tamanho e legível sem JavaScript.
 *
 * Copie este arquivo para a página e carregue com <script src="scene-player.js" defer></script>. Cada cena:
 *
 *   <figure>
 *     <div data-scene data-proof="screen-board" aria-label="Quadro de tarefas"> ...a tela copiada...
 *       <script type="application/json" data-scene-script>
 *         [{ "click": "#new" }, { "type": "#title", "text": "Revisar contrato" }, { "set": "#card", "addClass": "is-done" }]
 *       </script>
 *     </div>
 *     <figcaption>Tela real do <produto>, com dados de demonstração</figcaption>
 *   </figure>
 *
 * Ações (uma por passo; o seletor procura dentro da cena):
 *   point "<sel>"                     a seta desliza em curva até o elemento
 *   click "<sel>"                     desliza, aperta e solta a onda roxa
 *   type "<sel>", text "..."          escreve letra a letra (campo ou texto); "speed" em ms por letra
 *   set "<sel>", addClass/removeClass/toggleClass "a b", attr {...}, text "..."   muda a tela
 *   state "nome"                      põe data-state="nome" na cena (o CSS da página mostra cada estado)
 *   show "<sel>" / hide "<sel>"       entra e sai (opacidade e 8 px)
 *   drag "<sel>", to "<sel>"          a seta leva o elemento até o destino, onde ele fica
 *   scroll "<sel>", to 320 | "<sel>"  rola uma lista dentro da cena
 *   count "<sel>", to 12              número subindo (só dentro da cena; número de prova aparece pronto)
 *   wait 800                          espera, em ms
 *   together [passos]                 passos ao mesmo tempo
 *
 * Comportamento:
 *   - toca só com 35% da cena na tela; pausa fora dela e com a aba escondida; repete depois de data-loop-pause ms
 *     (padrão 2600), voltando a tela ao começo;
 *   - "reduzir movimento": sem seta e sem espera, a cena vai direto ao estado final e para (data-scene-final);
 *   - "sua vez": com mouse de verdade em cima da cena, o roteiro pausa e a seta some (data-your-turn); ao sair, volta;
 *     Com data-keep-playing na cena, o mouse em cima não pausa: serve para a tela grande, em que ele está quase sempre em cima;
 *   - data-tilt="6" (graus) num quadro: inclina seguindo o mouse, só com ponteiro fino; volta ao sair;
 *   - data-flatten="12" (graus) num quadro: começa deitado e se endireita conforme a página rola;
 *   - data-chapter="nome" data-stage="#palco" num texto: ao rolar até ele, o palco recebe data-chapter="nome".
 * Celular: a cena é o celular desenhado (moldura incluída); a seta anda por cima dele e pode passar da borda.
 * O passo atual fica em data-scene-step, para conferir. Testar: node --test claude/skills/landing-page/template/scene-player.test.cjs
 */
(function (root, factory) {
  const api = factory()
  if (typeof module === 'object' && module.exports) module.exports = api
  else {
    root.ScenePlayer = api
    if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', () => api.start())
    else api.start()
  }
})(typeof self !== 'undefined' ? self : this, function () {
  const ACTIONS = ['point', 'click', 'type', 'set', 'state', 'show', 'hide', 'drag', 'scroll', 'count', 'wait', 'together']
  const WITH_TARGET = ['point', 'click', 'type', 'set', 'show', 'hide', 'drag', 'scroll', 'count']

  const actionOf = step => ACTIONS.find(name => step && typeof step === 'object' && Object.prototype.hasOwnProperty.call(step, name))

  /** Erros do roteiro, em português, para o console e para o teste. */
  function validateScript(steps, where = 'roteiro') {
    if (!Array.isArray(steps)) return [`${where}: o roteiro é uma lista de passos`]
    const errors = []
    steps.forEach((step, i) => {
      const at = `${where}, passo ${i + 1}`
      const name = actionOf(step)
      if (!name) return errors.push(`${at}: ação desconhecida (${JSON.stringify(step).slice(0, 60)}); use uma destas: ${ACTIONS.join(', ')}`)
      if (WITH_TARGET.includes(name) && (typeof step[name] !== 'string' || !step[name].trim())) errors.push(`${at}: "${name}" precisa do seletor do elemento`)
      if (name === 'type' && typeof step.text !== 'string') errors.push(`${at}: "type" precisa de "text"`)
      if (name === 'drag' && typeof step.to !== 'string') errors.push(`${at}: "drag" precisa de "to" (seletor do destino)`)
      if (name === 'count' && typeof step.to !== 'number') errors.push(`${at}: "count" precisa de "to" (número)`)
      if (name === 'wait' && !(step.wait >= 0)) errors.push(`${at}: "wait" é um número de ms`)
      if (name === 'together') errors.push(...validateScript(step.together, `${at} (together)`))
    })
    return errors
  }

  /**
   * Relógio que pausa: guarda os motivos (fora da tela, aba escondida, a pessoa com o mouse em cima) e só anda
   * sem nenhum. As animações registradas param e voltam junto.
   */
  function createControl(timers = { set: (fn, ms) => setTimeout(fn, ms) }) {
    const reasons = new Set()
    const animations = new Set()
    let waiters = []
    const control = {
      get paused() { return reasons.size > 0 },
      pause(reason) { reasons.add(reason); animations.forEach(a => a.pause()) },
      resume(reason) {
        reasons.delete(reason)
        if (reasons.size) return
        animations.forEach(a => a.play())
        const ready = waiters
        waiters = []
        ready.forEach(fn => fn())
      },
      whenPlaying() { return reasons.size ? new Promise(fn => waiters.push(fn)) : Promise.resolve() },
      /** Espera ms de tempo tocando: pausa não conta. */
      async sleep(ms) {
        let left = ms
        while (left > 0) {
          await control.whenPlaying()
          const slice = Math.min(left, 40)
          await new Promise(fn => timers.set(fn, slice))
          if (!reasons.size) left -= slice
        }
      },
      /** Animação da Web Animations que obedece à pausa. */
      async track(animation) {
        animations.add(animation)
        if (reasons.size) animation.pause()
        try { await animation.finished } catch { /* cancelada ao repetir */ } finally { animations.delete(animation) }
      },
    }
    return control
  }

  /** Roda os passos em ordem; `ops` faz cada ação (na página ou, no teste, de mentira). */
  async function runSteps(steps, ops, control, onStep = () => {}) {
    for (let i = 0; i < steps.length; i++) {
      await control.whenPlaying()
      onStep(i)
      await runStep(steps[i], ops, control)
    }
  }

  async function runStep(step, ops, control) {
    const name = actionOf(step)
    if (name === 'together') return void await Promise.all(step.together.map(s => runStep(s, ops, control)))
    if (name === 'wait') return ops.instant ? undefined : control.sleep(step.wait)
    return ops[name](step)
  }

  // ---------- na página ----------

  const CSS = `
[data-scene]{position:relative}
.scene-cursor{position:absolute;left:0;top:0;width:28px;height:28px;margin:-3px 0 0 -4px;z-index:30;pointer-events:none;opacity:0;filter:drop-shadow(0 3px 6px rgba(15,12,40,.35));transition:opacity .3s}
.scene-cursor.is-on{opacity:1}
[data-your-turn] .scene-cursor{opacity:0}
.scene-cursor svg{display:block;transform-origin:4px 3px;transition:transform .12s cubic-bezier(.3,0,.2,1)}
.scene-cursor.is-pressed svg{transform:scale(.82)}
.scene-ripple{position:absolute;width:74px;height:74px;margin:-37px 0 0 -37px;border-radius:50%;pointer-events:none;z-index:29;border:2px solid rgba(114,84,233,.85);background:radial-gradient(circle,rgba(114,84,233,.22),rgba(114,84,233,0) 70%)}
[data-scene].is-resetting>*:not(.scene-cursor){transition:opacity .25s;opacity:0}
[data-tilt],[data-flatten]{transform:perspective(1400px) rotateX(calc(var(--flatten-x,0deg) + var(--tilt-x,0deg))) rotateY(var(--tilt-y,0deg));transition:transform .5s cubic-bezier(.2,.8,.2,1)}
[data-tilt].is-tilting{transition:transform .12s linear}`
  const ARROW = '<svg width="28" height="28" viewBox="0 0 28 28" aria-hidden="true"><path d="M4 3 L4 22 L9.2 17.4 L12.6 25 L16 23.5 L12.7 16.1 L19.6 15.6 Z" fill="#fff" stroke="#1d2433" stroke-width="1.6" stroke-linejoin="round"/></svg>'

  const media = query => typeof matchMedia === 'function' && matchMedia(query).matches
  const isReduced = () => media('(prefers-reduced-motion: reduce)')
  const isFinePointer = () => media('(hover: hover) and (pointer: fine)')

  function installStyle() {
    if (document.getElementById('scene-player-style')) return
    const style = document.createElement('style')
    style.id = 'scene-player-style'
    style.textContent = CSS
    document.head.appendChild(style)
  }

  /** Ações de verdade dentro de uma cena. Coordenadas em px da cena, sem a inclinação. */
  function sceneOps(scene, control, { instant }) {
    const find = selector => {
      const el = scene.querySelector(selector)
      if (!el) throw new Error(`cena "${scene.id || scene.getAttribute('aria-label') || '?'}": não achei ${selector}`)
      return el
    }
    const cursor = scene.querySelector(':scope > .scene-cursor')
    let at = null
    const pointOf = el => {
      const s = scene.getBoundingClientRect(), r = el.getBoundingClientRect()
      const kx = scene.offsetWidth / (s.width || 1), ky = scene.offsetHeight / (s.height || 1)
      return { x: (r.left - s.left + Math.min(r.width / 2, 60)) * kx, y: (r.top - s.top + r.height / 2) * ky }
    }
    const translate = (p, origin = { x: 0, y: 0 }) => `translate(${p.x - origin.x}px,${p.y - origin.y}px)`
    const glide = async (to, carry) => {
      const from = at || { x: scene.offsetWidth * 0.8, y: scene.offsetHeight * 0.78 }
      cursor.classList.add('is-on')
      const dx = to.x - from.x, dy = to.y - from.y
      const duration = Math.max(500, Math.min(1100, 380 + Math.hypot(dx, dy) * 0.55))
      const path = [from, { x: from.x + dx / 2 - dy * 0.12, y: from.y + dy / 2 + dx * 0.12 }, to]
      const options = { duration, easing: 'cubic-bezier(.65,0,.35,1)', fill: 'forwards' }
      const moves = [control.track(cursor.animate(path.map((p, i) => ({ transform: translate(p), offset: i / 2 })), options))]
      if (carry) moves.push(control.track(carry.el.animate(path.map((p, i) => ({ transform: translate(p, carry.from), offset: i / 2 })), options)))
      await Promise.all(moves)
      cursor.style.transform = translate(to)
      cursor.getAnimations().forEach(a => a.cancel())
      at = to
    }
    const press = async () => {
      cursor.classList.add('is-pressed')
      const ripple = document.createElement('div')
      ripple.className = 'scene-ripple'
      ripple.style.left = `${at.x}px`
      ripple.style.top = `${at.y}px`
      scene.appendChild(ripple)
      control.track(ripple.animate([{ transform: 'scale(.2)', opacity: 1 }, { transform: 'scale(1)', opacity: 0 }], { duration: 650, easing: 'cubic-bezier(.2,.8,.2,1)' })).then(() => ripple.remove())
      await control.sleep(170)
      cursor.classList.remove('is-pressed')
      await control.sleep(110)
    }
    const classes = value => String(value || '').split(/\s+/).filter(Boolean)
    const setText = (el, text) => { if (/^(INPUT|TEXTAREA)$/.test(el.tagName)) el.value = text; else el.textContent = text }
    const reveal = async (el, show) => {
      if (show) el.hidden = false
      if (!instant) {
        const frames = [{ opacity: 0, transform: 'translateY(8px)' }, { opacity: 1, transform: 'none' }]
        await control.track(el.animate(show ? frames : frames.reverse(), { duration: 280, easing: 'ease-out' }))
      }
      if (!show) el.hidden = true
    }
    return {
      instant,
      async point(step) { if (!instant) await glide(pointOf(find(step.point))) },
      async click(step) { const el = find(step.click); if (!instant) { await glide(pointOf(el)); await press() } },
      async type(step) {
        const el = find(step.type)
        if (instant) return setText(el, step.text)
        await glide(pointOf(el))
        await press()
        for (let n = 1; n <= step.text.length; n++) { setText(el, step.text.slice(0, n)); await control.sleep(step.speed || 55) }
      },
      async set(step) {
        const el = find(step.set)
        classes(step.addClass).forEach(c => el.classList.add(c))
        classes(step.removeClass).forEach(c => el.classList.remove(c))
        classes(step.toggleClass).forEach(c => el.classList.toggle(c))
        for (const [name, value] of Object.entries(step.attr || {})) {
          if (value === null || value === false) el.removeAttribute(name)
          else el.setAttribute(name, value === true ? '' : String(value))
        }
        if (typeof step.text === 'string') setText(el, step.text)
      },
      async state(step) { scene.setAttribute('data-state', step.state) },
      show: step => reveal(find(step.show), true),
      hide: step => reveal(find(step.hide), false),
      async drag(step) {
        const el = find(step.drag), target = find(step.to)
        if (instant) return void target.appendChild(el)
        const from = pointOf(el)
        await glide(from)
        cursor.classList.add('is-pressed')
        await control.sleep(120)
        await glide(pointOf(target), { el, from })
        el.getAnimations().forEach(a => a.cancel())
        target.appendChild(el)
        cursor.classList.remove('is-pressed')
        await control.sleep(120)
      },
      async scroll(step) {
        const box = find(step.scroll)
        const end = typeof step.to === 'number' ? step.to : box.scrollTop + find(step.to).getBoundingClientRect().top - box.getBoundingClientRect().top - 12
        if (instant) return void (box.scrollTop = end)
        const start = box.scrollTop, duration = 700
        for (let t = 20; t < duration; t += 20) { box.scrollTop = start + (end - start) * (1 - (1 - t / duration) ** 3); await control.sleep(20) }
        box.scrollTop = end
      },
      async count(step) {
        const el = find(step.count), start = parseFloat(el.textContent.replace(/[^\d.-]+/g, '')) || 0
        if (instant) return void (el.textContent = String(step.to))
        for (let i = 1; i <= 18; i++) { el.textContent = String(Math.round(start + (step.to - start) * i / 18)); await control.sleep(40) }
      },
    }
  }

  function readScript(scene) {
    const tag = scene.querySelector('script[data-scene-script]')
    if (!tag) return null
    try { return JSON.parse(tag.textContent) } catch (e) { console.warn(`[scene-player] roteiro ilegível: ${e.message}`); return null }
  }

  /** Liga uma cena: roteiro, visibilidade, pausa, "sua vez" e "reduzir movimento". */
  function playScene(scene, steps = readScript(scene)) {
    if (!steps || scene.__scenePlayer) return scene.__scenePlayer || null
    const errors = validateScript(steps, scene.id || 'cena')
    if (errors.length) { errors.forEach(e => console.warn(`[scene-player] ${e}`)); return null }
    installStyle()
    const control = createControl()
    const initial = scene.innerHTML
    const addCursor = () => {
      const cursor = document.createElement('div')
      cursor.className = 'scene-cursor'
      cursor.setAttribute('aria-hidden', 'true')
      cursor.innerHTML = ARROW
      scene.appendChild(cursor)
    }
    const player = { control, scene }
    scene.__scenePlayer = player
    const report = e => console.warn(`[scene-player] ${e.message}`)

    // Reduzir movimento: sem seta e sem espera, direto ao fim.
    if (isReduced()) {
      addCursor()
      runSteps(steps, sceneOps(scene, control, { instant: true }), control).then(() => scene.setAttribute('data-scene-final', ''), report)
      return player
    }

    control.pause('offscreen')
    if (typeof IntersectionObserver === 'function') {
      new IntersectionObserver(entries => entries.forEach(e => (e.intersectionRatio >= 0.35 ? control.resume('offscreen') : control.pause('offscreen'))), { threshold: [0, 0.35, 0.6, 1] }).observe(scene)
    } else control.resume('offscreen')
    const onTab = () => (document.hidden ? control.pause('tab') : control.resume('tab'))
    document.addEventListener('visibilitychange', onTab)
    onTab()
    // "Sua vez": só mouse de verdade; toque e caneta passam sem pausar.
    scene.addEventListener('pointerenter', e => {
      if (e.pointerType !== 'mouse' || !isFinePointer() || scene.hasAttribute('data-keep-playing')) return
      scene.setAttribute('data-your-turn', '')
      control.pause('user')
    })
    scene.addEventListener('pointerleave', e => {
      if (e.pointerType !== 'mouse' || scene.hasAttribute('data-keep-playing')) return
      scene.removeAttribute('data-your-turn')
      control.resume('user')
    })

    ;(async () => {
      for (;;) {
        scene.innerHTML = initial
        scene.removeAttribute('data-state')
        addCursor()
        await runSteps(steps, sceneOps(scene, control, { instant: false }), control, i => scene.setAttribute('data-scene-step', String(i + 1)))
        scene.setAttribute('data-scene-step', 'done')
        await control.sleep(Number(scene.getAttribute('data-loop-pause')) || 2600)
        scene.classList.add('is-resetting')
        await control.sleep(260)
        scene.classList.remove('is-resetting')
      }
    })().catch(report)
    return player
  }

  function tilt(frame) {
    if (isReduced() || !isFinePointer()) return
    const max = Number(frame.getAttribute('data-tilt')) || 6
    frame.addEventListener('pointermove', e => {
      if (e.pointerType !== 'mouse') return
      const r = frame.getBoundingClientRect()
      const x = (e.clientX - r.left) / r.width - 0.5, y = (e.clientY - r.top) / r.height - 0.5
      frame.classList.add('is-tilting')
      frame.style.setProperty('--tilt-x', `${(-y * max).toFixed(2)}deg`)
      frame.style.setProperty('--tilt-y', `${(x * max).toFixed(2)}deg`)
    })
    frame.addEventListener('pointerleave', () => {
      frame.classList.remove('is-tilting')
      frame.style.setProperty('--tilt-x', '0deg')
      frame.style.setProperty('--tilt-y', '0deg')
    })
  }

  function flatten(frames) {
    if (!frames.length || isReduced()) return
    let queued = false
    const update = () => {
      queued = false
      for (const frame of frames) {
        const max = Number(frame.getAttribute('data-flatten')) || 12
        // Deitado com o topo da moldura no fim da tela; reto quando ela chega a um terço da altura.
        const progress = Math.min(1, Math.max(0, (innerHeight - frame.getBoundingClientRect().top) / (innerHeight * 0.66)))
        frame.style.setProperty('--flatten-x', `${(max * (1 - progress)).toFixed(2)}deg`)
      }
    }
    addEventListener('scroll', () => { if (!queued) { queued = true; requestAnimationFrame(update) } }, { passive: true })
    update()
  }

  function chapters(items) {
    if (!items.length || typeof IntersectionObserver !== 'function') return
    const observer = new IntersectionObserver(entries => entries.forEach(e => {
      if (!e.isIntersecting) return
      const stage = document.querySelector(e.target.getAttribute('data-stage'))
      if (stage) stage.setAttribute('data-chapter', e.target.getAttribute('data-chapter'))
    }), { rootMargin: '-45% 0px -45% 0px' })
    items.forEach(item => observer.observe(item))
  }

  function start(root = document) {
    installStyle()
    root.querySelectorAll('[data-scene]').forEach(scene => playScene(scene))
    root.querySelectorAll('[data-tilt]').forEach(tilt)
    flatten([...root.querySelectorAll('[data-flatten]')])
    chapters([...root.querySelectorAll('[data-chapter][data-stage]')])
  }

  return { ACTIONS, actionOf, validateScript, createControl, runSteps, playScene, start }
})

;
// Movimento só das páginas do site: menu Recursos, "Escolha você" e o palco da direção B. O resto está em page.js.
for (const mega of document.querySelectorAll('.mega')) {
  document.addEventListener('click', e => { if (!mega.contains(e.target)) mega.open = false })
  document.addEventListener('keydown', e => { if (e.key === 'Escape' && mega.open) { mega.open = false; mega.querySelector('summary').focus() } })
}

// Pausar e continuar, ao lado da legenda: a cena não para mais com o mouse em cima. Com "reduzir movimento" ela já está parada.
if (!matchMedia('(prefers-reduced-motion: reduce)').matches) for (const figure of document.querySelectorAll('.shot')) {
  const button = document.createElement('button')
  button.type = 'button'
  button.className = 'pause'
  const sync = () => { button.textContent = figure.querySelector('[data-scene]').hasAttribute('data-paused') ? 'Continuar' : 'Pausar' }
  button.addEventListener('click', () => {
    const scene = figure.querySelector('[data-scene]'), isPaused = scene.toggleAttribute('data-paused')
    scene.__scenePlayer?.control[isPaused ? 'pause' : 'resume']('button')
    sync()
  })
  figure.addEventListener('scene:restart', sync)
  sync()
  figure.querySelector('figcaption').append(button)
}

// "Escolha você": para o roteiro e põe a peça no lado pedido. "Ver a demonstração" recomeça a cena do começo.
for (const box of document.querySelectorAll('[data-chooser]')) {
  const isPlace = box.dataset.chooser === 'place'
  let scene = box.closest('.act').querySelector('[data-scene]')
  // O motor já pôs a seta dele na cena; guardada junto, a cena recomeçaria com duas.
  const start = scene.cloneNode(true)
  start.querySelectorAll('.scene-cursor').forEach(cursor => cursor.remove())
  const first = start.innerHTML
  const play = box.querySelector('[data-play]'), extra = box.querySelector('[data-extra]'), sides = [...box.querySelectorAll('[data-side]')]
  let side = 'top', isExtra = false, isMine = false
  const show = () => {
    if (!isMine) { isMine = true; scene.closest('.shot').classList.add('is-yours'); scene.__scenePlayer?.control.pause('choice') }
    scene.setAttribute('data-your-turn', '')
    scene.querySelector('.place-menu').hidden = true
    if (isPlace) {
      scene.querySelector('.screen').dataset.place = side
      scene.querySelector('.panel').classList.toggle('off', !isExtra)
      scene.querySelector('.capsule').classList.toggle('away', isExtra)
    } else {
      const cam = scene.querySelector('.cam')
      cam.dataset.menu = side
      cam.toggleAttribute('data-thin', isExtra)
    }
    for (const b of sides) b.setAttribute('aria-pressed', b.dataset.side === side)
    // Deitado, o menu não recolhe (app: shell-bar.js).
    extra.disabled = !isPlace && !['left', 'right'].includes(side)
    extra.setAttribute('aria-pressed', isExtra)
    play.hidden = false
  }
  for (const b of sides) b.addEventListener('click', () => { side = b.dataset.side; if (!isPlace && !['left', 'right'].includes(side)) isExtra = false; show() })
  extra.addEventListener('click', () => { isExtra = !isExtra; if (!isPlace && !['left', 'right'].includes(side)) side = 'left'; show() })
  play.addEventListener('click', () => {
    isMine = false; isExtra = false; side = 'top'
    for (const b of [...sides, extra]) b.setAttribute('aria-pressed', 'false')
    extra.disabled = false; play.hidden = true; sides[0].focus()
    // Um motor novo, com a tela do começo: o roteiro antigo parou no meio de outro estado.
    const fresh = scene.cloneNode(false)
    for (const name of ['data-your-turn', 'data-paused']) fresh.removeAttribute(name)
    fresh.innerHTML = first
    scene.replaceWith(fresh)
    scene = fresh
    ScenePlayer.playScene(fresh)
    const figure = fresh.closest('.shot')
    figure.classList.remove('is-yours')
    figure.dispatchEvent(new Event('scene:restart'))
  })
}

// O palco: a rolagem escolhe a cena; clicar na aba rola até ela.
for (const stage of document.querySelectorAll('[data-theater]')) {
  const wide = matchMedia('(min-width: 1000px)')
  const acts = [...stage.querySelectorAll('.act')], tabs = [...stage.querySelectorAll('[role=tab]')]
  const room = () => (stage.offsetHeight - innerHeight) / acts.length
  const topOf = () => stage.getBoundingClientRect().top + scrollY
  let active = 0
  const pick = index => {
    if (index === active) return
    active = index
    acts.forEach((act, i) => act.classList.toggle('is-on', i === index))
    tabs.forEach((tab, i) => { tab.setAttribute('aria-selected', i === index); tab.tabIndex = i === index ? 0 : -1 })
  }
  const go = index => scrollTo({ top: topOf() + room() * (index + 0.4) })
  addEventListener('scroll', () => { if (wide.matches) pick(Math.max(0, Math.min(acts.length - 1, Math.floor((scrollY - topOf()) / room())))) }, { passive: true })
  tabs.forEach((tab, i) => { tab.tabIndex = i ? -1 : 0; tab.addEventListener('click', () => go(i)) })
  stage.querySelector('[role=tablist]').addEventListener('keydown', e => {
    const move = { ArrowRight: 1, ArrowLeft: -1 }[e.key]
    if (!move) return
    e.preventDefault()
    const next = (active + move + tabs.length) % tabs.length
    tabs[next].focus(); go(next)
  })
  stage.querySelectorAll('.mark-old').forEach((mark, i) => { const place = () => { mark.style.top = wide.matches ? `${room() * (i + 0.4)}px` : `${acts[i].offsetTop}px` }; place(); addEventListener('resize', place) })
}

;
// Lista de espera: valida, envia uma vez só e mostra o resultado no lugar. As funções puras são testadas no Node.
// Destino (data-endpoint): a função join_waitlist do Supabase da lista (supabase/migrations), pela API pública. A chave
// é a publicável, feita para ficar à vista. Qualquer 2xx é sucesso, inclusive e-mail repetido.
const isEmail = value => value.length <= 254 && /^[^\s@]+@[^\s@]+\.[^\s@.]{2,}$/.test(value)

/** De onde a pessoa veio: só as marcações de campanha, cortadas; nada do endereço completo. */
const sourceOf = search => Object.fromEntries([...new URLSearchParams(search)].filter(([key]) => /^utm_(source|medium|campaign)$/.test(key)).map(([key, value]) => [key, value.slice(0, 80)]))

/** help: o que marcou quem quer ajudar com Mac e iPhone. A lista comum manda só os três campos de sempre. */
async function sendEmail({ endpoint, key, email, source, website, help, fetcher, isLocal }) {
  if (!endpoint) return isLocal ? 'test' : 'closed'
  try {
    const response = await fetcher(endpoint, { method: 'POST', headers: { 'content-type': 'application/json', apikey: key }, body: JSON.stringify({ p_email: email, p_source: source, p_website: website, ...(help && { p_devices: help.devices, p_roles: help.roles }) }) })
    return response.ok ? 'done' : response.status === 400 ? 'invalid' : 'failed'
  } catch { return 'failed' }
}

const WRONG_EMAIL = 'Confira o e-mail: falta algo, como nome@exemplo.com.'

const CHOICES = [['device', 'Marque o que você usa: Mac, iPhone ou os dois.'], ['role', 'Marque como quer ajudar: testar, programar ou os dois.']]

function startWaitlist(form) {
  const field = form.elements.email, error = form.querySelector('[data-error]'), button = form.querySelector('button')
  const done = form.parentElement.querySelector('[data-done]')
  const contact = form.dataset.contact
  const isHelp = form.dataset.waitlist === 'help'
  const chosen = name => [...form.querySelectorAll(`[name=${name}]:checked`)].map(input => input.value)
  let isSending = false
  const showError = text => { error.textContent = text; field.toggleAttribute('aria-invalid', Boolean(text)); if (text) { field.setAttribute('aria-invalid', 'true'); field.focus() } }
  if (isHelp) form.addEventListener('change', () => { if (!field.hasAttribute('aria-invalid')) error.textContent = '' })
  field.addEventListener('input', () => { if (error.textContent) showError('') })
  form.addEventListener('submit', async event => {
    event.preventDefault()
    if (isSending) return
    const email = field.value.trim()
    const missing = isHelp && CHOICES.find(([name]) => !chosen(name).length)
    if (missing) { showError(''); error.textContent = missing[1]; form.querySelector(`[name=${missing[0]}]`).focus(); return }
    if (!isEmail(email)) return showError(email ? WRONG_EMAIL : 'Escreva o seu e-mail.')
    showError('')
    isSending = true
    button.setAttribute('aria-disabled', 'true')
    button.textContent = 'Enviando...'
    const result = await sendEmail({ endpoint: form.dataset.endpoint, key: form.dataset.key, email, source: sourceOf(location.search), website: form.elements.website.value, help: isHelp ? { devices: chosen('device'), roles: chosen('role') } : undefined, fetcher: (...args) => fetch(...args), isLocal: ['localhost', '127.0.0.1'].includes(location.hostname) || location.protocol === 'file:' })
    isSending = false
    button.removeAttribute('aria-disabled')
    button.textContent = button.dataset.label
    if (result === 'closed') return showError(`A lista ainda não abriu. Escreva para ${contact}.`)
    if (result === 'invalid') return showError(WRONG_EMAIL)
    if (result === 'failed') return showError(`Não deu para enviar agora. Tente de novo ou escreva para ${contact}.`)
    done.querySelector('[data-email]').textContent = email
    done.querySelector('[data-test]').hidden = result !== 'test'
    form.hidden = true
    done.hidden = false
    done.focus()
    if (result === 'done') document.dispatchEvent(new CustomEvent('waitlist_joined'))
  })
}

if (typeof document !== 'undefined') {
  for (const each of document.querySelectorAll('[data-waitlist]')) startWaitlist(each)
  const form = document.querySelector('#lista [data-waitlist]')
  if (form) {
    for (const link of document.querySelectorAll('a[href="#lista"]')) link.addEventListener('click', () => setTimeout(() => form.elements.email.focus({ preventScroll: true }), 500))
  }
}
if (typeof module !== 'undefined') module.exports = { isEmail, sourceOf, sendEmail }

/*
 * casa.js - componente A-Frame que monta uma maquete de casa interativa.
 * Usado tanto na versão RA (index.html, sobre o marcador Hiro) quanto na
 * versão de teste sem câmera (preview.html).
 *
 * Interações (métodos públicos do componente):
 *   proximaCorParede(), proximaCorTelhado(), alternarPorta(),
 *   alternarNoite(), girar(graus), alternarGiroAutomatico(), escalar(fator),
 *   exportarGLB() -> usado na RA sem marcador (iOS Quick Look / Android)
 */

const CORES_PAREDE = ['#f4efe6', '#f2c57c', '#9ec5ab', '#a7c7e7', '#e8a2a2', '#cfcfcf'];
const CORES_TELHADO = ['#b5482f', '#5b3a29', '#3f4a5a', '#2f6b4f', '#7a7a7a'];

AFRAME.registerComponent('casa', {
  schema: {
    largura: { type: 'number', default: 1.0 },   // eixo x
    profundidade: { type: 'number', default: 0.8 }, // eixo z
    altura: { type: 'number', default: 0.45 },
  },

  init() {
    this.iParede = 0;
    this.iTelhado = 0;
    this.portaAberta = false;
    this.noite = false;
    this.giroAuto = false;
    this.escala = 1;
    this.anguloY = 0;
    this.paredes = [];

    const W = this.data.largura, D = this.data.profundidade, H = this.data.altura;
    const t = 0.03;              // espessura das paredes
    const portaL = 0.18, portaA = 0.3;

    // Raiz: tudo fica dentro dela para girar/escalar de uma vez
    this.raiz = this._add(this.el, 'a-entity', {});

    // Terreno e caminho
    this._add(this.raiz, 'a-box', { width: W + 0.5, depth: D + 0.6, height: 0.02, position: '0 0.01 0.05', color: '#7cb342' });
    this._add(this.raiz, 'a-box', { width: portaL, depth: 0.3, height: 0.025, position: `0 0.012 ${D / 2 + 0.15}`, color: '#bdb6a8' });

    // Piso interno
    this._add(this.raiz, 'a-box', { width: W, depth: D, height: 0.02, position: '0 0.03 0', color: '#8d6e63' });

    // Paredes: fundo, laterais e frente com vão da porta
    const y = H / 2 + 0.02;
    const lateral = (W - portaL) / 2;
    const defs = [
      { width: W, height: H, depth: t, position: `0 ${y} ${-D / 2}` },                          // fundo
      { width: t, height: H, depth: D, position: `${-W / 2} ${y} 0` },                          // esquerda
      { width: t, height: H, depth: D, position: `${W / 2} ${y} 0` },                           // direita
      { width: lateral, height: H, depth: t, position: `${-(portaL + lateral) / 2} ${y} ${D / 2}` }, // frente esq.
      { width: lateral, height: H, depth: t, position: `${(portaL + lateral) / 2} ${y} ${D / 2}` },  // frente dir.
      { width: portaL, height: H - portaA, depth: t, position: `0 ${0.02 + portaA + (H - portaA) / 2} ${D / 2}` }, // sobre a porta
    ];
    for (const d of defs) {
      const p = this._add(this.raiz, 'a-box', { ...d, color: CORES_PAREDE[0], class: 'clickable' });
      p.addEventListener('click', () => this.proximaCorParede());
      this.paredes.push(p);
    }

    // Porta: pivô na dobradiça (lado esquerdo) para girar como uma porta de verdade
    this.pivoPorta = this._add(this.raiz, 'a-entity', { position: `${-portaL / 2} 0.02 ${D / 2 + t / 2 + 0.002}` });
    const porta = this._add(this.pivoPorta, 'a-box', {
      width: portaL, height: portaA, depth: 0.012, position: `${portaL / 2} ${portaA / 2} 0`,
      color: '#6d4c41', class: 'clickable',
    });
    this._add(porta, 'a-sphere', { radius: 0.01, position: `${portaL / 2 - 0.03} 0 0.012`, color: '#ffd54f' });
    porta.addEventListener('click', (e) => { e.stopPropagation(); this.alternarPorta(); });

    // Janelas (frente e laterais)
    this.janelas = [];
    const jan = (pos, rot) => this.janelas.push(this._add(this.raiz, 'a-plane', {
      width: 0.16, height: 0.12, position: pos, rotation: rot,
      material: 'color: #90caf9; emissive: #000000; side: double',
    }));
    jan(`${-W / 4 - 0.05} ${H * 0.6} ${D / 2 + t / 2 + 0.002}`, '0 0 0');
    jan(`${W / 4 + 0.05} ${H * 0.6} ${D / 2 + t / 2 + 0.002}`, '0 0 0');
    jan(`${-W / 2 - t / 2 - 0.002} ${H * 0.6} 0`, '0 -90 0');
    jan(`${W / 2 + t / 2 + 0.002} ${H * 0.6} 0`, '0 90 0');

    // Telhado de quatro águas: cone de 4 lados girado 45° e esticado em x/z
    const escalaTelhado = this._add(this.raiz, 'a-entity', { position: `0 ${H + 0.02} 0`, scale: `${W} 1 ${D}` });
    this.telhado = this._add(escalaTelhado, 'a-cone', {
      'radius-bottom': 1.18 / Math.SQRT2, 'radius-top': 0.001, height: 0.3, 'segments-radial': 4,
      rotation: '0 45 0', position: '0 0.15 0', color: CORES_TELHADO[0], class: 'clickable',
      material: 'flatShading: true',
    });
    this.telhado.addEventListener('click', (e) => { e.stopPropagation(); this.proximaCorTelhado(); });

    // Chaminé
    this._add(this.raiz, 'a-box', { width: 0.07, depth: 0.07, height: 0.2, position: `${W / 4} ${H + 0.17} ${-D / 6}`, color: '#8d4a3c' });

    // Árvores
    const arvore = (x, z) => {
      const a = this._add(this.raiz, 'a-entity', { position: `${x} 0.02 ${z}` });
      this._add(a, 'a-cylinder', { radius: 0.02, height: 0.14, position: '0 0.07 0', color: '#6d4c41' });
      this._add(a, 'a-sphere', { radius: 0.09, position: '0 0.2 0', color: '#2e7d32' });
    };
    arvore(W / 2 + 0.15, D / 2 + 0.15);
    arvore(-W / 2 - 0.15, -D / 2 + 0.05);

    // Luz interna (só à noite)
    this.luzInterna = this._add(this.raiz, 'a-entity', {
      light: 'type: point; color: #ffcc80; intensity: 0; distance: 2', position: `0 ${H * 0.7} 0`,
    });
  },

  tick(time, dt) {
    if (this.giroAuto) {
      this.anguloY = (this.anguloY + dt * 0.03) % 360;
      this.raiz.object3D.rotation.y = THREE.MathUtils.degToRad(this.anguloY);
    }
  },

  // ---------- interações ----------
  proximaCorParede() {
    this.iParede = (this.iParede + 1) % CORES_PAREDE.length;
    this.paredes.forEach((p) => p.setAttribute('material', 'color', CORES_PAREDE[this.iParede]));
    this._avisar(`Paredes: cor ${this.iParede + 1}/${CORES_PAREDE.length}`);
  },

  proximaCorTelhado() {
    this.iTelhado = (this.iTelhado + 1) % CORES_TELHADO.length;
    this.telhado.setAttribute('material', 'color', CORES_TELHADO[this.iTelhado]);
    this._avisar(`Telhado: cor ${this.iTelhado + 1}/${CORES_TELHADO.length}`);
  },

  alternarPorta() {
    this.portaAberta = !this.portaAberta;
    this.pivoPorta.setAttribute('animation', {
      property: 'rotation', to: `0 ${this.portaAberta ? 100 : 0} 0`, dur: 600, easing: 'easeInOutQuad',
    });
    this._avisar(this.portaAberta ? 'Porta aberta' : 'Porta fechada');
  },

  alternarNoite() {
    this.noite = !this.noite;
    this.luzInterna.setAttribute('light', 'intensity', this.noite ? 1.6 : 0);
    this.janelas.forEach((j) => j.setAttribute('material', {
      color: this.noite ? '#ffe082' : '#90caf9', emissive: this.noite ? '#ffb300' : '#000000',
    }));
    document.querySelectorAll('[data-luz-dia]').forEach((l) => {
      l.setAttribute('light', 'intensity', this.noite ? l.dataset.luzNoite : l.dataset.luzDia);
    });
    this._avisar(this.noite ? 'Modo noite' : 'Modo dia');
  },

  girar(graus) {
    this.giroAuto = false;
    this.anguloY = (this.anguloY + graus + 360) % 360;
    this.raiz.setAttribute('animation__giro', {
      property: 'rotation', to: `0 ${this.anguloY} 0`, dur: 400, easing: 'easeOutQuad',
    });
  },

  alternarGiroAutomatico() {
    this.giroAuto = !this.giroAuto;
    this.raiz.removeAttribute('animation__giro');
    this._avisar(this.giroAuto ? 'Giro automático ligado' : 'Giro automático desligado');
  },

  escalar(fator) {
    this.escala = Math.min(3, Math.max(0.4, this.escala * fator));
    const s = this.escala;
    this.raiz.setAttribute('animation__escala', {
      property: 'scale', to: `${s} ${s} ${s}`, dur: 300, easing: 'easeOutQuad',
    });
    this._avisar(`Escala ${s.toFixed(2)}x`);
  },

  /*
   * Exporta a casa (com as cores, a porta e o modo dia/noite atuais) para GLB.
   * O arquivo é usado pelo <model-viewer> para a RA sem marcador:
   * Quick Look no iPhone/iPad e WebXR/Scene Viewer no Android.
   * Exporta em tamanho "real" de maquete (1 m de largura), sem o giro/escala da tela.
   */
  exportarGLB() {
    return new Promise((resolve, reject) => {
      if (!THREE.GLTFExporter) { reject(new Error('GLTFExporter não carregado')); return; }
      const obj = this.raiz.object3D;
      const rot = obj.rotation.clone(), esc = obj.scale.clone(), giro = this.giroAuto;
      this.giroAuto = false;
      obj.rotation.set(0, 0, 0); obj.scale.set(1, 1, 1); obj.updateMatrixWorld(true);
      // O A-Frame 1.3 guarda as cores em sRGB, mas o glTF espera cores lineares:
      // converte só durante a exportação para a casa não sair "desbotada".
      const cores = [];
      obj.traverse((o) => {
        if (!o.material) return;
        cores.push([o.material, o.material.color.clone(), o.material.emissive && o.material.emissive.clone()]);
        o.material.color.convertSRGBToLinear();
        if (o.material.emissive) o.material.emissive.convertSRGBToLinear();
      });
      const restaurar = () => {
        obj.rotation.copy(rot); obj.scale.copy(esc); this.giroAuto = giro;
        cores.forEach(([m, c, e]) => { m.color.copy(c); if (e) m.emissive.copy(e); });
      };
      try {
        new THREE.GLTFExporter().parse(obj, (glb) => {
          restaurar();
          resolve(new Blob([glb], { type: 'model/gltf-binary' }));
        }, { binary: true, onlyVisible: true });
      } catch (e) { restaurar(); reject(e); }
    });
  },

  // ---------- utilitários ----------
  _add(pai, tag, attrs) {
    const el = document.createElement(tag);
    for (const [k, v] of Object.entries(attrs)) el.setAttribute(k, v);
    pai.appendChild(el);
    return el;
  },

  _avisar(msg) {
    this.el.emit('casa-aviso', { msg });
  },
});

/* Liga os botões com atributo data-acao ao componente da casa. */
function ligarControles() {
  const el = document.querySelector('[casa]');
  const aviso = document.getElementById('aviso');
  let timer;
  el.addEventListener('casa-aviso', (e) => {
    if (!aviso) return;
    aviso.textContent = e.detail.msg;
    aviso.classList.add('visivel');
    clearTimeout(timer);
    timer = setTimeout(() => aviso.classList.remove('visivel'), 1500);
  });
  const acoes = {
    parede: (c) => c.proximaCorParede(),
    telhado: (c) => c.proximaCorTelhado(),
    porta: (c) => c.alternarPorta(),
    noite: (c) => c.alternarNoite(),
    'girar-esq': (c) => c.girar(-45),
    'girar-dir': (c) => c.girar(45),
    'giro-auto': (c) => c.alternarGiroAutomatico(),
    maior: (c) => c.escalar(1.25),
    menor: (c) => c.escalar(0.8),
  };
  acoes.ambiente = (c) => abrirRAsemMarcador(c);
  document.querySelectorAll('[data-acao]').forEach((btn) => {
    btn.addEventListener('click', (ev) => {
      ev.stopPropagation();
      const c = el.components.casa;
      if (c) acoes[btn.dataset.acao](c);
    });
  });
  const fechar = document.getElementById('fechar-ambiente');
  if (fechar) fechar.addEventListener('click', () => document.getElementById('ambiente').classList.remove('aberto'));
}

/* Abre o painel com o <model-viewer>: o usuário vê a casa em 3D e toca em
   "Colocar no meu ambiente" para posicioná-la no chão/mesa sem marcador. */
let urlModeloAnterior = null;
async function abrirRAsemMarcador(casa) {
  const painel = document.getElementById('ambiente');
  const mv = document.getElementById('mv');
  const aviso = document.getElementById('ambiente-aviso');
  if (!painel || !mv) return;
  painel.classList.add('aberto');
  aviso.textContent = 'Gerando o modelo 3D…';
  try {
    const blob = await casa.exportarGLB();
    if (urlModeloAnterior) URL.revokeObjectURL(urlModeloAnterior);
    urlModeloAnterior = URL.createObjectURL(blob);
    mv.src = urlModeloAnterior;
    await customElements.whenDefined('model-viewer');
    mv.addEventListener('load', () => {
      aviso.textContent = mv.canActivateAR
        ? 'Toque em "Colocar no meu ambiente" e aponte o celular para o chão ou para uma mesa.'
        : 'Para ver em RA, abra esta página no Safari (iPhone/iPad) ou no Chrome (Android).';
    }, { once: true });
  } catch (e) {
    aviso.textContent = 'Não foi possível gerar o modelo: ' + e.message;
  }
}

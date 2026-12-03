# Parte 4 (opcional, +3 pontos) – "Casa RA": aplicação de Realidade Aumentada

Aplicação **web de RA** com uma maquete 3D de casa que o usuário pode personalizar e manipular. Funciona no navegador do celular, sem instalar nada, de **dois jeitos**:

- **Com marcador** (AR.js): a casa aparece "colada" ao marcador **Hiro** impresso.
- **Sem marcador, no ambiente** (model-viewer): a casa personalizada é colocada no chão ou na mesa usando o **AR Quick Look** no **iPhone/iPad** e o **WebXR / Scene Viewer** no **Android**.

**Online:** <https://brunobfranca0.github.io/trabalho-rv-ra/app/>

## Arquivos

| Arquivo | Função |
|---|---|
| `index.html` | Página inicial: escolhe entre RA sem marcador e RA com marcador, com dicas. |
| `preview.html` | Casa em 3D **sem câmera**: personalizar e depois **📱 No meu ambiente** (RA sem marcador). |
| `marcador.html` | RA **com marcador Hiro** (câmera + AR.js). Mostra ajuda se a câmera não abrir. |
| `casa.js` | Componente A-Frame `casa`: monta o modelo, implementa as interações e exporta a casa para glTF (`exportarGLB`). |
| `estilo.css` | Botões, avisos, painel de RA sem marcador e página inicial. |

## 1. Implementação de referência (documentação)

**AR.js – exemplo "Marker Based" com A-Frame**
- Repositório: <https://github.com/AR-js-org/AR.js> (versão usada: **3.4.5**, licença MIT)
- Documentação: <https://ar-js-org.github.io/AR.js-Docs/marker-based/>
- Marcador Hiro (para imprimir): <https://raw.githubusercontent.com/AR-js-org/AR.js/master/data/images/hiro.png>

O exemplo de referência tem cerca de 10 linhas de HTML:

```html
<script src="https://aframe.io/releases/1.3.0/aframe.min.js"></script>
<script src="https://raw.githack.com/AR-js-org/AR.js/master/aframe/build/aframe-ar.js"></script>
<a-scene embedded arjs>
  <a-marker preset="hiro">
    <a-box position="0 0.5 0" material="color: yellow;"></a-box>
  </a-marker>
  <a-entity camera></a-entity>
</a-scene>
```

**Como funciona:**
1. **A-Frame** (framework WebXR da Mozilla/Supermedium, baseado em three.js) descreve a cena 3D com tags HTML.
2. O componente **`arjs`** na `<a-scene>` abre a câmera (`getUserMedia`) e mostra o vídeo como fundo (RA *video see-through*).
3. Em cada quadro, o **ARToolKit** (compilado para WebAssembly) procura o padrão preto e branco do marcador, estima a **pose** (posição + orientação) da câmera em relação a ele e aplica essa matriz ao `<a-marker>`.
4. Tudo que está dentro de `<a-marker>` é desenhado "colado" ao papel. No exemplo, é só um cubo amarelo **sem nenhuma interação**.

Na classificação de Milgram, é **RA não imersiva** (tela do celular) e **com marcador** (o registro 3D depende de um padrão impresso, e não de mapeamento de superfícies como ARCore/ARKit).

## 2. Alterações propostas e implementadas (interatividade)

| # | Alteração em relação à referência | Como foi feita |
|---|---|---|
| 1 | Cubo estático trocado por uma **maquete de casa** montada por código (paredes com vão de porta, porta com maçaneta, 4 janelas, telhado de quatro águas, chaminé, caminho, 2 árvores). | Componente `casa` em `casa.js`. O telhado é um cone de 4 lados girado 45° e esticado. |
| 2 | **Personalizar acabamentos**: trocar a cor das paredes (6 opções) e do telhado (5 opções). Ideia tirada da sugestão de trabalho futuro do artigo da Parte 2. | Botões 🎨/🏠 **ou toque direto na parede/telhado** (raycaster + `cursor="rayOrigin: mouse"`). |
| 3 | **Abrir/fechar a porta** com animação de dobradiça. | Pivô na lateral da porta + componente `animation` (600 ms). Também funciona tocando na porta. |
| 4 | **Modo dia/noite**: luzes da cena diminuem, janelas acendem (emissivas) e uma luz pontual laranja ilumina o interior. | `alternarNoite()` muda as luzes marcadas com `data-luz-dia`/`data-luz-noite`. |
| 5 | **Girar** 45° para cada lado e **giro automático** contínuo. | Animação de rotação na entidade raiz; o giro automático usa `tick()`. |
| 6 | **Escala** (+/−), de 0,4× a 3×. | Animação de `scale`. |
| 7 | **Feedback de rastreamento**: aviso "Marcador encontrado ✔ / perdido". | Eventos `markerFound`/`markerLost` do AR.js. |
| 8 | **Avisos** do que mudou ("Paredes: cor 3/6", "Porta aberta"…). | Evento próprio `casa-aviso`. |
| 9 | **Suavização** do tremor do modelo. | `smooth="true" smoothCount="5"` no `<a-marker>`. |
| 10 | **Versão 3D sem câmera** (`preview.html`) para demonstrar e personalizar. | Mesma `casa.js` em uma cena A-Frame comum. |
| 11 | **RA sem marcador, com a casa personalizada** (funciona no **iPhone**). O usuário escolhe cores, porta e dia/noite e toca em **📱 No meu ambiente** para colocar a casa no chão/mesa em tamanho de maquete (1 m), girando e mudando o tamanho com os dedos. | `exportarGLB()` exporta a casa atual com o `GLTFExporter` do three.js (convertendo as cores de sRGB para linear) → *blob* GLB → `<model-viewer ar ar-modes="webxr scene-viewer quick-look">`. No iOS, o model-viewer gera o USDZ na hora e abre o **AR Quick Look** (ARKit); no Android usa **WebXR** (ARCore). |
| 12 | **Ajuda quando a câmera não abre** (permissão negada, link aberto dentro do WhatsApp/Instagram, falta de HTTPS), com caminho alternativo para a RA sem marcador. | Evento `camera-error` do AR.js + teste de `isSecureContext`/`getUserMedia`. |
| 13 | **Página inicial** e layout para celular (áreas seguras do iPhone, botões ≥ 48 px, botão de voltar). | `index.html` + `env(safe-area-inset-*)` no CSS. |
| 14 | **Botão "▶ Toque para ligar a câmera"** no modo com marcador. No iPhone, o Safari pode deixar o vídeo da câmera parado até um toque na tela, e a página ficava branca. | Verifica se o `#arjs-video` está parado e mostra o botão, que chama `video.play()`. |
| 15 | **Enquadramento automático** da versão 3D em tela vertical: no celular em pé, a casa aparecia cortada. | A câmera é afastada conforme a proporção da tela (`enquadrar()` no `preview.html`). |

## 3. Como executar

**Importante:** navegadores só liberam a câmera e a RA em **HTTPS** ou em `localhost`.

### No celular
Abra <https://brunobfranca0.github.io/trabalho-rv-ra/app/> **direto no Safari (iPhone/iPad) ou no Chrome (Android)**, e não pelo navegador interno do WhatsApp ou do Instagram.

- **iPhone/iPad (iOS 12 ou mais novo):** use **No meu ambiente** → personalize → **📱 No meu ambiente** → **Colocar no meu ambiente**. Abre o AR Quick Look: mova o celular devagar até ele achar o chão e use dois dedos para girar ou mudar o tamanho. O modo **com marcador** também funciona no Safari depois de permitir a câmera, mas costuma ser menos estável que o Quick Look.
- **Android:** os dois modos funcionam no Chrome. A RA sem marcador precisa de um aparelho com **Google Play Services para RA (ARCore)**.
- **Marcador:** imprima o Hiro com 8 a 15 cm, em papel fosco, num lugar bem iluminado e com a borda branca visível.

### No PC (teste rápido)
Na pasta do repositório, rode:
```powershell
python -m http.server 8765 --directory app
```
e abra <http://localhost:8765/>. No PC dá para usar a versão 3D e o modo com marcador pela webcam; a RA sem marcador só aparece no celular.

## 4. Teste no iPhone (evidências)

Teste feito em 03/12/2026 num iPhone, pelo Safari, gravando a tela. Fluxo: personalizar a casa → **📱 No meu ambiente** → **AR Quick Look** → colocar a casa no chão do quarto, andar em volta e mudar o tamanho com dois dedos (43% a 84%) → voltar, trocar as cores e colocar de novo.

| | |
|---|---|
| ![Personalização na versão 3D (aviso "Telhado: cor 2/5")](evidencias/1_personalizacao_3d.jpg) | ![Casa personalizada colocada no chão com o AR Quick Look](evidencias/2_ra_no_ambiente.jpg) |
| *1. Personalização na versão 3D.* | *2. RA sem marcador: a casa no chão do quarto (AR Quick Look).* |
| ![Casa com outras cores no ambiente](evidencias/3_ra_outras_cores.jpg) | ![Modo Objeto do Quick Look](evidencias/4_quick_look_objeto.jpg) |
| *3. Outra combinação de cores no mesmo lugar.* | *4. Modo "Objeto" do Quick Look, com as cores escolhidas.* |

**Resultado:** a RA sem marcador funcionou no iPhone, com as cores escolhidas, a casa estável no chão enquanto o usuário se movia e a escala alterada com gesto de pinça. O modo com marcador abriu a câmera (indicador verde do iOS), mas a tela ficou branca; isso motivou a alteração 14, que ainda precisa ser testada de novo no aparelho.

## 5. O que foi testado no computador
- `index.html`: página inicial em tela de celular (375 × 812).
- `preview.html`: todos os botões, toque direto em parede/telhado, exportação para GLB (≈ 124 KB, cores corretas, porta aberta exportada) e carregamento no `model-viewer`, sem erros no console.
- `marcador.html`: A-Frame 1.3.0 e AR.js 3.4.5 carregam, a casa é montada no marcador e, sem câmera, aparece a tela de ajuda.
- **Ainda não testado em aparelho real:** o rastreamento do marcador com câmera e o WebXR no Android.

## 6. Limitações e melhorias futuras
- O modo com marcador depende do papel: a casa some se o marcador sair do quadro, tiver reflexo ou estiver muito inclinado.
- No AR Quick Look (iPhone) a casa aparece como foi exportada: para trocar as cores, é preciso fechar, personalizar de novo e reabrir. A animação da porta e as luzes da noite não são interativas lá.
- Carregar um modelo `.glb` de um projeto real (SketchUp → glTF) no lugar do modelo feito com primitivas.
- Alternar cômodos, móveis e plantas baixas, além de medir distâncias com toques.

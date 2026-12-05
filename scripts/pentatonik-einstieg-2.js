(() => {
  const tuning = [40, 45, 50, 55, 59, 64];
  const strings = ['E', 'A', 'D', 'G', 'B', 'e'];
  const names = ['C', 'C#', 'D', 'Eb', 'E', 'F', 'F#', 'G', 'Ab', 'A', 'Bb', 'B'];
  const darkPitches = [0, 5, 7, 8, 9];
  const pitchColor = pc => pc === 5 ? 'hsl(165 100% 25%)' : `hsl(${pc * 30} 78% 55%)`;
  const pitchText = pc => darkPitches.includes(pc) ? '#fff' : '#202e31';
  const stages = ['I', 'II', 'III', 'IV', 'V', 'VI', 'VII'];
  const firstPosition = [[0, 8], [0, 10], [1, 7], [1, 10], [2, 7], [2, 10]];
  const fifthPosition = [[0, 5], [0, 8], [1, 5], [1, 7], [2, 5], [2, 7], [3, 5]];
  const by = selector => document.querySelector(selector);
  const all = selector => [...document.querySelectorAll(selector)];
  const fretPitch = (string, fret) => tuning[string] + fret;

  function svgNode(tag, attrs, content) {
    const node = document.createElementNS('http://www.w3.org/2000/svg', tag);
    for (const [key, value] of Object.entries(attrs)) node.setAttribute(key, value);
    if (content) node.textContent = content;
    return node;
  }

  const redrawBoards = new WeakMap();

  function drawBoard(target, points, options = {}) {
    const { title, positionBars, octave, monochrome, route } = options;
    const plain = target.dataset.plainFretboard === 'true';
    redrawBoards.set(target, () => drawBoard(target, points, options));
    const x = fret => 165 + fret * 50;
    const y = string => 395 - string * 55;
    const height = positionBars ? 480 : 460;
    const firstFret = 0;
    const lastFret = 15;
    const left = x(firstFret) - 25;
    const right = x(lastFret) + 25;
    const svg = svgNode('svg', {
      width: 1000, height, viewBox: `0 0 1000 ${height}`, role: 'img',
      'aria-label': [title, ...points.map(({ string, fret, label }) => `${strings[string]} ${fret} ${label}`)].join(', ')
    });
    const heading = svgNode('text', { x: 30, y: 35, class: 'fretboard-title' }, title);
    if (!plain) svg.append(heading);
    if (positionBars) {
      const positions = [
        { label: 'Dur-Position 5', first: 5, last: 8, color: '#655381' },
        { label: 'Dur-Position 1', first: 7, last: 10, color: '#b3482e' }
      ];
      positions.forEach(({ label, first, last, color }, index) => {
        const barColor = plain ? '#363636' : color;
        const top = 431 + index * 22;
        svg.append(
          svgNode('rect', {
            x: x(first) - 23, y: top, width: 50 * (last - first + 1) - 4,
            height: 18, rx: 4, fill: barColor, 'fill-opacity': .14, stroke: barColor
          }),
          svgNode('text', { x: (x(first) + x(last)) / 2, y: top + 13, fill: barColor, 'font-size': 12 }, label)
        );
      });
    }
    for (let fret = firstFret; fret <= lastFret; fret++) {
      svg.append(svgNode('text', { x: x(fret), y: 91, class: 'fretboard-fret' }, String(fret)));
      const edge = x(fret) + 25;
      svg.append(svgNode('path', { d: `M${edge} 104V411`, stroke: '#aeb7b0', 'stroke-width': 1.2 }));
    }
    svg.append(svgNode('path', { d: `M${left} 104V411`, stroke: '#202e31', 'stroke-width': 5 }));
    for (const fret of [3, 5, 7, 9, 15]) {
      svg.append(svgNode('circle', { cx: x(fret), cy: 257.5, r: 5, fill: '#e5e9e4' }));
    }
    for (const cy of [202, 313]) {
      svg.append(svgNode('circle', { cx: x(12), cy, r: 5, fill: '#e5e9e4' }));
    }
    for (let string = 0; string < strings.length; string++) {
      svg.append(svgNode('path', { d: `M${left} ${y(string)}H${right}`, stroke: '#59635e', 'stroke-width': 1.62 + string * .08 }));
      const label = string === 0 ? 'E · tief' : string === 5 ? 'E · hoch' : strings[string];
      svg.append(svgNode('text', { x: 20, y: y(string) + 5, class: 'fretboard-string' }, label));
    }
    if (octave) {
      const corner = x(5);
      const end = y(0) - 22;
      svg.append(
        svgNode('path', {
          d: `M${x(7) - 19} ${y(2)}H${corner}V${end}`,
          fill: 'none', stroke: '#655381', 'stroke-width': 3, 'stroke-dasharray': '5 3'
        }),
        svgNode('path', {
          d: `M${corner - 5} ${end - 5}L${corner} ${end}L${corner + 5} ${end - 5}`,
          fill: 'none', stroke: '#655381', 'stroke-width': 3, 'stroke-linecap': 'round', 'stroke-linejoin': 'round'
        })
      );
    }
    if (route) {
      const rows = [...new Set(route.map(tone => tone.string))].reverse().map(string => {
        const frets = route.filter(tone => tone.string === string).map(tone => tone.fret);
        return { y: y(string), left: x(Math.min(...frets)) - 26, right: x(Math.max(...frets)) + 26 };
      });
      const top = rows[0].y - 25;
      const bottom = rows.at(-1).y + 25;
      const rightEdge = rows.map((row, index) => {
        const lower = rows[index + 1];
        const edge = lower ? (row.y + lower.y) / 2 : bottom;
        return `H${row.right}V${edge}`;
      }).join('');
      const leftEdge = [...rows].reverse().map((row, index) => {
        const upper = rows[rows.length - index - 2];
        const edge = upper ? (row.y + upper.y) / 2 : top;
        return `H${row.left}V${edge}`;
      }).join('');
      svg.append(svgNode('path', {
        d: `M${rows[0].left} ${top}${rightEdge}${leftEdge}Z`,
        class: 'fretboard-fingering-route', fill: 'none', stroke: '#d43f3a', 'stroke-width': 3.5,
        'stroke-linejoin': 'round'
      }));
    }
    for (const { string, fret, label, interval, finger, added, known, selected, routeFinger } of points) {
      const pc = fretPitch(string, fret) % 12;
      const cx = x(fret);
      const cy = y(string);
      if (selected && !routeFinger) svg.append(svgNode('circle', {
        cx, cy, r: 23, fill: '#fff',
        stroke: plain ? '#000' : interval === '3' || interval === '♭3' ? '#a64b18' : '#226652',
        'stroke-width': 3
      }));
      if (added) svg.append(svgNode('circle', {
        cx, cy, r: 19, fill: '#fff', stroke: monochrome || plain ? '#263438' : '#b52222', 'stroke-width': 2.5
      }));
      svg.append(svgNode('circle', {
        cx, cy, r: selected ? 20 : added ? 15 : 17, fill: plain ? '#000' : monochrome ? '#263438' : pitchColor(pc),
        stroke: known ? '#202e31' : 'none', 'stroke-width': 2
      }));
      if (!plain) {
        svg.append(svgNode('text', {
          x: cx, y: cy + (selected ? 6 : 5), 'font-size': selected ? 17 : 14,
          fill: monochrome ? '#fff' : pitchText(pc)
        }, monochrome ? finger : label));
      }
      if (routeFinger) {
        svg.append(svgNode('text', {
          x: cx + 20, y: cy + 22, 'font-size': 11, fill: '#202e31',
          stroke: '#fff', 'stroke-width': 2, 'paint-order': 'stroke'
        }, routeFinger));
      }
      if (interval && !monochrome && !plain) {
        svg.append(svgNode('text', { x: cx, y: cy + 34 }, finger ? `${interval} · ${finger}` : interval));
      }
    }
    target.replaceChildren(svg);
    if (monochrome && !plain) {
      const firstFret = Math.min(...points.map(tone => tone.fret));
      const firstString = Math.min(...points.map(tone => tone.string));
      const lastString = Math.max(...points.map(tone => tone.string));
      const labelWidth = heading.getComputedTextLength?.() || title.length * 12;
      const symbol = svgNode('g', { fill: '#263438', 'aria-hidden': 'true' });
      for (const { string, fret } of points) {
        symbol.append(svgNode('circle', {
          cx: 48 + labelWidth + (fret - firstFret) * 11,
          cy: 28 + ((firstString + lastString) / 2 - string) * 9,
          r: 3.2
        }));
      }
      svg.append(symbol);
    }
  }

  const point = (string, fret, options = {}) => ({ string, fret, label: names[fretPitch(string, fret) % 12], ...options });
  function voicing(fret, third, rootString = 0, fifth = 7) {
    const root = fretPitch(rootString, fret);
    const intervals = [[0, '1'], [fifth, fifth === 6 ? '♭5' : '5'], [12, '8']];
    if (third) intervals.push([12 + third, third === 3 ? '♭3' : '3']);
    const fingers = fifth === 6 ? ['Z', 'M', 'R', 'Z']
      : rootString === 1 && third === 4 ? ['Z', 'R', 'R', 'R']
        : ['Z', 'R', 'K', rootString === 0 && third === 3 ? 'Z' : 'M'];
    return intervals.map(([distance, interval], offset) => {
      const string = rootString + offset;
      return point(string, root + distance - tuning[string], { interval, finger: fingers[offset], added: offset === 3 });
    });
  }
  const pitchList = tones => tones.map(({ string, fret }) => fretPitch(string, fret));

  function chordTitle(name, rootString, third, fifth) {
    if (!third) return name;
    const quality = fifth === 6 ? 'vermindert' : third === 3 ? 'Moll' : 'Dur';
    return `${name} · Typ: ${strings[rootString]}-Saite ${quality}`;
  }

  const octaveNotes = [point(0, 5, { known: true }), point(2, 7, { known: true }),
    point(0, 7, { added: true }), point(0, 8)];
  drawBoard(by('[data-fretboard="octave"]'), octaveNotes, { title: 'Die sechste Stufe eine Oktave tiefer', octave: true });

  const joined = new Map(fifthPosition.map(([string, fret]) => [`${string}:${fret}`, point(string, fret)]));
  for (const [string, fret] of firstPosition) joined.set(`${string}:${fret}`, point(string, fret, { known: true }));
  const extraTones = [[1, 8], [0, 7], [2, 9]];
  const upperFirstPosition = [[3, 7], [3, 9], [4, 8], [4, 10], [5, 8]];

  function setupPositionBoard(id, notes, extra, title) {
    const board = document.getElementById(id);
    const toggle = by(`[data-position-tones][aria-controls="${id}"]`);
    const additions = extra.map(([string, fret]) => point(string, fret, { added: true }));

    const routes = {
      pentatonic: fifthPosition.slice(1).map(([string, fret]) => ({ string, fret, finger: 'ZMRK'[fret - 5] })),
      major: [[0, 8, 'K'], [1, 5, 'Z'], [1, 7, 'R'], [1, 8, 'K'],
        [2, 5, 'Z'], [2, 7, 'R'], [3, 4, 'Z'], [3, 5, 'M']
      ].map(([string, fret, finger]) => ({ string, fret, finger }))
    };
    let activeRoute;

    function showPositions(showExtra) {
      const current = showExtra ? [...notes, ...additions] : notes;
      const route = routes[activeRoute];
      const marked = route ? current.map(tone => {
        const match = route.find(({ string, fret }) => string === tone.string && fret === tone.fret);
        return match ? { ...tone, selected: true, routeFinger: match.finger } : tone;
      }) : current;
      drawBoard(board, marked, { title, positionBars: true, route });
      toggle.setAttribute('aria-pressed', String(showExtra));
    }

    showPositions(false);
    toggle.addEventListener('click', () => {
      const showExtra = toggle.getAttribute('aria-pressed') !== 'true';
      if (!showExtra && activeRoute === 'major') activeRoute = undefined;
      showPositions(showExtra);
    });
    all('[data-position-fingering]').forEach(button => {
      button.addEventListener('click', () => {
        activeRoute = button.dataset.positionFingering;
        showPositions(activeRoute === 'major');
        board.focus({ preventScroll: true });
        const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
        board.scrollIntoView({ block: 'center', behavior: reducedMotion ? 'instant' : 'smooth' });
      });
    });
  }

  const lowerPositions = [...joined.values()];
  setupPositionBoard('positionen-griffbrett', lowerPositions, [...extraTones, [3, 4]], 'C-Dur · Dur-Position 5 und 1');
  const chordBoard = document.getElementById('akkord-positionen-griffbrett');
  const chordBoardNotes = [
    ...lowerPositions,
    ...upperFirstPosition.map(([string, fret]) => point(string, fret, { known: true })),
    ...[...extraTones, [3, 10], [5, 7]].map(([string, fret]) => point(string, fret))
  ];
  const chordShapes = [
    { name: 'C-Dur', string: 0, fret: 8, third: 4 },
    { name: 'D-Moll', string: 0, fret: 10, third: 3 },
    { name: 'E-Moll', string: 1, fret: 7, third: 3 },
    { name: 'F-Dur', string: 1, fret: 8, third: 4 },
    { name: 'G-Dur', string: 1, fret: 10, third: 4 },
    { name: 'A-Moll', string: 0, fret: 5, third: 3 },
    { name: 'B vermindert', string: 0, fret: 7, third: 3, fifth: 6 }
  ];
  const chordPositionLabel = by('[data-chord-position-label]');
  const chordPositionPrompt = chordPositionLabel.textContent;
  let activeShape;
  const plainButton = by('[data-chord-board-plain]');

  function showChordPositions(shape) {
    const notes = new Map(chordBoardNotes.map(tone => [`${tone.string}:${tone.fret}`, tone]));
    if (shape) {
      const grip = voicing(shape.fret, shape.third, shape.string, shape.fifth);
      for (const tone of grip) {
        notes.set(`${tone.string}:${tone.fret}`, { ...tone, added: false, selected: true });
      }
      chordPositionLabel.textContent = `${shape.name} · ${grip.map(tone => `${strings[tone.string]} ${tone.fret} ${tone.label}`).join(' · ')}`;
    } else {
      chordPositionLabel.textContent = chordPositionPrompt;
    }
    drawBoard(chordBoard, [...notes.values()], {
      title: shape ? chordTitle(shape.name, shape.string, shape.third, shape.fifth)
        : 'C-Dur · Dur-Position 1 über zwei Oktaven und Dur-Position 5',
      positionBars: true
    });
  }

  const chordShapeButtons = chordShapes.map((shape, index) => {
    const button = document.createElement('button');
    button.type = 'button';
    button.textContent = `${stages[index]} · ${shape.name}`;
    button.setAttribute('aria-pressed', 'false');
    button.addEventListener('click', () => {
      activeShape = activeShape === shape ? undefined : shape;
      chordShapeButtons.forEach((option, position) => {
        option.setAttribute('aria-pressed', String(chordShapes[position] === activeShape));
      });
      showChordPositions(activeShape);
    });
    return button;
  });
  by('[data-chord-positions]').append(...chordShapeButtons);
  plainButton.addEventListener('click', () => {
    const plain = plainButton.getAttribute('aria-pressed') !== 'true';
    chordBoard.dataset.plainFretboard = String(plain);
    plainButton.setAttribute('aria-pressed', String(plain));
    plainButton.textContent = plain ? 'Farben und Beschriftung anzeigen' : 'Nur schwarze Punkte';
    showChordPositions(activeShape);
  });
  showChordPositions();

  all('[data-chord-stage-pitch]').forEach(stage => {
    const pc = Number(stage.dataset.chordStagePitch);
    stage.querySelector('rect').setAttribute('fill', pitchColor(pc));
    stage.setAttribute('fill', pitchText(pc));
  });

  const chordCharts = by('[data-chord-charts]');
  const chartDialog = by('.pentatonik-chart-dialog');
  const chartPlay = chartDialog.querySelector('[data-chart-play]');
  const chartAudioStatus = chartDialog.querySelector('[data-chart-audio-status]');
  let previewPitches;

  chartPlay.addEventListener('click', () => {
    if (previewPitches) play([previewPitches], 'Akkord wird gespielt.', { readout: chartAudioStatus });
  });
  const chartViewport = window.visualViewport;

  function positionChartDialog() {
    if (!chartViewport) return;
    chartDialog.style.setProperty('--chart-left', `${chartViewport.offsetLeft}px`);
    chartDialog.style.setProperty('--chart-top', `${chartViewport.offsetTop}px`);
    chartDialog.style.setProperty('--chart-width', `${chartViewport.width}px`);
    chartDialog.style.setProperty('--chart-height', `${chartViewport.height}px`);
  }

  for (const event of ['resize', 'scroll']) {
    chartViewport?.addEventListener(event, () => {
      if (chartDialog.open) positionChartDialog();
    });
  }

  chartDialog.addEventListener('click', event => {
    if (event.target === chartDialog) chartDialog.close();
  });
  function colorChordHeading(heading, pc) {
    heading.style.backgroundColor = pc === undefined ? '' : pitchColor(pc);
    heading.style.color = pc === undefined ? '' : pitchText(pc);
  }

  function openChordChart(title, content, pc, pitches) {
    previewPitches = pitches;
    chartPlay.hidden = !pitches;
    chartAudioStatus.textContent = '';
    const heading = by('#pentatonik-chart-title');
    heading.textContent = title;
    colorChordHeading(heading, pc);
    by('[data-chord-chart-preview]').replaceChildren(content);
    positionChartDialog();
    chartDialog.showModal();
  }

  chordShapes.forEach((shape, index) => {
    const tones = voicing(shape.fret, shape.third, shape.string, shape.fifth);
    const first = Math.min(...tones.map(tone => tone.fret));
    const tonesByString = new Map(tones.map(tone => [tone.string, tone]));
    const card = document.createElement('button');
    card.type = 'button';
    card.setAttribute('aria-haspopup', 'dialog');
    const heading = document.createElement('strong');
    const numeral = shape.third === 3 ? stages[index].toLowerCase() : stages[index];
    heading.textContent = `${numeral}${shape.fifth === 6 ? '°' : ''} · ${shape.name}`;
    const pc = fretPitch(shape.string, shape.fret) % 12;
    colorChordHeading(heading, pc);
    const svg = svgNode('svg', {
      viewBox: '0 0 154 111', role: 'img',
      'aria-label': tones.map(tone => `${strings[tone.string]} ${tone.fret} ${tone.label}, Finger ${tone.finger}`).join(' · ')
    });
    const grid = svgNode('g', { fill: 'none', stroke: '#645c51', 'stroke-width': 1.2 });
    const fretX = fret => 50 + (fret - first) * 32;
    const stringY = string => 25 + (5 - string) * 15;
    for (let fret = first; fret <= first + 3; fret++) {
      const edge = fretX(fret) - 16;
      grid.append(svgNode('path', { d: `M${edge} 19V106` }));
      if (fret < first + 3) svg.append(svgNode('text', { x: fretX(fret), y: 13, 'font-size': 11 }, String(fret)));
    }
    for (let string = 0; string < strings.length; string++) {
      const y = stringY(string);
      grid.append(svgNode('path', { d: `M34 ${y}H130` }));
      const tone = tonesByString.get(string);
      svg.append(svgNode('text', { x: 23, y: y + 3, 'font-size': 10 }, strings[string]));
      if (tone) {
        const x = fretX(tone.fret);
        svg.append(svgNode('circle', { cx: x, cy: y, r: 7, fill: '#263438' }));
        svg.append(svgNode('text', { x, y: y + 3, fill: '#fff', 'font-size': 9 }, tone.finger));
      } else {
        svg.append(svgNode('text', { x: 9, y: y + 3 }, '×'));
      }
    }
    for (const { string, fret, finger } of tones) {
      const covered = tones.filter(tone => tone.fret === fret && tone.finger === finger);
      if (covered.length < 2 || covered[0].string !== string) continue;
      const x = fretX(fret);
      grid.append(svgNode('path', {
        d: `M${x} ${stringY(string)}V${stringY(covered.at(-1).string)}`,
        stroke: '#263438', 'stroke-width': 7, 'stroke-linecap': 'round'
      }));
    }
    svg.prepend(grid);
    card.append(heading, svg);
    card.addEventListener('click', () => openChordChart(heading.textContent, svg.cloneNode(true), pc, pitchList(tones)));
    chordCharts.append(card);
  });

  const chartInfo = document.createElement('button');
  chartInfo.type = 'button';
  chartInfo.className = 'pentatonik-chart-info';
  chartInfo.textContent = 'i';
  chartInfo.setAttribute('aria-label', 'Info zu den Akkordminiaturen');
  chartInfo.setAttribute('aria-haspopup', 'dialog');
  chartInfo.addEventListener('click', () => {
    const explanation = document.createElement('p');
    explanation.textContent = 'Z = Zeigefinger, M = Mittelfinger, R = Ringfinger, K = kleiner Finger. Verbundene Punkte zeigen ein Teilbarré. Saiten mit × spielst du nicht mit.';
    openChordChart('Akkordminiaturen lesen', explanation);
  });
  chordCharts.append(chartInfo);

  const variants = { power: [0, 'C5'], minor: [3, 'C-Moll'], major: [4, 'C-Dur'] };
  drawBoard(by('[data-fretboard="compare"]'), voicing(8, 0), { title: 'C5' });

  const status = by('[data-chord-status]');
  let audio;
  let playing;
  let timer;
  let melodyButton;

  function stop(message, readout = status) {
    clearTimeout(timer);
    if (playing) {
      playing.disconnect();
      playing = undefined;
    }
    all('[data-chord-playing], [data-melody-playing]').forEach(node => {
      node.removeAttribute('data-chord-playing');
      node.removeAttribute('data-melody-playing');
    });
    if (melodyButton) {
      melodyButton.textContent = '▶ Abspielen';
      melodyButton.setAttribute('aria-label', melodyButton.dataset.playLabel);
      melodyButton = undefined;
    }
    if (message) readout.textContent = message;
  }

  async function play(chords, message, { markers = [], readout = status, onFinish } = {}) {
    stop();
    const Audio = window.AudioContext || window.webkitAudioContext;
    try {
      if (!Audio) throw new Error('Audio unavailable');
      audio ??= new Audio();
      const output = audio.createGain();
      playing = output;
      await audio.resume();
      if (playing !== output) return;
      output.gain.value = .22;
      output.connect(audio.destination);
      const duration = 1.1;
      const start = audio.currentTime + .04;
      readout.textContent = message;
      chords.forEach((pitches, index) => {
        const time = start + duration * index;
        pitches.forEach((pitch, string) => pluckGuitarString(audio, pitch, time + string * .021, output));
      });
      function showChord() {
        const index = Math.floor((audio.currentTime - start) / duration);
        markers.forEach((node, position) => node.toggleAttribute('data-chord-playing', position === index));
        if (index >= chords.length) {
          stop('Wiedergabe beendet.', readout);
          onFinish?.();
        } else timer = setTimeout(showChord, 50);
      }
      showChord();
    } catch {
      stop('Audio konnte nicht gestartet werden.', readout);
    }
  }

  all('[data-lesson-chord]').forEach(figure => {
    const board = figure.querySelector('[data-fretboard]');
    const third = Number(figure.dataset.third);
    const rootString = Number(figure.dataset.rootString ?? 0);
    const fifth = Number(figure.dataset.fifth ?? 7);
    const tones = voicing(Number(figure.dataset.rootFret), third, rootString, fifth);
    const title = board.dataset.chordName;
    drawBoard(board, tones, { title: chordTitle(title, rootString, third, fifth), monochrome: true });
    const readout = figure.querySelector('[data-lesson-chord-status]');
    figure.querySelector('[data-lesson-chord-play]').addEventListener('click', () => {
      play([pitchList(tones)], `${title} wird gespielt.`, { readout });
    });
    figure.querySelector('[data-lesson-chord-notes]').addEventListener('click', () => {
      play(pitchList(tones).map(pitch => [pitch]), `Die Töne von ${title} erklingen einzeln.`, { readout });
    });
  });

  const melodyBeatSeconds = .8;
  all('[data-position-melody]').forEach(figure => {
    const button = figure.querySelector('[data-position-melody-play]');
    const announcement = figure.querySelector('[data-position-melody-status]');
    button.dataset.playLabel = button.getAttribute('aria-label');
    const notes = [...figure.querySelectorAll('[data-melody-pitch]')].map(node => ({
      node,
      pitch: Number(node.dataset.melodyPitch),
      beat: (Number(node.dataset.bar) - 1) * 4 + Number(node.dataset.onset),
      duration: Number(node.dataset.duration)
    }));

    button.addEventListener('click', async () => {
      const wasPlaying = melodyButton === button;
      stop();
      if (wasPlaying) {
        announcement.textContent = 'Wiedergabe gestoppt.';
        return;
      }

      let output;
      try {
        const Audio = window.AudioContext || window.webkitAudioContext;
        audio ??= new Audio();
        output = audio.createGain();
        playing = output;
        melodyButton = button;
        button.textContent = 'Stopp';
        button.setAttribute('aria-label', 'Melodie stoppen');
        await audio.resume();
        if (playing !== output) return;
        output.gain.value = .32;
        output.connect(audio.destination);
        const start = audio.currentTime + .04;
        const endBeat = notes.at(-1).beat + notes.at(-1).duration;
        notes.forEach(({ pitch, beat, duration }) => {
          pluckGuitarString(audio, pitch, start + beat * melodyBeatSeconds, output, duration * melodyBeatSeconds);
        });
        announcement.textContent = 'Melodie wird gespielt.';

        function showNote() {
          const beat = (audio.currentTime - start) / melodyBeatSeconds;
          for (const note of notes) {
            note.node.toggleAttribute('data-melody-playing', beat >= note.beat && beat < note.beat + note.duration);
          }
          if (beat >= endBeat) {
            stop();
            announcement.textContent = 'Wiedergabe beendet.';
          } else timer = setTimeout(showNote, 35);
        }
        showNote();
      } catch {
        if (playing === output) stop();
        announcement.textContent = 'Audio konnte nicht gestartet werden.';
      }
    });
  });

  const compareCaption = by('[data-compare-caption]');
  all('[data-compare]').forEach(button => button.addEventListener('click', () => {
    const [third, title] = variants[button.dataset.compare];
    const tones = voicing(8, third);
    all('[data-compare]').forEach(option => option.setAttribute('aria-pressed', String(option === button)));
    drawBoard(by('[data-fretboard="compare"]'), tones, { title });
    compareCaption.textContent = `${button.textContent} · ${tones.map(tone => tone.label).join('–')}`;
    play([pitchList(tones)], `${button.textContent} wird gespielt.`);
  }));

  const stageQuestion = by('[data-stage-question]');
  const stageHint = by('[data-stage-diminished]');
  const stageFeedback = by('[data-stage-feedback]');
  const stageNext = by('[data-stage-next]');
  const stageChoices = all('[data-stage-choice]');
  const stageMarkers = chordShapes.map((_, index) => {
    const marker = document.createElement('li');
    marker.textContent = String(index + 1);
    return marker;
  });
  by('[data-stage-sequence]').append(...stageMarkers);
  let stageOrder;
  let taskIndex;
  let firstChoice;
  const heard = new Set();

  function resetTasks() {
    stageOrder = chordShapes.map((_, index) => index);
    for (let index = stageOrder.length - 1; index > 0; index--) {
      const other = Math.floor(Math.random() * (index + 1));
      [stageOrder[index], stageOrder[other]] = [stageOrder[other], stageOrder[index]];
    }
    taskIndex = 0;
  }

  function showStageTask() {
    const index = stageOrder[taskIndex];
    firstChoice = undefined;
    heard.clear();
    stageQuestion.textContent = `Aufgabe ${taskIndex + 1} von ${stageOrder.length} · Stufe ${index + 1}`;
    stageHint.hidden = index !== 6;
    stageFeedback.textContent = 'Wähle eine Terz.';
    stageNext.textContent = taskIndex === stageOrder.length - 1 ? 'Auswertung' : 'Nächste Aufgabe';
    stageNext.disabled = true;
    stageChoices.forEach(button => { button.disabled = false; });
    stageMarkers.forEach((marker, position) => marker.toggleAttribute('data-stage-target', position === index));
  }

  for (const button of stageChoices) {
    button.addEventListener('click', () => {
      const index = stageOrder[taskIndex];
      const shape = chordShapes[index];
      const choice = Number(button.dataset.stageChoice);
      firstChoice ??= choice;
      const chords = chordShapes.map(({ fret, string, fifth }, position) =>
        pitchList(voicing(fret, position === index ? choice : 0, string, fifth))
      );
      play(chords, choice === 4 ? 'Folge mit großer Terz.' : 'Folge mit kleiner Terz.', {
        markers: stageMarkers,
        onFinish() {
          heard.add(choice);
          const bothHeard = heard.size === 2;
          const correct = firstChoice === shape.third;
          const expected = shape.third === 4 ? 'große' : 'kleine';
          if (bothHeard) {
            stageFeedback.textContent = correct
              ? `Richtig. Die ${expected} Terz passt zu dieser Stufe. Du hast beide Varianten gehört.`
              : `Die ${expected} Terz passt zu dieser Stufe. Welche klingt für dich stimmiger in der Folge und warum?`;
          } else {
            stageFeedback.textContent = correct
              ? 'Richtig! Höre auch die Variante mit der tonleiterfremden Terz. Was verändert sich im Klang?'
              : 'Deine erste Wahl passt nicht zur Stufe. Höre auch die andere Terz. Vergleiche, welche sich in die Folge einfügt, und überlege, warum.';
          }
          stageNext.disabled = !bothHeard;
        }
      });
    });
  }

  stageNext.addEventListener('click', () => {
    stop();
    if (taskIndex === stageOrder.length) {
      resetTasks();
    } else {
      taskIndex++;
    }
    if (taskIndex < stageOrder.length) {
      showStageTask();
      stageChoices[0].focus();
      return;
    }
    stageQuestion.textContent = 'Alle sieben Stufen gehört.';
    stageHint.hidden = true;
    stageMarkers.forEach(marker => marker.removeAttribute('data-stage-target'));
    stageChoices.forEach(button => { button.disabled = true; });
    stageFeedback.textContent = 'Geschafft! Du hast auf jeder Stufe beide Terzen verglichen.';
    stageNext.textContent = 'Neue Runde';
  });
  by('[data-stage-stop]').addEventListener('click', () => stop('Wiedergabe gestoppt.'));
  resetTasks();
  showStageTask();

  all('[data-fretboard]:not([data-fretboard="chord-positions"])').forEach(board => {
    const button = document.createElement('button');
    button.type = 'button';
    button.className = 'button plain-fretboard-toggle';
    button.textContent = 'Nur schwarze Punkte';
    button.setAttribute('aria-pressed', 'false');
    const controls = board.id === 'positionen-griffbrett' ? by('.pentatonik-position-controls') : null;
    if (controls) {
      button.setAttribute('aria-controls', board.id);
      controls.append(button);
    } else {
      board.before(button);
    }
    button.addEventListener('click', () => {
      const plain = board.dataset.plainFretboard !== 'true';
      board.dataset.plainFretboard = String(plain);
      button.setAttribute('aria-pressed', String(plain));
      if (!controls) button.textContent = plain ? 'Farben und Beschriftung anzeigen' : 'Nur schwarze Punkte';
      redrawBoards.get(board)();
    });
  });
  window.addEventListener('pagehide', () => stop());
})();

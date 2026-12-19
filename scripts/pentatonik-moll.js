(() => {
  'use strict';
  document.querySelector('.course-workboard')?.setAttribute('aria-label','Baustellentafel für Pentatonik Einstieg – Moll');
  const tuning = [40,45,50,55,59,64];
  const strings = ['E','A','D','G','B','e'];
  const keys = {
    A: {shift:0, steps:0, notes:['A','B','C','D','E','F','G']},
    G: {shift:-2, steps:-1, notes:['G','A','Bb','C','D','Eb','F']},
    D: {shift:5, steps:3, notes:['D','E','F','G','A','Bb','C']}
  };
  // Degrees 1–15, starting on the low E string. The second row maps
  // the same sounding upper octave into the familiar relative major shape.
  const minor = [[0,5],[0,7],[0,8],[1,5],[1,7],[1,8],[2,5],[2,7],
    [3,4],[3,5],[3,7],[4,5],[4,6],[4,8],[5,5]];
  const major = [[2,7],[2,9],[2,10],[3,7],[3,9],[3,10],[4,8],[4,10]];
  const degree = n => (n-1)%7+1;
  const name = (n,k='A') => keys[k].notes[degree(n)-1];
  const pitch = (n,k='A') => 45+keys[k].shift+[0,2,3,5,7,8,10][degree(n)-1]+12*Math.floor((n-1)/7);
  const number = (n,low) => n===15 || (n===8 && low) ? 8 : degree(n);
  const roman = ['I','II','III','IV','V','VI','VII'];
  const pent = [1,3,4,5,7,8];
  const scale = [1,2,3,4,5,6,7,8];
  const upper = scale.map(n=>n+7);
  const both = [...pent,10,11,12,14,15];
  function grip(n,k,position='minor',size=1) {
    let [s,f] = position==='major' ? major[n-8] : minor[n-1];
    if(position==='line') {s=0;f=pitch(n)-40}
    f+=keys[k].shift;
    const notes=[[s,f,n]];
    if(size>=2) notes.push([s+1,f+(n===2?1:2),n+4]);
    if(size>=3) notes.push([s+2,f+(s===2?3:2),n+7]);
    return notes;
  }
  const text=(x,y,t,size=15,color='#263438',weight=600)=>'<text x="'+x+'" y="'+y+'" font-size="'+size+'" fill="'+color+'" font-weight="'+weight+'" text-anchor="middle">'+t+'</text>';
  const path=(d,stroke='#263438',width=1)=>'<path d="'+d+'" stroke="'+stroke+'" stroke-width="'+width+'" fill="none"/>';
  function el(tag,cls='',label='') {
    const node=document.createElement(tag);
    node.className=cls;
    node.textContent=label;
    return node;
  }
  function control(row,label,fn,cls='') {
    const b=el('button',cls,label);
    b.type='button';
    b.onclick=fn;
    row.append(b);
    return b;
  }
  function select(row,label,items,value,fn) {
    const wrap=el('label','',label);
    const list=el('select');
    for(const [id,title] of Object.entries(items)) list.add(new Option(title,id));
    list.value=value;
    list.onchange=()=>fn(list.value);
    wrap.append(list);
    row.append(wrap);
    return list;
  }
  const keyChoices={A:'A-Moll',G:'G-Moll',D:'D-Moll'};
  function flip(row,update){
    const button=control(row,'Saiten ↕',null);
    button.setAttribute('aria-label','Saitenansicht im Kurs umdrehen');
    bindCourseOrientation(button,update);
  }

  let audio,playing;
  function stop(){
    if(!playing)return;
    cancelAnimationFrame(playing.frame);
    clearTimeout(playing.timer);
    playing.gain.disconnect();
    playing.finish();
    playing=null;
  }
  function beginAudio(finish){
    stop();
    document.querySelector('[data-minor-hand]')?.dispatchEvent(new Event('stop-minor-hand'));
    audio??=new (window.AudioContext||window.webkitAudioContext)();
    audio.resume();
    const gain=audio.createGain();
    gain.gain.value=.2;
    gain.connect(audio.destination);
    return playing={gain,finish};
  }
  function play(events,beats,seconds,finish,update){
    const run=beginAudio(finish);
    const {gain}=run;
    const count=beats ? guitarCountIn(audio,gain,beats,seconds) : null;
    let time=count ? count.end : audio.currentTime+.015;
    const ends=events.map(event=>{
      const duration=event.duration*seconds;
      event.pitches.forEach(p=>pluckGuitarString(audio,p,time,gain,duration));
      if(event.voice)pluckGuitarString(audio,event.voice.pitch,time,gain,event.voice.length*seconds);
      if(event.pedal)for(const p of event.pedal)pluckGuitarString(audio,p,time,gain,4*seconds);
      time+=duration;
      return time;
    });
    let last;
    function frame(){
      if(playing!==run)return;
      const now=audio.currentTime;
      if(now>=time)return stop();
      const i=count && now<count.end ? -1 : ends.findIndex(end=>end>now);
      const tick=i<0 ? count.beat() : 0;
      if(last!==i+':'+tick){last=i+':'+tick;update(i,tick)}
      if(playing===run)run.frame=requestAnimationFrame(frame);
    }
    frame();
  }
  function sound(pitches){
    play([{duration:1,pitches}],0,1.15,()=>{},()=>{});
  }
  window.addEventListener('pagehide',stop);
  document.addEventListener('visibilitychange',()=>{if(document.hidden)stop()});
  document.addEventListener('click',e=>{
    if(e.target.closest('.octave-actions, .grip-demo button, .principles-trigger'))stop();
  },true);

  const boardTitles={first:'A-Moll-Pentatonik · Erste Oktave',two:'A-Moll · Zwei Oktaven',move:'Pentatonik verschieben',
    add:'Von fünf zu sieben Tönen',line:'Ganz- und Halbtonschritte',natural:'Natürliches Moll',upper:'A-Moll · Obere Oktave',
    roots:'Akkordgrundtöne',chords:'Grundton, Quinte und Oktave',center:'Gleiche Töne, anderer Ruhepunkt',bridge:'Eine Tonhöhe, zwei Griffwege'};
  function board(box){
    const kind=box.dataset.board;
    const tools=el('div','minor-tools'),scroll=el('div','minor-scroll'),info=el('div','readout');
    tools.append(el('strong','',boardTitles[kind]));
    box.append(tools,scroll,info);
    let key=box.dataset.key||'A',flipped=false,numbers=false,plain=false,extra=false,chosen=8,center=1,size=2,chord=1;
    const bridge=kind==='bridge',harmony=kind==='chords',line=kind==='line';
    if(['move','natural','roots','chords'].includes(kind)){
      const choices=box.dataset.key==='G'?{A:'A-Moll',G:'G-Moll'}:keyChoices;
      const menu=select(tools,'Tonart',choices,key,k=>{key=k;draw()});
      if(kind==='move')new MutationObserver(()=>{
        if(box.hidden){key=menu.value=box.dataset.key;draw()}
      }).observe(box,{attributes:true,attributeFilter:['hidden']});
    }
    if(kind==='add'){
      const b=control(tools,'+ B/F',()=>{extra=!extra;b.textContent=extra?'− B/F':'+ B/F';b.setAttribute('aria-pressed',extra);draw()});
      b.title='B und F ein- oder ausblenden';
    }
    if(kind==='center')select(tools,'Grundton',{1:'A-Moll',3:'C-Dur'},1,v=>{center=+v;draw();sound([pitch(center+7)])});
    if(bridge)select(tools,'Vergleichston',Object.fromEntries(upper.map(n=>[n,name(n)+(n===8?' · tief':n===15?' · hoch':'')])),8,n=>{chosen=+n;draw();sound([pitch(chosen)])});
    if(harmony){
      select(tools,'Stufe',Object.fromEntries(roman.map((r,i)=>[i+1,r])),1,v=>{chord=+v;draw()});
      select(tools,'Griff',{1:'Grundton',2:'Zwei Töne',3:'Mit Oktave'},2,v=>{size=+v;draw()});
      control(tools,'▶ Griff',()=>sound(grip(chord,key,'minor',size).map(([s,f])=>tuning[s]+f)));
    }
    const labels=control(tools,'Tonstufen',()=>{numbers=!numbers;plain=false;draw()});
    labels.classList.add('note-labels');
    const dots=control(tools,'Punkte',()=>{plain=!plain;draw()},'note-dots');
    function draw(){
      labels.textContent=numbers?'Notennamen':'Tonstufen';
      labels.setAttribute('aria-pressed',numbers&&!plain);
      dots.textContent=plain?'Farben':'Punkte';
      dots.setAttribute('aria-pressed',plain);
      let notes=({first:pent,two:both,move:pent,add:extra?scale:pent,line:scale,natural:scale,upper,roots:scale.slice(0,7),center:upper,bridge:upper})[kind];
      const width=line?850:680;
      const rows=bridge?2:1, height=line?142:295;
      let svg='<svg viewBox="0 0 '+width+' '+height*rows+'" aria-label="'+boardTitles[kind]+'">';
      const positions=[];
      for(let row=0;row<rows;row++){
        const pos=row?'major':line?'line':'minor';
        const pts=harmony?grip(chord,key,pos,size):notes.map(n=>grip(n,key,pos)[0]);
        const left=bridge?4:line?5:Math.min(...pts.map(t=>t[1]),5+keys[key].shift);
        const right=bridge?10:line?17:Math.max(left+5,...pts.map(t=>t[1]));
        const gap=(width-82)/(right-left+1);
        const x=f=>56+(f-left+.5)*gap;
        const y=s=>line?68:62+(flipped?s:5-s)*39;
        svg+='<g transform="translate(0 '+row*height+')">';
        if(bridge)svg+=text(340,17,row?'Dur-Position 1 · A-Moll':'Moll-Position 1 · A-Moll',15);
        for(let f=left;f<=right;f++){
          svg+=text(x(f),bridge?36:24,f,14,'#566862')+path('M'+(x(f)-gap/2)+' '+(line?46:42)+'V'+(line?90:277),'#b3bcb7',1.8);
        }
        svg+=path('M'+(width-26)+' 42V'+(line?90:277),'#b3bcb7',1.8);
        for(let s=0;s<(line?1:6);s++)svg+=text(25,y(s)+5,strings[s],17)+path('M55 '+y(s)+'H'+(width-26),'#788783',2.4-s*.29);
        for(const [s,f,n] of pts){
          const id=positions.push([s,f,n])-1;
          const root=degree(n)===center;
          const ring=bridge?n===chosen:kind==='two'?n>=8:['upper','add'].includes(kind)&&[2,6].includes(degree(n));
          const label=numbers ? (center===1 ? number(n,!!notes?.includes(1)) : (degree(n)-center+7)%7+1) : name(n,key);
          const desc=name(n,key)+' · '+strings[s]+'-Saite · Bund '+f;
          svg+='<g class="note" role="button" tabindex="0" aria-label="'+desc+'" data-id="'+id+'">';
          if(ring&&!plain)svg+='<circle cx="'+x(f)+'" cy="'+y(s)+'" r="18" stroke="#cf901d" stroke-width="3" fill="none"/>';
          svg+='<circle cx="'+x(f)+'" cy="'+y(s)+'" r="14" fill="'+(plain?'#111':root?'#c23931':'#244e47')+'"/>';
          if(!plain)svg+=text(x(f),y(s)+5,label,14,'white',700);
          svg+='</g>';
        }
        if(line)scale.slice(1).forEach(n=>{
          const f=pitch(n)-40,prev=pitch(n-1)-40;
          svg+=text((x(f)+x(prev))/2,119,f-prev===1?'halb':'ganz',15);
        });
        svg+='</g>';
      }
      scroll.innerHTML=svg+'</svg>';
      function tap(target){
        const note=target.closest('[data-id]');
        if(!note)return;
        const [s,f,n]=positions[+note.dataset.id];
        sound([tuning[s]+f]);
        if(bridge){
          chosen=n;
          tools.querySelector('select').value=n;
          draw();
          scroll.querySelector('[data-id="'+note.dataset.id+'"]').focus({preventScroll:true});
        }else info.textContent=name(n,key)+' · '+strings[s]+'-Saite · '+f+'. Bund · Stufe '+((degree(n)-center+7)%7+1);
      }
      scroll.onclick=e=>tap(e.target);
      scroll.onkeydown=e=>{if(['Enter',' '].includes(e.key)){e.preventDefault();tap(e.target)}};
      if(plain) info.textContent='';
      else if(bridge) info.textContent=['minor','major'].map((pos,i)=>{
        const [s,f]=grip(chosen,key,pos)[0];
        return (i?'Dur-Position':'Moll-Position')+' · '+strings[s]+' '+f;
      }).join('   ↔   ');
      else if(harmony)info.textContent=grip(chord,key,'minor',size).map(([s,f,n],i)=>name(n,key)+' · '+strings[s]+' '+f+' ('+['Z',chord===2?'M':'R','K'][i]+')').join('   /   ');
      else if(kind==='center')info.textContent=(center===1?'A–B–C–D–E–F–G–A':'C–D–E–F–G–A–B–C')+' · Ruhepunkt '+name(center);
      else info.textContent=notes.map(n=>name(n,key)).join(' – ');
    }
    flip(tools,v=>{flipped=v;draw()});
  }
  document.querySelectorAll('[data-board]').forEach(board);

  // One digit per melody tone, one group per bar. All three eight-bar
  // studies use the octave shared by the two positions, from A3 to A4.
  const songs=[
    {title:'Abendweg',bars:'1353 643 7242 31 3531 6386 752 1',roots:'16713651'},
    {title:'Regen am Fenster',bars:'531 4324 5653 25 1356 8764 5232 1',roots:'14351451'},
    {title:'Der letzte Zug',bars:'1853 642 724 531 863 4564 7522 1',roots:'14716451'}
  ];
  const exercises={};
  function study(id,title,ns,opts={}){
    const meter=opts.meter||4;
    const bars=[];
    for(let i=0;i<ns.length;i+=meter)bars.push(ns.slice(i,i+meter));
    exercises[id]={title,bars,meter,...opts};
  }
  study('ac','A und C',[1,3,1,3]);
  study('pent','A-Moll · aufwärts',pent,{meter:3});
  study('pentDown','A-Moll · abwärts',[...pent].reverse(),{meter:3});
  for(const [i,seq] of [[1,[1,3,4,3,1]],[2,[1,3,5,3,1]],[3,[5,7,8,7,5]]]){
    study('m'+i,seq.join('–')+' · Erste Oktave',seq);
    study('h'+i,seq.join('–')+' · Zweite Oktave',seq.map(n=>n+7));
  }
  study('both','Zwei Oktaven · aufwärts',both);
  study('bothDown','Zwei Oktaven · abwärts',[...both].reverse());
  for(const key of ['G','D']){
    const prefix=key.toLowerCase();
    for(const [suffix,mel] of [['p',pent],['s',scale]]){
      const title=key+'-Moll'+(suffix==='p'?' · Pentatonik':' · Natürliches Moll');
      const meter=mel.length===6?3:4;
      study(prefix+suffix,title,mel,{key,meter});
      study(prefix+suffix+'Down',title+' · abwärts',[...mel].reverse(),{key,meter});
    }
  }
  study('fill','B und F',[1,2,3,5,6,5],{meter:3});
  study('scale','Natürliches A-Moll',scale);
  study('roundTrip','A-Moll · aufwärts und abwärts',scale.concat([...scale].reverse()));
  study('scaleDown','Natürliches A-Moll · abwärts',[...scale].reverse());
  study('line','Auf der tiefen E-Saite',scale,{position:'line'});
  study('change','Lagenwechsel auf der G-Saite',[8,9,10,9,8]);
  study('upper','A-Moll · Obere Oktave',upper);
  study('upperDown','A-Moll · Rückweg',[...upper].reverse());
  study('bass','I – VI – VII – I',[1,6,7,1],{sustain:true});
  study('bassG','G-Moll · I – VI – VII – I',[1,6,7,1],{key:'G',sustain:true});
  study('compare','A · A5 · A5 mit Oktave · A5',[1,1,1,1],{sizes:[1,2,3,2]});
  study('fifths','Grundton und Quinte',[1,6,7,1],{size:2});
  study('triples','Mit Oktave',[1,6,7,1],{size:3});
  study('rhythm','Vier Abschläge pro Takt',[1,1,1,1,6,6,6,6],{size:2});
  study('hearC','Ruhepunkt C',[10,11,12,13,14,8,9,10],{pedal:48,majorCenter:true});
  study('hearA','Ruhepunkt A',[8,9,10,11,12,13,14,8],{pedal:45});
  const songBars=song=>song.bars.split(' ').map(bar=>[...bar].map(n=>Number(n)+7));
  const opening=songBars(songs[0]).slice(0,2);
  exercises.start={title:'Abendweg · Takte 1–2',bars:opening};
  exercises.answer={title:'Abendweg · Takte 3–4',bars:songBars(songs[0]).slice(2,4)};
  exercises.startG={...exercises.start,title:'Abendweg · G-Moll',key:'G'};
  exercises.startDur={...exercises.start,title:'Abendweg · Dur-Position',position:'major'};
  exercises.route={title:'Moll-Position → Dur-Position',bars:opening.concat(opening),changeAt:2};
  exercises.end={title:'Abendweg · Schluss',bars:songBars(songs[0]).slice(-2)};

  function durations(length,meter){
    if(length===meter)return Array(length).fill(1);
    return {1:[4],2:[2,2],3:[1,1,2]}[length];
  }
  function glyph(id,transform=''){
    return '<use href="#'+id+'" transform="'+transform+'" fill="#263438"/>';
  }
  function staff(y,key,meter,tab,flipped,first){
    let out='<g transform="translate(0 '+y+')">';
    for(let n=0;n<5;n++)out+=path('M20 '+(140+n*10)+'H738');
    out+=glyph('clef');
    if(key!=='A'){
      for(const [i,cy] of (key==='G'?[160,145]:[160]).entries()){
        const x=65+i*10;
        out+=path('M'+x+' '+(cy-14)+'v19q11 -9 5 -10q-5 -1 -5 5','#263438',1.8);
      }
    }
    const tx=key==='G'?92:key==='D'?82:68;
    if(first){
      out+=meter===4?glyph('time-four','translate('+(tx-7)+' 150) scale(1 -1)'):text(tx,158,'3',23);
      out+=glyph('time-four','translate('+(tx-7)+' 170) scale(1 -1)');
    }
    if(tab){
      for(let s=0;s<6;s++){
        const yy=218+s*15;
        out+=path('M56 '+yy+'H738','#75837f')+text(46,yy+4,strings[flipped?s:5-s],11);
      }
      ['T','A','B'].forEach((l,i)=>out+=text(24,245+i*15,l,14));
    }
    return out+'</g>';
  }
  function noteGraphic(event,x,y,key,tab,flipped,numbers,isMajor,low){
    const {notes,duration,n}=event;
    const ys=notes.map(t=>205-5*(t[2]+keys[key].steps));
    const top=Math.min(...ys),bottom=Math.max(...ys);
    let out='<g transform="translate('+x+' '+y+')" fill="#263438">';
    if(numbers)out+=text(0,85,isMajor?(n-3+7)%7+1:number(n,low),15,'#815712',700);
    for(let line=190;line<=bottom;line+=10)out+=path('M-12 '+line+'h24');
    for(let line=130;line>=top;line-=10)out+=path('M-12 '+line+'h24');
    const up=(top+bottom)/2>160;
    const sign=up?1:-1;
    notes.forEach(([s,f],i)=>{
      const yy=ys[i];
      if(duration===4)out+=glyph('whole','translate(-9.175 '+(yy+20.45)+') scale(.5 -.5)');
      else if(notes.length===1)out+=glyph(duration===2?'half':'quarter','translate('+(-6*sign)+' '+(yy+19.2*sign)+') scale('+(.48*sign)+' '+(-.48*sign)+')');
      else out+='<ellipse cy="'+yy+'" rx="6.3" ry="4.3" transform="rotate(-22 0 '+yy+')"/>';
      if(tab){
        const ty=218+(flipped?s:5-s)*15;
        out+='<rect x="-10" y="'+(ty-7.5)+'" width="20" height="15" fill="white"/>'+text(0,ty+4,f,13,'#263438',700);
      }
    });
    if(notes.length>1&&duration!==4)out+=path('M'+5.6*sign+' '+(up?bottom:top)+'V'+(up?top-31:bottom+31),'#263438',1.4);
    return out+'</g>';
  }

  function compareScales(box){
    for(const [title,tones] of [['A-Moll-Pentatonik',pent],['Natürliches A-Moll',scale]]){
      const tools=el('div','minor-tools'),row=el('div','minor-sequence');
      tools.append(el('strong','',title));
      row.style.setProperty('--tones',8);
      const cells=scale.map(n=>{
        const present=tones.includes(n);
        const cell=el('span',present?'':'gap');
        cell.append(el('span','',present?n:'–'),el('span','',present?name(n):'–'));
        row.append(cell);
        return cell;
      });
      const button=control(tools,'▶ Abspielen',()=>{
        if(playing?.owner===button)return stop();
        const reset=()=>{
          button.textContent='▶ Abspielen';
          cells.forEach(cell=>cell.classList.remove('now'));
        };
        play(tones.map(n=>({duration:1,pitches:[pitch(n)]})),4,1,reset,(i,tick)=>{
          button.textContent=i<0?'■ '+Math.max(1,tick)+' / 4':'■ Stopp';
          cells.forEach((cell,j)=>cell.classList.toggle('now',j+1===tones[i]));
        });
        playing.owner=button;
      },'play');
      box.append(tools,row);
    }
  }
  document.querySelectorAll('.minor-comparison').forEach(compareScales);

  function tempoRange(id,mode){
    if(mode==='power')return [100,120];
    if(mode==='bass')return [60,80];
    if(mode==='melody'||mode==='bridge')return [80,90];
    if(['gp','gpDown','gs','gsDown'].includes(id))return [50,70];
    if(['dp','dpDown','ds','dsDown','bass','bassG','compare','fifths'].includes(id))return [60,80];
    if(['triples','rhythm'].includes(id))return [80,100];
    if(['m1','m2','m3'].includes(id))return [60,70];
    if(['h1','h2','h3','start','answer','startG','hearC','hearA'].includes(id))return [70,80];
    if(['startDur','route','end'].includes(id))return [80,90];
    return [40,60];
  }

  function score(box,example,song,mode){
    let key=example.key||'A',tab=true,numbers=false,flipped=false,solution=!song||mode==='bridge';
    let part=mode==='bass'?'root':mode==='power'?'power':'melody';
    let position=example.position||'minor', mix=!!song&&mode!=='melody'&&mode!=='bridge';
    const [initial,goal]=tempoRange(box.dataset.score,mode);
    const free=['ac','pent'].includes(box.dataset.score)&&
      ['a','b'].includes(box.parentElement.querySelector('.practice-letter')?.textContent);
    let bpm=initial,events=[],marks=[],running=false,quarters=false;
    const tools=el('div','minor-tools'),sheet=el('div','sheet'),view=el('div','minor-scroll'),info=el('div','readout');
    view.tabIndex=0;
    view.setAttribute('aria-label','Notenansicht');
    sheet.append(view,info);
    const guide=el('div','tempo-guide');
    if(free)guide.textContent='Übe zuerst ohne Metronom. Höre dir die Tonfolge bei Bedarf an.';
    else {
      guide.append(el('b','','Start '+initial+' BPM · Ziel '+goal+' BPM'),' · Nach 3 sicheren Durchgängen um 5 BPM erhöhen.');
      const last=example.bars.at(-1).length;
      if(mode==='power')guide.append(' Übe zuerst einen Griff pro Takt, dann vier Abschläge.');
      else if(mode==='bass'||example.sustain)guide.append(' Halte jeden Grundton vier Schläge lang.');
      else if(song)guide.append(' Halte halbe Noten zwei Schläge, ganze Noten vier.');
      else if(last===1)guide.append(' Halte den letzten Ton vier Schläge lang.');
      else if(last===3&&example.meter!==3)guide.append(' Halte den letzten Ton zwei Schläge lang.');
    }
    box.append(guide,tools,sheet);
    if(!song)tools.append(el('strong','',example.title));
    if(song){
      if(mode!=='bridge')select(tools,'Tonart',keyChoices,key,k=>{key=k;render()});
      if(mode==='power')select(tools,'Griff',{power:'Powerchords',full:'Mit Oktave'},part,p=>{part=p;render()});
      if(mode==='power')select(tools,'Rhythmus',{bar:'Einmal pro Takt',quarter:'Vier Abschläge'},'bar',v=>{quarters=v==='quarter';render()});
      if(mode==='bridge')select(tools,'Griffweg',{minor:'Moll-Position',major:'Dur-Position'},position,p=>{position=p;render()});
      if(['bass','power'].includes(mode))select(tools,'Hören',{mix:'Beide Stimmen',solo:'Nur Begleitung',voice:'Nur Melodie'},'mix',v=>{mix=v==='mix'?true:v==='voice'?'voice':false;render()});
    }
    const button=control(tools,'▶ Abspielen',start,'play');
    const options=el('div','minor-tools');
    box.insertBefore(options,sheet);
    if(song){
      const reveal=control(tools,solution?'Verdecken':'Auflösen',()=>{
        solution=!solution;
        reveal.textContent=solution?'Verdecken':'Auflösen';
        reveal.setAttribute('aria-expanded',solution);
        render();
      });
      reveal.setAttribute('aria-expanded',solution);
    }
    const degrees=control(options,'Tonstufen',()=>{numbers=!numbers;render()});
    const tabs=control(options,'Tabulatur',()=>{tab=!tab;render()});
    const meter=example.meter||4;
    const tempo=el('div','minor-tempo');
    tools.append(tempo);
    const rates=Object.fromEntries(Array.from({length:31},(_,i)=>[30+i*5,(30+i*5)+' BPM']));
    const menu=select(tempo,'',rates,bpm,v=>{bpm=+v;if(running)stop()});
    menu.setAttribute('aria-label','Tempo in Viertelnoten pro Minute');
    const click=control(tempo,'Metronom',()=>{
      if(playing?.owner===click)return stop();
      const run=beginAudio(()=>click.setAttribute('aria-pressed','false'));
      run.owner=click;
      click.setAttribute('aria-pressed','true');
      let last=null,beat=0;
      function tick(){
        if(playing!==run)return;
        if(!click.isConnected)return stop();
        const now=audio.currentTime;
        const next=last===null?now:last+60/bpm;
        if(next<=now+.08){
          last=Math.max(now,next);
          guitarBeat(audio,last,beat++%meter===0,run.gain);
        }
        run.timer=setTimeout(tick,25);
      }
      tick();
    });
    click.setAttribute('aria-pressed','false');
    function render(){
      if(running)stop();
      options.hidden=sheet.hidden=!solution;
      button.textContent=solution?'▶ Abspielen':'▶ Nur hören';
      degrees.setAttribute('aria-pressed',numbers);
      tabs.setAttribute('aria-pressed',tab);
      const bars=example.sustain?example.bars.flat().map(n=>[n]):example.bars;
      const isBass=part!=='melody';
      const rowSize=quarters?2:bars.length<=3?bars.length:bars.length===6?3:4;
      const height=tab?246:160;
      const low=bars.flat().includes(1);
      const rows=Math.ceil(bars.length/rowSize);
      const width=(738-110)/rowSize;
      events=[];
      let svg='<svg role="img" aria-label="'+example.title+' · '+(tab?'Noten und Tabulatur':'Noten')+'" viewBox="0 0 760 '+(height*rows)+'">';
      let trail=[];
      for(let bi=0;bi<bars.length;bi++){
        const row=Math.floor(bi/rowSize),y=row*height-68,col=bi%rowSize;
        if(!col)svg+=staff(y,key,meter,tab,flipped,!row);
        const here=110+col*width;
        const root=song?+song.roots[bi]:0;
        const hand=example.changeAt!==undefined&&bi>=example.changeAt?'major':position;
        const size=example.size||(part==='full'?3:part==='power'?2:1);
        const seq=isBass?Array(quarters?4:1).fill(root):bars[bi];
        const lengths=durations(seq.length,meter);
        if(song) {
          const label=isBass?roman[root-1]+' · '+name(root,key)+(size>1?'5':''):'Takt '+(bi+1);
          svg+=text(here+width/2,y+103,label,13,'#805514');
        }
        let beat=0;
        seq.forEach((n,j)=>{
          const notes=grip(n,key,hand,example.sizes?.[j]||size);
          const pitches=notes.map(([s,f])=>tuning[s]+f);
          const event={notes,pitches,duration:lengths[j],n};
          if(!j&&example.pedal)event.pedal=[example.pedal];
          const x=here+16+(width-13)*beat/meter;
          svg+='<rect class="beat-mark" x="'+(x-13)+'" y="'+(y+72)+'" width="26" height="'+(tab?232:143)+'" rx="4"/>';
          svg+=noteGraphic(event,x,y,key,tab,flipped,numbers,example.majorCenter,low);
          if(quarters&&mix){
            const voice=bars[bi],times=durations(voice.length,meter);
            const onset=voice.findIndex((_,i)=>times.slice(0,i).reduce((a,b)=>a+b,0)===beat);
            events.push({...event,pitches:mix===true?pitches:[],mark:trail.length,
              voice:onset<0?null:{pitch:pitch(voice[onset],key),length:times[onset]}});
          }else if(isBass&&mix){
            const voice=bars[bi],times=durations(voice.length,meter);
            voice.forEach((v,i)=>events.push({pitches:[pitch(v,key)],duration:times[i],pedal:!i&&mix===true?pitches:null,mark:trail.length}));
          }else events.push({...event,mark:trail.length});
          trail.push(notes.map(([s,f,d])=>name(d,key)+' ('+strings[s]+' '+f+')').join(' + '));
          beat+=lengths[j];
        });
        const end=here+width;
        const barline=x=>path('M'+x+' '+(y+140)+'v40'+(tab?' M'+x+' '+(y+218)+'v75':''));
        svg+=barline(end);
        if(bi===bars.length-1)svg+=barline(end-5);
      }
      view.innerHTML=svg+'</svg>';
      marks=[...view.querySelectorAll('.beat-mark')];
      const summary=trail.join(' – ');
      view.querySelector('svg').setAttribute('aria-label',example.title+' · '+summary);
      info.textContent=song&&isBass?[...song.roots].map(n=>name(+n,key)+(part!=='root'?'5':'')).join(' – '):'';
    }
    function start(){
      if(running)return stop();
      running=true;
      const idle=button.textContent;
      let active;
      play(events,meter,60/bpm,()=>{
        running=false;
        active?.classList.remove('now');
        button.textContent=idle;
      },(i,tick)=>{
        if(!button.isConnected)return stop();
        button.textContent=i<0?'■ '+Math.max(1,tick)+' / '+meter:'■ Stopp';
        if(i<0||!solution)return;
        active?.classList.remove('now');
        active=marks[events[i].mark];
        active.classList.add('now');
        const rect=active.getBoundingClientRect(),area=view.getBoundingClientRect();
        if(rect.right>area.right||rect.left<area.left)view.scrollLeft+=rect.left-area.left-area.width/2;
      });
    }
    box.closest('details')?.addEventListener('toggle',e=>{if(!e.target.open&&(running||playing?.owner===click))stop()});
    flip(options,v=>{flipped=v;render()});
  }
  document.querySelectorAll('[data-score]').forEach(box=>score(box,exercises[box.dataset.score]));
  document.querySelectorAll('[data-songs]').forEach(group=>{
    for(const song of songs){
      const details=el('details','minor-song'),box=el('figure','minor-score');
      details.append(el('summary','',song.title),box);
      group.append(details);
      score(box,{title:song.title,bars:songBars(song)},song,group.dataset.songs);
    }
  });
})();

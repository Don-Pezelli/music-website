(() => {
  const demo = document.querySelector('.grip-demo');
  if (!demo) return;
  const get = selector => demo.querySelector(selector);
  const spider = demo.hasAttribute('data-spider');
  const minor = demo.hasAttribute("data-minor-hand");
  const firstFret = minor ? 5 : spider ? 8 : 7;
  demo.insertAdjacentHTML('afterbegin',`<div class="grip-toolbar">
          <button type="button" class="button fretboard-orientation" data-grip-flip aria-pressed="false">Saitenansicht umdrehen</button>
          <button class="button" type="button" data-play>▶ Abspielen</button>
        </div>`);
  demo.insertAdjacentHTML('beforeend',`<div class="grip-controls">
          <div class="grip-steps" role="group" aria-label="Einzelnen Ton auswählen"></div>
          <button type="button" data-next>Einzelschritt</button>
        </div>
        <output aria-live="polite"></output>
        <svg viewBox="0 0 700 358" role="img" aria-label="Greifhand an den Bünden ${firstFret} bis ${firstFret+3}. Der Zeigefinger bleibt in Bund ${firstFret}, der Mittelfinger in Bund ${firstFret+1}, der Ringfinger in Bund ${firstFret+2} und der kleine Finger in Bund ${firstFret+3}.">
          <defs>
            <linearGradient id="grip-wood" x2="0" y2="1"><stop stop-color="#48312b"/><stop offset=".45" stop-color="#684839"/><stop offset="1" stop-color="#372924"/></linearGradient>
            <linearGradient id="grip-wire"><stop stop-color="#8f8276"/><stop offset=".4" stop-color="#f8f6df"/><stop offset="1" stop-color="#81756c"/></linearGradient>
            <linearGradient id="grip-skin"><stop stop-color="#bd7255"/><stop offset=".22" stop-color="#e6a27c"/><stop offset=".58" stop-color="#f4ba93"/><stop offset="1" stop-color="#d88764"/></linearGradient>
            <linearGradient id="grip-palm" x2=".95" y2=".35"><stop stop-color="#ce805f"/><stop offset=".55" stop-color="#efac85"/><stop offset="1" stop-color="#d68661"/></linearGradient>
            <linearGradient id="grip-nail" x2="0" y2="1"><stop stop-color="#ffe2cb"/><stop offset="1" stop-color="#ecab99"/></linearGradient>
          </defs>
          <g data-neck></g>
          <g data-hand></g>
          <g data-contact><circle r="28" fill="none" stroke="#fff9ee" stroke-width="7"/><circle r="28" fill="none" stroke="#a27029" stroke-width="3"/><circle r="17" fill="#202e31"/><text y="7" fill="white" text-anchor="middle" font-size="21" font-weight="700"></text></g>
        </svg>`);
  const names = ['Zeigefinger','Mittelfinger','Ringfinger','Kleiner Finger'];
  const letters = ['Z','M','R','K'];
  const strings = ['E','A','D','G','B','e'];
  const xs = [200,310,420,530];
  let flipped = false;
  const y = string => 250 - 31 * (flipped ? 5-string : string);
  // Finger index, string index (low to high), note, sounding MIDI pitch.
  let scale = minor ? [[0,0,'A',45],[3,0,'C',48],[0,1,'D',50],[2,1,'E',52],[0,2,'G',55],[2,2,'A',57]]
    : [[1,0,'C',48],[3,0,'D',50],[0,1,'E',52],[3,1,'G',55],[0,2,'A',57],[3,2,'C',60]];
  const neck = get('[data-neck]');
  const hand = get('[data-hand]');
  const contact = get('[data-contact]');
  const play = get('[data-play]');
  const steps = get('.grip-steps');
  const reduce = matchMedia('(prefers-reduced-motion: reduce)');
  const text = (x,y,label,size,fill) => `<text x="${x}" y="${y}" text-anchor="middle" font-size="${size}" font-weight="600" fill="${fill}">${label}</text>`;
  let board = '<rect x="64" y="75" width="636" height="196" fill="url(#grip-wood)"/>';
  for (let i=0;i<30;i++) {
    const h = 79+i*6.4;
    board += `<path d="M64 ${h} q160 -5 310 0 t326 0" fill="none" stroke="#eec5a0" opacity=".09"/>`;
  }
  for (const x of [120,230,340,450,560,670]) {
    board += `<rect x="${x-4}" y="75" width="8" height="196" fill="url(#grip-wire)"/>`;
  }
  for (const x of (spider ? [285] : minor ? [175,395,615] : [175,395])) board += `<circle cx="${x}" cy="172.5" r="8" fill="#ece3ce"/>`;
  strings.forEach((s,i) => {
    board += '<g data-string>'+text(33,y(i)+7,s,22,'#202e31');
    board += `<path d="M64 ${y(i)+2}H700" stroke="#120f09" opacity=".6" stroke-width="${5-i*.6}"/>
      <path d="M64 ${y(i)}H700" stroke="${i<3?'#dfc395':'#e5e5e3'}" stroke-width="${5-i*.65}"/></g>`;
  });
  neck.innerHTML = board + xs.map((x,i) => `<g data-fret="${i}">
    <rect x="${x-58}" y="22" width="66" height="42" rx="8" fill="#ebe8df"/>
    ${text(x-25,37,'Bund '+(firstFret+i),12,'#202e31')}${text(x-25,56,letters[i],17,'#202e31')}</g>`).join('');
  const headers = [...neck.querySelectorAll('[data-fret]')];
  const fingers = xs.map((x,i) => {
    const group = document.createElementNS('http://www.w3.org/2000/svg','g');
    group.innerHTML = `<path fill="url(#grip-skin)" stroke="#a55f44" stroke-width="2"/>
      <path fill="none" stroke="#af6044" stroke-width="2" opacity=".55"/>
      <g><rect x="-15" y="-13" width="30" height="29" rx="11" fill="url(#grip-nail)" stroke="#ce8469"/>
      <path d="M-11 -5 Q-8 -12 7 -9" fill="none" stroke="#fff3df" stroke-width="3" stroke-linecap="round"/></g>`;
    const shadow = document.createElementNS('http://www.w3.org/2000/svg','ellipse');
    shadow.setAttribute('fill','#180d09');
    shadow.setAttribute('rx','24');
    shadow.setAttribute('ry','19');
    group.prepend(shadow);
    hand.append(group);
    return group.children;
  });
  const palm = document.createElementNS('http://www.w3.org/2000/svg','g');
  palm.innerHTML = `<path d="M236 354 Q237 315 264 319 Q301 326 307 310 Q337 288 364 313 Q381 326 402 318 Q426 313 443 345 Q455 358 480 353 Q517 351 512 383 Q506 432 453 470 L446 521 H288 Q286 482 266 450 Q243 414 239 352" fill="url(#grip-palm)"/>
    <path d="M278 342Q305 340 331 430M347 327Q355 355 362 414M413 343Q410 375 401 428M480 375Q460 409 435 438" stroke="#b06a4b" stroke-width="4" fill="none" opacity=".22" stroke-linecap="round"/>`;
  hand.append(palm);
  // Project the curved fingers from the knuckles to fixed fret positions.
  function pose({top:row,tips,pressure}) {
    const shift=24+(row-250)*.18;
    palm.setAttribute('transform',`translate(0 ${shift})`);
    fingers.forEach(([shadow,shape,creases,nail],i) => {
      const top=tips[i];
      const x=xs[i], base=[273,341,412,477][i], bottom=[354,333,348,382][i]+shift;
      const hover=1-pressure[i];
      const radius=[24,25,24,21][i]+2*hover, h=bottom-top, joint=top+h*.52;
      const bend=(base-x)*(.22+.12*hover);
      shadow.setAttribute('cx',x+5*hover);
      shadow.setAttribute('cy',top+10*hover);
      shadow.setAttribute('opacity',.36*hover);
      shape.parentNode.setAttribute('opacity',1-.18*hover);
      shape.setAttribute('d',`M${base-26} ${bottom+12}
        Q${x+bend-radius-10} ${joint+12} ${x+bend-radius} ${joint-5}
        L${x-radius} ${top} a${radius} ${radius} 0 0 1 ${2*radius} 0
        L${x+bend+radius} ${joint-5} Q${x+bend+radius+7} ${joint+10} ${base+26} ${bottom+12} Q${base} ${bottom+36} ${base-26} ${bottom+12} Z`);
      nail.setAttribute('transform',`translate(${x} ${top}) scale(${radius/25})`);
      creases.setAttribute('d',`M${x+bend-15} ${joint} q14 -6 30 0 m-27 5 q12 -4 23 0`);
    });
  }
  const moveMs = 430, holdMs = 1150;
  let index=-1,timer,frame,audio,output,playing=false,poseState;
  const stringName = s => s===0?'tiefe E':s===5?'hohe e':strings[s];
  const exercise=get('[data-exercise]');
  const group=get('[data-group]');
  const paired=()=>spider && exercise.selectedIndex>=3;
  const groupSize=spider?4:6;
  let groupStart=0;
  let descending=false;
  function tipsFor(n) {
    if(!paired()){
      const [finger,string]=scale[n];
      const next=scale[n+1];
      const tips=xs.map(()=>y(string));
      // Arrive over the next string as the index finger sounds A or E.
      if(descending && finger===0 && next && (minor ? next[1]!==string : next[0]===3)) tips[next[0]]=y(next[1]);
      return tips;
    }
    const tips=[];
    for(const [finger,string] of scale.slice(n-n%4,n-n%4+4)) tips[finger]=y(string);
    return tips;
  }
  function rest(){
    cancelAnimationFrame(frame);
    index=-1;
    const string=scale[groupStart][1];
    poseState={top:y(string),tips:tipsFor(groupStart),pressure:xs.map(()=>0)};
    pose(poseState);
    contact.style.visibility='hidden';
    headers.forEach(el=>el.firstElementChild.setAttribute('fill','#ebe8df'));
    get('output').textContent=paired()?'Ausgangsposition · '+group.selectedOptions[0].textContent:
      spider?'Ausgangsposition · '+stringName(string)+'-Saite':'';
  }
  function show(next,sound=false) {
    cancelAnimationFrame(frame);
    index=next;
    const [finger,string,tone,pitch]=scale[index];
    if(spider && index-index%4!==groupStart) selectGroup(index-index%4);
    const target=y(string),tips=tipsFor(index);
    const following=scale[index+1];
    const prepare=!descending && !paired() && (finger===3 || (minor && finger===2)) && following?.[0]===0 && following[1]!==string;
    const indexTarget=prepare ? y(following[1]) : target;
    const pressed=xs.map((_,i)=>Number(i===finger));
    const from=poseState || {top:target,tips,pressure:pressed};
    const duration=!poseState||reduce.matches?0:moveMs;
    const start=performance.now();
    contact.style.visibility='hidden';
    headers.forEach((el,i)=>el.firstElementChild.setAttribute('fill',i===finger?'#f0cd89':'#ebe8df'));
    [...steps.children].forEach((el,i)=>el.setAttribute('aria-current',String(i+groupStart===index)));
    get('output').textContent=`${tone} · ${names[finger]} · ${firstFret+finger}. Bund · ${stringName(string)}-Saite`;
    function move(now) {
      const t=duration?Math.min(1,Math.max(0,(now-start)/duration)):1;
      const u=t*t*(3-2*t);
      // A prepared finger stays over its new string as the other fingers follow.
      const pressure=pressed.map((v,i)=>from.pressure[i]*Math.max(0,1-t*4)+v*Math.max(0,4*t-3));
      poseState={top:from.top+(target-from.top)*u,tips:tips.map((tip,i)=>from.tips[i]+(tip-from.tips[i])*u),pressure};
      pose(poseState);
      if(t<1){frame=requestAnimationFrame(move);return}
      contact.setAttribute('transform',`translate(${xs[finger]} ${y(string)})`);
      contact.querySelector('text').textContent=tone;
      contact.querySelectorAll('circle')[2].setAttribute('fill',tone===(minor?'A':'C')?'#bc3b30':'#202e31');
      contact.style.visibility='visible';
      if(sound&&output)pluckGuitarString(audio,pitch,audio.currentTime,output,1);
      // Move the unpressed index finger while the little finger sustains its note.
      if(prepare){
        function anticipate(time){
          const progress=duration ? Math.min(1,(time-now)/320) : 1;
          poseState.tips[0]=target+(indexTarget-target)*progress*progress*(3-2*progress);
          pose(poseState);
          if(progress<1)frame=requestAnimationFrame(anticipate);
        }
        anticipate(now);
      }
      if(playing)timer=setTimeout(()=>index+1<scale.length?show(index+1,true):stop(),holdMs);
    }
    move(start);
  }
  function stop(){
    playing=false;
    clearTimeout(timer);
    output?.disconnect();
    output=null;
    play.textContent='▶ Abspielen';
  }
  if(minor) demo.addEventListener('stop-minor-hand',stop);
  function selectGroup(start){
    groupStart=start;
    if(spider)group.value=String(start);
    steps.replaceChildren(...scale.slice(start,start+groupSize).map((note,i)=>{
      const b=document.createElement('button');
      b.type='button';
      b.textContent=note[2];
      if(spider){
        const label=document.createElement('small');
        label.textContent=strings[note[1]];
        b.append(label);
      }
      b.setAttribute('aria-label',spider ? names[note[0]]+' · '+stringName(note[1])+'-Saite' : `Ton ${i+1} · ${note[2]}`);
      b.onclick=()=>playNote(start+i);
      return b;
    }));
  }
  function configureSpider(){
    stop();
    const mode=exercise.selectedIndex;
    const tuning=[40,45,50,55,59,64];
    const note=(f,s)=>[f,s,letters[f],tuning[s]+firstFret+f];
    const up=strings.flatMap((_,s)=>xs.map((_,f)=>note(f,s)));
    const down=[...up].reverse();
    if(paired()){
      const order=[[0,1,2,3],[3,2,1,0],[0,2,1,3],[3,1,2,0]][mode-3];
      scale=tuning.slice(1).flatMap((_,s)=>order.map((f,i)=>note(f,s+i%2)));
    }else scale=[up,down,up.concat(down)][mode];
    get('[data-group-label]').textContent=paired()?'Saitenpaar':'Saite';
    group.replaceChildren();
    for(let n=0;n<scale.length;n+=4){
      const s=scale[n][1];
      const direction=mode===2?(n<24?'Aufwärts · ':'Abwärts · '):'';
      const label=paired()?stringName(s)+' – '+stringName(s+1):stringName(s)+'-Saite';
      group.add(new Option(direction+label,n));
    }
    get('.grip-tip').textContent=paired()
      ? 'Wechsle bei jedem Ton die Saite. Unter dem Fingerkürzel steht die Saite. Nach vier Tönen geht es zum nächsten Saitenpaar.'
      : ['Spiele Z–M–R–K von der tiefen E-Saite bis zur hohen e-Saite. Beim kleinen Finger bereitet der Zeigefinger den Saitenwechsel vor.',
         'Beginne mit dem kleinen Finger auf der hohen e-Saite. Spiele K–R–M–Z bis zur tiefen E-Saite.',
         'Spiele aufwärts Z–M–R–K und anschließend abwärts K–R–M–Z. Jeder Finger bleibt in seinem Bund.'][mode];
    selectGroup(0);
    rest();
  }
  if(spider){
    exercise.onchange=configureSpider;
    group.onchange=()=>{stop();selectGroup(Number(group.value));rest()};
    configureSpider();
  }else{
    const direction=document.createElement('button');
    direction.type='button';
    direction.className='button grip-direction';
    direction.title='Spielrichtung wechseln';
    const toolbar=get('.grip-toolbar');
    const flipButton=get('[data-grip-flip]');
    flipButton.textContent='Saiten ↕';
    flipButton.setAttribute('aria-label','Saitenansicht umdrehen');
    toolbar.prepend(get('.grip-title'),direction);
    function setDirection(){
      direction.textContent=descending?'↓ Abwärts':'↑ Aufwärts';
      direction.setAttribute('aria-label','Spielrichtung: '+(descending?'abwärts. Aufwärts spielen':'aufwärts. Abwärts spielen'));
      selectGroup(0);
      rest();
    }
    direction.onclick=()=>{
      const resume=playing;
      stop();
      descending=!descending;
      scale.reverse();
      setDirection();
      if(resume) play.click();
    };
    setDirection();
  }
  const flip = get('[data-grip-flip]');
  bindCourseOrientation(flip, value=>{
    flipped=value;
    neck.querySelectorAll('[data-string]').forEach((group,i)=>{
      group.setAttribute('transform',`translate(0 ${y(i)-(250-31*i)})`);
    });
    if(index===-1) return rest();
    const inMotion=contact.style.visibility==='hidden';
    clearTimeout(timer);
    poseState=null;
    show(index,Boolean(output) && inMotion);
  });
  function playNote(next,continuous=false){
    stop();
    try {
      audio??=new (window.AudioContext||window.webkitAudioContext)();
      audio.resume().catch(()=>{});
      output=audio.createGain();
      output.gain.value=.23;
      output.connect(audio.destination);
    } catch {output=null}
    playing=continuous;
    if(playing) play.textContent='■ Stopp';
    show(next,true);
  }
  get('[data-next]').onclick=()=>playNote(index<0?groupStart:(index+1)%scale.length);
  play.onclick=()=>{
    if(playing){stop();return}
    playNote(index===scale.length-1?0:groupStart,true);
  };
  document.addEventListener('visibilitychange',()=>{if(document.hidden)stop()});
  demo.hidden=false;
})();

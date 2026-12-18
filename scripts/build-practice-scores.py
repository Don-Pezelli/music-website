"""Generate paired practice scores and synchronized event data for the guitar course."""
from pathlib import Path
import re
import json
from xml.etree import ElementTree as ET

root = Path(__file__).resolve().parents[1]
folder = root / 'assets/gitarre'
template = (folder/'einstieg-erste-melodie.svg').read_text()
header = template[:template.index('<path d="M416 140')]
strings = [40,45,50,55,59,64]
positions = [(0,8),(0,10),(1,7),(1,8),(1,10),(2,7),(2,9),(2,10),
             (3,7),(3,9),(3,10),(4,8),(4,10),(5,7),(5,8)]
ink = '#263438'
scores = {}

def bar(notes):
    return [(n, 2) for n in notes]

def score(key, label, bars, tonic='C'):
    # Each event is a scale degree or (root degree, number of chord tones).
    offset, steps = {'C':(0,0),'A':(-3,-2),'G':(-5,-3)}[tonic]
    for flip in (False, True):
        head = header.replace('1–2–3–2–1 · C-Dur',label)
        beats = sum(d for _,d in bars[0]) // 2
        if beats == 3:
            head = re.sub(r'<use href="#time-four" transform="translate\(62 150.*?/>',
                          '<text x="69" y="159" text-anchor="middle" font-family="Georgia,serif" font-size="26" font-weight="bold">3</text>',head)
        if flip:
            head = re.sub(r'<text x="48" y="(\d+)">',lambda m:f'<text x="48" y="{519-int(m[1])}">',head)
        if tonic != 'C':
            ys = [140] if tonic=='G' else [140,155,135]
            signs = ''.join(f'<path transform="translate({65+11*i} {y})" d="M-2 -8v19 M2 -11V8 M-5 -2l10 -3 M-5 5l10 -3" fill="none" stroke="{ink}" stroke-width="1.6"/>' for i,y in enumerate(ys))
            head = head.replace('translate(62 ',f'translate({65+11*len(ys)} ')
            head += signs
        out=[head.rstrip()]
        events=[]
        start=102 if tonic=='C' else 132
        width=(730-start)/len(bars)
        for bi,measure in enumerate(bars):
            assert sum(d for _,d in measure)==beats*2, key
            beat=0
            for value,d in measure:
                n,count=value if isinstance(value,tuple) else (value,1)
                x=round(start+bi*width+18+(width-12)*beat/(beats*2))
                beat+=d
                string,fret=positions[n-1]
                fret+=offset
                tones=[(string,fret,n)]
                if count>1: tones.append((string+1,fret+(1 if n==7 else 2),n+4))
                if count>2: tones.append((string+2,fret+(3 if string==2 else 2),n+7))
                pitches=[strings[s]+f for s,f,_ in tones]
                assert all(p==48+offset+12*((degree-1)//7)+[0,2,4,5,7,9,11][(degree-1)%7] for p,(_,_,degree) in zip(pitches,tones))
                events.append([pitches,d,x])
                ys=[195-5*(degree+steps) for _,_,degree in tones]
                out.append(f'<g fill="{ink}">')
                for line in [*range(190,max(ys)+1,10),*range(130,min(ys)-1,-10)]:
                    out.append(f'<path d="M{x-12} {line}h24" stroke="{ink}"/>')
                for (s,f,_),y in zip(tones,ys):
                    if d==8:
                        out.append(f'<use href="#whole" transform="translate({x-9.175} {y+20.45}) scale(.5 -.5)"/>')
                    elif count==1:
                        sign=1 if y>160 else -1
                        symbol='quarter' if d==2 else 'half'
                        out.append(f'<use href="#{symbol}" transform="translate({x-6*sign} {y+19.2*sign}) scale({.48*sign} {-.48*sign})"/>')
                    else:
                        out.append(f'<ellipse cx="{x}" cy="{y}" rx="6.3" ry="4.3" transform="rotate(-22 {x} {y})"/>')
                    ty=218+15*s if flip else 293-15*s
                    out.append(f'<rect x="{x-10}" y="{ty-8}" width="20" height="15" rx="3" fill="white"/><text x="{x}" y="{ty+4}" text-anchor="middle" font-family="Arial,sans-serif" font-size="13" font-weight="700">{f}</text>')
                if count>1:
                    assert d==2
                    up=sum(ys)/len(ys)>160
                    sx=x+5.6 if up else x-5.6
                    out.append(f'<path d="M{sx} {max(ys) if up else min(ys)}V{min(ys)-30 if up else max(ys)+30}" stroke="{ink}" stroke-width="1.3"/>')
                out.append('</g>')
            right=round(start+(bi+1)*width) if bi+1<len(bars) else 724
            out.append(f'<path d="M{right} 140v40 M{right} 218v75" stroke="{ink}"/>')
        out.append(f'<path d="M730 140v40 M730 218v75" stroke="{ink}" stroke-width="3"/></g></svg>')
        svg='\n'.join(out)+'\n'
        ET.fromstring(svg)
        suffix='-saiten-gespiegelt' if flip else ''
        (folder/f'uebung-{key}{suffix}.svg').write_text(svg)
        scores[key]=events

def run(key,label,notes,tonic='C'):
    if len(notes)==6:
        return score(key,label,[bar(notes[:3]),bar(notes[3:])],tonic)
    measures=[bar(notes[i:i+4]) for i in range(0,len(notes),4)]
    last=measures[-1]
    if len(last)==1: last[0]=(last[0][0],8)
    if len(last)==2: last[:]=[(n,4) for n,_ in last]
    if len(last)==3: last[-1]=(last[-1][0],4)
    score(key,label,measures,tonic)

penta=[1,2,3,5,6,8]
major=list(range(1,9))
for key,notes,label in [('penta',penta,'Pentatonik'),('dur',major,'Dur-Tonleiter')]:
    for tonic in 'CAG':
        for direction,seq in [('auf',notes),('ab',notes[::-1])]:
            if tonic!='C' and direction=='ab': continue
            if tonic!='C': seq=notes+notes[-2::-1]
            run(key+'-'+tonic.lower()+'-'+direction,tonic+'-Dur' + ('-Pentatonik' if key=='penta' else '') + (' · '+('aufwärts' if direction=='auf' else 'abwärts') if tonic=='C' else ''),seq,tonic)
    run(key+'-zurueck',label+' · hin und zurück',notes+notes[-2::-1])
for octv,shift in [('unten',0),('oben',7)]:
    for pattern in ['12321','13531','56865']:
        if not shift and pattern=='12321':continue
        run(octv+'-'+pattern,'–'.join(pattern)+' · '+('2.' if shift else '1.')+' Oktave',[int(n)+shift for n in pattern])
both=penta+[9,10,12,13,15]
run('beide-auf','Beide Oktaven · aufwärts',both)
run('beide-ab','Beide Oktaven · abwärts',both[::-1])
run('dur-oben','C-Dur · zweite Oktave',list(range(8,16)))
for tonic in 'CG':
    score('entchen-'+tonic.lower(),'Alle meine Entchen · '+tonic+'-Dur',[bar([1,2,3,4]),[(5,4),(5,4)]],tonic)
for size,name,label in [(1,'grundtoene','Grundtöne'),(2,'quinten','Powerchords'),(3,'oktaven','Mit Oktave')]:
    run(name,'Beispiel · '+label,[(n,size) for n in (1,5,6,4)])
run('grundton','Grundton · C',[1]*4)
run('quinte','Powerchord · C5',[(1,2)]*4)
run('wechsel','C und C5',[1,(1,2)]*2)
run('vergleich','C5 · mit und ohne Oktave',[(1,2),(1,3)]*2)
run('stufen','Stufen 1 bis 7 und 8',[(n,3) for n in range(1,8)]+[(8,3)])

# Read the existing song excerpts directly so timing and tablature stay aligned.
for f in [folder/'einstieg-erste-melodie.svg', *sorted(folder.glob('einstieg-*-oktave.svg'))]:
    xml=f.read_text()
    lengths=[{'quarter':2,'half':4,'whole':8}[n] for n in re.findall(r'<use href="#(quarter|half|whole)"',xml)]
    frets=re.findall(r'<text x="(\d+)" y="(2\d\d)"[^>]*>(\d+)</text>',xml)
    assert len(lengths)==len(frets),f
    scores[f.stem]=[[[strings[(297-int(y))//15]+int(fret)],d,int(x)] for (x,y,fret),d in zip(frets,lengths)]

course=root/'kurs-gitarre-04-pentatonik-einstieg.html'
def sync(match):
    name=match[1]
    return f'data-step-play="{name}" data-events="{json.dumps(scores[name],separators=(",",":"))}"'
course.write_text(re.sub(r'data-step-play="([^"]+)"(?: data-events="[^"]*")?',sync,course.read_text()))

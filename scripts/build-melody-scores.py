"""Rebuild the complete C major scores and their matching player events."""
from pathlib import Path
import re
from xml.etree import ElementTree

root = Path(__file__).resolve().parents[1]
folder = root / 'assets/gitarre'
course = root / 'kurs-gitarre-04-pentatonik-einstieg.html'

# Scale degrees 1–9, A–F = 10–15. Each space separates bars, each list
# entry starts a system. Durations in eighths, unmarked notes are quarters.
lengths = {'/': 1, '.': 3, '-': 4, '+': 6, '=': 8}
birds = '1.3/58 68/6/5- 4.5/42 3-1-'
hans = '533- 422- 1355 1='
bees = '543- 2342 1='
bells = 'AAA- AAA- AC89 A='
carol = '1155 665- 4433 221-'
songs = {
    'alle-meine-entchen': ('4/4', [
        '1234 5-5- 6666 5= 6666 5=', '4444 3-3- 2222 1=']),
    'bruder-jakob': ('4/4', [
        '89A8 89A8 ABC- ABC-', 'C/D/C/B/A8 C/D/C/B/A8 858- 858-']),
    'haenschen-klein': ('4/4', [
        '533- 422- 1234 555-', hans, '2222 234- 3333 345-', hans]),
    'summ': ('4/4', [bees, '3453 2342 3453 2342', bees]),
    'kuckuck': ('3/4', ['53- 53- 212 1+', '223 4-2 334 5-3', '5-3 5-3 432 1+']),
    'fuchs': ('4/4', ['1234 5555 6486 5= 6486 5=',
                     '5444 4333 3232 1/3/5+','5444 4333 3232 1=']),
    'alle-voegel': ('4/4', [birds, '5544 35/3/2- 5544 35/3/2-', birds]),
    'mary': ('4/4', ['3212 333- 222- 355-', '3212 3333 2232 1=']),
    'london-bridge': ('4/4', ['5.6/54 345- 234- 345-', '5.6/54 345- 2-5- 31+']),
    'row': ('6/8', ['1.1. 12/3. 32/34/ 5+', '8/8/8/5/5/5/ 3/3/3/1/1/1/ 54/32/ 1+']),
    'weihnachtsmann': ('4/4', [carol, '5544 332- 5544 332-', carol]),
    'jingle-bells': ('4/4', [
        '5A98 5+5/5/ 5A98 6=', '6BA9 7+A CB97 8=',
        '5A98 5+5 5A98 6+6', '6BA9 CCC.C/ DCB9 8=',
        bells, 'BBBB BAAA/A/ A99A 9-C-', bells, 'BBBB BAAA/A/ CCB9 8=']),
    'stille-nacht': ('6/8', ['5.6/5 3+ 5.6/5 3+', '99/7. 88/5.',
                             '66/8/7/6/ 5/6/5/3. 66/8/7/6/ 5/6/5/3.',
                             '99/B/9/7/ 8.A.', '8/5/3/5/4/2/ 1+']),
    'ihr-kinderlein': ('4/4', ['C C-AC C-AC B-9B A+C', 'C-AC C-AC B-9B A+A',
                              '9-99 B-BB A-AA D+D', 'C-CC F-CA B-97 8+']),
    'tannenbaum': ('3/4', ['5 888/9/ AAA/A/ 9/A/B7 9/8.C',
                            'C/A/D.C/ C/B/B.B/ B/9/C.B/ B/A/A.5/',
                            '888/9/ AAA/A/ 9/A/B7 98-']),
    'joy': ('4/4', ['8-7.6/ 5+4 3-2- 1+5',
                    '6.6/7.7/ 8+8 8765 5.4/38',
                    '8765 5.4/33 3/3/333/4/ 5+3',
                    '2/2/222/3/ 4+2 18-6 5.4/34 321-'])
}

# Reuse the engraved symbols, staff and TAB labels from lesson 1.
template = (folder / 'einstieg-haenschen-klein-erste-oktave.svg').read_text()
defs = template[template.index('<defs>'):template.index('</defs>')+7]
staff = template.split('translate(0 -65)">')[1].split('    <g data-bar')[0]
staff = re.sub(r' *<path d="M(?:259|730) [^\n]+', '', staff)
tabs = [(293,8),(293,10),(278,7),(278,8),(278,10),(263,7),(263,9),
        (263,10),(248,7),(248,9),(248,10),(233,8),(233,10),(218,7),(218,8)]
tuning = {293:40,278:45,263:50,248:55,233:59,218:64}
ink = '#263438'



def parse(bar):
    return [(int(n,16), lengths.get(mark,2)) for n,mark in re.findall(r'([1-9A-F])([/.+=-]?)',bar)]


def draw_note(x,n,d,show_tab,flipped):
    y = 195 - 5*n
    ty,fret = tabs[n-1]
    pitch = tuning[ty]+fret
    if flipped:
        ty = 218 + 293 - ty
    k = 1 if n < 7 else -1
    parts = [f'<g fill="{ink}">']
    for ledger in ([190] if n == 1 else range(130,y-1,-10)):
        parts.append(f'<path d="M{x-10} {ledger}h20" stroke="{ink}"/>')
    if d == 8:
        parts.append(f'<ellipse cx="{x}" cy="{y}" rx="7" ry="4" fill="white" stroke="{ink}" stroke-width="2.5"/>')
    else:
        symbol = 'half' if d>=4 else 'quarter'
        parts.append(f'<use href="#{symbol}" transform="translate({x-6*k} {y+19.2*k}) scale({.48*k} {-.48*k})"/>')
    if d == 1:
        parts.append(f'<path transform="translate({x+6*k} {y-33*k}) scale(1 {k})" d="M0 0 C1 7 15 11 7 24 C12 11 1 11 0 8Z"/>')
    if d in (3,6):
        parts.append(f'<circle cx="{x+13}" cy="{y if y%10 else y-5}" r="2"/>')
    if not show_tab:
        return ''.join(parts)+'</g>', pitch
    parts.append(f'<rect x="{x-10}" y="{ty-8}" width="20" height="15" rx="3" fill="white"/>')
    parts.append(f'<text x="{x}" y="{ty+4}" text-anchor="middle" font-family="Arial,sans-serif" font-size="13" font-weight="700">{fret}</text></g>')
    return ''.join(parts), pitch


def generate(slug,title,show_tab=True,flipped=False):
    meter,lines = songs[slug]
    step = 226 if show_tab else 145
    height = step*len(lines) + (29 if show_tab else 0)
    out = [f'<svg xmlns="http://www.w3.org/2000/svg" width="760" height="{height}" viewBox="0 0 760 {height}" role="img" aria-labelledby="title">',
           f'<title id="title">{title} · C-Dur</title>',f'<rect width="760" height="{height}" fill="white"/>',defs]
    events = []
    labels = []
    # Songs using G below the tonic start their scale on the higher C.
    tonic = 8 if slug in ('bruder-jakob', 'jingle-bells', 'ihr-kinderlein', 'tannenbaum') else 1
    for row,line in enumerate(lines):
        bars = [parse(b) for b in line.split()]
        # Keep the numbers aligned, leaving room above high ledger notes.
        highest = max(n for bar in bars for n, _ in bar)
        degree_y = step * row + min(59, 119 - 5 * highest)
        label = title+' · C-Dur' if not row else ''
        if slug=='jingle-bells' and row in (0,4,6):
            label = {0:'Jingle Bells · C-Dur · Strophe',4:'Refrain',6:'Refrain · zweiter Schluss'}[row]
        out.append(f'<text x="20" y="{25+step*row}" font-family="Arial,sans-serif" font-size="18" font-weight="700" fill="{ink}">{label}</text>')
        system = staff if show_tab else staff.split('<path d="M54 218')[0]
        if flipped:
            system = re.sub(r'<text x="48" y="(\d+)">',lambda m: f'<text x="48" y="{222+297-int(m[1])}">',system)
        if row:
            system = re.sub(r'<use href="#time-four".*?/>','',system)
        elif meter!='4/4':
            for y,num in zip([150,170],meter.split('/')):
                system = re.sub(f'<use href="#time-four" transform="translate[(]62 {y}.*?/>',f'<text x="69" y="{y+9}" font-family="Georgia,serif" text-anchor="middle" font-weight="bold" font-size="26">{num}</text>',system)
        out.append(f'<g transform="translate(0 {step*row-65})">'+system)
        left = start = 93 if not row else 70
        weights = [sum(d**.5 for _,d in bar)+.6 for bar in bars]
        def barline(x,width=1):
            tab = f' M{x} 218v75' if show_tab else ''
            return f'<path d="M{x} 140v40{tab}" stroke="{ink}" stroke-width="{width}"/>'

        for j,bar in enumerate(bars):
            total = sum(d for _,d in bar)
            expected = int(meter[0])*8//int(meter[2])
            if not (row==j==0 or (row==len(lines)-1 and j==len(bars)-1)):
                assert total==expected,(slug,line,bar,total)
            right = round(start+(724-start)*sum(weights[:j+1])/sum(weights))
            out.append(barline(right))
            x = left+18
            for n,d in bar:
                graphic,pitch = draw_note(round(x),n,d,show_tab,flipped)
                out.append(graphic)
                degree = 8 if n == tonic + 7 else (n - 1) % 7 + 1
                labels.append(f'<text x="{round(x)}" y="{degree_y}">{degree}</text>')
                events.append(f'{pitch}:{d}:{round(x)}:{row}')
                x += (right-left-30)*d**.5/(weights[j]-.6)
            left = right
        if row==len(lines)-1:
            out.append(barline(730,3))
        out.append('</g>')
    out.append('<style>#tonstufen{display:none}#tonstufen:target{display:inline}</style>')
    out.append('<g id="tonstufen" fill="#805514" font-family="Arial,sans-serif" font-weight="700" font-size="15" text-anchor="middle">')
    out.extend(labels)
    out.append('</g></svg>')
    svg = '\n'.join(out)+'\n'
    ElementTree.fromstring(svg)
    return svg,' '.join(events)


def update(match):
    block = match[0]
    slug = re.search(r'einstieg-(.*?)-noten\.svg"',block)[1]
    title = re.search('<strong>(.*?)</strong>',block)[1]
    svg,data = generate(slug,title)
    path = f'einstieg-{slug}.svg'
    (folder/path).write_text(svg)
    mirrored,events = generate(slug,title,flipped=True)
    assert events == data
    (folder/f'einstieg-{slug}-saiten-gespiegelt.svg').write_text(mirrored)
    notation,events = generate(slug,title,show_tab=False)
    assert events == data
    (folder/f'einstieg-{slug}-noten.svg').write_text(notation)
    block = re.sub('data-melody="[^"]+"',f'data-melody="{data}"',block)
    return block


if __name__ == '__main__':
    html,count = re.subn('<details class="song-example">.*?</details>',update,course.read_text(),flags=re.S)
    assert count==len(songs)
    course.write_text(html)

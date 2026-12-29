"""Lists parts whose opening line only sets axes or directions (or is missing), for a person to look at.
Run: python3 scripts/verify/openings.py 2013-2026 [q = count only]"""
import json,glob,re,sys
# an "opening" that only fixes axes or directions
AX=re.compile(r'(חיובי|ציר |הציר|בחרנו|נקבע בשאלה|השאלה לא קבעה|חריג לכלל)')
def bare(e):
    sents=[s for s in re.split(r'(?<=[.:])\s+',re.sub(r'\([^)]*\)','',e)) if s.strip()]
    rest=[s for s in sents if not AX.search(s) and len(s.split())>=5]
    return not rest
if __name__=='__main__':
  a,b=map(int,sys.argv[1].split('-')); n=0
  for f in sorted(glob.glob('content/bagrut/*/*.json'),key=lambda f:f[-12:]):
    q=json.load(open(f))
    if not a<=q['source']['year']<=b: continue
    h=0
    for p in q['parts']:
        s=p['solution']; ex=[r['explain'] for r in s[:2] if 'explain' in r and s.index(r)==[x for x in s].index(r)]
        lead=[]; 
        for r in s:
            if 'explain' in r: lead.append(r['explain'])
            else: break
        if lead and not all(bare(e) for e in lead): continue
        n+=1
        if len(sys.argv)>2: continue
        if not h: h=1; print('\n==',q['id'][7:],q['stem'][:600])
        print(f"[{p['label']}]",(p.get('intro') or '')[:200],'>>',p['question'][:330]); print('    LEAD:',lead); print('    ',' / '.join(r['what'] for r in s if 'what' in r)[:420],'=>',p['finalAnswer'][:160])
  print(n)

"""Build the bundled data and an importable, checksummed course package."""
from pathlib import Path
import json,hashlib,csv
root=Path(__file__).resolve().parents[1]
emit=lambda x:json.dumps(x,ensure_ascii=False,separators=(',',':'))
items=[]
lesson=-1
parents=[None,0,0,0,0,2,5,6,5,1,9,5,5,12,0,14]
for line in (root/'content/math/课程.txt').read_text().splitlines():
    if line.startswith('#'):
        name,book,exam=line[1:].split('|')
        lesson+=1
        index=0
        continue
    title,intro,formula,why,trap,example,step,solution,*qs=line.split('|')
    assert len(qs)==9
    uid=f'math.{lesson:02}.{index}'
    parent=f'math.{lesson:02}.{index-1}' if index else (f'math.{parents[lesson]:02}.0' if lesson else '')
    items.append(dict(id=uid,lesson=lesson,name=name,book=book,exam=exam,title=title,intro=intro,formula=formula,why=why,trap=trap,example=example,step=step,solution=solution,parent=parent,questions=[
        dict(id=f'{uid}.q{i}',q=qs[3*i],a=qs[3*i+1].replace('−','-'),reason=qs[3*i+2]) for i in range(3)]))
    index+=1
assert {i['lesson'] for i in items}==set(range(16))
byid={x['id']:x for x in items}
mapping={n:[] for n in range(1,148)}
for line in (root/'content/math/拓展.txt').read_text().splitlines():
    pages,key,label,detail,q,a,reason=line.split('|')
    l,i=map(int,key.split('.'))
    uid=f'math.{l:02}.{i}'
    item=byid[uid]
    idx=len(item['questions'])
    item['questions'].append(dict(id=f'{uid}.q{idx}',q=q,a=a.replace('−','-'),reason=reason,label=label,detail=detail,pages=pages))
    for n in map(int,pages.split(',')):
        mapping[n].append((uid,label,l,idx))
# Map core explanation pages separately from the extension question links.
core_pages=[
'3','3,4','3,15,25','5,7','5,6,7,8','5,8,9',
'10,12,13','10,11,14','11,14','15,17,18,19,20','15,16,17,19,20','18,21',
'22,23,25,26','22,23,25,26','24','28,29,30','31,32,33,35,36,37,38,39,40,41','32,33,34,36,37,40,41',
'42,43,44,45','46,47,48,49,50,51,57,58,59,60','52,53,54,55,56,57,58,59,60','61,62,63,64,65,66','61,62,63,65,66,69','61,63,67,68',
'70,71,72','70,71,72,73,74,75,76','73,74,75,76','77,78,79,80,81','78,79,82','78,79,82,91',
'83,84,85,86,89,90','87,88','91,92,93,94,95','96,98,99,100,101,102','97,99,100,101,102,103','96,97,98,99,100,103,104',
'105,107,108','106,109','106,109,110','111,114,115','112,116,117','113,118',
'119,121','119,120,121,122,123','124,125,126,127','128,129,130,131,132,133,134','135,136,137,138,139','140,141,142,143,144,145,146,147']
for item,pages in zip(items,core_pages,strict=True):
    item['pages']=pages
    for n in map(int,pages.split(',')):
        mapping[n].append((item['id'],item['title'],item['lesson'],0))
data=emit(items)
pack=emit(dict(schema=1,minimum=1,subject='math',version=1,sha256=hashlib.sha256(data.encode()).hexdigest(),data=data))
(root/'content/math/math.json').write_text(pack)
(root/'shared/course.js').write_text('const bundled='+pack+';\n')
with (root/'content/validation/知识点.csv').open('w') as f:
    w=csv.writer(f,lineterminator="\n")
    w.writerow(['ID','课程','知识点','实验编号','题目','来源页'])
    for i in items:w.writerow([i['id'],i['name'],i['title'],i['lesson'],len(i['questions']),';'.join(str(n) for n,refs in mapping.items() if any(r[0]==i['id'] for r in refs))])
with (root/'content/validation/原页.csv').open('w') as f:
    w=csv.writer(f,lineterminator="\n")
    w.writerow(['PDF页','知识ID','教学专题','课内实验编号','关联练习','审核'])
    for n,refs in mapping.items():
        if not refs:
            w.writerow([n,'',{1:'封面',2:'目录',27:'留白'}[n],'','','不适用'])
        else:
            w.writerow([n,*[';'.join(str(r[k]) for r in refs) for k in (0,1,2)],';'.join(f'{u}.q{i}' for u,_,_,i in refs),'已核主题，细项待复审'])
print(len(items),sum(len(i['questions']) for i in items))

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
data=emit(items)
pack=emit(dict(schema=1,minimum=1,subject='math',version=1,sha256=hashlib.sha256(data.encode()).hexdigest(),data=data))
(root/'content/math/math.json').write_text(pack)
(root/'shared/course.js').write_text('const bundled='+pack+';\n')
with (root/'content/validation/知识点.csv').open('w') as f:
    w=csv.writer(f)
    w.writerow(['ID','课程','知识点','实验编号','题目','源页核验'])
    for i in items:w.writerow([i['id'],i['name'],i['title'],i['lesson'],len(i['questions']),'待原件'])
pages=root/'content/validation/原页.csv'
if not pages.exists():
    pages.write_text('PDF页,知识ID,教学,实验,练习,审核\n'+''.join(f'{n},,,,,待原件\n' for n in range(1,148)))

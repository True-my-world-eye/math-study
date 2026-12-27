"""Attach a private, edition-specific reading index to the original four-volume shelf."""
import hashlib
import json
import re
from PIL import Image
from books import ROOT, BOOKS, OCR, CATALOG, save
from book_pages import anchors

SOURCES=ROOT/'.local/sources'
MARKS=SOURCES/'workbook-marks.json'
EDITIONS_DIGEST='6f1d0430157b2b59cfd5419e3fe0a1ba657ab27c89abb1c45a292f93337e17a3'
POSITION_DIGEST='b199652a730196e0a7f483f248e03989441763df681469d7250b1158944034b4'
NEW_COUNTS={'zc':586,'zl':213,'zp':173,'fl':213,'fp':226,
            'z1q':193,'z1a':568,'z2q':135,'z2a':400,'z3q':177,'z3a':517}
OLD_IDS={row[0] for row in CATALOG}
COURSES={'c':'高等数学','l':'线性代数','p':'概率论与数理统计'}
TRACKS={'1':'数一','2':'数二','3':'数三'}
# Chapter links are intentionally many-to-many. A lecture may cover two site chapters.
C=['零基础','函数极限与连续','数列极限','一元函数微分的概念','一元函数微分的计算',
   '导数的几何应用','中值定理、微分等式与不等式','导数的物理应用','积分的概念与性质',
   '一元函数积分的计算','积分的几何应用','积分等式与不等式','积分的物理应用',
   '多元函数微分学','二重积分','微分方程','无穷级数','多元积分的预备知识','多元函数积分学']
CC=['c01','c01','c01','c02','c02','c03','c03','c03','c05','c04 c05','c06','c05',
    'c06','c08','c09','c07','c10','c11','c12']
L=['行列式','矩阵','向量组','线性方程组','特征值与特征向量','二次型']
LC=['l01','l02','l03','l04','l05','l06']
P=['随机事件与概率','一维随机变量及其分布','多维随机变量及其分布','随机变量的数字特征',
   '大数定律与中心极限定理','数理统计']
PC=['p01','p02','p03','p04','p05','p06 p07 p08']
LS=['行列式','余子式与代数余子式','矩阵运算','矩阵的秩','线性方程组','向量组',
    '特征值与特征向量','相似理论','二次型']
PS=['随机事件与概率','一维随机变量及其分布','一维随机变量函数的分布','多维随机变量及其分布',
    '多维随机变量函数的分布','数字特征','大数定律与中心极限定理','统计量及其分布','参数估计']
CLASS={'bc':(C,CC),'sc':(C,CC),'bl':(L,LC),'bp':(P,PC),
       'sl':(LS,'l01 l01 l02 l02 l04 l03 l05 l05 l06'.split()),
       'sp':(PS,'p01 p02 p02 p03 p03 p04 p05 p06 p07'.split())}

# Printed page starts independently checked in each PDF.
ZHANG={
 'zc':(6,[1,76,99,119,139,164,186,195,230,263,282,294,304,338,377,409,464,488],
       [*C[1:7],'导数的物理与经济应用',*C[8:12],'积分的物理与经济应用',*C[13:]],CC[1:]),
 'zl':(7,[1,11,45,82,114,139,178],['零基础与线性代数入门',*L],['',*LC]),
 'zp':(9,[1,33,62,103,125,133],P,PC),
}
APPENDIX=[(546,'图像变换'),(549,'常用平面图形'),(552,'常用空间图形'),(555,'重要公式'),
          (558,'从指数函数到双曲函数'),(563,'变形技巧')]
FANG={
 'fl':(6,[
  ([3,5,10,17,22],'行列式 行列式的概念 行列式的性质 按行或列展开 克拉默法则'),
  ([31,33,41,50,56,62,63],'矩阵 概念与运算 逆矩阵、伴随矩阵与正交矩阵 初等变换 矩阵的秩 矩阵的等价 分块矩阵'),
  ([72,74,78,82,87,91,94],'向量 向量的概念与运算 线性表示 线性相关与线性无关 极大无关组与秩 向量组的等价 向量空间（数一）'),
  ([104,106,117,128],'线性方程组 齐次方程组 非齐次方程组 公共解与同解'),
  ([140,142,152,165],'矩阵的特征值和特征向量 特征值与特征向量 相似矩阵与相似对角化 实对称矩阵及其相似对角化'),
  ([179,181,184,193,197],'二次型 二次型的概念 标准形与规范形 合同矩阵 正定二次型与正定矩阵')]),
 'fp':(5,[
  ([3,5,13,24],'随机事件与概率 事件的概念、关系与运算 事件的概率 事件的独立性'),
  ([35,37,42,49,59],'随机变量及其分布 随机变量与分布函数 离散型随机变量 连续型随机变量 随机变量函数的分布'),
  ([71,73,75,80,84,88,92],'多维随机变量及其分布 二维随机变量与分布函数 二维离散型随机变量 二维连续型随机变量 独立性 二维均匀与二维正态分布 二维随机变量函数的分布'),
  ([107,109,116,125,133],'数字特征 数学期望 方差 协方差与相关系数 矩'),
  ([143,145,147,151],'大数定律与中心极限定理 切比雪夫不等式 大数定律 中心极限定理'),
  ([158,160,161,172],'数理统计的基本概念 随机样本 统计量及其分布 正态总体的常用统计量'),
  ([183,185,190,193],'参数估计 点估计 估计量的评选标准（数一） 区间估计（数一）'),
  ([206,208,210],'假设检验（数一） 假设检验的概念 显著性检验')])
}

# Each title describes the destination in our own words. Pages are PDF numbers.
TRACK_GUIDES={
 'zc':"""
9 函数与定义域
13 复合函数与反函数
18 奇偶与周期
27 初等函数
34 左右极限
49 无穷小的阶
53 洛必达法则与泰勒展开
59 重要极限与夹逼
68 幂指型极限
70 连续与间断
86 数列与子列
95 单调有界与递推
106 导数与单侧导数
115 切线与微分
126 求导法则与复合函数
130 分段、反函数与隐函数
133 参数方程与对数求导
135 高阶导数
147 单调性与极值
151 凹凸性与拐点
157 渐近线
161 最值与作图
165 曲率与曲率半径
171 零点、介值与极值
174 罗尔、拉格朗日与柯西
179 泰勒公式与余项
182 根的个数与不等式
193 导数的物理意义
195 经济应用 · 数三
202 原函数的存在
210 定积分与和式
214 积分中值定理
220 变限积分
224 反常积分与敛散
237 基本公式与换元
242 分部积分
245 有理式与三角有理式
249 定积分计算
255 变限积分计算
259 反常积分计算
270 平面图形的面积
273 旋转体与柱壳
277 平均值与形心
279 弧长、曲面与截面
289 积分等式
293 积分不等式
301 功、压力与引力
304 质心与形心
307 边际量还原 · 数三
311 邻域与二元极限
314 偏导数与可微性
323 多元链式法则
326 隐函数与全微分
330 极值与判别
333 条件极值与闭区域最值
345 二重积分的定义和性质
350 奇偶与轮换对称
353 直角坐标、切片与换序
356 极坐标与换元
386 分离变量与一阶方程
391 伯努利方程
392 降阶与全微分方程
394 高阶线性方程
396 常系数非齐次方程
403 欧拉方程
404 几何与物理模型
407 差分方程 · 数三
417 常数项级数
421 正项级数的敛散
428 交错级数与绝对收敛
438 幂级数的收敛域
446 和函数与展开式
455 函数展开为幂级数
459 傅里叶级数 · 数一
472 向量及其运算
474 平面与直线
478 空间曲线与曲面
483 切线、法平面与切平面
485 方向导数与梯度
487 散度与旋度
496 三重积分
506 柱面坐标与球面坐标
511 重心与转动惯量
513 第一类曲线积分
518 第一类曲面积分
525 第二类曲线积分
528 格林公式
532 路径无关
535 通量与第二类曲面积分
541 高斯公式
544 斯托克斯公式""",
 'zl':"""
23 行列式的性质
27 代数余子式
31 范德蒙德与递推
45 克拉默法则
58 矩阵运算与分块
64 逆矩阵与伴随矩阵
70 初等变换
80 矩阵的秩
92 内积与正交
94 线性相关与线性表示
104 极大无关组
111 向量空间与基 · 数一
114 施密特正交化
124 齐次方程与基础解系
130 非齐次与含参方程组
135 公共解
147 特征值、特征向量
155 变换与相似
162 对角化与矩阵幂
171 实对称矩阵
186 二次型矩阵与合同
191 配方法与正交变换
199 正定性""",
 'zp':"""
13 事件与运算
17 古典与几何概型
25 条件概率与贝叶斯
31 独立性与重复试验
43 分布函数、分布律与密度
49 常用离散与连续分布
56 随机变量函数的分布
72 联合分布与边缘分布
78 条件分布与独立性
89 卷积与变量变换
113 数学期望与方差
119 协方差、相关系数
122 切比雪夫不等式
135 大数定律与经验分布
137 中心极限定理
145 样本与统计量
146 三大抽样分布
152 矩估计与最大似然估计
153 估计量的评价
160 置信区间 · 数一
164 假设检验 · 数一"""
}

def read(path):
    return json.loads(path.read_text(encoding='utf-8'))

def table_of_contents(key):
    toc=[]
    chapters={}
    if key in ZHANG:
        offset,starts,titles,labels=ZHANG[key]
        for j,(p,title,labels_) in enumerate(zip(starts,titles,labels,strict=True),int(key!='zl')):
            toc.append([1,f'第 {j} 讲　{title}',p+offset])
            for cid in labels_.split():
                chapters.setdefault(cid,[]).append(p+offset)
        if key=='zc':
            chapters['c13']=[195,307,407]
            for j,(p,title) in enumerate(APPENDIX,1):
                toc.append([1,f'附录 {j}　{title}',p+offset])
        for line in TRACK_GUIDES[key].strip().splitlines():
            p,name=line.split(' ',1)
            toc.append([2,name,int(p)])
        toc.sort(key=lambda x:x[2])
    else:
        offset,groups=FANG[key]
        for j,(pages,line) in enumerate(groups,1):
            chapters[f'{key[1]}{j:02}']=[pages[0]+offset]
            for i,(p,name) in enumerate(zip(pages,line.split(),strict=True)):
                toc.append([1 if not i else 2,(f'第 {j} 章　' if not i else f'{j}.{i}　')+name,p+offset])
    return toc,chapters,offset

def title_and_chapters(track,identifier):
    num=int(identifier[-2:])
    code=identifier[:-2]
    if code=='t':
        return '测试卷'+'一二三四'[num-1],[]
    titles,chapters=CLASS[code]
    index=num if code[1]=='c' else num-1
    label=titles[index]
    links=chapters[index].split()
    if code[1]=='c' and track=='3':
        if num in (7,12):
            label=label.replace('物理','经济')
            links=['c13']
        if num==15:links.append('c13')
    if code=='sp' and num==9 and track=='1':
        label+='与假设检验'
        links.append('p08')
    if track=='3' and 'p08' in links:links.remove('p08')
    return (f'第 {num} 章　' if num else '')+label,links

def work_sections(key,marks):
    other=key[:2]+'a'
    row=anchors(key)
    solutions=anchors(other)
    table=[]
    assert row.keys()==marks.keys()==solutions.keys(),key
    last_q=last_a=(0,0)
    for id,(start,end) in row.items():
        ans,finish=solutions[id]
        title,links=title_and_chapters(key[1],id)
        items=marks[id]
        assert 0<len(items)<=41 and (id[0]!='t' or len(items)==22)
        for p,x,y,a,u,v in items:
            assert all(isinstance(i,int) for i in [p,x,y,a,u,v])
            assert start<=p<=end and ans<=a<=finish and (p,y)>last_q and (a,v)>last_a,(key,id,p,a)
            assert 650<x<2400 and 650<u<1800 and 600<min(y,v)<=max(y,v)<9700
            assert not (key=='z3q' and p==124)
            last_q=(p,y)
            last_a=(a,v)
        table.append(dict(id=id,title=title,chapters=links,fromPage=start,toPage=max(min(end,stop) for start_,stop,_ in PRINT_RANGES[key] if start_<=end and stop>=start),
                          answerFrom=ans,answerTo=finish,items=items))
    return table

def outline(key):
    toc=[]
    sections=anchors(key)
    prev=None
    for id,(p,_) in sections.items():
        part=id[:-2]
        if prev!=part:
            sub=('微积分' if key[1]=='3' and part[1:]=='c' else COURSES.get(part[1:],''))
            toc.append([1,{'b':'基础篇 · ','s':'强化篇 · ','t':'综合篇'}[part[0]]+sub,p])
            prev=part
        toc.append([2,title_and_chapters(key[1],id)[0],p])
    return toc

# The ranges deliberately exclude covers, blank sheets and dividers.
PRINT_RANGES={
 'z1q':[[7,80,4],[82,176,3],[178,192,1]], 'z1a':[[9,214,6],[217,520,6],[523,567,6]],
 'z2q':[[6,58,3],[60,121,1],[123,134,0]], 'z2a':[[7,157,4],[161,354,4],[357,399,4]],
 'z3q':[[9,75,6],[77,123,4],[124,161,5],[163,176,4]], 'z3a':[[9,199,6],[203,470,6],[473,517,6]],
 'zc':[[7,583,6]],'zl':[[8,213,7]],'zp':[[10,172,9]],'fl':[[9,212,6]],'fp':[[8,225,5]]
}

def build_catalog(table):
    from book_lessons import LESSONS
    assert len(table)==len(NEW_COUNTS) and {key:count for _,key,count,_ in table}==NEW_COUNTS
    pairs=sorted((k,digest) for _,k,_,digest in table)
    if hashlib.sha256(''.join(k+':'+v+'\n' for k,v in pairs).encode('ascii')).hexdigest()!=EDITIONS_DIGEST:
        raise ValueError('Chapter indices refer to a different edition')
    if hashlib.sha256(MARKS.read_bytes()).hexdigest()!=POSITION_DIGEST:
        raise ValueError('Workbook marks differ from the verified edition')
    marks=read(MARKS)
    result=[]
    for _,key,count,digest in sorted(table,key=lambda row:list(NEW_COUNTS).index(row[1])):
        if (OCR/key/'source').read_text('utf-8')!=digest:raise ValueError('Wrong book: '+key)
        if key in ZHANG or key in FANG:
            toc,chapters,_=table_of_contents(key)
            subject=key[1]
            author='张宇' if key in ZHANG else '方浩'
            subject_title=COURSES[subject]
            short_title={'c':'高数','l':'线代','p':'概率统计'}[subject]
            label='基础 30 讲' if key in ZHANG else '就这点事'
            title=(f'张宇 · 基础 30 讲（{subject_title}）' if key in ZHANG
                   else f'方浩 · {subject_title}就这点事（基础篇）')
            scope='13' if subject=='p' else '123'
            shelf=dict(author=author,subject=subject,scope=scope,short=f'{author} · {short_title}',
                       cover=[label,short_title],chapters=chapters,ranges=PRINT_RANGES[key],
                       topics=LESSONS.get(key,{}))
            kind='讲义'
        else:
            track=key[1]
            name=TRACKS[track]
            kind='习题' if key[2]=='q' else '解析'
            title=f'张宇 · 经典 1000 题（{name} · {kind}）'
            shelf=dict(author='张宇',subject='mixed',scope=track,short=f'{name} 1000 · {kind}',
                       cover=['经典 1000 题',kind+'分册'],chapters={},ranges=PRINT_RANGES[key])
            toc=outline(key)
            if key[2]=='q':
                shelf['sets']=work_sections(key,marks[key])
                for group in shelf['sets']:
                    for ch in group['chapters']:
                        shelf['chapters'].setdefault(ch,[]).append(group['fromPage'])
        assert toc and all(1<=n<=count for _,_,n in toc)
        assert all(a[2]<=b[2] for a,b in zip(toc,toc[1:]))
        assert all(1<=n<=count for n in shelf.get('topics',{}).values())
        result.append(dict(id=key,title=title,edition='2027',kind=kind,count=count,toc=toc,hash=digest,shelf=shelf))
    return result

AD=re.compile(r'(公众号|微信|配套课程|[Qq]{2}|资料领取|免费分享|扫码|二维码|永久更|每日更新|考研机构|[0-9]{7,}|[A-Za-z]*[.]com|网盘|https?[:：]|课程更新)')
def text_row(key,p,ranges=PRINT_RANGES):
    rows=read(OCR/key/f'{p}.json')
    if not any(a<=p<=b for a,b,_ in ranges[key]):return ''
    if key=='z3q' and p==124:return ''
    return ' '.join(s for x,y,x2,y2,c,s in rows if y<943 and c>54 and len(s)>1 and not AD.search(s))

def publish(table,check=False):
    catalog=build_catalog(table)
    full=read(BOOKS/'catalog.json')
    texts=read(BOOKS/'text.json')
    old=[b for b in full if b['id'] in OLD_IDS]
    first=[r for r in texts if r[0] in OLD_IDS]
    assert {b['id'] for b in old}==OLD_IDS and len(first)==sum(b['count'] for b in old)
    rows=[]
    for b in catalog:
        key=b['id']
        start=len(rows)
        if key not in ZHANG and key not in FANG:
            from study_window import private_views
            output=private_views(key,b['hash'],read(MARKS)[key[:2]+'q'],PRINT_RANGES[key])
            path=BOOKS/key/'windows.json'
            if check:
                assert read(path)==output,(key,'reading positions changed')
            else:
                save(path,output)
        for p in range(1,b['count']+1):
            fn=BOOKS/key/f'{p}.webp'
            if not fn.is_file():raise FileNotFoundError(fn)
            if check:
                with Image.open(fn) as im:
                    assert min(im.size)>=1880 and max(im.size)>=2480,(key,p,im.size)
                    im.load()
            rows.append([key,p,text_row(key,p)])
        print(key, len(rows)-start, 'pages,',sum(len(s)for _,_,s in rows[start:]),'indexed characters',flush=True)
    primary=OLD_IDS|set(NEW_COUNTS)
    extra=[b for b in full if b['id'] not in primary]
    tail=[r for r in texts if r[0] not in primary]
    assert len(tail)==sum(b['count'] for b in extra)
    if check:
        assert full==old+catalog+extra and texts==first+rows+tail
    else:
        save(BOOKS/'text.json',first+rows+tail)
        save(BOOKS/'catalog.json',old+catalog+extra)
    print(len(old+catalog+extra),'volumes,',len(first+rows+tail),'pages')

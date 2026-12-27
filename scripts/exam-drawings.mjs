// Independent coordinate diagrams for the typeset edition. Every diagram is
// a full vector image. No scan, embedded font, script or external reference.
const ink='#192f43',blue='#095f9c',green='#0a7668',red='#be5427',grey='#607588'
const sky='#d5eafa',mint='#d2eee5',sand='#f7e4cf'
const dot=(x,y,c=ink,r=3)=>'<circle cx="'+x+'" cy="'+y+'" r="'+r+'" fill="'+c+'"/>'
const text=(x,y,s,anchor='middle',c=ink,n=17)=>'<text x="'+x+'" y="'+y+'" text-anchor="'+anchor+'" font-size="'+n+'" fill="'+c+'">'+s+'</text>'
function path(d,stroke=blue,w=2.35,fill='none',dash=''){
  return '<path d="'+d+'" fill="'+fill+'" stroke="'+stroke+'" stroke-width="'+w+'"'+(dash?' stroke-dasharray="'+dash+'"':'')+'/>'
}
const line=(x,y,xx,yy,c=ink,w=1.55)=>path('M'+x+' '+y+'L'+xx+' '+yy,c,w)
const dotted=(x,y,xx,yy,c=grey)=>path('M'+x+' '+y+'L'+xx+' '+yy,c,1.35,'none','4 4')
const arr=(x,y,xx,yy,c=ink,w=1.55)=>{
  const angle=Math.atan2(yy-y,xx-x)*180/Math.PI
  return line(x,y,xx,yy,c,w)+'<path d="M0 0L-9 -3.8L-9 3.8Z" fill="'+c+'" transform="translate('+xx+' '+yy+') rotate('+angle+')"/>'
}
const measure=(x,y,xx,yy)=>arr(x,y,xx,yy,grey,1.1)+arr(xx,yy,x,y,grey,1.1)
const oval=(x,y,a,b,c=ink,f='none',w=1.7)=>'<ellipse cx="'+x+'" cy="'+y+'" rx="'+a+'" ry="'+b+'" stroke="'+c+'" stroke-width="'+w+'" fill="'+f+'"/>'
function axes(x,y,w,h,v='y',u='x'){
  return arr(12,y,w-9,y)+arr(x,h-12,x,10)+text(w-15,y-9,u)+text(x+11,20,v,'start')+text(x-9,y+23,'O','middle',ink,15)
}
const num=v=>Number(v.toFixed(2))
function points(start,end,f,n=42){
  return Array.from({length:n+1},(_,i)=>f(start+(end-start)*i/n).map(num).join(' ')).join('L')
}
function fig(w,h,s){
  return {w,h,svg:'<svg xmlns="http://www.w3.org/2000/svg" width="'+w+'" height="'+h+'" viewBox="0 0 '+w+' '+h+'" font-family="Cambria,Times New Roman,serif" stroke-linecap="round" stroke-linejoin="round"><rect width="100%" height="100%" fill="white"/>'+s+'</svg>'}
}
const groups=[
  ['p3-1987-15',sineArea],
  ['p3-1987-39',squareArea],
  ['p1-1990-19 p1-1990-44',force],
  ['p2-1991-10',rod],
  ['p2-1991-19',trapezoid],
  ['p3-1991-44',normalTable],
  ['p2-1994-15',arcArea],
  ['p2-1995-19',normal],
  ['p2-1996-16',wedge],
  ['p3-1997-15',parabola],
  ['p1-1999-15 p2-1999-14',well],
  ['p1-2001-06 p2-2001-10',derivativeChoices],
  ['p1-2002-09',planeChoices],
  ['p2-2002-15',sluice],
  ['p1-2003-07 p2-2003-10',firstDerivative],
  ['p2-2003-19',fillTank],
  ['p2-2005-16',threeCurves],
  ['p1-2005-17 p2-2005-17',twoTangents],
  ['p1-2007-03 p2-2007-03 p3-2007-03',halfCircles],
  ['p2-2008-02 p3-2008-02',areaAtA],
  ['p1-2008-06',hyperboloid],
  ['p2-2008-06 p3-2008-04',sector],
  ['p1-2009-02',triangles],
  ['p1-2009-03 p2-2009-06 p3-2009-04',integralChoices],
  ['p2-2010-18',oilTank],
  ['p2-2011-20',spheres],
  ['p1-2015-01 p2-2015-04 p3-2015-02',secondDerivative],
  ['p2-2016-04 p3-2016-01',critical],
  ['p1-2017-04 p2-2017-06',race],
  ['p1-2019-06',parallelLines],
  ['p1-2024-05',commonAxis]
]
const table=new Map(groups.flatMap(([keys,fn])=>keys.split(' ').map(id=>[id,fn])))
export function examDrawings(id){
  const draw=table.get(id)
  if(!draw)throw Error('未登记的图表题 '+id)
  const rendered=draw()
  return Array.isArray(rendered)?rendered:[rendered]
}

function areas(isSin){
  const W=356,H=244,X=45,Y=199
  const t=isSin?.34:.68
  const pt=u=>[X+253*u,Y-158*(isSin?Math.sin(u*Math.PI/2):u*u)]
  const [x,y]=pt(t)
  const r=pt(1)[0]
  return fig(W,H,
    path('M'+points(0,t,pt)+'H'+X+'Z',ink,1.3,sky)+path('M'+points(t,1,pt)+'V'+num(y)+'Z',ink,1.3,sand)+
    path('M'+points(0,1,pt),blue)+dotted(x,y,x,Y)+dotted(r,y,r,Y)+axes(X,Y,W,H)+
    text(112,48,isSin?'y = sin x':'y = x²','middle',blue,18)+text(x,Y+20,'t')+
    text(r,Y+21,isSin?'π/2':'1')+text(isSin?65:103,y+22,'S₁')+text(isSin?241:278,y-12,'S₂'))
}
function sineArea(){return areas(true)}
function squareArea(){return areas(false)}
function force(){
  // Equal x and y scales. P=(3,2). Rotating OP through +90 degrees gives F.
  return fig(301,263,axes(45,224,301,263)+dotted(92,130,186,36)+
    path('M92 130 A66.468 66.468 0 0 0 186 36')+arr(45,224,186,130,grey)+
    arr(186,130,130,46,red,2.4)+arr(210,77,208.5,68,blue,2.1)+
    dot(92,130)+dot(186,36)+dot(186,130)+text(75,158,'A(1, 2)')+text(201,26,'B(3, 4)')+
    text(222,146,'P(x, y)')+text(118,42,'F','middle',red,19))
}
function rod(){
  return fig(450,108,arr(12,66,438,66)+line(48,66,233,66,blue,7)+dot(368,66,red,5)+
    [48,233,368].map(x=>line(x,28,x,53,grey,1)).join('')+measure(48,36,233,36)+measure(233,36,368,36)+
    text(140,24,'ℓ')+text(300,24,'a')+text(233,91,'O')+text(368,91,'m')+text(436,89,'x'))
}
function trapezoid(){
  const X=167,Y=222,f=x=>[X+106*x,Y-122*Math.exp(x)],g=x=>f(-2*x).map((a,i)=>i?a:X+106*x)
  const a=Math.log(.64),d=-Math.log(.32)/2,[u,v]=f(a),[s,t]=g(d)
  return fig(384,264,path('M'+[u,v]+'V222H'+s+'V'+t+'Z',ink,1.7,sky)+
    axes(X,Y,384,264)+path('M'+points(-1.37,.48,f),blue)+path('M'+points(-.26,1.72,g),red)+
    text(103,38,'y = e⁻²ˣ','middle',red)+text(264,48,'y = eˣ','middle',blue)+text(X+13,106,'1')+
    text(u-11,v-7,'A')+text(u,Y+20,'B')+text(s,Y+20,'C')+text(s+12,t-8,'D'))
}
function normalTable(){
  const z=['x','0.10','0.20','0.40','0.60','0.80','1.00','1.20','1.40']
  const values=['Φ(x)','0.540','0.579','0.655','0.726','0.788','0.841','0.885','0.919']
  return fig(596,102,path('M5 7H591V50H5Z','none',0,sky)+line(5,51,591,51,grey)+line(66,8,66,94,grey)+
    [z,values].map((row,i)=>row.map((s,j)=>text(34+j*66,34+i*44,s,'middle',ink,19)).join('')).join(''))
}
function arcArea(){
  return fig(355,234,path('M45 198 V158 L272 36 V198 Z',ink,1.7,sky)+
    path('M45 158 Q158.5 158 272 36 V198 H45 Z',green,1.9,mint)+axes(45,198,355,234)+
    text(26,157,'C')+text(285,37,'B')+text(273,219,'A')+text(190,167,'y = x² + 1/2','middle',green))
}
function normal(){
  // At M=(196,155) use a screen tangent (4,-3) and normal (-3,-4).
  return fig(365,255,axes(37,217,365,255)+path('M'+points(58,288,x=>[x,155-.75*(x-196)-.007*(x-196)**2]),blue)+
    line(96,230,340,47,red)+line(91,15,239,212,red)+
    dot(121,55)+dot(196,155)+text(136,50,'P(ξ, η)','start')+text(214,170,'M(x₀, y₀)','start')+
    text(142,211,'T')+text(299,27,'L','middle',blue))
}
function wedge(){
  // Oblique projection. The top edge differs from the base by a
  // linear lift along the long semiaxis. At the short axis the lift is 0.
  const rim=(t,k)=>[187+127*Math.cos(t)+90*Math.sin(t),136-15*Math.cos(t)+64*Math.sin(t)-k*73*Math.cos(t)]
  const a=Math.PI/2,edge=k=>points(-a,a,t=>rim(t,k),70)
  return fig(386,247,
    path('M'+edge(0)+'Z',blue,1.6,sky)+
    path('M'+edge(1)+'Z',green,2,mint)+path('M'+points(.617,a,t=>rim(t,1))+'L'+points(a,.617,t=>rim(t,0))+'Z',blue,1.4,sky)+
    path('M'+edge(0),blue,1.5,'none','5 4')+
    line(68,51,305,220)+line(187,136,350,116.75)+line(187,136,314,48)+
    dotted(314,48,314,121)+path('M231.7 130.7A45 45 0 0 0 224 110.4',red,1.8)+text(243,120,'α')+
    text(116,111,'b')+text(260,147,'a'))
}
function parabola(){
  return fig(360,252,axes(44,211,360,252)+path('M'+points(0,1.06,x=>[44+240*x,211-166*x*x]))+
    [1,.5,.25].map((v,i)=>{
      const x=44+240*v,y=211-166*v*v,j=['₁','₂','₃'][i]
      return dotted(x,y,x,211)+line(44+120*v,211,x+18,y-24.9*v,red)+dot(x,y)+text(x,231,'P'+j)+text(x-14,y-10,'Q'+j)
    }).join('')+text(185,42,'y = x²','middle',blue))
}
function well(){
  return fig(282,274,path('M20 66H103V250H188V66H258',ink,2.2)+
    path('M14 77H92V261H199V77H263',grey,1.1,'none','4 4')+
    oval(58,35,18,18)+oval(128,35,18,18)+line(58,17,128,17)+line(146,35,146,189,blue,2)+
    path('M46 66L58 35L69 66 M90 66L128 35',ink,1.5)+
    path('M129 189H163L170 218H122Z',ink,1.7,sky)+
    [134,146,158].map(x=>dotted(x,220,x,236,blue)).join('')+measure(220,67,220,250)+text(231,158,'30 m','start'))
}
function sluice(){
  return fig(296,282,path('M51 60H215V166Q133 330 51 166Z',blue,2,mint)+line(51,60,215,60)+dotted(51,166,215,166)+
    dotted(133,47,133,249)+text(141,59,'ℓ','start')+measure(51,35,133,35)+measure(133,35,215,35)+
    [51,133,215].map(x=>line(x,28,x,49,grey,1)).join('')+
    text(93,23,'1 m')+text(175,23,'1 m')+text(35,64,'D')+text(225,54,'C')+
    text(36,173,'A')+text(225,171,'B')+text(133,270,'O')+
    [60,166,248].map(y=>dotted(231,y,260,y)).join('')+measure(247,60,247,166)+measure(247,166,247,248)+text(256,118,'h m','start')+text(256,214,'1 m','start'))
}

// For multiple-choice questions the array order is the lettering on the paper.
function derivativeChoices(){
  return [0,1,2,3,4].map(i=>{
    const left=i===2||i===4?'M25 105 C58 101 86 85 92 25':'M25 143 C60 137 85 106 92 25'
    const right=i===0?'M110 173 C115 114 135 96 154 96 S190 125 211 125 Q236 125 245 38':
      i<=2?'M110 173 C117 96 144 47 183 95 Q199 113 213 113 Q235 113 245 38':'M110 25 C134 90 157 143 185 143 Q226 143 245 38'
    return fig(280,198,axes(101,113,280,198)+path(left)+path(right))
  })
}
const sheet=(pts,stroke,fill)=>'<polygon points="'+pts+'" fill="'+fill+'" fill-opacity="0.75" stroke="'+stroke+'" stroke-width="1.8"/>'
function crossing(){
  // The horizontal plane intersects two oblique planes along distinct
  // parallel lines. Their mutual line is strictly above that plane.
  return fig(338,240,
    sheet('13,114 325,114 325,166 13,166',green,mint)+
    sheet('23,174 257,18 257,70 23,226',blue,sky)+
    sheet('77,18 77,70 311,226 311,174',red,sand)+
    line(113,114,113,166,ink,2.5)+line(221,114,221,166,ink,2.5)+line(167,78,167,130,ink,2.5))
}
function planeChoices(){
  return [
    fig(306,222,
      sheet('25,133 194,133 276,85 107,85',green,mint)+sheet('66,38 235,38 235,180 66,180',blue,sky)+
      sheet('109,62 191,14 191,156 109,204',red,sand)+line(109,133,191,85)+line(66,109,235,109)+line(150,38,150,180)+dot(150,109,ink,4)),
    commonAxis(false),
    crossing(),
    fig(326,222,
      sheet('25,114 185,14 185,60 25,160',blue,sky)+sheet('125,174 285,74 285,120 125,220',blue,sky)+
      sheet('31,12 291,174.5 291,220.5 31,58',red,sand)+line(109.6,61.125,109.6,107.125)+line(207.6,122.375,207.6,168.375))
  ]
}
function commonAxis(labels=true){
  const panel=(x,y,c,fill)=>sheet([[106-x,157-y],[247-x,65-y],[247+x,65+y],[106+x,157+y]].map(p=>p.join(',')).join(' '),c,fill)
  return fig(356,228,panel(91,30,red,sand)+panel(70,-17,blue,sky)+panel(39,48,green,mint)+
    line(106,157,247,65,ink,2.8)+
    (labels?text(274,149,'π₁','middle',red,19)+text(292,42,'π₂','middle',blue,19)+text(125,95,'π₃','middle',green,19):''))
}
function parallelLines(){return crossing()}

function firstDerivative(){
  return fig(386,241,axes(211,146,386,241,"f′(x)")+
    path('M'+points(-1.05,1.05,t=>[115+76*t,182-130*t*t]))+
    path('M225 221 C227 111 270 88 362 41'))
}
function fillTank(){
  return fig(373,244,axes(184,197,373,244)+
    path('M47 62 C62 93 83 142 100 197M321 62 C306 93 285 142 268 197',blue)+
    oval(184,62,137,15,blue)+oval(184,139,106,12,red)+
    path('M100 197a84 10 0 0 0 168 0a84 10 0 0 0-168 0',grey,1.6,'none','4 4')+
    dotted(184,139,290,139)+text(195,118,'y','start',red)+text(296,142,'x = φ(y)','start')+text(100,222,'−2')+text(268,222,'2'))
}
function threeCurves(){
  const pt=(z,k)=>[42+114*z,211-33*(k===1?(1+Math.exp(z))/2:Math.exp(z))]
  const side=z=>[42+114*(z-(1-Math.exp(-z))/2),211-33*Math.exp(z)]
  const a=1.45,[x,y]=pt(a,2)
  return fig(378,246,
    path('M'+points(0,a,z=>pt(z,1))+'L'+points(a,0,z=>pt(z,2))+'Z','none',0,mint)+
    path('M'+points(0,a,side)+'L'+points(a,0,z=>pt(z,2))+'Z','none',0,sky)+
    axes(42,211,378,246)+line(x,y,x,211)+line(42,y,x,y)+
    path('M'+points(0,2.1,z=>pt(z,1)),green)+path('M'+points(0,1.64,z=>pt(z,2)),blue)+path('M'+points(0,1.65,side),red)+
    dot(x,y)+text(218,y-13,'M(x, y)','start')+text(34,182,'1','end')+text(66,y-8,'ℓᵧ')+text(215,161,'ℓₓ','start')+
    text(151,32,'C₃','end',red)+text(239,33,'C₂','start',blue)+text(292,53,'C₁','start',green))
}
function twoTangents(){
  // Tangents intersect at C(2,4). Match the slope through the inflection.
  const X=x=>42+55*x,Y=y=>249-49*y
  let grid=''
  for(let i=1;i<=4;i++){
    grid+=line(X(i),Y(0),X(i),Y(4),'#c6d2d8',1)+line(X(0),Y(i),X(4),Y(i),'#c6d2d8',1)+
      text(X(i),Y(0)+19,i)+text(29,Y(i)+5,i)
  }
  return fig(353,286,grid+axes(42,249,353,286)+
    line(X(0),Y(0),X(2.26),Y(4.52),red)+line(X(1.74),Y(4.52),X(4),Y(0),red)+
    path('M'+points(0,4.15,x=>{const z=3-x;return [X(x),Y(2+2*z-20*z**3/27+4*z**4/27)]},76))+
    dot(X(2),Y(4))+dot(X(3),Y(2))+text(166,64,'C')+text(273,148,'y = f(x)','middle',blue))
}
function halfCircles(){
  const R=61,Y=109,X=224
  return fig(449,222,axes(X,Y,449,222)+
    path('M41 109a30.5 30.5 0 0 1 61 0a61 61 0 0 0 122 0a61 61 0 0 1 122 0a30.5 30.5 0 0 0 61 0')+
    [-3,-2,-1,1,2,3].map(i=>line(X+i*R,Y-3,X+i*R,Y+3)+text(X+i*R+(i===2?-5:0),Y+23,String(i).replace('-','−'))).join(''))
}
function areaAtA(){
  return fig(395,264,axes(86,216,395,264)+
    path('M86 63 H311 V216 M86 163 L311 63',ink,1.45)+
    path('M86 163 Q124 63 311 63',blue)+text(80,67,'C(0, f(a))','end')+text(312,50,'A(a, f(a))')+
    text(311,238,'B(a, 0)')+text(71,169,'D')+text(129,83,'y = f(x)','middle',blue))
}
function hyperboloid(){
  return fig(389,243,arr(13,124,377,124)+arr(194,228,194,13)+arr(125,203,268,34)+
    [-1,1].map(sign=>'<g transform="translate(194 124) scale('+sign+' 1)">'+
      path('M49 0Q50 -45 145 -75A24 75 0 0 1 145 75Q50 45 49 0Z',ink,1.9,sky)+
      oval(145,0,24,75,blue)+path('M49 0Q83 32 121 25L165 -32 M145 -75V75',blue,1.4)+
      path('M49 0Q80 -35 165 -32L169 0H49',grey,1.1,'none','4 4')+'</g>').join('')+
    text(376,147,'x′')+text(280,39,'y′')+text(209,21,'z′')+text(181,145,'O'))
}
function sector(){
  const r=89,R=178,t=.67,X=57,Y=216
  const edge=d=>[num(X+d*Math.cos(t)),num(Y-d*Math.sin(t))]
  return fig(365,256,
    path('M146 216H235A178 178 0 0 0 '+edge(R)+'L'+edge(r)+'A89 89 0 0 1 146 216Z',green,1.55,mint)+
    path('M57 38A178 178 0 0 1 235 216M57 127A89 89 0 0 1 146 216')+
    axes(X,Y,365,256)+line(X,Y,...edge(R))+path('M87 216A30 30 0 0 0 '+edge(30),red,1.4)+
    text(103,204,'v')+text(248,70,'x² + y² = u²')+text(135,116,'x² + y² = 1')+text(184,181,'Dᵤᵥ'))
}
function triangles(){
  return fig(292,257,axes(147,128,292,257)+path('M57 38H237V218H57Z M57 38L237 218M57 218L237 38',ink,1.7)+
    text(164,69,'D₁')+text(86,115,'D₂')+text(164,194,'D₃')+text(208,115,'D₄')+
    text(131,34,'1')+text(244,146,'1')+text(42,146,'−1')+text(129,233,'−1'))
}
function integralChoices(){
  const first=fig(318,263,axes(106,182,318,263,'f(x)')+
    path('M42 127H106M106 237Q138 237 170 182C186 154.5 210 72 234 72M234 182H298')+
    dotted(42,127,42,182)+dotted(234,72,234,182)+
    [106,234].map((x,i)=>oval(x,i?182:127,3.4,3.4,ink,'white')).join('')+
    text(42,203,'−1')+text(170,203,'1')+text(234,203,'2')+text(293,203,'3')+text(93,133,'1')+text(93,78,'2')+text(90,243,'−1'))
  return [first,...[1,2,3,4].map(i=>fig(322,201,
    axes(91,110,322,201,'F(x)')+
    path(i===3?'M27 110L91 69 Q155 114 219 46H283':'M27 '+(i===1?59:161)+'L91 110 C123 179 163 188 219 '+(i===2?'44':'68H283'))+
    (i===2?dotted(219,44,219,110)+dot(219,110):'')+
    [27,155,219,283].map((x,j)=>text(x,132,j||'−1')).join('')))]
}

function oilTank(){
  const X=172,Y=106,a=151,b=84,x=a*Math.sqrt(.75)
  return fig(410,248,
    path('M'+[X-x,Y-b/2]+'H'+(X+x)+' A151 84 0 1 1 '+[X-x,Y-b/2]+'Z',blue,1.7,sky)+
    oval(X,Y,a,b,ink)+[-.25,0,.25,.5,.75].map(t=>{
      const d=a*Math.sqrt(1-t*t)
      return dotted(X-d,Y+b*t,X+d,Y+b*t,blue)
    }).join('')+
    [22,64,190].map(y=>dotted(330,y,367,y)).join('')+dotted(21,106,21,225)+dotted(323,106,323,225)+
    measure(21,218,323,218)+measure(356,22,356,64)+measure(356,64,356,190)+
    text(172,239,'2a')+text(382,49,'b/2')+text(382,132,'3b/2'))
}
function spheres(){
  const r=75,x=148,a=x-r*Math.sqrt(.75),b=x+r*Math.sqrt(.75)
  return fig(336,285,
    path('M'+[a,139.5]+' A75 75 0 1 1 '+[b,139.5]+' A75 75 0 1 1 '+[a,139.5]+'Z',blue,2,sky)+
    path('M'+[a,139.5]+' A75 75 0 0 1 '+[b,139.5]+' A75 75 0 0 1 '+[a,139.5],grey,1.3,'none','4 4')+
    axes(x,177,336,285)+dotted(54,139.5,254,139.5)+text(258,145,'y = 1/2','start')+
    text(135,31,'2')+text(135,106,'1')+text(130,258,'−1')+
    text(232,43,'x² + y² = 2y','start')+text(232,240,'x² + y² = 1','start'))
}
function secondDerivative(){
  return fig(391,220,axes(191,143,391,220,'f″(x)')+
    path('M26 59 Q49 143 97 143 Q150 143 161 25M205 197 C229 75 264 69 355 30'))
}
function critical(){
  return fig(386,241,axes(50,169,386,241,'f′(x)')+dotted(129,14,129,232)+
    path('M23 30 C81 59 114 116 125 226 M133 226 C141 103 178 58 223 58 C290 58 268 169 329 169 Q349 169 369 61'))
}
function race(){
  // The projected areas in the three intervals are in the ratio 10:20:3.
  const x=t=>36+12*t
  const y=(t,s)=>{const [lo,dt,v]=t<=10?[0,10,25]:t<=25?[10,15,-100/3]:[25,5,15]
    return 119+7*Math.cos(Math.PI*t/12)-s*v*Math.sin(Math.PI*(t-lo)/dt)}
  const arc=(a,b,s)=>points(a,b,t=>[x(t),y(t,s)],60)
  return fig(473,251,axes(36,210,473,251,'v (m/s)','t (s)')+
    [[0,10,sky,10],[10,25,sand,20],[25,30,sky,3]].map(([a,b,fill,label])=>
      path('M'+arc(a,b,1)+'L'+arc(b,a,-1)+'Z','none',0,fill)+text(x((a+b)/2),y((a+b)/2,0)+6,label)+
      dotted(x(b),y(b,1),x(b),210)).join('')+
    path('M'+arc(0,30,1),blue,2.6)+path('M'+arc(0,30,-1),red,2.6,'none','7 5')+
    [5,10,15,20,25,30].map(t=>line(x(t),207,x(t),213)+text(x(t),232,t)).join('')+
    line(128,30,163,30,blue,2.6)+text(181,36,'v₁')+path('M248 30H283',red,2.6,'none','7 5')+text(302,36,'v₂'))
}

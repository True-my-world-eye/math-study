import {Link} from 'react-router-dom'
import {ArrowRight,ExternalLink,FileText,LibraryBig,ListChecks} from 'lucide-react'
import {useRoom} from '../ui/Room'
import {Crumbs,PageHead,Section} from '../ui/Kit'
import {independent} from '../core/library'
import {primaryRows,hasPrimary,pageFiles} from '../core/primary'
import {names,origin} from '../core/model'
import {labs} from '../labs/catalog'
import {edition,website,withExams} from '../core/edition'
import {openings,further,chineseCourses} from '../core/readings'
const refs=[
  ['高等教育出版社 · 2027 年数学考试大纲','https://xuanshu.hep.com.cn/front/book/findBookDetails?bookId=6aa1910be119ac97297a608f','版次与考试范围'],
  ['教育部 · 2027 年硕士研究生招生考试','https://www.moe.gov.cn/jyb_xwfb/gzdt_gzdt/s5987/202612/t20261218_1462881.html','按招生年度标识年份'],
  ['Anki Pipeline · 数学资料页','https://chnragdoll.github.io/anki-pipeline/math/','三卷大纲整理、历年卷和解答入口'],
  ['CHNragdoll · 历年数学资料包','https://github.com/CHNragdoll/anki-pipeline/releases/tag/math-exams','2026 年 11 月 8 日版历年数学资料'],
  ['CHNragdoll · 2027 回忆版与勘误','https://github.com/CHNragdoll/anki-pipeline/releases/tag/exams-2027','2027 年考后整理'],
  ['刷题 Go · 数二整卷预览示例','https://www.shuatigo.com/exams/math2/years/2026/preview','对照 1997–2026 年试卷科目、题分和选择题参考字母'],
  ['OpenStax · Calculus','https://openstax.org/details/books/calculus-volume-1','微积分概念与应用'],
  ['MIT OpenCourseWare · Linear Algebra','https://ocw.mit.edu/courses/18-06-linear-algebra-spring-2010/','线性代数课程'],
  ['Penn State · STAT 414','https://online.stat.psu.edu/stat414/','概率论课程'],
  ['Paul’s Online Math Notes','https://tutorial.math.lamar.edu/Problems/CalcI/CalcI.aspx','按章练习与分步讲解的设计参考'],
  ['3Blue1Brown · The Essence of Calculus','https://www.3blue1brown.com/lessons/essence-of-calculus/','几何直观与实验设计参考'],
  ['Desmos · Sliders and Movable Points','https://help.desmos.com/hc/en-us/articles/202529069-Sliders-and-Movable-Points-in-a-Graph','滑块交互设计参考']
]
export default function Sources(){
  const {data,t,p}=useRoom()
  const flagged=data.available.filter(q=>q.paper?.correction)
  const pages=data.books.reduce((n,b)=>n+b.count,0)
  return <>
    <Crumbs items={['资料来源与使用说明']}/>
    <PageHead title="资料来源与使用说明" sub={'复习室 3.2 · '+(hasPrimary?'本人网站（含教材选页）':edition)+'　｜　收录至 2027 招生年度'}><Link className="btn" to="/scope"><ListChecks/>三卷范围</Link></PageHead>
    <div className="study-columns">
      <div className="stack">
        <section className="surface pad source-doc">
          <Section title="当前资料"/>
          <h3>站内讲义与题目</h3>
          <p>讲义由复习室按考点独立编写，先说明定义、前提与用途，再用图解和例题说明。高数主要对照武忠祥《高等数学基础篇》，部分考点参照张宇《基础 30 讲》，线代和概率统计对照方浩《就这点事》基础篇。「其他教材与课程」可查其他讲义和公开课。</p>
          <p><Link className="text-link accent" to="/resources">学习资源<ArrowRight/></Link> 按章提供 {Object.keys(openings).length} 篇导读，配有变式与推导。全库关联 {Object.keys(chineseCourses).length} 个中文课程入口、{new Set(further.map(r=>r.url)).size} 个英文小节。外部资料用于延伸阅读，开放时间及登录要求由各站点决定。</p>
          <p>三卷共用一套考点索引，包含 {independent.topics.length} 个考点、{independent.questions.length} 道独立编写的练习和 {labs.length} 个交互实验与工具。当前{names[t]}可见 {data.topics.length} 个考点和 {data.original.length} 道原创题。复习范围按公开资料整理，报考以当年正式考试大纲为准。</p>
          <p>从<Link className="text-link accent" to="/study/basics">预备课</Link>补基础，或到<Link className="text-link accent" to="/study/map">先修地图</Link>查前一步。考点讲解配图解、两道辨析和一题找错。它们与卷面成绩分开记录，查看提示和独立做对也会区分。</p>
          <h3>历年真题</h3>
          {data.hasPapers?<p>当前卷种已接入 {data.years.length} 个年份的 {data.annual.length.toLocaleString('en-US')} 道题。{website?'题意根据公开整理资料重新排版，题图另绘，未附原扫描页。':'题面、选项、图表和解答来自本机保存的公开整理资料，显示原页裁切图。'}考点标签按主要解法归类，同一题往往涉及多个考点。</p>:<p>当前未接入历年资料。{website?withExams?'请到历年真题页重试。':'此通用网站未打包历年题面。':'需要完整版时，请在资料所在的电脑启动本机服务。'}独立应用包仍支持讲义、公式、实验、原创题和模拟卷。</p>}
          {data.hasPapers&&<p><Link className="text-link accent" to="/papers/solutions">真题研读</Link>中的重排题意、分步推导、选项辨析、另解和变式由复习室另编。{!website&&'题面有疑问可切回原图。'}关键一步截取原解中的一个判断，变式会更改题设或目标，两者都不计入原卷。解答题各步给分供自评，实际阅卷标准以考试机构为准。</p>}
          <p>1987–1996 年按资料中的早年选题保留卷别或分组，部分重题会出现在不同试卷。1997–2002 年按 100 分编排，2003 年起按 150 分编排。旧卷有超出现行要求的内容。2027 年考试在 2026 年 12 月举行，收录的是考后回忆整理版，可能继续修订。</p>
          <p>对照另一份公开资料复核 1997–2026 年的分值、科目和选择题参考字母。发现选项顺序、原题条件或区域版本有差异的，按当前题面附校注。题设存疑的题目保留在原卷中，单独标注、自评，默认从随机题库中排除。整理稿可能有误，有疑问请结合原题、校注和推导复核。</p>
          <h3>按考点找题</h3>
          <p><Link className="text-link accent" to="/textbooks">纸书对照</Link> 标出六册讲义的正文页，引用 2027 年版武忠祥《高等数学基础篇》、张宇《基础 30 讲》和方浩《就这点事》系列。按题号查阅的 1000 题均为 2027 版，660 题中数三用 2026 版，数一和数二用 2027 版。这里记录的是页码和考点线索，印次不同时请核对章节。</p>
          <p>一道真题可以同时关联多个考点。例如需要先求拐点再算旋转体体积的题，从两个考点都能找到。章节练习按题目去重，成绩统计只记主考点所在的章节。早年试卷保留重复出现的题目和原编号。</p>
          {website?<><h3>教材原页</h3>
            {hasPrimary&&<p>本版选收 {Object.keys(pageFiles??{}).length} 张教材原页，仅限本人使用，打开时联网读取。
              {primaryRows.filter(v=>v.kind==='主讲原页').length} 个考点可查主讲页。「二元函数二阶泰勒公式」「经济模型中的微分方程」「单位球面上的二次型最值」提供先修阅读，「由解反求方程组」提供相关例题，完整方法见站内讲义。</p>}
            <p>要看整本教材、全文检索或配套习题，请在<Link className="text-link accent" to="/books">{hasPrimary?'教材书架':'随身书架'}</Link>选择设备上的书架文件。本机文件按需读取，不上传，刷新后需要重新选择。</p></>:<><h3>教材原页</h3>
          <p>{pages?'已接入个人提供的 '+data.books.length+' 本扫描教材，共 '+pages.toLocaleString('en-US')+' 页。':'当前未加载个人教材。'}讲义标明参考书对应小节或章首，教材配练可按卷种和考点找题。个人书架包含武忠祥、张宇、方浩等老师的资料。张宇《经典 1000 题》与《基础过关 660》按手头版本逐题配对，数三的 660 使用 2026 版。题库名中的数字和实收题量会有差异。文字识别用于关键词索引，尤其要回到原图核对上下标、根号、积分限和条件。</p></>}
          <h3>判分与实验</h3>
          <p>单选、判断按当前选项顺序核对。原创与部分历年单值填空可输入分数、根式等算式。计算结果按相对误差十亿分之一核对，接近零时允许绝对误差 10⁻¹²。建议保留精确值。区间、多空、解答题及无法识别的写法请对照解析自评。原创题分步建议分与早年练习估分仅供练习。计算器、函数图与近似数值用于验证思路，证明题仍需完整论证。</p>
        </section>
        <section className="surface pad">
          <Section title="可查阅的出处" meta="外部链接需要联网"/>
          <div className="source-doc-links">{refs.map(([title,url,detail])=><a key={url} href={url} rel="noreferrer" target="_blank">
            <div><strong>{title}</strong><p>{detail}</p></div><ExternalLink/>
          </a>)}</div>
        </section>
      </div>
      <aside className="stack">
        <div className="surface side-links">
          <h3><FileText/>本卷校注</h3>
          {flagged.length?flagged.map(q=><Link key={q.id} to={'/question/'+q.id}>{origin(q)}<ArrowRight/></Link>):<p>当前范围内没有可展示的校注。</p>}
          <p>在对应题目中查看解析即可阅读校注。{p.reserved.length>0&&'已隐藏保留年份。'}</p>
        </div>
        <div className="surface side-links"><h3><LibraryBig/>个人学习</h3>
          <p>真题整理供个人学习。分享练习时请使用空白同卷码，接收方需要有相应题目。学习记录可在不同站点之间用备份文件转移。</p>
          <Link to="/settings">设置、备份与离线副本<ArrowRight/></Link>
          {(!website||hasPrimary)&&<Link to="/books">教材书架<ArrowRight/></Link>}
        </div>
      </aside>
    </div>
  </>
}

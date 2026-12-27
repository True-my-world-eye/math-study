"""Recompute one value, identity or example for each prerequisite lesson.

The symbolic checks are witnesses for individual claims. They do not establish
all hypotheses of each theorem or certify the whole written solution.
"""
from pathlib import Path
import sympy as s
from sympy import (Rational as R, Matrix as M, limit, exp, log, sin, cos, tan, sqrt,
                   pi, oo, eye, integrate as I, diff as d, summation as summ)
import math
import sys

edges = {}
for file in sorted(Path('content/connections').glob('*.txt')):
    for row in file.read_text(encoding='utf8').splitlines():
        if not row.strip():
            continue
        k, why, prompt, answer = row.split('#')
        assert k not in edges
        edges[k] = (file.stem, answer)
seen = set()


def check(key, fragment, value, expected=True):
    assert key not in seen and fragment in edges[key][1], (key, fragment, edges[key])
    seen.add(key)
    if expected is True or expected is oo or expected is s.S.NegativeInfinity or isinstance(value, (tuple, list, set, dict)):
        assert value == expected, (key, value, expected)
    elif isinstance(value, s.MatrixBase):
        assert value.equals(expected), (key, value, expected)
    elif isinstance(value, float):
        assert math.isclose(value, expected, rel_tol=1e-9, abs_tol=1e-10), (key, value, expected)
    else:
        assert s.simplify(value-expected) == 0, (key, value, expected)


a, b, c, x, y, z, u, v, h, m, k, p, q = s.symbols('a b c x y z u v h m k p q', real=True)
n = s.Symbol('n', positive=True, integer=True)
t, r, w = s.symbols('t r w', positive=True)
e1, e2, e3 = eye(3).columnspace()


def c01():
    check('equivalent small-order', r'6x^2', (2*x+5*x*x)-(2*x-x*x), 6*x*x)
    check('domain pre-rat', r'$5$', limit((x*x-x-6)/(x-3), x, 3), 5)
    check('compose domain', r'(0,e]', s.solveset(log(x)<=1, x, domain=s.Interval.open(0,oo)) == s.Interval.Lopen(0,s.E))
    check('elementary-function compose', r'-\pi/4', s.atan(tan(3*pi/4)), -pi/4)
    check('parity domain', r'不对称', 2 in range(-1,3) and -2 not in range(-1,3))
    check('period domain', r'空点', s.simplify(-t+t), 0)
    check('limit-def pre-all', r'=2\ge', 1+(-1)**(2*n+1), 0)
    check('limit-sides limit-def', r'$-1$', (sin(2*n*pi+pi/2), sin(2*n*pi+3*pi/2)), (1,-1))
    check('limit-rules limit-sides', r'-2', (limit((2+x)*abs(x)/x,x,0,'-'),limit((2+x)*abs(x)/x,x,0)), (-2,2))
    check('squeeze limit-rules', r'\to0', limit((2*n+1)/(n*n+4),n,oo), 0)
    check('recurrence limit-def', r'偶数项', (2-0,2-(2-0)), (2,0))
    check('small-order limit-rules', r'2x^3', limit((4*x**3-x**4)/(2+3*x)/x**3,x,0), 2)
    check('trig-limit squeeze', r'趋于 $1$', limit(sin(x)/x,x,0), 1)
    check('power-limit equivalent', r'e^6', limit((1+2*x*x)**(3/x**2),x,0), exp(6))
    check('rationalize limit-rules', r'\to3', limit(sqrt(x*x+6*x)-x,x,oo), 3)
    check('hospital limit-sides', r'$-1$', limit((exp(abs(x))-1)/x,x,0,'-'), -1)
    check('hospital derivative', r'3h', limit(((a+3*x)**3-a**3)/x,x,0), 3*d(a**3,a))
    check('taylor-limit equivalent', r'1/2', limit((tan(x)-sin(x))/x**3,x,0), R(1,2))
    check('taylor-limit taylor-bound', r'1/2', limit((exp(x)-1-x)/x**2,x,0), R(1,2))
    check('continuity limit-sides', r'b=1', limit(a*x+1,x,0,'-'), limit(exp(x),x,0))
    check('discontinuity continuity', r'$2$', limit((x*x-1)/(x-1),x,1), 2)
    check('ivt continuity', r'非零值', 0 not in {-1,1})


def c02():
    check('derivative limit-sides', r'导数为零', limit(x*abs(x)/x,x,0), 0)
    check('differentiable derivative', r'没有有限', limit((h-1)/h,h,0,'-'), oo)
    check('differentiable continuity', r'趋于零', limit(h*(-4+sin(h)),h,0), 0)
    check('join-diff differentiable', r'a=2,b=-1', s.solve([a+b-1,a-2],[a,b]), {a:2,b:-1})
    check('tangent derivative', r'y=1', ((x-2)**2+1).subs(x,2), 1)
    check('differential derivative', r'8.9401', R(299,100)**2, R(89401,10000))
    check('derivative-rules derivative', r'-1/a^2', limit((1/(a+h)-1/a)/h,h,0), -1/a**2)
    check('chain derivative-rules', r'-\tan x', d(log(cos(x)), x), -tan(x))
    check('chain compose', r'$2$', (d(exp(x*x),x).subs(x,0),d(exp(x)**2,x).subs(x,0)),(0,2))
    check('inverse-derivative chain', r'1/4', (1/d(x**3+x,x)).subs(x,1),R(1,4))
    check('implicit chain', r'-2', d(log(2-x*x),x).subs(x,1),-2)
    check('parametric chain', r'3/8', (d(d(t**3,t)/d(t**2,t),t)/d(t**2,t)).subs(t,2), R(3,8))
    check('log-diff chain', r'2x/(1+2x)', d((1+2*t)**t,t)/(1+2*t)**t, log(1+2*t)+2*t/(1+2*t))
    check('log-diff implicit', r'7/27', d((x-1)**3/(x+1)**2,x).subs(x,2),R(7,27))
    check('higher derivative-rules', r'-2^{2026}', sin(2*pi/4+2026*pi/2), -1)
    check('coefficient higher', r'960', d(x**3*exp(2*x),x,6).subs(x,0),960)


def c03():
    check('fermat differentiable', r'$-1$', (limit(abs(h)/h,h,0,'-'),limit(abs(h)/h,h,0)), (-1,1))
    check('rolle fermat', r'x=1', d(x*(2-x), x).subs(x,1),0)
    check('rolle ivt', r'始终为', d(x,x),1)
    check('lagrange rolle', r'5/2', d(x*x-1-5*(x-1),x).subs(x,R(5,2)),0)
    check('cauchy lagrange', r'14/9', (d(x*x,x)/d(x**3,x)).subs(x,R(14,9)),R(3,7))
    check('taylor-bound higher', r'1/3', d(log(x),x,3).subs(x,1)/6,R(1,3))
    check('taylor-bound lagrange', r'0.005526', round(math.exp(.1)/200,6),.005526)
    check('monotone lagrange', r'$6$', 2*(4-1),6)
    check('monotone domain', r'-1<f', R(1,-1)<R(1,1))
    check('extrema fermat', r'x=-1', s.solve(d(x**3-3*x,x), x),[-1,1])
    check('extrema taylor-bound', r'-2', limit((-2*x**4+x**5)/x**4,x,0),-2)
    check('concavity monotone', r'斜率', (d(x**3,x,2).subs(x,-1),d(x**3,x,2).subs(x,1)),(-6,6))
    check('asymptote limit-sides', r'-\infty', limit(log(x),x,0),-oo)
    check('asymptote limit-rules', r'y=2x+3', limit((2*x*x+3*x+4)/x-2*x,x,oo),3)
    check('sketch monotone', r'x=3', d(x**4-4*x**3,x),4*x*x*(x-3))
    check('sketch concavity', r'-1/(4x', d(sqrt(x),x,2),-1/(4*x**R(3,2)))
    check('sketch asymptote', r'y=x', limit(x+1/x-x,x,-oo),0)
    check('roots ivt', r'F(1)=1', (x**3+x-1).subs(x,1),1)
    check('roots monotone', r'1/x+1', d(log(x)+x,x),1/x+1)
    check('roots rolle', r'三个', (len(s.solve(x**3-x,x)),len(s.solve(3*x*x-1,x))),(3,2))
    check('inequality monotone', r'x/(1+x)', d(x-log(1+x),x),x/(1+x))
    check('optimization extrema', r'18', s.maximum(x**3-3*x,x,s.Interval(0,3)),18)
    check('optimization ivt', r'1/3', s.minimum(1/(1+x),x,s.Interval(0,2)),R(1,3))
    check('curvature tangent', r'恒为零', d(100*x,x,2),0)
    check('curvature higher', r'1/4', abs(d(-2*x*x,x,2)),4)


def c04():
    check('primitive lagrange', r'恒定', d((x**4+5)-(x**4-3),x),0)
    check('primitive-exists primitive', r'补 $0$', limit(h*sin(1/h),h,0),0)
    check('primitive-exists ivt', r'没有零值', 0 not in {-1,1})
    check('integral-table primitive', r'\tfrac12', d(s.atan((x-2)/2)/2,x),1/(x**2-4*x+8))
    check('integral-table inverse-derivative', r'-\arccos', d(-s.acos(x),x),1/sqrt(1-x*x))
    check('substitute chain', r'1)/6', d(sin(3*x**2+1)/6,x),x*cos(3*x**2+1))
    check('substitute primitive', r'三个合法', d(log(4-x*x),x),2*x/(x*x-4))
    check('substitute-two substitute', r'3/2', d(-(1-x*x)**R(3,2)/3,x),x*sqrt(1-x*x))
    check('substitute-two elementary-function', r'3\cos t', sqrt(9-9*sin(x)**2),3*abs(cos(x)))
    check('parts primitive', r'(x-1)e', d((x-1)*exp(x),x),x*exp(x))
    check('parts derivative-rules', r'+\cos', d(x*sin(x)+cos(x),x),x*cos(x))
    check('cyclic-parts parts', r'(e^\pi+1)/2', I(exp(x)*sin(x),(x,0,pi)),(exp(pi)+1)/2)
    check('rational integral-table', r'3\arctan', d(log(x*x+2*x+2)+3*s.atan(x+1),x),(2*x+5)/(x*x+2*x+2))
    check('rational substitute', r'-1/[x', d(-1/(x*(x-1)),x),(2*x-1)/(x*x*(x-1)**2))
    check('trig-integral substitute', r'\cos^3x/3', d(-cos(x)+cos(x)**3/3,x),sin(x)**3)
    check('radical substitute-two', r'-2\arctan', d(2*sqrt(t)-2*s.atan(sqrt(t)),t),sqrt(t)/(1+t))
    check('radical rational', r'-2\ln', d(2*sqrt(t)-2*log(1+sqrt(t)),t),1/(1+sqrt(t)))


def c05():
    check('riemann limit-def', r'1/3', limit(summ(k**2,(k,1,n))/n**3,n,oo),R(1,3))
    check('riemann continuity', r'积分为 $0$', limit(2/n,n,oo),0)
    check('newton riemann', r'\to2', I(x,(x,0,2)),2)
    check('newton primitive', r'+\infty', I(1/x**2,(x,0,1)),oo)
    check('integral-bound riemann', r'2\sqrt{17}', s.maximum(sqrt(1+x**4),x,s.Interval(0,2)),sqrt(17))
    check('mean-integral integral-bound', r'=21', I(7,(x,2,5)),21)
    check('mean-integral ivt', r'1/\sqrt3', I(x*x,(x,0,1)),(1/sqrt(3))**2)
    check('variable-limit newton', r'=-2', d(I(1+y*y,(y,x,2)),x).subs(x,1),-2)
    check('variable-limit chain', r'3x^2', d(x**3,x)*cos((x**3)**2),3*x**2*cos(x**6))
    check('symmetry riemann', r'I=12', I(3,(x,0,4)),12)
    check('symmetry parity', r'16/3', I(x**5*cos(x)+x*x,(x,-2,2)),R(16,3))
    check('def-change substitute', r'e-1', I(2*x*exp(1-x*x),(x,0,1)),s.E-1)
    check('def-change newton', r'13/3', I((2*x+1)**2,(x,0,1)),R(13,3))
    check('integral-parts parts', r'=1$', I(x*exp(x),(x,0,1)),1)
    check('integral-parts newton', r'=0-2+3=1', I((1-x)*d(2+2*x,x),(x,0,1)),1)
    check('improper newton', r'极限为 $1$', I(x**-2,(x,1,oo)),1)
    check('improper limit-rules', r'无界', limit(log(x),x,oo),oo)
    check('singular improper', r'+\infty', I(1/x,(x,0,1)),oo)
    check('comparison-integral improper', r'不超过 $1$', I(1/x**2,(x,1,oo)),1)
    check('comparison-integral singular', r'\to2', (I(1/sqrt(x),(x,0,1)),I(x**(-R(3,2)),(x,0,1))),(2,oo))
    check('comparison-integral equivalent', r'1/2', limit((1-cos(x))/x**2,x,0),R(1,2))
    check('integral-equation variable-limit', r'2e^x', 2+I(2*exp(y),(y,0,x)),2*exp(x))


def c06():
    check('area riemann', r'1/6', I(x-x*x,(x,0,1)),R(1,6))
    check('area roots', r'1/2', I(abs(x-x**3),(x,-1,1)),R(1,2))
    check('polar-area area', r'4\pi/3', I(I(r,(r,1,3)),(x,0,pi/3)),4*pi/3)
    check('volume area', r'11\pi/3', I(pi*(4-x*x),(x,0,1)),11*pi/3)
    check('shell volume', r'2\pi/3', I(2*pi*x*x,(x,0,1)),I(pi*(1-y*y),(y,0,1)))
    check('arc differential', r'得 $5$', I(sqrt(1+d(3*x/4,x)**2),(x,0,4)),5)
    check('surface-area arc', r'\sqrt2\pi', I(2*pi*x*sqrt(2),(x,0,1)),sqrt(2)*pi)
    check('surface-area volume', r'18\pi', (I(6*pi,(x,0,2)),I(9*pi,(x,0,2))),(12*pi,18*pi))
    check('section riemann', r'8/3', I((2-x)**2,(x,0,2)),R(8,3))
    check('work section', r'6\gamma', I(3*a*x,(x,0,2)),6*a)
    check('pressure riemann', r'9\gamma', I(2*a*x,(x,0,3)),9*a)
    check('centroid riemann', r'4/3', I(x*x,(x,0,2))/I(x,(x,0,2)),R(4,3))
    check('centroid work', r'MgL/2', I(x*b*a/t,(x,0,t)),a*b*t/2)


def c07():
    check('separate primitive', r'-3e', d(-3*exp(x*x),x),-6*x*exp(x*x))
    check('separate chain', r'\tan(\sin', d(tan(sin(x)),x),(1+tan(sin(x))**2)*cos(x))
    f = -t/(log(t)+c)
    check('homogeneous separate', r'\ln x+C', d(f,t),f/t+(f/t)**2)
    check('homogeneous derivative-rules', r'\ln x+2', d(t*(log(t)+2),t),1+(log(t)+2))
    check('linear-ode derivative-rules', r'x^2/4', d(x*x/4+c/x**2,x)+2*(x*x/4+c/x**2)/x,x)
    check('linear-ode separate', r'e^{-x^2}', d(exp(-x*x),x),-2*x*exp(-x*x))
    f = s.Function('f')(x)
    check('order-reduce chain', r'2y^3+C', d(d(f,x)**2-2*f**3,x),2*d(f,x)*(d(f,x,2)-3*f**2))
    g = 2+I(exp(y*y),(y,0,x))
    check('order-reduce separate', r'e^{t^2}', d(g,x,2),2*x*d(g,x))
    check('superposition linear-ode', r'Ce^{-3x}', d(c*exp(-3*x),x)+3*c*exp(-3*x),0)
    g = exp(2*x)-exp(x)
    check('characteristic superposition', r'e^{2x}-e^x', (g.subs(x,0),d(g,x).subs(x,0),s.simplify(d(g,x,2)-3*d(g,x)+2*g)), (0,1,0))
    check('characteristic higher', r'1,-3', set(s.solve(x*x+2*x-3,x)), {-3,1})
    g=a+(b+c*x)*exp(2*x)
    check('nth-order characteristic', r'C_2+C_3x', d(g,x,3)-4*d(g,x,2)+4*d(g,x),0)
    g=exp(x)*x**2/2
    check('particular characteristic', r'x^2e^x/2', d(g,x,2)-2*d(g,x)+g,exp(x))
    check('particular nth-order', r'y_p=-x', d(-x,x,3)-d(-x,x),1)
    check('ode-model separate', r'$10$', 80*exp(-6*log(2)/2),10)
    check('ode-model linear-ode', r'3-2e', limit(3-2*exp(-2*x),x,oo),3)
    g=1/(1+c*exp(x))
    check('bernoulli linear-ode', r'1+Ce^x', d(g,x)+g,g**2)
    check('bernoulli chain', r'v=-2x', d(f**-2,x).subs(d(f,x),x*f**3-2*f)-4/f**2,-2*x)
    check('exact-ode total', r'x^2+xy+y^2', M([x*x+x*y+y*y]).jacobian(M([x,y])),M([[2*x+y,x+2*y]]))
    check('exact-ode primitive', r'\sin y+C', d(x*x*y+x+sin(y),y),x**2+cos(y))
    g=t*t*(a+b*log(t))
    check('euler-ode characteristic', r'C_2\ln x', t*t*d(g,t,2)-3*t*d(g,t)+4*g,0)
    U=s.Function('U')
    check('euler-ode chain', r'乘回', t*t*d(U(log(t)),t,2),(d(U(x),x,2)-d(U(x),x)).subs(x,log(t)))


def c08():
    check('multi-domain domain', r'y>x', (1**2+1**2<4 and (1-1)==0))
    check('multi-limit multi-domain', r'$0$', (t/(t+0),0/(t+0)),(1,0))
    check('multi-limit squeeze', r'|y|', s.simplify(1-x*x/(x*x+y*y)-y*y/(x*x+y*y)),0)
    check('partial multi-domain', r'正无穷', limit(1/sqrt(t),t,0),oo)
    check('partial derivative', r'1,0', limit(h**3/h**2/h,h,0),1)
    check('total partial', r'h^2+3hk', ((1+h)**2+3*(1+h)*(2+k)-7-8*h-3*k),h*h+3*h*k)
    check('total multi-limit', r'1/2', t**2/(t**2+t**2),R(1,2))
    check('total differential', r'0.338', R(31,10)*R(398,100)-12,R(338,1000))
    check('multi-chain partial', r'=4', d((x+y)**2*(x-y),x).subs({x:1,y:1}),4)
    check('multi-chain chain', r'5e^2', d(exp(x*x*(x+1)),x).subs(x,1),5*exp(2))
    check('mixed multi-chain', r'-xy\sin', d(sin(x*y),x,y),cos(x*y)-x*y*sin(x*y))
    check('mixed derivative-rules', r'2x/y', d(x**2*log(y),y,x),2*x/y)
    check('implicit-multi implicit', r'-1/2', d(sqrt(9-x*x-y*y),x).subs({x:1,y:2}),-R(1,2))
    check('implicit-multi total', r'-2\,', M([(2-y*y)*exp(-x)]).jacobian(M([x,y])).subs({x:0,y:1}),M([[-1,-2]]))
    check('implicit-system multi-chain', r'v_x=2', M([[1,1],[2,1]]).inv()*M([1,0]),M([-1,2]))
    check('implicit-system implicit-multi', r'u-v', M([[1,1],[v,u]]).det(),u-v)
    check('hessian partial', r'(2,-1)', s.solve([2*x+y-3,x+2*y],[x,y]),{x:2,y:-1})
    check('hessian extrema', r'(2,0)', s.hessian(x*x-y**4,(x,y)).subs({x:0,y:0}),s.diag(2,0))
    check('lagrange-mult partial', r'下界为 $5$', d((5-2*y)**2+y**2,y).subs(y,2),0)
    check('lagrange-mult extrema', r'最大值 $4$', s.maximum(x*(4-x),x,s.S.Reals),4)
    check('closed-region hessian', r'2I', s.hessian(x*x+y*y,(x,y)),2*eye(2))
    check('closed-region lagrange-mult', r'最大值为 $5$', M([3,4]).norm(),5)
    check('gradient total', r'-\sqrt5', M([3,-4]).dot(M([1,2]))/sqrt(5),-sqrt(5))
    check('taylor-two mixed', r'3hk', (M([[h,k]])*M([[2,3],[3,4]])*M([h,k]))[0]/2,h*h+3*h*k+2*k*k)
    check('taylor-two taylor-bound', r'$xy$', d(exp(x+y),x,y).subs({x:0,y:0}),1)


def c09():
    check('double riemann', r'(n+1)/n', summ(summ((k/n+m/n)/n**2,(m,1,n)),(k,1,n)),(n+1)/n)
    check('double-mean double', r'$4$', I(x+2*y,(y,0,3),(x,0,2))/6,4)
    check('double-mean continuity', r'面积得 $1$', I(2*pi*t,(t,0,r))/(pi*r**2),1)
    check('cartesian double', r'=1$', I(1-x/2,(x,0,2)),1)
    check('order cartesian', r'\sqrt y', I(x*y,(y,x*x,x),(x,0,1)),I(x*y,(x,y,sqrt(y)),(y,0,1)))
    check('polar cartesian', r'\pi/2', I(2*cos(x)**2,(x,0,pi/2)),pi/2)
    check('double-sym double', r'I=1/4', I(I(x/(x+y),(y,0,1-x)),(x,0,1)),R(1,4))
    check('double-improper polar', r'e^{-R^2}', I(2*pi*r*exp(-r*r),(r,0,oo)),pi)
    check('double-improper improper', r'2\pi\ln R', I(1/r,(r,1,oo)),oo)


def c10():
    check('series limit-def', r'奇数', (sum((-1)**k for k in range(20)),sum((-1)**k for k in range(21))),(0,1))
    check('geometric series', r'3/5', summ((-R(2,3))**k,(k,0,oo)),R(3,5))
    check('series-compare geometric', r'\sqrt2 n', s.simplify(2*n*n-(n*n+1)),n*n-1)
    check('series-compare equivalent', r'1/(2n^2)', limit(n*n*(1-cos(1/n)),n,oo),R(1,2))
    check('ratio-root geometric', r'3/4', (1+R(1,2))**2/3,R(3,4))
    check('alternating geometric', r'条件收敛', limit(1/sqrt(n),n,oo),0)
    check('function-series series', r'1-x^N', sum(x**(j-1)-x**j for j in range(1,12)),1-x**11)
    check('radius ratio-root', r'-1<x<3', limit(n*abs(x-1)/(2*(n+1)),n,oo),abs(x-1)/2)
    check('radius alternating', r'交错调和', summ((-1)**n/n,(n,1,oo)),-log(2))
    check('power-sum radius', r'1/(1-x)^2', d(1/(1-x),x),1/(1-x)**2)
    check('maclaurin power-sum', r'x^5/5', s.atan(x).series(x,0,6).removeO(),x-x**3/3+x**5/5)
    check('binomial-series maclaurin', r'=1/2', d(sqrt(1+2*x),x,3).subs(x,0)/6,R(1,2))
    check('taylor-series maclaurin', r'1/5', (1/(1+x*x)).subs(x,2),R(1,5))
    check('taylor-series taylor-bound', r'2/(n+2)', limit(2/(n+2),n,oo),0)
    check('fourier symmetry', r'奇函数', I(x*cos(3*x),(x,-pi,pi)),0)
    check('fourier series', r'等于 $2$', I(2,(x,-pi,pi))/(2*pi),2)
    check('dirichlet fourier', r'$0$', (pi-pi)/2,0)
    check('dirichlet limit-sides', r'=2', (-2+6)/2,2)


def c11():
    check('dot-space pre-axis', r'3/\sqrt2', M([3,-1,4]).dot(M([0,1,1]).normalized()),3/sqrt(2))
    check('cross dot-space', r'(1,-1,1)', M([1,1,0]).cross(M([0,1,1])),M([1,-1,1]))
    check('plane cross', r'(1,1,1)', M([-1,1,0]).cross(M([-1,0,1])),M([1,1,1]))
    check('line-relations plane', r'2\ne1', M([t,-t,2]).dot(M([1,1,1])),2)
    check('distance plane', r'/3=2', 6/M([2,-2,1]).norm(),2)
    check('distance dot-space', r'\sqrt3', (M([2,0,1])-M([1,1,0])).norm(),sqrt(3))
    check('quadrics pre-conic', r'/4+z^2', (x*x+y*y)/4+z*z,(x*x/4+z*z).subs(x,sqrt(x*x+y*y)))
    check('surface-types quadrics', r'c^2-1', s.solve(c*c-x-1,x),[c*c-1])
    check('projection surface-types', r'2x^2+y^2', (x*x+y*y+z*z).subs(z,x),2*x*x+y*y)
    check('tangent-plane plane', r'-y+3z=0', M([2,-1,3]).dot(M([x-1,y-2,z])),2*x-y+3*z)
    check('tangent-plane gradient', r'(2,4,2)', M([x*x+2*y*y+z*z]).jacobian(M([x,y,z])).subs({x:1,y:1,z:1}),M([[2,4,2]]))


def c12():
    check('triple cartesian', r'1/6', I(1-x-y,(y,0,1-x),(x,0,1)),R(1,6))
    check('triple projection', r'\le1', s.solve(2-r**2-r**2, r),[1])
    check('cylindrical triple', r'8\pi', 2*pi*I((4-r*r)*r,(r,0,2)),8*pi)
    check('cylindrical polar', r'4\pi/3', I(2*pi*r*r*sin(x),(r,0,1),(x,0,pi)),4*pi/3)
    check('line-one arc', r'15/2', I(3*t*5,(t,0,1)),R(15,2))
    check('line-two line-one', r'2-2=0', I(1,(x,0,2))+I(1,(x,2,0)),0)
    check('line-two dot-space', r'+2\cdot1=2', M([3,-1,2]).dot(M([1,3,1])),2)
    check('green line-two', r'-2\pi', I(-sin(t)**2-cos(t)**2,(t,0,2*pi)),-2*pi)
    check('green double', r'6\pi', I(3*cos(t)*2*cos(t),(t,0,2*pi)),6*pi)
    check('potential line-two', r'=12', I((2*(1+t)*3*t+3*(1+t)**2),(t,0,1)),12)
    check('potential green', r'2\pi', I(sin(t)**2+cos(t)**2,(t,0,2*pi)),2*pi)
    check('surface-one cross', r'\sqrt6', M([1,0,1]).cross(M([0,1,2])).norm(),sqrt(6))
    check('surface-one double', r'\sqrt2/2', I(x*sqrt(2),(x,0,1),(y,0,1)),sqrt(2)/2)
    check('flux surface-one', r'得 $3$', M([0,0,3]).dot(M([-1,0,1])),3)
    check('flux dot-space', r'-xy+xy=0', M([-y,x,0]).dot(M([x,y,z])),0)
    check('oriented line-two', r'为 $2$', M([2,-1]).dot(M([3,4])),2)
    check('oriented flux', r'-2\pi', I(-4*pi*r,(r,0,1)),-2*pi)
    check('gauss flux', r'\pi$', 2*pi*I(cos(x)*sin(x),(x,0,pi/2)),pi)
    check('gauss triple', r'64\pi', I(6*4*pi*r**2,(r,0,2)),64*pi)
    check('gauss field', r'3/2', I(x+y+z,(x,0,1),(y,0,1),(z,0,1)),R(3,2))
    check('stokes line-two', r'2\pi', I(1,(t,0,2*pi)),2*pi)
    check('stokes flux', r'-4\pi', I(-4*cos(t)**2,(t,0,2*pi)),-4*pi)
    def curl(F):
        A = F.jacobian(M([x,y,z]))
        return M([A[2,1]-A[1,2],A[0,2]-A[2,0],A[1,0]-A[0,1]])
    check('stokes field', r'环量为零', curl(M([2*x,y*y,3*z*z])),s.zeros(3,1))
    check('field partial', r'(-1,-1,-1)', curl(M([y,z,x])),M([-1,-1,-1]))
    check('inertia double', r'2/3', I(2*y*y,(x,0,1),(y,0,1)),R(2,3))
    check('inertia distance', r'=8', 4*(M([3,1])-M([2,2])).norm()**2,8)


def c13():
    C=100+4*x+x*x/10
    check('marginal derivative', r'8.1', C.subs(x,21)-C.subs(x,20),R(81,10))
    check('marginal optimization', r'$32$', s.maximum(12*x-x*x,x,s.Interval(0,4)),32)
    check('elasticity marginal', r'-20', d(x*(100-2*x),x).subs(x,30),-20)
    check('surplus marginal', r'=40', 12+I(3+2*x,(x,0,4)),40)
    check('surplus newton', r'=8', I(4-x,(x,0,4)),8)
    f=50-30*exp(-t/5)
    check('economic-ode linear-ode', r'-30e', d(f,t),10-f/5)
    f=30-20*R(4,5)**n
    check('difference geometric', r'(0.8)^n', f.subs(n,n+1)-R(4,5)*f,6)
    f=n*2**(n-1)
    check('difference-force difference', r'n2^{n-1}', f.subs(n,n+1)-2*f,2**n)


def l01():
    from itertools import permutations
    idx = [M([eye(4).row(i) for i in order]).det() for order in permutations(range(4)) if order[1]==2]
    check('det-sign pre-count', r'3!=6', (idx.count(1),idx.count(-1)),(3,3))
    check('det-row det-sign', r'=1$', M([e2.T,e3.T,e1.T]).det(),1)
    check('det-linear det-sign', r'2a-c', M([[a+b,1],[c+x,2]]).det(),2*a-c+2*b-x)
    check('cofactor det-linear', r'A_{21}', M([[0,a,b],[1,0,1],[0,x,y]]).det(),-(a*y-b*x))
    check('det-product det-row', r'-15', M([[0,1],[15,2]]).det(),-15)
    z1=M([[1,2]])
    check('det-product mat-multiply', r'=5', ((z1*z1.T).det(),(z1.T*z1).det()),(5,0))
    check('vandermonde det-row', r'-9=6', M([[1,i,i*i] for i in (1,2,4)]).det(),6)
    check('vandermonde det-linear', r'=b-a', M([[1,i,i*i] for i in (a,b,x)]).det().expand().coeff(x,2),b-a)
    check('det-recursive cofactor', r'D_n=n+1', M(6,6,lambda i,j:max(0,2-abs(i-j))).det(),7)


def l02():
    check('mat-multiply pre-poly', r'(4,5)', M([[3,-2]])*M([[2,1],[1,-1]]),M([[4,5]]))
    A=s.diag(1,2)
    B=M([[0,1],[1,0]])
    check('symmetric mat-multiply', r'不对称', A*B != B*A)
    N=M([[0,1],[0,0]])
    check('mat-power mat-multiply', r'I+20N', (eye(2)+N)**20,eye(2)+20*N)
    C=M([[3,1],[2,2]])
    check('inverse mat-multiply', r'CB^{-1}', A*(A.inv()*C*B.inv())*B,C)
    check('inverse det-product', r'-1/6', s.diag(-2,3).inv().det(),-R(1,6))
    D=M([[1,2],[3,4]])
    check('adjoint cofactor', r'A_{21}=-2', D.adjugate()[0,1],-2)
    check('adjoint rank', r'=0$', s.diag(1,0,0).adjugate().rank(),0)
    E=eye(2)+2*N
    check('elementary mat-multiply', r'2a+b', (E*D).row_join(D*E),M([[7,10,1,4],[3,4,3,10]]))
    check('rank elementary', r'为 $2$', M([[1,2,1],[2,4,2],[0,1,1]]).rank(),2)
    check('rank-one rank', r'秩为一', (M([1,-2,0])*M([[0,3]])).rank(),1)
    F=M([1,1])*M([[1,-3]])
    check('rank-one mat-power', r'=16A', F**5,16*F)
    check('rank-product rank', r'AB=0', s.diag(1,0)*s.diag(0,1),s.zeros(2))
    check('rank-product mat-multiply', r'-2s&-2t', M([[1,2],[2,4]])*M([[-2*x,-2*y],[x,y]]),s.zeros(2))
    check('block inverse', r'-A^{-1}', A.row_join(C).col_join(s.zeros(2).row_join(B)).inv()[:2,2:],-A.inv()*C*B.inv())


def l03():
    A=M([[1,0],[0,1],[1,1]])
    check('span mat-multiply', r'b=2u+3v', A*M([2,3]),M([2,3,5]))
    check('independent span', r'a-2b-c', M.hstack(e1,e2,e1-2*e2).rank(),2)
    check('max-independent independent', r'第一、三列', M.hstack(e1,2*e1,e1+e2,e2).rref()[1],(0,2))
    check('max-independent rank', r'$-1$', M([[1,2,1],[1,2,0]]).rref()[1],(0,2))
    check('equivalent-group max-independent', r'半和、半差', ((e1+e2)+(e1-e2))/2,e1)
    check('inner-product pre-cs', r'\pi/2', M([1,2]).dot(M([2,-1])),0)
    check('schmidt inner-product', r'(1,-1)', M([R(1,2),-R(1,2)]).normalized(),M([1,-1])/sqrt(2))
    check('schmidt independent', r'(0,0)', M([2,3])-2*M([1,0])-3*M([0,1]),s.zeros(2,1))
    check('orthogonal inner-product', r'26', M([1,5]).norm()**2,26)
    check('orthogonal inverse', r'(-3,-2)', M([[0,-1],[1,0]]).T*M([2,-3]),M([-3,-2]))
    check('vector-space max-independent', r'维数为 $2$', A.row_join(M([2,1,3])).rank(),2)
    check('transition vector-space', r'(3,2)', M([[1,1],[1,-1]]).inv()*M([5,1]),M([3,2]))
    check('transition inverse', r'(3,2)', M([[1,2],[0,1]]).inv()*M([7,2]),M([3,2]))


def l04():
    A=s.diag(1,5,1)
    check('cramer det-linear', r'-15', M.hstack(A[:,0],A*M([2,-3,1]),A[:,2]).det(),-15)
    check('cramer det-product', r'-3/2', R(12,2*(-4)),-R(3,2))
    check('system-rank span', r'无解', M([[1,0,2],[0,1,1],[1,1,4]]).rank(),3)
    check('system-rank rank', r'5-3=2', len(eye(5)[:3,:].nullspace()),2)
    check('null-basis system-rank', r'(-1,0,1)', M([[1,1,1]]).nullspace(),[M([-1,1,0]),M([-1,0,1])])
    check('null-basis independent', r'v=-2u', M([[1,1,0],[-2,-2,0]]).rank(),1)
    check('particular-system null-basis', r'(1,t,1-t)', M([[1,0,0],[0,1,1]])*M([1,x,1-x]),M([1,1]))
    check('parameter-system system-rank', r'a-1', M([[1,1],[1,a]]).det(),a-1)
    check('system-from-solutions particular-system', r'x+2y=5', 1+2*x+2*(2-x),5)
    check('system-from-solutions inner-product', r'x-y+z=0', M([[1,-1,1]])*M([[1,0],[1,1],[0,1]]),s.zeros(1,2))
    check('common-solutions null-basis', r'(-1,1,-1)', M([[1,1,0],[0,1,1]])*M([-1,1,-1]),s.zeros(2,1))


def l05():
    check('eigen null-basis', r'v_2=0', M([[0,2],[0,0]]).nullspace(),[M([1,0])])
    check('trace eigen', r'7-4=3', s.diag(2,2,3).trace(),7)
    check('trace det-product', r'=-1/6', (s.diag(-1,2,3)**2).det(),36)
    check('eigen-transform eigen', r'=2v', (-2)**2+3*(-2)+4,2)
    check('eigen-transform mat-power', r'只有特征值', (3*eye(2)).eigenvals(),{3:2})
    P=M([[1,2],[1,3]])
    A=s.diag(2,5)
    v=M([1,0])
    check('similarity eigen', r'P^{-1}v', P.inv()*A*P*P.inv()*v,2*P.inv()*v)
    check('similarity rank', r'后者秩为一', (M([[1,1],[0,1]])-eye(2)).rank(),1)
    P=M([[0,1],[1,0]])
    check('diagonalize similarity', r'(3,1)', P.inv()*s.diag(1,3)*P,s.diag(3,1))
    check('diagonalize independent', r'秩仅为 $2$', M.hstack(e1,2*e1,e3).rank(),2)
    check('eigen-power diagonalize', r'32u-3v', s.diag(2,-1)**5*M([1,3]),M([32,-3]))
    P=M([[1,1],[1,-1]])
    check('reconstruct diagonalize', r'2&1', P*s.diag(3,1)*P.inv(),M([[2,1],[1,2]]))
    check('spectral diagonalize', r'(3,1)', P.T*M([[2,1],[1,2]])*P/2,s.diag(3,1))
    check('spectral orthogonal', r'(8,3)', s.diag(2,1)*s.diag(2,3)*s.diag(2,1),s.diag(8,3))
    check('spectral symmetric', r'3u^Tv=0', s.solve(2*x-5*x,x),[0])


def l06():
    check('quadratic-matrix symmetric', r'各写 $3$', (M([[x,y]])*M([[1,3],[3,-2]])*M([x,y]))[0],x*x+6*x*y-2*y*y)
    C=M([[1,1],[0,1]])
    check('congruence quadratic-matrix', r'3y_2^2', C.T*s.diag(1,2)*C,M([[1,1],[1,3]]))
    check('congruence inverse', r'两行相同', M([[1,0],[1,0]]).det(),0)
    check('complete-square quadratic-matrix', r'-3y^2', 2*(x+2*y)**2-3*y*y,2*x*x+8*x*y+5*y*y)
    Q=M([[1,1],[1,-1]])/sqrt(2)
    check('orth-form spectral', r'4y_1^2', Q.T*M([[3,1],[1,3]])*Q,s.diag(4,2))
    check('orth-form congruence', r'y_1/2', s.diag(R(1,2),1)*s.diag(4,1)*s.diag(R(1,2),1),eye(2))
    check('quadratic-extrema orth-form', r'\le5', (s.diag(-2,3,5)*e3).dot(e3),5)
    check('positive complete-square', r'向量 $(1,-1)', M([[1,1],[1,1]])*M([1,-1]),s.zeros(2,1))
    B=M([[1,0],[0,1],[1,1]])
    check('gram positive', r'前两项', (B.T*B).eigenvals(),{1:1,3:1})
    B=M([[1,2,3],[0,1,1]])
    check('gram null-basis', r'(-1,-1,1)', (B.T*B).nullspace(),[M([-1,-1,1])])


def p01():
    U,A,B = {0,1,2,3},{0,1},{1,3}
    check('event pre-logic', r'都不发生', U-(A|B),(U-A)&(U-B))
    check('event-count event', r'0.30', R(45,100)-3*R(5,100),R(3,10))
    check('classical pre-count', r'3/5', R(2*3,math.comb(5,2)),R(3,5))
    check('geometric-prob classical', r'2/5', R(2*2,10),R(2,5))
    check('geometric-prob double', r'1/3', I(1,(y,0,x*x),(x,0,1)),R(1,3))
    check('conditional event', r'2/3', R(len({2,4,6}&{4,5,6}),3),R(2,3))
    check('bayes conditional', r'3/4', R(3,8)/(R(3,8)+R(1,8)),R(3,4))
    check('independent-event conditional', r'0.3$', (R(30,100)-R(15,100))/(1-R(1,2)),R(3,10))


def p02():
    check('density cdf', r'零点的概率', R(1,2)-0,R(1,2))
    check('cdf event', r'0.5', R(9,10)-R(4,10),R(1,2))
    check('cdf limit-sides', r'0.3', R(8,10)-limit(x/4,x,2,'-'),R(3,10))
    check('pmf cdf', r'0.5', R(7,10)-R(2,10),R(1,2))
    check('density newton', r'c=1/4', s.solve(I(c*x,(x,1,3))-1,c),[R(1,4)])
    check('binomial independent-event', r'2/27', R(1,3)**2*R(2,3),R(2,27))
    check('binomial pmf', r'11/16', sum(math.comb(4,i) for i in range(2,5))*R(1,16),R(11,16))
    check('geometric-dist independent-event', r'0.512', (1-R(2,10))**3,R(512,1000))
    check('geometric-dist pmf', r'9/64', (1-R(1,4))**2/4,R(9,64))
    check('hypergeom classical', r'3/10', R(math.comb(3,2)*math.comb(7,2),math.comb(10,4)),R(3,10))
    check('hypergeom binomial', r'1/6', R(math.comb(2,2),math.comb(4,2)),R(1,6))
    check('poisson binomial', r'0.1353', abs(math.exp(-2)-0.998**1000)<0.0003 and round(math.exp(-2),4)==0.1353)
    check('uniform-dist density', r'2/5', I(R(1,5),(x,1,min(3,5))),R(2,5))
    check('exponential density', r'e^{-6}', I(2*exp(-2*x),(x,3,oo)),exp(-6))
    check('exponential conditional', r'e^{-3}', exp(-3*3)/exp(-3*2),exp(-3))
    phi=lambda x: (1+s.erf(x/sqrt(2)))/2
    check('normal density', r'2\Phi(1)-1', phi((8-5)/sqrt(9))-phi((2-5)/sqrt(9)),2*phi(1)-1)
    check('transform-dist cdf', r'F(2)-F(-2)', s.solve_univariate_inequality(x*x<=4,x,relational=False)==s.Interval(-2,2))
    check('transform-dist uniform-dist', r'3/4', s.Interval(-1,3).intersect(s.Interval(-2,2)).measure/4,R(3,4))


def p03():
    check('joint-cdf cdf', r'0.3', 1-R(7,10),R(3,10))
    check('joint-cdf event', r'0.2', R(8-5-4+3,10),R(2,10))
    check('joint-table joint-cdf', r'0.30', R(45-15,100),R(30,100))
    check('joint-table pmf', r'0.55', R(20+35,100),R(55,100))
    check('marginal-density density', r'2x', I(x,(y,0,2)),2*x)
    check('marginal-density cartesian', r'2y', I(2,(x,0,y)),2*y)
    check('uniform-region marginal-density', r'f_X(x)=2x', I(1,(y,0,2*x))/I(1,(y,0,2*x),(x,0,1)),2*x)
    check('uniform-region geometric-prob', r'1/4', I(1,(y,0,1-x),(x,0,1))/I(1,(y,0,2-x),(x,0,2)),R(1,4))
    check('conditional-dist marginal-density', r'得 $1/2$', I(2,(y,0,R(1,4)))/I(2,(y,0,R(1,2))),R(1,2))
    check('conditional-dist conditional', r'0.3', R(12,40),R(3,10))
    check('variable-independence conditional-dist', r'0.4', R(2,5)!=R(6,10))
    check('variable-independence independent-event', r'0.12', R(4,10)*(1-R(7,10)),R(12,100))
    V=M([[1,R(1,2)],[R(1,2),1]])
    check('bivariate-normal normal', r'方差为', (M([[1,-1]])*V*M([1,-1]))[0],1)
    check('bivariate-normal variable-independence', r'N(0,5)', (M([[2,-1]])*eye(2)*M([2,-1]))[0],5)
    check('bivariate-normal correlation', r'4=3$', R(1,2)*2*3/2**2*4,3)
    check('convolution marginal-density', r'1/2$', I(1,(x,max(0,R(3,2)-1),min(1,R(3,2)))),R(1,2))
    check('convolution variable-independence', r'=1/2', (1-R(1,3))*R(1,2)+R(1,3)*(1-R(1,2)),R(1,2))
    check('extreme-dist cdf', r'0.36', 1-R(64,100),R(36,100))
    check('extreme-dist independent-event', r'0.488', 1-R(8,10)**3,R(488,1000))
    check('ratio-dist uniform-region', r'1/4', I(x/2,(x,0,1)),R(1,4))
    check('ratio-dist cdf', r'Y\ge2X', all((R(j,i)<=2)==((i>0 and j<=2*i) or (i<0 and j>=2*i)) for i in (-2,-1,1,2) for j in range(-5,6)))


def p04():
    check('expectation pmf', r'4/4=1', -2*R(1,4)+R(1,2)+4*(1-R(1,4)-R(1,2)),1)
    check('moments expectation', r'大一', R(1+9,2)-R(1+3,2)**2,1)
    check('moments density', r'dx=1', I(s.Abs(x)/4,(x,-2,2)),1)
    check('joint-moments expectation', r'=-3', 3*2-2*5+1,-3)
    check('joint-moments joint-table', r'=0.1', -R(3,10)+2*R(2,10),R(1,10))
    check('joint-moments variable-independence', r'=9', 3*(4-1),9)
    check('variance moments', r'=16', 2**2*(13-3**2),16)
    check('covariance variance', r'4+9-4=9', 2*(4+9)-17,9)
    check('covariance joint-moments', r'=-1', -3-2*(-1),-1)
    check('correlation covariance', r'-1/2', -3/(sqrt(4)*sqrt(9)),-R(1,2))


def p05():
    check('chebyshev variance', r'3/4', 1-R(2**2,4**2),R(3,4))
    check('lln chebyshev', r'\to0', limit(1/(n*t**2),n,oo),0)
    check('lln covariance', r'9/n', 9*n/n**2,9/n)
    check('clt lln', r'2/\sqrt n', sqrt(4*n)/n,2/sqrt(n))
    check('clt normal', r'30=1', (230-100*2)/sqrt(100*9),1)
    check('laplace-clt binomial', r'=16', 100*R(1,5)*(1-R(1,5)),16)
    check('laplace-clt clt', r'=1.1', (R(111,2)-50)/sqrt(100*R(1,2)**2),R(11,10))


def p06():
    check('sample expectation', r'/4=3', R(sum([1,1,4,6]),4),3)
    check('sample variance', r'2/3', R(sum((i-2)**2 for i in (1,2,3)),3),R(2,3))
    check('empirical sample', r'3/5', R(sum(i<=2 for i in (1,2,2,4,5)),5),R(3,5))
    check('empirical cdf', r'0.4=4', (R(7,10)-R(3,10))*10,4)
    check('chi-square normal', r'\chi^2(2)', ((1+2*x-1)**2)/4+(3*y)**2/9,x**2+y**2)
    check('chi-square sample', r'\chi^2(5)', (eye(6)-s.ones(6)/6).rank(),5)
    check('student-t chi-square', r'3Z', 1/sqrt(t/9),3/sqrt(t))
    check('f-dist chi-square', r'2U/V', (u/4)/(v/8),2*u/v)
    from scipy.stats import f, norm
    check('f-dist quantile', r'1/c_{0.05}(9,4)', float(f.ppf(.05,4,9)),1/f.isf(.05,9,4))
    check('quantile cdf', r'1.96', round(norm.ppf(1-.025),2)==1.96)
    check('sampling chi-square', r'9/4', R(10-1,4),R(9,4))
    check('sampling student-t', r'S/4', x/sqrt(16),x/4)


def p07():
    check('mom-estimate sample', r'估计值为六', s.solve(t/2-R(sum((1,3,5)),3),t),[6])
    check('mom-estimate moments', r'\theta^2/3', I(x**2/(2*t),(x,-t,t)),t**2/3)
    check('mle sample', r'2/3', s.maximum(p**2*(1-p),p,s.Interval(0,1)),R(2,3)**2*(1-R(2,3)))
    check('mle-boundary mle', r'$7$', s.maximum(x**-4,x,s.Interval(7,oo)),R(1,7**4))
    check('mle-boundary uniform-dist', r'允许值三', s.maximum((10-x)**-3,x,s.Interval(-oo,min(3,5,8))),R(1,7**3))
    check('estimator sample', r'=\mu', (2*m+m)/3,m)
    check('estimator lln', r'因此一致', limit(m+1/n,n,oo),m)
    check('estimator variance', r'/4=4', R(8+8,2**2),4)
    check('ci-mean sampling', r'8.04,11.96', [10+i*R(196,100)*6/sqrt(36) for i in (-1,1)],[R(804,100),R(1196,100)])
    check('ci-mean quantile', r't_{0.05}(8)', ((1-R(90,100))/2,9-1),(R(5,100),8))
    check('ci-difference ci-mean', r'-5,-1', [12-15+i*2 for i in (-1,1)],[-5,-1])
    check('ci-difference covariance', r'\sqrt5', sqrt(R(16,4)+R(9,9)),sqrt(5))
    check('ci-variance sampling', r'2\le\sigma^2\le6', [R(24,i) for i in (12,4)],[2,6])
    check('ci-variance f-dist', r'3/4,6', [3/i for i in (s.Integer(4),R(1,2))],[R(3,4),6])


def p08():
    check('test-errors conditional', r'0.15', 1-R(85,100),R(15,100))
    from scipy.stats import norm
    check('test-mean test-errors', r'-1.645', round(norm.ppf(.05),3)==-1.645)
    check('test-mean sampling', r'5/5)=2', (12-10)/(5/sqrt(25)),2)
    check('test-two test-mean', r'1/2', R(8-5-2,2),R(1,2))
    check('test-two ci-difference', r'零在区间外', not s.Interval(R(4,10),R(21,10)).contains(0))
    check('test-variance test-errors', r'0.99', 1-R(2,100)/2,R(99,100))
    check('test-variance ci-variance', r'不能拒绝', s.Interval(R(7,10),R(16,10)).contains(1))


if __name__ == '__main__':
    scope = set(sys.argv[1:]) or {ch for ch, _ in edges.values()}
    for code in sorted(scope):
        globals()[code]()
    assert seen == {key for key, (ch, _) in edges.items() if ch in scope}
    print('先修例题复核', len(seen), '条，覆盖', len(scope), '章')

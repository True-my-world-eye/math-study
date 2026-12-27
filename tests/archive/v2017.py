import math
import sympy as s
from sympy import (Rational as R, Matrix as M, limit, exp, log, sin, cos, tan, sqrt, pi, oo,
                   eye, integrate as I, diff as d, summation as summ, factorial as fac)

x, y, z, a, b, c, u, v, h, m, k, p, q = s.symbols('x y z a b c u v h m k p q', real=True)
n = s.Symbol('n', positive=True, integer=True)
t, r, w = s.symbols('t r w', positive=True)
e1, e2, e3 = eye(3).columnspace()


def coef(f, j, variable=x):
    return f.series(variable, 0, j+1).removeO().expand().coeff(variable, j)


def verify(check):
    # Recompute a value, boundary, identity or counterexample for each variation.
    check(101, r'首项', limit((1-cos(2*sqrt(t)))/t,t,0),2)
    check(102, r'始终为负', ((-exp(x))*d(-exp(x),x)).is_positive)
    check(103, r'第三分量', d(x*x*y+z*z,z).subs(z,0),0)
    check(104, r'十五米', (5+10,5+10-20),(15,-5))
    check(105, r'特征值', s.solve((eye(2)-c*M([2,0])*M([[2,0]])).det(),c),[R(1,4)])
    check(106, r'维数', tuple((M([[2,j,0],[0,2,0],[0,0,1]])-2*eye(3)).rank() for j in (0,1)),(1,2))
    check(107, r'独立', s.solve(c/b-(a-c)/(1-b),c),[a*b])
    check(108, r'方差', M([[1,-1]])*(4*eye(2))*M([1,-1]),M([[8]]))
    check(109, r'四次', d(1/(1+x*x),x,4).subs(x,0),24)
    check(110, r'二重', s.factor(x*x+2*x+1),(x+1)**2)
    check(111, r'两端', I(x/(x*x-1),(x,0,R(1,2))),log(R(3,4))/2)
    check(112, r'区间', x*d(x/(1+x),x),x/(1+x)**2)
    check(113, r'直线', (s.diag(0,1,2)*M.hstack(e1,2*e1,3*e1)).rank(),0)
    check(114, r'得', 0*R(1,4)+4*R(3,4),3)
    F=lambda u,v:a*u*u+b*v
    check(115, r'恒定', (d(F(exp(x),1)-F(exp(x),cos(x)),x,2)).subs(x,0),b)
    check(116, r'积分', I(log(1+x),(x,0,1)),2*log(2)-1)
    F=x**3+y**3-3*x+3*y
    check(117, r'分母', -d(F,x)/d(F,y),(1-x*x)/(1+y*y))
    F=x*(x-1)*(x-2)
    check(118, r'相邻', s.Poly(d(F*d(F,x),x),x).count_roots(0,2),4)
    check(119, r'面积元', sqrt(1+sin(x)**2+cos(x)**2)*pi,sqrt(2)*pi)
    A=M.hstack(e1,2*e2,e1+4*e2)
    check(120, r'通解', A*M([2-t,2-2*t,2+t]),2*A*s.ones(3,1))
    check(121, r'缩放', (sqrt(6)*x)**2-(sqrt(3)*y)**2,6*x*x-3*y*y)
    check(122, r'移动', I(z,(z,0,1))+I(z-1,(z,1,2)),1)
    check(123, r'均方根', 2*I(x*x*exp(-x*x/2)/sqrt(2*pi),(x,0,oo)),1)
    check(202, r'两边', I(-2*x-1,(x,-1,0))+I(2*x-1,(x,0,1)),0)
    check(203, r'同号', I(1-cos(t),(t,0,x)),x-sin(x))
    check(204, r'特征根', ((2+3*s.I)**2-4*(2+3*s.I)+8).expand(),-5)
    check(205, r'增大', (t-(r+w))-(t+r-w),-2*r)
    check(207, r'对角线', s.diag(0,1,2)**2*s.ones(3,1),M([0,1,4]))
    check(209, r'截距', limit(x*s.asin(-3/x),x,oo),-3)
    check(210, r'导数', (d(sin(t),t)/d(t+exp(t),t)).subs(t,0),R(1,2))
    check(211, r'分部', I(t*exp(-2*t),(t,0,oo)),R(1,4))
    check(212, r'多出', d(x*y*exp(y)+y*y,y),x*(1+y)*exp(y)+2*y)
    check(213, r'消去', I(sin(x),(x,0,1)),1-cos(1))
    check(214, r'同步', M([[4,1,-2],[1,2,-1],[3,1,-1]])*M([3,3,6]),M([3,3,6]))
    check(215, r'两端', limit(I((x-t)**2*exp(t),(t,0,x))/x**3,x,0),R(1,3))
    check(220, r'一次项', (x-1)**2-(x+1)**2,-4*x)
    check(221, r'截距', s.solve(1+k,k),[-1])
    check(302, r'无上界', limit(t*t*(3+2*t),t,oo),oo)
    check(304, r'主项', limit((sin(t)-log(1+t))/t**2,t,0),R(1,2))
    check(307, r'空事件', 0*p,0)
    check(309, r'偶项', I(sin(x)**2-sin(x)**3,(x,-pi,pi)),pi)
    check(310, r'取', 2*(2*3+1)+2,16)
    check(311, r'平均', d(x*(1+exp(-x)),x).subs(x,1),1)
    check(314, r'平移', sum(w*(x+5-5)**2 for x,w in [(-2,R(1,2)),(1,R(1,4)),(3,R(1,4))]),R(9,2))
    check(316, r'反正切', I((1/(1+x*x)-1/(1+5*x*x))/4,(x,0,oo)),pi*(1-1/sqrt(5))/8)
    check(318, r'单调性', (limit(1/log(1+x)-1/x,x,0),limit(1/log(1+x)-1/x,x,oo)),(R(1,2),0))
    check(319, r'无界', limit(exp(-x)/(1-x),x,1,'-'),oo)

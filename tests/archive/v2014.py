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
    check(115, r'再展开', limit(t*(t*t*(exp(1/t)-1)-t-R(1,2)),t,oo),R(1,6))
    check(116, r'三次项', (2*v)**3+(2*u)*(2*v)**2+(2*u)**2*(2*v)+48,8*(v**3+u*v*v+u*u*v+6))
    H=(exp(2*u)-exp(-2*u))/4
    check(117, r'差为', (d(H,u,2)-4*H).simplify()==0 and H.subs(u,0)==0 and d(H,u).subs(u,0)==1)
    check(118, r'互为相反数', 2*pi*I((3*r*r+7)*(1-r*r)*r,(r,0,1)),4*pi)
    check(119, r'第二项', limit((1-cos(x*x/2))/x**2,x,0),0)
    check(120, r'BA\eta', M([[1,-2,3,-4],[0,1,-1,1],[1,2,0,-3]])*M([-1,2,3,1]),s.zeros(3,1))
    check(121, r'独立解', M([x,y,3])*e3.T*M([x,y,3]),3*M([x,y,3]))
    check(122, r'条件概率', R(1,4)/(1-R(3,4)),1)
    check(123, r'开平方', (sqrt(t)-sqrt(r))*(sqrt(t)+sqrt(r)),t-r)
    check(216, r'唯一实解', s.solve(y**3+3*y-4,y),[1])
    check(217, r'相反数', (x-y)/(x+y)+(y-x)/(y+x),0)
    check(219, r'不等号', I(-x,(x,0,R(1,2)))-I(-x/2,(x,0,1)),R(1,8))
    check(220, r'极限为', limit(r-log(1+n*r)/n,n,oo),r)
    check(221, r'整个圆盘', I(2*pi*r,(r,0,t)),pi*t**2)
    check(317, r'相减', d(exp(4*u),u)-4*exp(4*u),0)
    check(318, r'逐项求', d(x*x/(1-x),x,2),2/(1-x)**3)
    check(323, r'零相关', 1-R(2,3)**2,R(5,9))
    check(101, r'两端均为', tuple(limit(3+cos(1/x),x,j) for j in [oo,-oo]),(4,4))
    check(102, r'严格递减', -x*x-(-x),x*(1-x))
    check(103, r'半圆弧', I(sqrt(1-x*x),(x,-1,0)),pi/4)
    check(104, r'正交', tuple(I((x-2*sin(x))*v,(x,-pi,pi)) for v in [sin(x),cos(x)]),(0,0))
    check(105, r'每块', s.diag(M([[1,2],[3,6]]),M([[1,2],[3,6]])).rank(),2)
    V=a*e1+b*e2
    check(106, r'线性组合', a*(e1-a/(a*a+b*b)*V)+b*(e2-b/(a*a+b*b)*V),s.zeros(3,1))
    check(107, r'互斥', R(3,10)+R(1,2)*(1-R(3,5)),R(1,2))
    check(108, r'混合后', ((4+a*a+4+a*a)/2-a*a,R(4+4,4)),(4,2))
    check(109, r'法向量', M([x*x*(1-sin(y))+y*y*(1-sin(x))-z]).jacobian([x,y,z]).subs({x:1,y:0}),M([[2,-1,-1]]))
    check(110, r'奇性', I(2*(x-1),(x,0,1)),-1)
    check(111, r'漏掉', (t*exp(1)*1+t*exp(1)*(log(t)-log(exp(1)*t))).simplify(),0)
    check(112, r'圆面积', I(4*sin(x)**2,(x,0,2*pi)),4*pi)
    check(113, r'已有一负项', s.solve(4-x*x,x),[-2,2])
    check(114, r'平方样本', s.solve(c*I(2*x**3/(3*r*r),(x,r,2*r))-r*r,c),[R(2,5)])
    check(201, r'第二式要求', limit((1-cos(x*x))/x**4,x,0),R(1,2))
    check(204, r'平移', s.Integer(40)**R(3,2)/8,10*sqrt(10))
    check(205, r'绝对值非负', limit((x-s.atan(x))/(x*x*s.atan(x)),x,0),R(1,3))
    check(206, r'等号要求', (x-y)**2+2*x*y,x*x+y*y)
    check(209, r'上限值', I(1/(x*x+2*x+5),(x,-oo,-1)),pi/4)
    check(211, r'两项相消', coef(exp(2*(R(1,2)-x)*0)+R(1,2)+x+(R(1,2)-x)**2-R(7,4),1),0)
    check(212, r'法线与', M([-pi/2,1]).dot(M([1,pi/2])),0)
    check(213, r'同倍', I(3*x*(1+2*x-x*x),(x,0,1))/I(3*(1+2*x-x*x),(x,0,1)),R(11,20))
    check(301, r'固定误差', -r+abs(-r)/2,-r/2)
    check(303, r'从零积分', coef(s.atan(x),3),-R(1,3))
    check(308, r'卡方变量', ((x-y)/(sqrt(2)*r))**2/(z/r)**2,(x-y)**2/(2*z*z))
    check(309, r'逆需求', d(q*(10-q/4),q),10-q/2)
    check(310, r'上限', d(I(y-1/y,(y,1,t)),t),t-1/t)
    check(311, r'积分方向', I(x*exp(2*x),(x,0,-1)),(1-3*exp(-2))/4)
    check(312, r'换序后', I(y*exp(2*y*y),(y,0,1)),(exp(2)-1)/4)

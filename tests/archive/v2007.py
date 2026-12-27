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
    check(117, r'7/4', s.minimum(t*t-3*t+4,t,s.Interval(0,4)),R(7,4))
    check(118, r'3\pi', pi+I(2*r,(r,0,1),(x,0,2*pi)),3*pi)
    check(119, r'应用', d(-s.Function('f')(x),x,2),-d(s.Function('f')(x),x,2))
    check(120, r'三倍', d(3*x*exp(x**2),x).subs(x,0),3)
    check(121, r'唯一解', M([[1,1,1],[1,2,2],[1,4,4],[1,2,1]])*M([0,1,-1]),M([0,0,0,1]))
    check(122, r'法向', (eye(3)-M([1,-1,1])*M([[1,-1,1]]))**2,eye(3)+M([1,-1,1])*M([[1,-1,1]]))
    check(123, r'1/24', I(2-x-y,(y,R(3,2)-x,1),(x,R(1,2),1)),R(1,24))
    check(124, r'偏差', I(x*x/(2*t),(x,0,t))+I(x*x/(2*(1-t)),(x,t,1))-(2*t+1)**2/16,(4*t*t-4*t+5)/48)
    check(217, r'sqrt2', log(sin(pi/4)+cos(pi/4)),log(2)/2)
    check(218, r'乘四', pi*I(4*x*exp(-x/s.E),(x,0,oo)),4*pi*s.E**2)
    check(219, r'斜率', d(R(2,3)*(t**R(3,2)-1),t),sqrt(t))
    check(220, r'一、二阶', (d(sin(x)-x,x).subs(x,0),d(sin(x)-x,x,2).subs(x,0)),(0,0))
    check(222, r'2/3', 4*I(x*x+y*y,(y,0,1-x),(x,0,1)),R(2,3))
    check(317, r'16', coef((1+x/2-x**2/16)*(1+log(1+x/2-x**2/16)),2),0)
    check(320, r'-1/6', 1/(x*x-3*x-4).subs(x,1),-R(1,6))
    check(101, r'三', limit(log((1+t**2)/(1-3*t))/t,t,0),3)
    check(102, r'有限奇点', (limit(log(1+exp(x)),x,-oo),limit(log(1+exp(-x)),x,oo)),(0,0))
    check(103, r'pi/8', 3*pi/8-pi/2,-pi/8)
    check(104, r'差商', limit(((a+b*x+c*x**2)-(a-b*x+c*x**2))/x,x,0),2*b)
    check(105, r'第二次', tuple((i-R(3,2))**2 for i in [1,2,3]),(R(1,4),R(1,4),R(9,4)))
    check(106, r'纵坐标', I(1,(x,-t,r)),r+t)
    check(107, r'秩', M([[1,0,-1],[-1,1,0],[0,-1,1]]).rank(),2)
    check(108, r'正交相似', (3*eye(3)-s.ones(3)).eigenvals(),s.diag(3,0,3).eigenvals())
    check(109, r'前四次', s.binomial(4,1)*p*(1-p)**3*p,4*p**2*(1-p)**3)
    check(110, r'协方差', (R(1,2)*R(1,2)+R(1,2)*R(-1,2),R(1,4)+R(3,4)),(0,1))
    check(111, r'1/b', I(t*exp(t),(t,1/r,1)),(1-1/r)*exp(1/r))
    check(112, r'对调', d(t**y+y**x,y),t**y*log(t)+x*y**(x-1))
    check(113, r'单根', d(-x*exp(x),x,2)-4*d(-x*exp(x),x)+3*(-x*exp(x)),2*exp(x))
    check(114, r'线性', 8*sqrt(3)*I(y,(y,0,t-x),(x,0,t)),4*sqrt(3)*t**3/3)
    check(115, r'自由', all((M(5,5,lambda i,j:int(j==i+1))**j).rank()==max(5-j,0) for j in range(7)))
    check(116, r'带外', 1-2*I(1-x-a,(x,0,1-a)),1-(1-a)**2)
    check(202, r'可去', tuple(limit(tan(x)*(exp(1/x)+s.E)/(exp(1/x)-s.E),x,0,j) for j in ('-','+')),(0,0))
    check(207, r'正横轴', t/sqrt(t*t),1)
    check(208, r'原次序', I(1-sin(x),(x,pi/2,pi)),pi/2-1)
    check(211, r'1/2', coef(tan(x)-sin(x),3),R(1,2))
    check(212, r'倒数', 1/(1-sqrt(2)),-1-sqrt(2))
    check(213, r'5+2', all(d(1/(2*x+3),x,j).subs(x,1)==(-2)**j*fac(j)/5**(j+1) for j in range(6)))
    check(215, r'缩放', x*d(y/x,x)+y*d(y/x,y),0)
    check(301, r'1/2', limit(log(1+2*t)/2/t,t,0),1)
    check(305, r'1/3', R(2*20,160-2*20),R(1,3))
    check(311, r'不同极限', (cos(2*n*pi),cos((2*n+1)*pi)),(1,-1))
    check(314, r'代回', (y/x-(y/x)**3/2).subs(y,0),0)

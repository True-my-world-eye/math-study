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
    check(101, r'一次项', limit(((exp(2*x)-1)/x-2)/x,x,0),2)
    check(102, r'梯度', M([3,4]).normalized().dot(M([0,1])),R(4,5))
    check(103, r'三阶', d(sin(x)/(1+x*x),x,3).subs(x,0),-7)
    check(104, r'取样', summ(1/(2*n),(k,1,2*n)),1)
    check(105, r'平面', (x+y)**2+(y+z)**2-(z-x)**2,2*(x+y)*(y+z))
    check(106, r'投影', M([3,1,2]).dot(e2)*e2,M([3,1,2]).dot(2*e2)/4*(2*e2))
    A=M([[0,1],[0,0]]);B=2*eye(2)+A
    check(107, r'消去', M.vstack(A.row_join(B*A),s.zeros(2).row_join(A*A.T)).rank(),2*A.rank())
    check(108, r'分母', x/(x+y)-y/(x+y),(x-y)/(x+y))
    check(109, r'方差', (n*x*x+n*y*y+2*n*r*x*y)/n**2,(x*x+y*y+2*r*x*y)/n)
    check(110, r'第一类', (11-10)/sqrt(R(4,16)),2)
    check(111, r'平移', I(1/(x*x+2*x+2),(x,-1,oo)),pi/2)
    check(112, r'切线', (d(4*(t-1)*exp(t)+t*t,t)/d(2*exp(t)+t+1,t)).subs(t,0),0)
    F=x**(-2)
    check(113, r'常数', (s.simplify(x*x*d(F,x,2)+x*d(F,x)-4*F),F.subs(x,1),d(F,x).subs(x,1)),(0,1,-2))
    check(114, r'变号', -2*pi*2,-4*pi)
    A=M([[2,0,0],[0,R(1,2),R(3,2)],[0,-R(1,4),R(9,4)]])
    check(115, r'沿第二列', sum(A.cofactor(i,1) for i in range(3)),R(3,2))
    check(116, r'条件红球', (R(1,2)*R(4,7)-R(1,4))/R(1,4),R(1,7))
    check(117, r'通分', limit(2*exp(x*x)/exp(x)+1/(exp(x)-1)-1/sin(x),x,0),R(3,2))
    check(118, r'裂项', summ((-1)**(n+1)/(n*(n+1)),(n,1,oo)),-1+2*log(2))
    check(119, r'比较', max(abs(z-50) for z in (12,66)),38)
    check(120, r'约去', -4*I(1/(1+4*t*t),(t,0,oo)),-pi)
    A=M([[a,1,-1],[1,a,-1],[-1,-1,a]])
    check(121, r'可逆', ((a+2)*eye(3)-A)*M([1,1,-1]),s.zeros(3,1))
    check(122, r'缩放', 2*R(5,4)/5,R(1,2))
    check(201, r'比值', limit((exp(t**3)-1)/t**3,t,0)/4,R(1,4))
    check(203, r'相反', 2*pi*(5*2+10*(-3)),-40*pi)
    check(204, r'较小根', (2*s.E-2*s.E*log(2*s.E)).expand(),-2*s.E*log(2))
    check(205, r'系数', coef(1/cos(2*x),2),2)
    A=e1*e1.T;B=e1*e2.T
    check(209, r'正交补', (A.T.nullspace()==B.T.nullspace(),A.nullspace()!=B.nullspace()),(True,True))
    A=M([[1,0,-1],[2,-1,1],[-1,2,-5]]);P=eye(3)+e2*e1.T;Q=P.T
    check(210, r'结合律', P*(A*Q),(P*A)*Q)
    check(211, r'偶性', I(2*x*exp(-t*x*x),(x,0,oo)),1/t)
    check(213, r'额外', (log(z)-2*x/(1+4*x*x*y*y)).subs({x:0,z:1}),0)
    check(214, r'同一公式', I(sin(x/2),(x,1,4)),2*(cos(R(1,2))-cos(2)))
    check(215, r'衰减', s.simplify((-R(1,2)+sqrt(3)*s.I/2)**3),1)
    check(216, r'三次项', M([[x,x,1,3*x],[1,x,2,-1],[2,1,x,1],[2,-1,1,x]]).det().expand().coeff(x,3),-7)
    check(218, r'余项', limit(x*x/(1+x)-(x-1),x,-oo),0)
    check(219, r'分段', d(x*x/6-x,x)*sqrt(x),sqrt(x)*(x-3)/3)
    check(220, r'截距', limit(1+x**6/3-x*d(1+x**6/3,x),x,oo),-oo)
    check(221, r'镜像', x*y+x*(-y),0)
    check(222, r'互异', (x*eye(3)-M([[2,1,0],[1,2,0],[1,a,2]])).det(),(x-2)*(x-1)*(x-3))
    check(306, r'模平方', M([1,1,1,k]).dot(M([1,1,1,k])),3+k*k)
    check(309, r'相关系数', (p*r*t/n)/(sqrt(r*r/n)*sqrt(t*t/n)),p)
    check(310, r'得', s.solve((1-x)/2-R(4,8),x),[0])
    check(311, r'余弦', d(sin(exp(-sqrt(x))),x).subs(x,1),-cos(exp(-1))/(2*s.E))
    check(312, r'右段', I(x/sqrt(x*x-9),(x,3,5)),4)
    check(313, r'原积分', I(pi*(1-x)*sin(pi*x)**2,(x,0,1)),pi/4)
    check(314, r'从一', (x+1)*(x+2)/2-x*(x+1)/2,x+1)
    check(317, r'跳跃', limit((1+t)**(1/t),t,0),s.E)
    check(318, r'两支', d(2*log(t)+(t-1)**2/(2*t*t),t),(2*t-1)*(t+1)/t**3)
    check(319, r'上限', I((exp(t)-1)*exp(t)/4,(t,0,r*r)),(exp(r*r)-1)**2/8)
    check(320, r'调和', limit(n/(n+1),n,oo),1)

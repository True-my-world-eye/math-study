"""Examine selected results in all 72 additional written exercises.

Run after npm run content:check. No expression from authored content is executed.
Each case matches question data and published conclusions before recomputation.
A proof case can check key identities and examples, not the logic of a proof.
"""
from itertools import combinations
from math import comb
from fractions import Fraction as F

import mpmath as mp
import sympy as s
from scipy import stats

from check_methods import by_id, case, checked, close


def equal(left, right):
    assert s.simplify(left-right) == 0, (left, right)


def functions():
    x, y, z = s.symbols('x y z', real=True)
    case('c32-1', 'x/(1+x)', r'(-1,+\infty)', r'(0,+\infty)', r'(-\infty,1]', '[0,1)')
    g = x/(x+1)
    assert s.solve_univariate_inequality(2-g >= 1, x, relational=False) == s.Interval.open(-1, s.oo)
    assert s.limit(g, x, -1, dir='+') is -s.oo and s.limit(g, x, s.oo) == 1
    assert s.limit(g, x, 0) == 0 and s.diff(g, x).simplify() == 1/(x+1)**2
    case('c32-2', r'\arcsin(\sin 2x)', r'\pi-2x', r'2x-2\pi', r'\pi/4+k\pi/2')
    for i in range(-96, 97):
        a = mp.pi*i/24
        b = a-mp.pi*(i//24)
        close(mp.asin(mp.sin(2*a)), 2*b if b <= mp.pi/4 else mp.pi-2*b if b <= 3*mp.pi/4 else 2*b-2*mp.pi)
    case('c32-3', r'x+\ln x', '1/2', '1/8', '1/16')
    # Use the independent explicit inverse W(exp(y)) around y=1.
    for n, expected in enumerate([1, F(1, 2), F(1, 8)]):
        close(mp.diff(lambda t: mp.lambertw(mp.exp(t)), 1, n), mp.mpf(expected.numerator)/expected.denominator)

    case('c33-1', 'x^2+4x+7', '3/(2\\lvert x\\rvert)', '3/2', '-3/2')
    for sign in (-1, 1):
        equal(s.limit(x*(s.sqrt(x*x+4*x+7)-sign*(x+2)), x, sign*s.oo), sign*s.Rational(3, 2))
    case('c33-2', r'\int_0^{x^2}(1-\cos t)', '1/6', r'\alpha=6')
    assert (x**2-s.sin(x**2)).as_leading_term(x) == x**6/6
    case('c33-3', r'x+x^2\sin(1/x)', r'f(x)\sim x', '导数之商无极限')
    q = x+x**2*s.sin(1/x)
    equal(s.limit(q/x, x, 0), 1)
    for i in range(1, 12):
        equal(s.diff(q, x).subs(x, 1/(i*s.pi)), 2*(i % 2))

    case('c34-1', '(x^2-1)/(x-1)', 'a=2,b=1', 'x=5/2')
    line = s.cancel((x**2-1)/(x-1))
    assert line.subs(x, 1) == 2 and line.subs(x, 2)-2 == 1
    assert s.solve(line-s.Rational(7, 2), x) == [s.Rational(5, 2)]
    case('c34-2', '负半轴等于', r'\lvert x\rvert', '-1,1')
    assert [s.limit(s.Abs(x)/x, x, 0, dir=d) for d in '-+'] == [-1, 1]
    case('c34-3', r'2x\sin(1/x)-\cos(1/x)', 'a=0', '不能二阶可导')
    equal(s.diff(q-x, x), 2*x*s.sin(1/x)-s.cos(1/x))
    equal(s.limit((q-x)/x, x, 0), 0)
    case('c35-1', r'y=\ln x', 'c=e-1', r'\ln(e-1)+(x-e+1)/(e-1)')
    equal(s.diff(s.log(x), x).subs(x, s.E-1), (s.log(s.E)-s.log(1))/(s.E-1))
    case('c35-2', 'x^4-4x^3', '-27', '(2,-16)', '-24')
    f = x**4-4*x**3
    assert s.solve(f.diff(x)) == [0, 3] and s.solve(f.diff(x, 2)) == [0, 2]
    assert [f.subs(x, j) for j in (3, 2)] == [-27, -16] and f.diff(x, 3).subs(x, 0) == -24
    case('c35-3', 'f(0)=f(2)=0', r'\min(x,2-x)', '处处严格小于一')
    # Equality would force the peak of the tent and incompatible one-sided slopes.
    tent = 1-s.Abs(x-1)
    assert [s.limit(tent.diff(x), x, 1, dir=d) for d in '-+'] == [1, -1]
    assert s.maximum(tent, x, s.Interval(0, 2)) == 1

    case('c36-1', '1.02^{1.02}', r'\approx1.02', '偏小')
    assert mp.power('1.02', '1.02') > mp.mpf('1.02') and s.diff(x**x, x).subs(x, 1) == 1
    case('c36-2', '(x^2-2x+5)/(x-1)', 'y=x-1', '-4', '无拐点')
    f = (x*x-2*x+5)/(x-1)
    equal(f-x+1, 4/(x-1))
    assert s.solve(f.diff(x)) == [-1, 3] and [f.subs(x, i) for i in [-1, 3]] == [-4, 4]
    equal(f.diff(x, 2), 8/(x-1)**3)
    case('c36-3', 'x^{1/x}', 'e^{1/e}', '(1,1)')
    g = s.log(x)/x
    assert s.solve(g.diff(x)) == [s.E] and g.subs(x, 1) == 0
    assert s.limit(g, x, s.oo) == 0 and s.limit(g, x, 0, dir='+') == -s.oo


def calculus():
    x, y, t, a, b, c = s.symbols('x y t a b c', real=True)
    case('c37-1', 'n^2-k^2', r'\pi/4')
    close(mp.quad(lambda v: mp.sqrt(1-v*v), [0, 1]), mp.pi/4)
    case('c37-2', '1/(n+k)', r'\ln2', 'n=500', '1/(2n)')
    for n in (1, 8, 499, 500, 1000):
        assert 0 < mp.log(2)-(mp.harmonic(2*n)-mp.harmonic(n)) < mp.mpf('.5')/n
    case('c37-3', r'\frac{2k-1}{n^2}', 'e-1')
    close(mp.quad(lambda v: 2*v*mp.exp(v*v), [0, 1]), mp.e-1)
    case('c38-1', 'y/x+(y/x-1)^2', 'y=x', '1/(\\ln x-1)', '(0,e)')
    for f, v in [(x, 1), (x*(1-1/(s.log(x)-1)), 2)]:
        equal(f.diff(x), f/x+(f/x-1)**2)
        equal(f.subs(x, 1), v)
    case('c38-2', "y'''+4y'", r'1+2\cos2x+\sin2x', '无穷多解')
    f = 1+2*s.cos(2*x)+s.sin(2*x)
    assert [f.diff(x, i).subs(x, 0) for i in range(3)] == [3, 2, -8]
    equal((f+c).diff(x, 3)+4*(f+c).diff(x), 0)
    case('c38-3', "y^{(4)}-4y'''", '1-x+x^2/2-x^3/6', 'y^{(4)}(0)=-1')
    f = s.exp(x)*(1-x+x*x/2-x**3/6)
    equal(sum((-1)**i*comb(4,i)*f.diff(x, i) for i in range(5)), 0)
    assert [f.diff(x, i).subs(x, 0) for i in range(5)] == [1, 0, 0, 0, -1]

    case('c39-1', '4-x^2-y^2', '1\\le r<2', 'x^2+y^2=2', r'1+\ln2')
    f = s.log(4-x)+s.sqrt(x-1)
    assert s.solve(f.diff(x)) == [2] and s.limit(f, x, 4, dir='-') == -s.oo
    equal(f.subs(x, 2), 1+s.log(2))
    case('c39-2', '3-x^2', '8/3', '4/3')
    assert s.integrate(2*s.sqrt(y-1), (y, 1, 2)) == s.Rational(4, 3)
    equal(s.integrate(2-2*x*x, (x, -1, 1)), s.Rational(8, 3))
    case('c39-3', 'x^2+y^2\\le2x', r'\pi/2-1')
    # Vertical slicing over the two disks, independent of the polar solution.
    close(mp.quad(lambda u: mp.sqrt(2*u-u*u)+mp.sqrt(1-u*u)-1, [0, 1]), mp.pi/2-1)

    def curvature(xx, yy):
        p, q = xx.diff(t), yy.diff(t)
        return s.trigsimp((p*q.diff(t)-q*p.diff(t))**2/(p*p+q*q)**3)
    case('c40-1', r'3\cos t', '4/3', '9/2')
    k = curvature(3*s.cos(t), 2*s.sin(t))
    equal(k.subs(t, 0), s.Rational(9, 16))
    equal(k.subs(t, s.pi/2), s.Rational(4, 81))
    case('c40-2', r'e^t\cos t', r's+\sqrt2', r'\sqrt2(e^t-1)')
    xx, yy = s.exp(t)*s.cos(t), s.exp(t)*s.sin(t)
    length = s.integrate(s.sqrt((xx.diff(t)**2+yy.diff(t)**2).trigsimp()), (t, 0, x))
    equal((length+s.sqrt(2))**2*curvature(xx, yy).subs(t, x), 1)
    case('c40-3', 'x=t^3', 'y=x^2', '原点曲率为 $2$')
    assert s.limit(curvature(t**3, t**6), t, 0) == 4

    case('c41-1', 'e^{x-2y}+xy', 'x^2/2-xy+2y^2', '混合偏导为 $-1$')
    f = s.exp(x-2*y)+x*y
    assert f.diff(x,y).subs({x: 0, y: 0}) == -1
    equal(f.subs({x: t*x, y: t*y}).series(t, 0, 3).removeO().subs(t, 1), 1+x-2*y+x*x/2-x*y+2*y*y)
    case('c41-2', 'ln(1+x+y)-x-y', 'a=-1/2', 'b=-1', 'c=-1/2')
    residual = s.log(1+t*(x+y))-t*(x+y)-t*t*(a*x*x+b*x*y+c*y*y)
    terms = s.Poly(residual.series(t, 0, 3).removeO().coeff(t, 2), x, y)
    assert s.solve(terms.coeffs(), [a,b,c]) == {a: -s.Rational(1, 2), b: -1, c: -s.Rational(1, 2)}
    case('c41-3', '2(x-y)y^2', '(a-1)y^4', '严格极小值点', '原点无极值')
    f = (x-y)**2+2*(x-y)*y*y+a*y**4
    equal(f-(x-y+y**2)**2, (a-1)*y**4)
    equal(f.subs(x, y-y*y), (a-1)*y**4)
    equal(f.subs(y, 0), x*x)

    case('c42-1', r'n^{-\alpha}', '1-(N+1)', r'\alpha=-1/2')
    k, n = s.symbols('k n', positive=True, integer=True)
    equal(s.summation(k**2-(k+1)**2, (k,1,n)), 1-(n+1)**2)
    close(mp.fsum(mp.sqrt(i)-mp.sqrt(i+1) for i in range(1, 101)), 1-mp.sqrt(101))
    case('c42-2', 'a_n x^n/n', '(k-1)/[k(2k-1)]', '(-1,1)')
    assert s.limit(k*(1/k-1/(2*k-1)), k, s.oo) == s.Rational(1, 2)
    assert s.limit((2/n)**(1/n), n, s.oo) == 1
    case('c42-3', '1-4x', '70', '[-1/4,1/4)')
    series = (1/s.sqrt(1-4*x)).series(x, 0, 9)
    assert all(series.coeff(x, i) == comb(2*i,i) for i in range(9))
    assert all(F(comb(2*i,i),4**i) > F(comb(2*i+2,i+1),4**(i+1)) for i in range(50))
    case('c43-1', 'x^6/6!', '3/5040')
    assert mp.e/mp.factorial(7) < mp.mpf('0.001')
    case('c43-2', '(-1)^{k-1}x^k/k', '1/(n+1)', r'\ln2')
    for v in [mp.mpf('.4'), mp.mpf('1')]:
        for i in range(1, 16):
            r = mp.log1p(v)-mp.fsum((-1)**(j-1)*v**j/j for j in range(1, i+1))
            close(r, (-1)**i*mp.quad(lambda u: u**i/(1+u), [0, v]))
            assert abs(r) <= v**(i+1)/(i+1)
    case('c43-3', 'e^{-1/x^2}', r'-z^2P_n', r'\{0\}')
    for i in range(6):
        f = s.exp(-1/x**2).diff(x, i)
        assert s.limit(f/x, x, 0, dir='+-') == 0


def applications():
    x, y, t, q = s.symbols('x y t q', positive=True)
    case('c44-1', 'z^2-x^2-y^2=1', r'1\le x^2+y^2\le5', r'x^2+y^2\le3')
    r = s.symbols('r', real=True)
    for z2, low, high in [(r*r-1,1,s.sqrt(5)), (r*r+1,0,s.sqrt(3))]:
        assert s.reduce_inequalities([r>=0, z2>=0, z2<=4], r).as_set() == s.Interval(low, high)
    case('c44-2', r'z=4t', r'40\pi^2', r'16\pi/3')
    ds = s.sqrt(sum(z.diff(t)**2 for z in [3*s.cos(t), 3*s.sin(t),4*t]).trigsimp())
    mass = s.integrate(4*t*ds, (t,0,2*s.pi))
    equal(mass, 40*s.pi**2)
    equal(s.integrate(16*t*t*ds, (t,0,2*s.pi))/mass, 16*s.pi/3)
    case('c44-3', 'x^2+y^2+z^2=4', r'3\sqrt3\pi', r'-6\pi')
    xx, yy = s.sqrt(3)*s.cos(t), -s.sqrt(3)*s.sin(t)
    ds = s.sqrt((xx.diff(t)**2+yy.diff(t)**2).trigsimp())
    equal(s.integrate(xx**2*ds,(t,0,2*s.pi)),3*s.sqrt(3)*s.pi)
    equal(s.integrate(xx*yy.diff(t)-yy*xx.diff(t),(t,0,2*s.pi)),-6*s.pi)

    case('c45-1', 'e^{-x}', '=(R+1)e^{-R}')
    equal(s.integrate(s.exp(-x),(y,0,x),(x,t,s.oo)),(t+1)*s.exp(-t))
    case('c45-2', '(1+x+y)^{-p}', 'p>2', '1/[(p-1)(p-2)]')
    v = s.symbols('v', positive=True)
    equal(s.integrate((1+x+y)**(-v-2),(y,0,s.oo),(x,0,s.oo)),1/(v*(v+1)))
    assert s.integrate((1+x+y)**(-2),(y,0,s.oo),(x,0,s.oo)) == s.oo
    case('c45-3', 'e^{-ax^2-y^2/a}', r'J(a)=\pi/4', r'\sqrt\pi/2')
    for a in (mp.mpf('.1'), mp.mpf(1), mp.mpf(17)):
        close(mp.quad(lambda u: mp.exp(-a*u*u), [0,mp.inf])*mp.quad(lambda u: mp.exp(-u*u/a), [0,mp.inf]), mp.pi/4)
    case('c46-1', '120-4p', '20-10e^{-t}', r't=\ln2')
    price = 20-10*s.exp(-t)
    equal(price.diff(t), ((120-4*price)-(20+price))/5)
    assert price.subs(t, 0) == 10 and s.solve(price-15, t) == [s.log(2)]
    case('c46-2', '0.4Y-0.1K', r't=20\ln2', '5\\cdot20=100')
    root = 20-10*s.exp(-t/20)
    capital = root**2
    equal(capital.diff(t), 2*root-capital/10)
    assert capital.subs(t,0)==100 and capital.subs(t,20*s.log(2))==225
    assert s.limit(5*root,t,s.oo)==100
    case('c46-3', 'C(1)=6', 'L(4)=68-32-8=28')
    cost = 2*q**2+4*s.sqrt(q)
    equal(cost.diff(q), cost/(2*q)+3*q)
    profit = 17*q-cost
    assert cost.subs(q,1)==6 and profit.subs(q,4)==28 and profit.diff(q).subs(q,4)==0
    equal(profit.diff(q,2), -4+1/(q*s.sqrt(q)))


def algebra():
    a, b, t = s.symbols('a b t', real=True)
    mat, eye, vec = s.Matrix, s.eye, lambda *w: s.Matrix(w)
    case('l12-1', 'a_{n,1}=b', 'a^n+(-1)^{n-1}b^n', '4,6,8')
    for n in range(3,10):
        matrix = a*eye(n)+mat(n,n,lambda i,j:b*int(int(j)==(int(i)+1)%n))
        equal(matrix.det(method='berkowitz'),a**n+(-1)**(n-1)*b**n)
    case('l12-2', 'x+4y+9z=b', '13-b', 'b=13', 'x=-1/2')
    solution = mat([[1,1,1],[1,2,3],[1,4,9]]).inv()*vec(1,4,b)
    equal(solution[1],13-b)
    assert solution.subs(b,13)==vec(-s.Rational(1,2),0,s.Rational(3,2))
    case('l12-3', r'\operatorname{diag}(1,t,t)', '(1,1/t,0)', 'r(A,b)=2', '无解')
    matrix = s.diag(1,t,t)
    assert matrix.inv()*vec(1,1,0)==vec(1,1/t,0)
    singular = matrix.subs(t,0)
    assert singular.rank()==1 and singular.row_join(vec(1,1,0)).rank()==2

    case('l13-1', '3/5,4/5', '(-4/5,3/5)', '(11/5,2/5)')
    Q = mat([[3,-4],[4,3]])/5
    assert Q.det()==1 and Q.T*Q==eye(2) and Q.inv()*vec(1,2)==vec(11,2)/5
    case('l13-2', '(1,2,2)^T/3', '(7/3,-4/3,-4/3)', '二重')
    u = vec(1,2,2)/3
    H = eye(3)-2*u*u.T
    assert H.T*H==eye(3) and H.eigenvals()=={-1:1,1:2}
    assert H**2027*vec(3,0,0)==vec(7,-4,-4)/3
    case('l13-3', '(AB)^{2026}', '(AB)^{2026}=-I', 'A^{-1}(AB)A=BA')
    A, B = s.diag(1,-1), mat([[0,1],[1,0]])
    assert A*B!=B*A and (A*B)**2026 == -eye(2)
    assert A.inv()*(A*B)*A==B*A

    case('l14-1', '1&1&3&0', '(-1,-2,1,0)', '(1,-1,0,1)')
    A = mat([[1,1,3,0],[0,1,2,1],[1,2,5,1]])
    assert A.rref()[1]==(0,1) and A.nullspace()==[vec(-1,-2,1,0),vec(1,-1,0,1)]
    case('l14-2', 'x_1+x_2=b', '若 $b=3$', '(1,b-1,0,3-b)', '(-1,1,1,-1)')
    A = mat([[1,0,1,0],[0,1,0,1]])
    assert A.col_join(mat([[1]*4])).rank()==2
    A = A.col_join(mat([[1,1,0,0]]))
    assert A.rank()==3 and A*(vec(1,b-1,0,3-b)+t*vec(-1,1,1,-1)) == vec(1,2,b)
    case('l14-3', '1&1&0&1', '(-1,1,-1,0)', '(-1,0,-1,1)', '最大秩仍为 $2$')
    A = mat([[1,1,0,1],[0,1,1,1]])
    u,v = vec(-1,1,-1,0),vec(-1,0,-1,1)
    B = mat.hstack(u,v,-u-v)
    assert A.rank()==B.rank()==2 and A*B==s.zeros(2,3) and B*vec(1,1,1)==s.zeros(4,1)


def probability():
    case('p13-1', '0.20,0.13,0.18', '0.23,0.42,0.27,0.08', '1.20')
    # Recover all eight disjoint cells independently.
    abc = 8
    ab,ac,bc = 20-abc,13-abc,18-abc
    a,b,c = 40-ab-ac-abc,50-ab-bc-abc,30-ac-bc-abc
    none = 100-sum([a,b,c,ab,bc,ac,abc])
    freq = [none,a+b+c,ab+ac+bc,abc]
    assert min(a,b,c,ab,ac,bc,abc,none)>=0 and freq==[23,42,27,8]
    assert sum(i*p for i,p in enumerate(freq))==120
    case('p13-2', '3$ 红 $5$ 白', '2/7', '9/8')
    dist = [sum(i<3 for i in r) for r in combinations(range(8),3)]
    assert [dist.count(i) for i in range(4)]==[10,30,15,1]
    assert F(sum(dist),len(dist))==F(9,8) and F(sum(i>=2 for i in dist),len(dist))==F(2,7)
    case('p13-3', '5$ 红 $4$ 白', '5/9', '1/7,4/7,2/7', '5/18')
    pairs = [(sum(j<2 for j in r),sum(2<=j<4 for j in r)) for r in combinations(range(9),5)]
    ys = [y for x,y in pairs if x==1]
    assert F(len(ys),len(pairs))==F(5,9)
    assert [F(ys.count(i),len(ys)) for i in range(3)]==[F(1,7),F(4,7),F(2,7)]
    assert F(sum(y==2 for x,y in pairs),len(pairs))==F(5,18)

    case('p14-1', '0.1,0.2,0.3,0.4', '3/7', '4/7', '2/3', '不独立')
    assert F(3,3+4)==F(3,7) and F(4,2+4)==F(2,3) and 4*10!=7*6
    x,y,u,t = s.symbols('x y u t', positive=True)
    case('p14-2', '0<y<x<1', '1/x', '(1/4)/(1/2)=1/2', '(1/4)/(3/4)=1/3')
    assert 2/s.integrate(2,(y,0,x))==1/x
    equal(s.integrate(1/x,(y,0,s.Rational(1,4))).subs(x,s.Rational(1,2)),s.Rational(1,2))
    equal(s.integrate(1/(1-y),(x,s.Rational(3,4),1)).subs(y,s.Rational(1,4)),s.Rational(1,3))
    case('p14-3', '8xy', 'u^2', '独立', '原变量却不独立')
    joint = (8*x*y).subs(y,u*x)*x
    assert s.integrate(joint,(x,0,1),(u,0,1))==1
    equal(s.integrate(joint,(x,0,1))*s.integrate(joint,(u,0,1)),joint)
    equal(s.integrate(8*x*y,(y,0,u*x),(x,0,1)),u*u)

    def maximum(likelihood, at):
        score = s.cancel(likelihood.diff(t)/likelihood)
        assert s.solve(score,t)==[at] and score.diff(t).subs(t,at)<0
    case('p15-1', '2,1,5', 's/8', '5)/(1+2+5)=1', '最大似然估计值不存在')
    poisson = s.prod(s.exp(-t*h)*(t*h)**k/s.factorial(k) for h,k in [(1,2),(2,1),(5,5)])
    maximum(poisson,1)
    assert s.exp(-8*t).diff(t).is_negative
    case('p15-2', '1,2,3', '3/14', '5/14')
    observed = s.prod(t*s.exp(-t*j) for j in (1,2,3))*s.integrate(t*s.exp(-t*x),(x,4,s.oo))**2
    maximum(observed,s.Rational(3,14))
    maximum(observed*t*t,s.Rational(5,14))
    case('p15-3', '3$ 个超过', r'-\ln(0.3)/2', '0.6020', '没有有限最大点')
    maximum(t**3*(1-t)**7,s.Rational(3,10))
    close(mp.exp(-2*mp.mpf('.6020')),mp.mpf('.3'),1e-5)
    assert (1-s.exp(-2*t)).diff(t).is_positive


def intervals():
    def quantile(dist, p, expected):
        assert round(dist.ppf(p),len(expected.split('.')[1]))==float(expected)
    def endpoints(lo,hi,want,places):
        assert (round(lo,places),round(hi,places))==want

    case('p16-1', '1.96', '49', r'[1.020,\ 4.980]')
    assert 2*1.96*(50/49)**.5<4<2*1.96*(50/48)**.5
    d=1.96*(50/49)**.5
    endpoints(3-d,3+d,(1.020,4.980),3)
    case('p16-2', '2.1199', '[0.3754,5.6246]', '[-5.6246,-0.3754]')
    quantile(stats.t(16),.975,'2.1199')
    interval=stats.t.interval(.95,16,loc=3,scale=(((8-1)*4+(10-1)*9)/16*(1/8+1/10))**.5)
    endpoints(*interval,(.3754,5.6246),4)
    case('p16-3', '2.3646', '[0.6640,2.3360]')
    quantile(stats.t(7),.975,'2.3646')
    endpoints(*stats.t.interval(.95,7,loc=1.5,scale=8**-.5),(.6640,2.3360),4)
    case('p17-1', '2.17973,17.53455', '[1.825,14.681]', '[1.351,3.832]')
    lo,hi=stats.chi2.interval(.95,8)
    endpoints(lo,hi,(2.17973,17.53455),5)
    endpoints(32/hi,32/lo,(1.825,14.681),3)
    endpoints((32/hi)**.5,(32/lo)**.5,(1.351,3.832),3)
    case('p17-2', '3.94030,18.30704', '[2.185,10.152]', '平方和为 $30$')
    endpoints(*stats.chi2.interval(.9,10),(3.94030,18.30704),5)
    endpoints(40/18.30704,40/3.94030,(2.185,10.152),3)
    assert 40-10*(3-2)**2==30
    case('p17-3', '0.183106,4.072131', '[0.9823,21.8453]', '[0.04578,1.01803]')
    endpoints(*stats.f.interval(.95,6,10),(.183106,4.072131),6)
    endpoints(4/4.072131,4/.183106,(.9823,21.8453),4)
    endpoints(.183106/4,4.072131/4,(.04578,1.01803),5)
    case('p18-1', '15.5073', '3.876825', 'G_8(7.75365)')
    quantile(stats.chi2(8),.95,'15.5073')
    assert stats.chi2.sf(8*5/2,8)<.05 and 15.5073/4==3.876825 and 2*3.876825==7.75365
    case('p18-2', '3.2172', '4>3.2172', '不能拒绝')
    quantile(stats.f(6,10),.95,'3.2172')
    endpoints(*stats.f.interval(.95,6,10),(.1831,4.0721),4)
    assert .025<stats.f.sf(4,6,10)<.05
    case('p18-3', '0.30451', '0.25<0.30451', '3.284')
    quantile(stats.f(8,12),.05,'0.30451')
    quantile(stats.f(12,8),.95,'3.284')
    assert stats.f.cdf(.25,8,12)<.05
    close(stats.f.cdf(.25,8,12),stats.f.sf(4,12,8),1e-13)


if __name__=='__main__':
    if not __debug__:
        raise RuntimeError('复核需要启用 Python 断言')
    for check in [functions,calculus,applications,algebra,probability,intervals]:
        old=len(checked)
        check()
        print(check.__name__,len(checked)-old,flush=True)
    expected={f'{subject}{n}-{i}' for subject,start,end in [('c',32,46),('l',12,14),('p',13,18)]
              for n in range(start,end+1) for i in range(1,4)}
    assert expected==checked and expected<=by_id.keys()
    print('已独立核对',len(checked),'道新增专题题的指定结论')

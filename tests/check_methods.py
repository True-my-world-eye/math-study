"""Independent spot checks for multi-step exercises. Run after npm run content:check.

Match the problem and the published conclusion before verifying the result.
Expressions in the book are never passed to eval or a CAS parser.
"""
from fractions import Fraction as F
from itertools import combinations, product
from pathlib import Path
import json
import re

import mpmath as mp
import sympy as sp

mp.mp.dps = 38
ROOT = Path(__file__).resolve().parents[1]
questions = json.loads((ROOT / '.generated/methods.json').read_text(encoding='utf8'))['questions']
by_id = {row['id'][2:]: row for row in questions}
checked = set()


def case(key, question, *conclusions):
    row = by_id[key]
    solution = '\n'.join(row['steps'])
    if question not in row['prompt']:
        raise ValueError(f'{key} 题干变化，请检查复算条件')
    for fragment in conclusions:
        if fragment not in solution:
            raise ValueError(f'{key} 待核实的新结论，未找到 {fragment}')
    checked.add(key)
    return row


def close(actual, expected, tol=mp.mpf('1e-26')):
    if abs(actual - expected) > tol:
        raise ArithmeticError(f'{actual} != {expected}')


def calculus():
    x, y = sp.symbols('x y', real=True)
    case('c01-3', r'e^{t^2}', '-4/15', '-5/4', '-8/1575')
    a, b = -sp.Rational(4, 15), -sp.Rational(5, 4)
    residual = sp.exp(x**2) - sp.diff(x * (1 + a*x**2)**b, x)
    assert residual.series(x, 0, 7).removeO() == -8 * x**6 / 225

    case('c08-3', r'(2+\sin x)^2', r'2\pi/(3\sqrt3)', r'4\pi/(9\sqrt3)-1/3')
    for k, exact in enumerate([2*mp.pi/(3*mp.sqrt(3)), 4*mp.pi/(9*mp.sqrt(3))-mp.mpf(1)/3], 1):
        close(mp.quad(lambda u: (2+mp.sin(u))**(-k), [0, mp.pi]), exact)

    case('c11-3', r'\ln(1+x)-ax/(1+x)', 'K(1)', r'\mathrm dx=1')
    close(mp.quad(lambda u: (mp.log1p(u)-u/(1+u))/u**2, [0, 1, mp.inf]), 1)

    # Horizontal shells instead of the book's vertical washers.
    case('c12-1', 'y=-1', r'29\pi/30')
    assert sp.integrate(2*(1+y)*(sp.sqrt(y)-y**2), (y, 0, 1)) == sp.Rational(29, 30)

    case('c13-3', '一半体积', r'3\cdot2^{-4/3}-1')
    cost = lambda u: 1-mp.root(u, 3)  # u is the fraction of water still in the cone.
    close(mp.quad(cost, [0.5, 1])/mp.quad(cost, [0, 1]), 3*mp.power(2, -mp.mpf(4)/3)-1)

    case('c14-3', 'xf(x)-a', '2/(2-a)+[2-2/(2-a)]x^{a-2}', r'2+2\ln x')
    u = sp.Symbol('u', positive=True)
    for v in map(sp.Integer, [-2, 0, 1, 2, 4]):
        f = u*(2+2*sp.log(u)) if v == 2 else u*(2/(2-v)+(2-2/(2-v))*u**(v-2))
        assert sp.simplify(u*f-v*sp.integrate(f, (u, 1, u))-1-u**2) == 0

    case('c15-2', "y'(0)=2", 'x^2+(1+3x)e^{-x}', 'x^2+4x+2')
    f = x**2+(1+3*x)*sp.exp(-x)
    assert f.subs(x, 0) == 1 and f.diff(x).subs(x, 0) == 2
    assert sp.expand(f.diff(x, 2)+2*f.diff(x)+f) == x**2+4*x+2

    case('c16-2', "yy''=1+(y')^2", r'(1+1/\sqrt2)', r'(1-1/\sqrt2)')
    f = sp.cosh(sp.sqrt(2)*x)+sp.sinh(sp.sqrt(2)*x)/sp.sqrt(2)
    assert f.subs(x, 0) == f.diff(x).subs(x, 0) == 1
    assert sp.simplify(f*f.diff(x, 2)-f.diff(x)**2) == 1

    case('c17-2', 'ax^2e^y', 'x^2e^y-2x+y^2+y=-1', "y''=-F_{xx}/F_y=-1")
    implicit = x**2*sp.exp(y)-2*x+y**2+y+1
    at = {x: 1, y: 0}
    assert implicit.subs(at) == implicit.diff(x).subs(at) == 0
    assert implicit.diff(y) == x**2*sp.exp(y)+2*y+1
    assert (-implicit.diff(x, 2)/implicit.diff(y)).subs(at) == -1

    # Use a mixed central difference for the five monomials of the 2nd-order jet.
    case('c19-3', 'e^u+v^2=y', '-2F_{11}+3F_{12}-F_{22}-4F_1+4F_2')
    h = mp.mpf('0.00000001')
    approx = [0]*5
    for sx, sy in product([-1, 1], repeat=2):
        X, Y = 1+sx*h, 2+sy*h
        U = mp.findroot(lambda k: mp.exp(k)+(X-k)**2-Y, 0)
        V = X-U-1
        for i, term in enumerate([U**2/2, U*V, V**2/2, U, V]):
            approx[i] += sx*sy*term/(4*h*h)
    for value, exact in zip(approx, [-2, 3, -1, -4, 4]):
        close(value, exact, 1e-10)

    case('c21-3', r'\int_x^{x^2}', r'\lvert w\rvert\,\mathrm dy=1')
    assert sp.integrate(x-x**2, (x, 0, 1))+sp.integrate(x**2-x, (x, 1, 2)) == 1
    case('c22-2', r'x^2+y^2\le2y', r'3\pi/4-2')
    # Integrate in Cartesian coordinates. For x in [0,1], the overlap is a vertical segment.
    def strip(u):
        left, right = 1-mp.sqrt(1-u*u), mp.sqrt(2*u-u*u)
        return u*u*(right-left)+(right**3-left**3)/3
    close(mp.quad(strip, [0, 1]), 3*mp.pi/4-2)

    case('c28-3', 'x^2/4+y^2=1', r'8\pi')
    def ellipse(k):
        X, Y = 2*mp.cos(k), mp.sin(k)
        r2 = X**2+Y**2
        return (-Y-Y/r2)*(-2*Y)+(2*X+X/r2)*(X/2)
    close(mp.quad(ellipse, [0, mp.pi, 2*mp.pi]), 8*mp.pi)

    # Direct line integral, unlike the use of Stokes' theorem in the solution.
    case('c29-3', 'x+y+z=2', r'-32\pi/(9\sqrt3)')
    def circle(k):
        c, s = mp.cos(k), mp.sin(k)
        g, j, origin = 2/mp.sqrt(3), mp.mpf(2)/3, mp.mpf(2)/3
        X, Y, Z = origin+g*c+j*s, origin-g*c+j*s, origin-2*j*s
        dx, dy, dz = -g*s+j*c, g*s+j*c, -2*j*c
        return -Y*Z*dx+X*Z*dy+X**2*dz
    close(mp.quad(circle, [0, 2*mp.pi]), -32*mp.pi/(9*mp.sqrt(3)))

    case('c30-2', 'Q(2)=8', 'R(1)=512/27')
    demand = 512/(2+x)**3
    assert demand.subs(x, 2) == 8 and demand.subs(x, 1) == sp.Rational(512, 27)
    assert sp.simplify((x*demand).diff(x)+1024*(x-1)/(x+2)**4) == 0

    case('c31-3', 'ay_n+2^{-n}', '[a^n-(1/2)^n]/(a-1/2)', 'n(1/2)^{n-1}')
    half = F(1, 2)
    for coefficient in [-2, -1, -half, 0, half, 1, 2]:
        v = 0
        for n in range(1, 21):
            v = coefficient*v+half**(n-1)
            analytic = n*half**(n-1) if coefficient == half else (coefficient**n-half**n)/(coefficient-half)
            assert v == analytic


def algebra():
    A = sp.Matrix
    a, s, t = sp.symbols('a s t', real=True)
    case('l02-3', r'2&5&7', r'2&1&-1\\2&1&-1\\-2&-1&1', '4^{k-1}A^*')
    adj = A([[1,2,3], [0,1,1], [2,5,7]]).adjugate()
    assert adj == A([[2,1,-1], [2,1,-1], [-2,-1,1]])
    assert adj**2 == 4*adj

    case('l05-2', '(3,1,4)^T', '(0,1,3)^T')
    P = A([[1,0,1], [1,1,0], [0,1,1]])
    assert P.inv()*A([3,1,4]) == A([0,1,3])

    case('l06-3', r'1&a\\b&2\\3&b', 'a=0,b=2', r's&t\\1-s&-t\\2-s&2-t')
    M = A([[1,1,0], [1,0,1], [2,1,1]])
    target = M*A([[s,t], [1-s,-t], [2-s,2-t]])
    assert target == A([[1,0], [2,2], [3,2]]) and target.rank() == 2 and M.rank() == 2

    case('l07-1', '(3,-1,2,2)', 's=-1,t=2')
    p, q, r = A([1,0,0,1]), A([1,1,0,0]), A([2,0,1,1])
    assert A.hstack(q-p, r-p).rank() == 2 and p-(q-p)+2*(r-p) == A([3,-1,2,2])
    case('l08-2', r'2&a&1\\0&3&b', 'ab=1', '(0,-b,1)', '(a,1,0)')
    M = A([[2,a,1], [0,3,1/a], [0,0,2]])
    P = A([[1,0,a], [0,-1/a,1], [0,1,0]])
    assert P.det() == -1 and (P.inv()*M*P-sp.diag(2,2,3)).applyfunc(sp.simplify).is_zero_matrix

    case('l09-1', 'Av=-v', r'1&8\\4&5', r'2\cdot3^nu+(-1)^nv')
    M = A([[1,8], [4,5]])/3
    u, v = A([1,1]), A([2,-1])
    assert M*u == 3*u and M*v == -v
    for n in range(1, 18):
        assert M**n*A([4,1]) == 2*3**n*u+(-1)**n*v

    case('l10-3', '(x+y)^2+(y+z)^2', r'(1,2,1)/\sqrt2', '最大值为 9')
    L = A([[1,1,0], [0,1,1]])
    H = L.T*L
    v = A([1,2,1])/sp.sqrt(2)
    assert H.eigenvals() == {0:1, 1:1, 3:1}
    assert H*v == 3*v and v.dot(v) == 3 and v.dot(H*v) == 9

    case('l11-1', r'1&2&t\\0&t&2', r'-\sqrt3<t<\sqrt3', '(t,-2t,3)')
    M = A([[2,1,0], [1,2,t], [0,t,2]])
    assert M.det() == 6-2*t**2
    for endpoint in [-sp.sqrt(3), sp.sqrt(3)]:
        E = M.subs(t, endpoint)
        assert E.eigenvals() == {0:1, 2:1, 4:1}
        assert E*A([endpoint,-2*endpoint,3]) == sp.zeros(3,1)

    case('l11-2', 'u=(1,t,2)', 't=3', '秩为 2')
    u = A([1,t,2])
    H = L.T*L+u*u.T
    assert sp.expand(H.det()-(t-3)**2) == 0 and H.subs(t, 3).rank() == 2


def probability():
    case('p01-1', '3 个蓝球', '20/37', '12/37')
    draws = [m for m in combinations('RRRRBBBWW', 3) if 'R' in m]
    assert F(sum(m.count('R') == 1 for m in draws), len(draws)) == F(20, 37)
    assert F(sum(len(set(m)) == 3 for m in draws), len(draws)) == F(12, 37)
    case('p03-2', 'c(x+y)', '5/12', '1+2x-3x^2')
    x, y = sp.symbols('x y', real=True)
    joint = 2*(x+y)
    marginal = sp.integrate(joint, (x, 0, y))
    assert sp.simplify(sp.integrate(joint, (x, 0, y/2))/marginal) == sp.Rational(5, 12)
    assert sp.integrate(joint, (y, x, 1)) == 1+2*x-3*x**2
    assert sp.integrate(marginal, (y, 0, 1)) == 1

    # Horizontal rather than vertical slicing of the joint support.
    case('p03-3', '1-x^2', '213/256')
    area = mp.quad(lambda v: mp.sqrt(1-v)+min(mp.sqrt(1-v), 0.75), [0, 7/16, 0.75])
    close(area*0.75, 213/256)
    case('p04-2', 'S=X+Y', '1-e^{-1}')
    close(mp.quad(lambda u: mp.exp(u-1), [0,1]), 1-mp.exp(-1))

    case('p05-1', 'X-aY', 'a=2/9', 'N(13/9,32/9)')
    transform = sp.Matrix([[1,-sp.Rational(2,9)], [0,1]])
    assert transform*sp.Matrix([[4,2],[2,9]])*transform.T == sp.diag(sp.Rational(32,9),9)
    assert transform*sp.Matrix([1,-2]) == sp.Matrix([sp.Rational(13,9),-2])
    case('p05-2', '4 个有编号的盒子', '27/16', '87/256')
    counts = [4-len(set(p)) for p in product(range(4), repeat=3)]
    expectation = F(sum(counts), len(counts))
    assert expectation == F(27,16)
    assert sum((i-expectation)**2 for i in counts)/len(counts) == F(87,256)

    case('p06-3', 'R_n=', 'c=2/3', '2/135')
    z = x**2-2*x/3
    assert sp.integrate(z, (x, 0, 1)) == 0
    assert sp.integrate(z**2, (x, 0, 1)) == sp.Rational(2,135)


def quantiles():
    # Compare the CDF on both edges of the final printed decimal place.
    def rounded(row, i, upper, target):
        literal = re.findall(r'\\approx\s*(\d+\.\d+)', row['prompt'])[i]
        delta = mp.power(10, -len(literal.split('.')[1]))/2
        q = mp.mpf(literal)
        assert upper(q-delta) >= mp.mpf(target) >= upper(q+delta), (row['id'], literal, target)
        return q

    def f_tail(n, m):
        return lambda q: mp.betainc(m/2, n/2, 0, m/(m+n*q), regularized=True)

    def t_tail(n):
        return lambda q: mp.betainc(n/2, 0.5, 0, n/(n+q*q), regularized=True)/2

    def chi9(q):
        return mp.gammainc(4.5, q/2, mp.inf, regularized=True)

    def norm(q):
        return mp.erfc(q/mp.sqrt(2))/2

    r = case('p07-2', 'F_{0.05}(11,9)', '0.7756')
    q = rounded(r, 0, f_tail(11, 9), '0.05')
    close(q/4, 0.7756, 5e-5)
    r = case('p07-3', 't_{0.025}(8)', r'S\sqrt{10}/3')
    rounded(r, 0, t_tail(8), '0.025')
    r = case('p11-1', 'z_{0.025}', '4.612-3.920=0.692')
    q1 = rounded(r, 0, t_tail(8), '0.025')
    q2 = rounded(r, 1, norm, '0.025')
    close(2*(q1-q2), mp.mpf('0.692'))
    r = case('p11-2', '0.975}(9)', '45/19.023', '45/2.7004')
    rounded(r, 0, chi9, '0.025')
    rounded(r, 1, chi9, '0.975')
    r = case('p11-3', '0.025}(9,11)', '[0.557,7.824]')
    a = rounded(r, 0, f_tail(9, 11), '0.025')
    b = rounded(r, 1, f_tail(9, 11), '0.975')
    close(2/a, 0.557, 5e-4)
    close(2/b, 7.824, 5e-4)
    r = case('p12-1', 'z_{0.05}', '0.3613')
    q = rounded(r, 0, norm, '0.05')
    close(norm(2-q), 0.3613, 5e-5)
    r = case('p12-2', 't_{0.025}(16)', '2.12132>2.1199', '0.002')
    q = rounded(r, 0, t_tail(16), '0.025')
    close(3-q*mp.sqrt(2), 0.002, 5e-4)
    p = 2*t_tail(16)(3/mp.sqrt(2))
    assert mp.mpf('0.04986') < p < mp.mpf('0.04987')
    r = case('p12-3', '0.05}(9)', r'1-G(4\cdot16.919/6)')
    rounded(r, 0, chi9, '0.05')
    assert chi9(9*8/4) < mp.mpf('0.05')


if __name__ == '__main__':
    if not __debug__:
        raise RuntimeError('复核需要启用 Python 断言')
    for check in [calculus, algebra, probability, quantiles]:
        count = len(checked)
        check()
        print(check.__name__, len(checked)-count)
    print('已独立核对', len(checked), '道专题题的指定结论')

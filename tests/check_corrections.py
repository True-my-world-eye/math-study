"""Regression checks for individual claims on the correction cards.

Run after npm run content:check. The row choice and a correction fragment are
checked against each authored item. Symbolic and numerical checks exercise the
main calculation, examples, or a counterexample, not whole proofs. Neither
the correct answer nor the intentionally flawed draft is evaluated as code.
"""
from itertools import permutations, product
from math import isclose
from pathlib import Path
import json

import sympy as s
from sympy import (E, Matrix as M, Rational as R, cos, diff, exp, integrate as I,
                   log, pi, sin, sqrt)
from scipy import stats

cards = {r['id']: r for r in json.loads(Path('.generated/corrections.json').read_text('utf8'))}
checked = set()
x, y, z, t, h, u = s.symbols('x y z t h u', real=True)
n = s.Symbol('n', positive=True, integer=True)


def card(key, row, text, ok):
    c = cards[key]
    assert key not in checked and c['at'] == row - 1, (key, row, c['at'] + 1)
    assert text in c['fix'], (key, text, c['fix'])
    assert ok, (key, c['prompt'], c['fix'])
    checked.add(key)


def same(left, right):
    return s.simplify(left - right) == 0


def near(a, b):
    return isclose(float(a), float(b), rel_tol=1e-8, abs_tol=1e-10)


def deriv_at(f, a=0, order=1):
    return s.simplify(diff(f, x, order).subs(x, a))


def limits():
    card('domain', 2, r'x\le2', s.solve_univariate_inequality(log(3-x) >= 0, x, relational=False) == s.Interval(-s.oo, 2))
    card('compose', 3, '=-4', [v for v in s.solve((x+1)**2-9, x) if v <= -1] == [-4])
    card('elementary-function', 1, r'-\pi/6', s.asin(s.sin(7*pi/6)) == -pi/6)
    f = lambda w: (w-2)**3-5
    card('parity', 3, '-10', f(1)+f(3) == -10)
    f = sin(2*x)+cos(3*x)
    card('period', 2, '不是周期', f.subs(x, 0) != f.subs(x, pi) and same(f.subs(x, x+2*pi), f))
    card('limit-def', 1, '6k+1', (6*n+1) % 2 == 1 and (6*n+1) % 3 == 1)
    card('limit-sides', 2, '极限不存在', [s.limit((x-2)/s.Abs(x-2), x, 2, dir=d) for d in '-+'] == [-1, 1])
    card('limit-rules', 3, '恒负', -3/n < 0 and s.limit(-3/n, n, s.oo) == 0)
    card('squeeze', 1, '趋于 $0$', sin(4) < 0 and s.limit(sin(n**2)/sqrt(n), n, s.oo) == 0)
    card('recurrence', 2, r'+\infty', all(3**(2**k) == (3**(2**(k-1)))**2 and 3**(2**k) >= 3**(k+1) for k in range(1, 10)))
    card('small-order', 3, 'x^2/2', (sqrt(1+x*x)-1).as_leading_term(x) == x*x/2)
    card('equivalent', 3, r'\tfrac12', s.limit((s.tan(x)-sin(x))/x**3, x, 0) == R(1, 2))
    card('trig-limit', 2, '5/2', s.limit(sin(5*x)/sin(2*x), x, 0) == R(5, 2))
    card('power-limit', 1, 'e^{-6}', same(s.limit((1-3/n)**(2*n), n, s.oo), exp(-6)))
    card('rationalize', 3, r'\to1', s.limit(sqrt(x*x-2*x)+x, x, -s.oo) == 1)
    card('hospital', 2, '2/3', s.limit((2+sin(x))/(3+x), x, 0) == R(2, 3))
    card('taylor-limit', 3, '4/3', s.limit((exp(2*x)-1-2*x-2*x*x)/x**3, x, 0) == R(4, 3))
    card('continuity', 2, 'f(1)=2', s.limit((x*x-1)/(x-1), x, 1) == 2)
    card('discontinuity', 1, '可去', s.limit(x*cos(1/x), x, 0) == 0)
    f = x*(x*x-1)
    card('ivt', 3, '三个零点', s.solve(f, x) == [-1, 0, 1] and f.subs(x, -2) < 0 < f.subs(x, 2))


def derivatives():
    f = x*x+(x-2)**3
    card('derivative', 1, '-12', deriv_at(f, 2) == 4 and s.limit((f.subs(x, 2-3*h)-f.subs(x, 2))/h, h, 0) == -12)
    card('differentiable', 3, '不可导', [s.limit(s.Abs(h)/h, h, 0, dir=d) for d in '-+'] == [-1, 1])
    card('join-diff', 2, 'a=1', exp(0) == 1 and deriv_at(exp(x)) == deriv_at(x+1) == 1)
    card('tangent', 2, 'x=1', deriv_at((x-1)**2+2, 1) == 0)
    card('differential', 3, '偏大', R(201, 100) > sqrt(R(404, 100)))
    card('derivative-rules', 1, r'1/(4\ln2)', same(deriv_at(log(x, 2), 4), 1/(4*log(2))))
    card('chain', 2, '-3', deriv_at(cos(3*x)**2, pi/12) == -3)
    f = x**3+x
    card('inverse-derivative', 3, '1/4', f.subs(x, 1) == 2 and deriv_at(f, 1) == 4)
    card('implicit', 1, '-2/5', deriv_at((-x+sqrt(x*x+24))/2, 1) == -R(2, 5))
    card('parametric', 2, '3/8', deriv_at(x**R(3, 2), 4, 2) == R(3, 8))
    card('log-diff', 3, r'2\ln2+1', same(deriv_at((1+x)**x, 1), 2*log(2)+1))
    card('higher', 1, '=20', deriv_at(x*x*exp(x), 0, 5) == 20)
    card('coefficient', 3, '-20', deriv_at((x-1)**2*sin(x-1), 1, 5) == -20)
    card('fermat', 1, '无极值', deriv_at(x**3) == 0 and (-1/n)**3 < 0 < (1/n)**3)
    card('rolle', 2, '找不到', diff(s.Abs(x), x).subs(x, -1) == -1 and diff(s.Abs(x), x).subs(x, 1) == 1)
    card('lagrange', 3, r'\xi=3', deriv_at(x*x, 3) == R(5**2-1, 5-1))
    card('cauchy', 2, '14/9', deriv_at(x*x, R(14, 9))/deriv_at(x**3, R(14, 9)) == R(3, 7))
    card('taylor-bound', 3, '不能保证', E-2 > R(1, 2) and E-2 < E/2)
    card('monotone', 1, '不满足递减', deriv_at(1/x, -1) < 0 and 1/(-1) < 1/1)
    card('extrema', 2, '极大', deriv_at(2-x**4, 0, 4) == -24)
    card('concavity', 3, '无拐点', s.simplify(diff((x+1)**4, x, 2)).is_nonnegative)
    card('asymptote', 1, '2x+1', s.limit((2*x*x+3*x)/(x+1)-2*x, x, s.oo) == 1)
    card('sketch', 2, '(-2,-4)', s.limit((x*x-4)/(x+2), x, -2) == -4 and s.solve((x*x-4)/(x+2), x) == [2])
    card('roots', 3, '两个不同', s.roots(x**3-3*x+2) == {-2: 1, 1: 2})
    card('inequality', 1, 'x+1', s.minimum(exp(x)-x, x, s.S.Reals) == 1)
    card('optimization', 2, '最大值为 $3$', s.maximum(x*x-2*x, x, s.Interval(0, 3)) == 3)
    card('curvature', 1, '1/4', 1/abs(deriv_at(-2*x*x, 0, 2)) == R(1, 4))


def integrals():
    card('primitive', 2, '相互独立', all(same(diff(log(sign*x)+sign, x), 1/x) for sign in [-1, 1]))
    card('primitive-exists', 1, '矛盾', [s.limit((x+s.Abs(x))/x, x, 0, dir=d) for d in '-+'] == [0, 2])
    card('integral-table', 3, r'\frac13', same(diff(s.atan((x-2)/3)/3, x), 1/(x*x-4*x+13)))
    card('substitute', 1, r'\frac18', same(diff(sin(4*x*x+1)/8, x), x*cos(4*x*x+1)))
    card('substitute-two', 2, r'-2t-\sin', same(diff(-2*t-sin(2*t), t), -4*cos(t)**2) and cos(pi) < 0)
    card('parts', 3, r'-\tfrac14', same(diff((2*x-1)*exp(2*x)/4, x), x*exp(2*x)))
    card('cyclic-parts', 2, r'\tfrac12', same(diff(exp(x)*(cos(x)+sin(x))/2, x), exp(x)*cos(x)))
    card('rational', 1, '1/(x+1)', same(1/x-1/(x+1)-1/(x+1)**2, 1/(x*(x+1)**2)))
    f = 2*s.atan(s.tan(x/2)/sqrt(3))/sqrt(3)
    card('trig-integral', 3, r'\sqrt3', s.trigsimp(diff(f, x)-1/(2+cos(x)), method='fu') == 0 or
         same(diff(f, x), 1/(2+(1-s.tan(x/2)**2)/(1+s.tan(x/2)**2))))
    card('radical', 2, r'2\sqrt', same(diff(2*sqrt(x)-2*log(1+sqrt(x)), x), 1/(1+sqrt(x))))
    k = s.Symbol('k', integer=True)
    card('riemann', 1, '4/3', s.limit(s.summation(4*k*k/n**3, (k, 1, n)), n, s.oo) == R(4, 3))
    card('newton', 2, '5/2', I(s.Abs(x), (x, -2, 1)) == R(5, 2))
    card('integral-bound', 3, '9/10', I(1/(1+x*x), (x, 0, 1)) < R(9, 10))
    card('mean-integral', 3, '9/3=3', I(x**2, (x, 0, 3))/3 == 3)
    card('variable-limit', 2, '=e$', deriv_at(I(exp(t), (t, x, x*x)), 1) == E)
    card('symmetry', 1, '为零', I((x-1)**3, (x, 0, 2)) == 0)
    card('def-change', 1, '15/4', I((2-x)**3, (x, 0, 1)) == R(15, 4))
    card('integral-parts', 3, r'2\ln2-1', same(I(log(x), (x, 1, 2)), 2*log(2)-1))
    card('improper', 2, '发散', I(1/x, (x, 1, s.oo)) == s.oo)
    # Evaluate both proper integrals first to avoid a complex logarithm at the left endpoint.
    cut = s.Symbol('cut', positive=True)
    left, right = I(1/x, (x, -1, -cut)), I(1/x, (x, cut, 1))
    card('singular', 1, '发散', s.limit(left, cut, 0, '+') == -s.oo and s.limit(right, cut, 0, '+') == s.oo)
    card('comparison-integral', 3, '收敛', I(1/(1+x*x), (x, 1, s.oo)) == pi/4)
    card('integral-equation', 2, '1/2', I(x+R(1, 2), (x, 0, 1)) == 1)
    card('area', 2, '1/2', I(s.Abs(x-x**3), (x, -1, 1)) == R(1, 2))
    card('polar-area', 1, r'=\pi', I(2*cos(t)**2, (t, -pi/2, pi/2)) == pi)
    card('volume', 3, r'2\pi', I(2*pi*y, (y, x, x+1), (x, 0, 1)) == 2*pi)
    card('shell', 1, r'4\pi/3', same(I(pi*((2-y)**2-1), (y, 0, 1)), 4*pi/3))
    card('arc', 2, r'10\sqrt{10}', same(I(sqrt(1+diff(x**R(3, 2), x)**2), (x, 0, 4)), 8*(10*sqrt(10)-1)/27))
    card('surface-area', 3, r'6\sqrt5', same(pi*(2+4)*sqrt(1+4), 6*sqrt(5)*pi))
    card('section', 2, '4/3', I(((2-x)/sqrt(2))**2, (x, 0, 2)) == R(4, 3))
    card('work', 3, r'10\gamma/3', I((1+y)*(2-y), (y, 0, 2)) == R(10, 3))
    card('pressure', 1, r'15\gamma', I(2*y, (y, 1, 4)) == 15)
    card('centroid', 2, '7/6', I(x*(x+1), (x, 0, 2))/I(x+1, (x, 0, 2)) == R(7, 6))


def equations():
    f = s.Function('f')
    gen = s.dsolve(diff(f(x), x)-3*f(x), f(x), ics={f(0): 0})
    card('separate', 1, r'\equiv0', gen.rhs == 0)
    y1 = x*log(x)
    card('homogeneous', 2, r'x\ln x', same(diff(y1, x), 1+y1/x) and y1.subs(x, 1) == 0)
    y1 = (exp(2*x)-1)/2
    card('linear-ode', 1, 'e^{2x}-1', same(diff(y1, x)-2*y1, 1) and y1.subs(x, 0) == 0)
    card('order-reduce', 2, 'e^x', diff(exp(x), x, 2) == exp(x) and deriv_at(exp(x)) == exp(0) == 1)
    L = lambda v: s.simplify(diff(v, x, 2)+v)
    card('superposition', 3, '=4', L(4+cos(x)+sin(x)) == 4 and L(2+(cos(x)+sin(x))/2) == 2)
    L = lambda v: diff(v, x, 2)-6*diff(v, x)+9*v
    pair = [exp(3*x), x*exp(3*x)]
    card('characteristic', 2, 'C_2x', all(same(L(v), 0) for v in pair) and s.wronskian(pair, x).subs(x, 0) == 1)
    triple = [s.Integer(1), cos(2*x), sin(2*x)]
    card('nth-order', 3, 'C_0', all(same(diff(v, x, 3)+4*diff(v, x), 0) for v in triple) and s.wronskian(triple, x).subs(x, 0) != 0)
    y1 = x**2*exp(x)/2
    card('particular', 1, 'x^2e^x/2', same(diff(y1, x, 2)-2*diff(y1, x)+y1, exp(x)))
    g = 20+60*2**(-x/2)
    card('ode-model', 2, '=35', [g.subs(x, k) for k in [0, 2, 4]] == [80, 50, 35])
    y1 = 1/(1-exp(x)/2)
    card('bernoulli', 3, '1-e^x/2', same(diff(y1, x)+y1, y1**2) and y1.subs(x, 0) == 2)
    g = x*x+x*y+y*y
    card('exact-ode', 2, 'x^2+xy+y^2', diff(g, x) == 2*x+y and diff(g, y) == x+2*y)
    card('euler-ode', 1, 'x^{-2}', all(same(x*x*diff(v, x, 2)+x*diff(v, x)-4*v, 0) for v in (x*x, x**-2)))
    card('multi-domain', 3, 'x^2+y^2<1', s.log(1-1**2-0**2) == s.zoo)
    g = x*x*y/(x**4+y*y)
    card('multi-limit', 3, '1/2', g.subs(y, x**2) == R(1, 2) and g.subs(y, 0) == 0)
    g = sqrt(x*x+y*y)
    card('partial', 1, '不存在', [s.limit(g.subs(y, 0)/x, x, 0, dir=d) for d in '-+'] == [-1, 1])
    card('total', 2, '1/2', same((x*y/g**2).subs(y, x), R(1, 2)))
    card('multi-chain', 1, '8', diff((x+y)**2+x*y, x).subs({x: 1, y: 2}) == 8)
    card('mixed', 2, '2e', diff(exp(x*y), x, y).subs({x: 1, y: 1}) == 2*E)
    f = sqrt(9-x*x-y*y)
    card('implicit-multi', 3, '-dx/2-dy', [diff(f, v).subs({x: 1, y: 2}) for v in [x, y]] == [-R(1, 2), -1])
    g = s.solve([t+u-x-y, t-u-2*x+y], [t, u])
    card('implicit-system', 2, '3/2', diff(g[t], x) == R(3, 2) and diff(g[u], x) == -R(1, 2))
    card('hessian', 3, '严格极小', (x**4+y**4).is_nonnegative and s.solve([x**4, y**4], [x, y]) == [(0, 0)])
    card('lagrange-mult', 1, '9', s.maximum(x*(6-x), x, s.S.Reals) == 9)
    card('closed-region', 2, r'\sqrt5', M([1, 2]).norm() == sqrt(5) and M([1, 2]).normalized().dot(M([1, 2])) == sqrt(5))
    card('gradient', 2, '14/5', deriv_at((1+3*x/5)**2+8*x/5) == R(14, 5))
    card('taylor-two', 3, '2xy', same(exp(t*(x+y)).series(t, 0, 3).removeO().subs(t, 1), 1+x+y+(x*x+2*x*y+y*y)/2))


def multiple():
    card('double', 1, 'dx=0', I(2*x-1, (y, 0, 1), (x, 0, 1)) == 0)
    # The mean square of distance from the origin on a disk with center (1,0).
    disk = I((1+2*x*cos(t)+x*x)*x, (t, 0, 2*pi), (x, 0, h))
    card('double-mean', 2, r'\pi', s.limit(disk/h**2, h, 0) == pi)
    card('cartesian', 2, '=1$', I(1, (x, y, 2-y), (y, 0, 1)) == 1)
    card('order', 1, r'\sqrt y', all(same(I(g, (y, x*x, 1), (x, 0, 1)), I(g, (x, 0, sqrt(y)), (y, 0, 1))) for g in [1, x*y, x*x+y]))
    card('polar', 3, r'8\pi', I(t*t*2*pi*t, (t, 0, 2)) == 8*pi)
    card('double-sym', 1, '2/3', I(x*x*cos(t), (t, -pi/2, pi/2), (x, 0, 1)) == R(2, 3))
    card('double-improper', 3, '发散', I(2*pi/x, (x, 1, s.oo)) == s.oo)
    a = n/(n+1)
    card('series', 1, '1/[n(n+1)]', same(a-a.subs(n, n-1), 1/(n*(n+1))) and s.limit(a, n, s.oo) == 1)
    card('geometric', 3, '1/12', s.summation((-R(1, 3))**n, (n, 2, s.oo)) == R(1, 12))
    card('series-compare', 2, '发散', I(1/(x*log(x)), (x, 2, s.oo)) == s.oo)
    card('ratio-root', 2, '收敛', s.summation(1/n**2, (n, 1, s.oo)) == pi*pi/6)
    card('alternating', 3, '条件收敛', s.limit(1/sqrt(n), n, s.oo) == 0 and I(1/sqrt(x), (x, 1, s.oo)) == s.oo)
    card('function-series', 1, r'0<|x|<\sqrt2', s.solve_univariate_inequality(s.Abs(x*x-1)<1, x, relational=False) ==
         s.Union(s.Interval.open(-sqrt(2), 0), s.Interval.open(0, sqrt(2))))
    card('radius', 3, '[-1,3)', same(s.summation((-1)**n/n, (n, 1, s.oo)), -log(2)) and s.summation(1/n, (n, 1, s.oo)) == s.oo)
    card('power-sum', 2, 'x/(1-x)^2', same(x*diff(1/(1-x), x), x/(1-x)**2))
    card('maclaurin', 1, '-1/2<x', log(1+2*x).series(x, 0, 8).removeO() == sum((-1)**(k-1)*(2*x)**k/k for k in range(1, 8)))
    card('binomial-series', 3, '1/16', deriv_at(sqrt(1+x), 0, 3)/6 == R(1, 16))
    card('taylor-series', 2, 'e^{-1/x^2}', all(s.limit(diff(exp(-1/x**2), x, j), x, 0, dir=d) == 0 for j in range(5) for d in '+-'))
    card('fourier', 1, r'\pi/2', same(I(s.Abs(x), (x, -pi, pi))/(2*pi), pi/2) and I(s.Abs(x)*sin(n*x), (x, -pi, pi)) == 0)
    card('dirichlet', 2, r'=\pi', I(x, (x, 0, 2*pi))/(2*pi) == pi and I(x*cos(n*x), (x, 0, 2*pi)) == 0)
    i, j, k = [s.eye(3)[:, c] for c in range(3)]
    card('dot-space', 2, r'2\sqrt2', M([3, 1, 0]).dot((i+j).normalized()) == 2*sqrt(2))
    card('cross', 1, '混合积为 $-1$', j.cross(i).dot(k) == -1)
    card('plane', 3, '2x+y-z+1=0', M([2, 1, -1]).dot(M([1, -1, 2])) == -1)
    card('line-relations', 3, '包含', M([1, 1, 1]).dot(M([1+t, 1-t, 0])) == 2)
    card('distance', 1, '=2$', 6/M([2, -1, 2]).norm() == 2)
    card('quadrics', 2, 'z=x^2+y^2', same((u*cos(t))**2+(u*sin(t))**2, u**2))
    card('surface-types', 3, '单叶', same(s.cosh(t)**2-s.sinh(t)**2, 1))
    card('projection', 1, 'x^2+2y^2', ((x**2+y**2+z**2).subs(z, y)) == x*x+2*y*y)
    g = x*x+2*y-z
    card('tangent-plane', 2, '(2,2,-1)', [diff(g, q).subs(x, 1) for q in (x, y, z)] == [2, 2, -1])
    card('triple', 1, '1/6', I(1, (x, 0, 1-y-z), (y, 0, 1-z), (z, 0, 1)) == R(1, 6))
    card('cylindrical', 3, r'2\pi/3', I(pi*(1-z*z), (z, 0, 1)) == 2*pi/3)
    card('line-one', 2, '1/2', I(1-t, (t, 0, 1)) == R(1, 2))
    card('line-two', 3, '=-2', I(-4+4*t, (t, 0, 1)) == -2)
    v = M([cos(t), -sin(t), 0])
    card('green', 1, r'-2\pi', I(v[0]*diff(v[1], t)-v[1]*diff(v[0], t), (t, 0, 2*pi)) == -2*pi)
    v = M([cos(t), sin(t), 0])
    card('potential', 2, r'2\pi', I((-v[1]*diff(v[0], t)+v[0]*diff(v[1], t))/(v[0]**2+v[1]**2), (t, 0, 2*pi)) == 2*pi)
    card('surface-one', 1, r'\sqrt6', (i+2*k).cross(j+k).norm() == sqrt(6))
    card('flux', 2, '3$', (i+k).cross(j).dot(3*k) == 3)
    card('oriented', 3, '=10', (2*i+j).dot(3*i+4*j) == 10)
    # Direct parametrization, without closing the hemisphere.
    v = M([sin(t)*cos(u), sin(t)*sin(u), cos(t)])
    flux = M([v[0], 0, 2]).dot(v)*sin(t)
    card('gauss', 2, r'8\pi/3', same(I(flux, (u, 0, 2*pi), (t, 0, pi/2)), 8*pi/3))
    v = M([cos(t), -sin(t), 0])
    card('stokes', 2, r'-2\pi', I(M([-v[1], v[0], 0]).dot(v.diff(t)), (t, 0, 2*pi)) == -2*pi)
    D = M([y, z, x]).jacobian(M([x, y, z]))
    card('field', 1, '(-1,-1,-1)', D.trace() == 0 and [D[(a+2)%3, (a+1)%3]-D[(a+1)%3, (a+2)%3] for a in range(3)] == [-1]*3)
    card('inertia', 3, '8/3', I(x*x, (y, 0, 1), (x, 0, 2)) == R(8, 3))
    g = x*(90-2*x)-(10*x+30)
    card('marginal', 2, '20', s.solve(diff(g, x), x) == [20] and diff(g, x, 2) < 0)
    card('elasticity', 3, '60>0', deriv_at(x*(120-3*x), 10) == 60)
    card('surplus', 1, '125', 80+I(4+2*x, (x, 0, 5)) == 125)
    g = 60+40*exp(x/20)
    card('economic-ode', 1, '60+40e', same(diff(g, x), g/20-3) and g.subs(x, 0) == 100)
    g = 30-20*R(4, 5)**n
    card('difference', 3, '30-20', same(g.subs(n, n+1), R(4, 5)*g+6) and g.subs(n, 0) == 10)
    g = (1+n/2)*2**n
    card('difference-force', 2, '(1+n/2)', same(g.subs(n, n+1)-2*g, 2**n) and g.subs(n, 0) == 1)


def algebra():
    unit = s.eye(2)
    e, g = unit[:, 0], unit[:, 1]
    a, b, c = [s.eye(3)[:, j] for j in range(3)]
    card('det-sign', 2, '=-1', s.eye(4)[:, [2, 0, 3, 1]].det() == -1)
    A = s.diag(5, 1, 1)
    A[1, :] += 3*A[0, :]
    A.row_swap(0, 2)
    card('det-row', 1, '-5', A.det() == -5)
    card('det-linear', 3, '-8', M.hstack(e+4*g, e-4*g).det() == -8)
    A = M([[1, 2], [3, 4]])
    card('cofactor', 2, '=0', A[0, :].dot(A.cofactor_matrix()[1, :]) == 0)
    card('det-product', 3, '-16', (2*s.diag(2, 1, 1).T*s.diag(-1, 1, 1)).det() == -16)
    card('vandermonde', 1, '=16', M([[1, 1, 1], [1, 3, 5], [1, 9, 25]]).det() == 16)
    card('det-recursive', 2, '=4', M([[2, 1, 0], [1, 2, 1], [0, 1, 2]]).det() == 4)
    B, C = M(2, 3, range(6)), M(3, 4, range(12))
    card('mat-multiply', 1, r'4\times2', (B*C).T == C.T*B.T and (B*C).T.shape == (4, 2))
    card('symmetric', 3, '不对称', not (s.diag(1, 2)*unit[:, [1, 0]]).is_symmetric())
    N = e*g.T
    card('mat-power', 2, 'I+5N', N*N == s.zeros(2) and (unit+N)**5 == unit+5*N)
    B = unit+N
    X = A.inv()*N*B.inv()
    card('inverse', 1, 'A^{-1}CB^{-1}', A*X*B == N and B.inv()*A.inv()*N != X)
    C = M([[0, 4, 3], [1, 0, 1], [1, 4, 4]])
    card('adjoint', 3, '=1', C.rank() == 2 and C.adjugate().rank() == 1)
    F = s.eye(3)+3*b*a.T
    card('elementary', 2, '加到第一列', C*F == M.hstack(C[:, 0]+3*C[:, 1], C[:, 1], C[:, 2]))
    card('rank', 2, '=2', M.hstack(a*0, a, b).rank() == 2)
    card('rank-one', 1, '秩为一', N.rank() == 1 and N**2 == s.zeros(2))
    card('rank-product', 3, 'r(AB)=0', (s.diag(1, 0)*s.diag(0, 1)).rank() == 0)
    A1 = unit.row_join(A).col_join(s.zeros(2).row_join(unit))
    card('block', 1, '-B', A1.inv() == unit.row_join(-A).col_join(s.zeros(2).row_join(unit)))
    card('span', 3, '不存在', M.hstack(a+c, b+c, 2*a+3*b+6*c).rank() == 3)
    card('independent', 1, '相关', M.hstack(e, g, e+g).nullspace()[0] == M([-1, -1, 1]))
    A2 = M.hstack(e, e+g, e+2*g)
    card('max-independent', 2, '2a_2-a_1', A2.rref()[1] == (0, 1) and 2*A2[:, 1]-A2[:, 0] == A2[:, 2])
    card('equivalent-group', 2, '合并后的秩为三', M.hstack(a, b, a, c).rank() == 3)
    d = M([3, 1, 1])
    card('inner-product', 3, '(1,-1,1)', d-d.project(a+b) == a-b+c)
    card('schmidt', 1, '1,-1,2', s.GramSchmidt([a+b, a+c], True) == [(a+b)/sqrt(2), (a-b+2*c)/sqrt(6)])
    A3 = s.diag(2, R(1, 2))
    card('orthogonal', 3, '不是正交', A3.det() == 1 and A3.T*A3 != unit)
    f = lambda v: v[0]*v[1]
    card('vector-space', 2, '不是子空间', f(e) == f(g) == 0 and f(e+g) != 0)
    card('transition', 1, '(1,2)', B.inv()*M([3, 2]) == M([1, 2]))
    card('cramer', 1, '无穷多', M([[1, 1, 1], [2, 2, 2]]).rank() == 1)
    card('system-rank', 3, '无解', s.linsolve([x+y-2, 3*x+3*y-7], (x, y)) == s.EmptySet)
    A = M.hstack(a-b, a-c)
    card('null-basis', 2, '(1,0,-1)', A.rank() == 2 and M([[1, 1, 1]])*A == s.zeros(1, 2))
    f = lambda v: v[0]+v[1]
    card('particular-system', 2, '3b', f(e) == f(g) == f(2*e-g) == 1 and f(2*e+g) == 3)
    T = M([[1, 1], [t, 1]])
    card('parameter-system', 1, '(0,1)', T.det() == 1-t and T*g == e+g and T.subs(t, 1).rank() == 1)
    card('system-from-solutions', 3, 'x-y+z', M.hstack(a+b, b+c).T.nullspace() == [a-b+c])
    card('common-solutions', 1, '零向量', M([[1, 1], [1, -1]]).nullspace() == [])
    card('eigen', 2, '不是特征值', 0 not in s.diag(2, 3).eigenvals())
    card('trace', 3, '=3', -s.Poly((x-2)**2*(x+1), x).nth(2) == 3)
    A = s.diag(3, -1)
    card('eigen-transform', 1, '7v', (A**2-2*A+4*unit)*e == 7*e)
    card('similarity', 2, '不相似', (B-unit).rank() == 1 and (unit-unit).rank() == 0)
    card('diagonalize', 1, '已是对角', s.diag(4, 4, -1).is_diagonalizable())
    D = s.diag(2, -1)
    card('eigen-power', 3, '64,1', (B*D*B.inv())**6 == B*s.diag(64, 1)*B.inv())
    A = B*s.diag(5, 2)*B.inv()
    card('reconstruct', 2, '(5,2)', A*e == 5*e and A*(e+g) == 2*(e+g))
    Q = M.hstack(e+g, e-g)
    card('spectral', 3, '6,2', Q.T*M([[2, 1], [1, 2]])*Q == s.diag(6, 2))
    f = x*x-6*x*y+5*y*y
    card('quadratic-matrix', 2, '=-3', s.hessian(f, (x, y))/2 == M([[1, -3], [-3, 5]]))
    P = s.diag(2, 3)
    card('congruence', 1, '合同', P.T*s.diag(1, -1)*P == s.diag(4, -9))
    card('complete-square', 3, '-5y^2', same(2*x*x+8*x*y+3*y*y, 2*(x+2*y)**2-5*y*y))
    card('orth-form', 2, '2u^2', Q*s.ones(2)*Q.T/2 == s.diag(2, 0))
    card('quadratic-extrema', 1, '最大值为 $3$', max(s.diag(3, 2).eigenvals()) == 3)
    card('positive', 3, '不正定', min(M([[1, 2], [2, 1]]).eigenvals()) < 0)
    P = M.hstack(a, b).T
    card('gram', 2, '半正定', P.T*P == s.diag(1, 1, 0))


def probability():
    card('event', 1, '0.8', near(.6+.5-.3, .8))
    card('event-count', 3, '0.4', near(sum(p-.1 for p in [.2, .3, .2]), .4))
    dice = list(product(range(1, 7), repeat=2))
    card('classical', 2, '1/6', R(sum(sum(d) == 7 for d in dice), len(dice)) == R(1, 6))
    card('geometric-prob', 2, '1/3', I(1-sqrt(y), (y, 0, 1)) == R(1, 3))
    card('conditional', 3, '0.5', near(.3/.6, .5))
    card('bayes', 1, '1/2', near(.04*.2/(.04*.2+.01*.8), .5))
    card('independent-event', 1, '不独立', .2*.5 != 0)
    card('cdf', 3, '0.7', near((.5-.2)+(.9-.5), .7))
    card('pmf', 2, '1/6', s.solve(x+2*x+3*x-1, x) == [R(1, 6)])
    card('density', 1, '合法密度', I(2*x, (x, 0, 1)) == 1 and (2*x).subs(x, R(3, 4)) > 1)
    card('binomial', 3, '8/27', near(stats.binom.pmf(2, 4, 1/3), 8/27))
    card('geometric-dist', 1, '9/64', near(stats.geom.pmf(3, .25), 9/64))
    card('hypergeom', 2, '3/10', near(stats.hypergeom.pmf(2, 5, 3, 2), 3/10))
    card('poisson', 3, 'e^{-2}', near(stats.poisson.pmf(0, 6*20/60), exp(-2)))
    card('uniform-dist', 2, '1/2', near(stats.uniform.cdf(4, 2, 4)-stats.uniform.cdf(1, 2, 4), 1/2))
    card('exponential', 3, 'e^{-4}', near(stats.expon.sf(5, scale=.5)/stats.expon.sf(3, scale=.5), exp(-4)))
    card('normal', 1, r'\Phi(1)', near(stats.norm.cdf(8, 5, 3), stats.norm.cdf(1)))
    card('transform-dist', 1, '1/2', near(stats.uniform.cdf(.5, -1, 2)-stats.uniform.cdf(-.5, -1, 2), 1/2))
    card('joint-cdf', 3, '0.2', near(.9-.4-.5+.2, .2))
    table = list(zip(product(range(2), repeat=2), [.1, .2, .3, .4]))
    card('joint-table', 2, '0.5', near(sum(p for (u1, v1), p in table if u1+v1 == 1), .5))
    card('marginal-density', 1, '=2x', I(2, (y, 0, x)) == 2*x and I(2*x, (x, 0, 1)) == 1)
    card('uniform-region', 3, '3/4', I(R(1, 2), (y, 0, 2-x), (x, 0, 1)) == R(3, 4))
    card('conditional-dist', 1, '1/3', I(2, (y, 0, R(1, 4)))/I(2, (y, 0, R(3, 4))) == R(1, 3))
    px, py = I(2*(1-x), (x, R(3, 4), 1)), I(2*y, (y, 0, R(1, 4)))
    card('variable-independence', 2, '不独立', px*py == R(1, 256) and R(3, 4) > R(1, 4))
    # Symmetric sign and standard Gaussian. The second joint moment cancels,
    # whereas the events |X|<=1 and |Y|<=1 coincide and have probability in (0,1).
    a = stats.norm.cdf(1)-stats.norm.cdf(-1)
    card('bivariate-normal', 2, '不独立', sum(v*stats.norm.moment(2)/2 for v in [-1, 1]) == 0 and a > a*a)
    card('convolution', 3, '0.5', near(stats.irwinhall.pdf(1.5, 2), .5))
    card('extreme-dist', 1, '0.64', near(stats.beta.cdf(.4, 1, 2), .64))
    signs = list(product([-1, 1], repeat=2))
    card('ratio-dist', 1, '1/2', sum(a/b < 0 for a, b in signs) == 2 and (-1)/(-1) > 0)
    letters = list(range(3))
    card('expectation', 1, '=1', sum(sum(a == b for a, b in zip(letters, perm)) for perm in permutations(letters)) == 6)
    card('moments', 3, '恒为 $4$', sum(m**2/2 for m in [-2, 2]) == 4)
    card('joint-moments', 2, '=1/2', sum(a*b/2 for a, b in [(0, 0), (1, 1)]) == .5)
    card('variance', 1, '标准差为 $4$', sqrt((3-2*x).diff(x)**2*4) == 4)
    v = M([1, -2])
    card('covariance', 3, '=28', v.dot(M([[4, 3], [3, 9]])*v) == 28)
    card('correlation', 2, '=-1', near(stats.pearsonr([0, 1, 2, 3], [4, 1, -2, -5]).statistic, -1))
    card('chebyshev', 3, '3/4', 1-R(4, 16) == R(3, 4) and all(abs(i-10) < 4 for i in [8, 12]))
    card('lln', 2, '奇数', all(stats.binom.pmf(k/2, k, .5) == 0 for k in range(1, 100, 2)))
    card('clt', 1, r'\Phi(1)', near(stats.norm.cdf(2.3, loc=2, scale=3/100**.5), stats.norm.cdf(1)))
    card('laplace-clt', 3, '1.9', near(stats.norm.sf(59.5, 50, 5), 1-stats.norm.cdf(1.9)))


def statistics():
    ss = sum((k-x)**2 for k in [1, 3, 8])
    card('sample', 2, '不是统计量', ss.subs(x, 1) != ss.subs(x, 2))
    card('empirical', 1, '3/5', near(stats.ecdf([1, 2, 2, 5, 8]).cdf.evaluate(2), 3/5))
    projector = lambda k: s.eye(k)-s.ones(k)/k
    P = projector(10)
    card('chi-square', 3, r'\chi^2_{9}', P*P == P and P.rank() == 9)
    card('student-t', 1, 't_{15}', projector(16).rank() == 15 and stats.t.sf(2, 15) > stats.norm.sf(2))
    card('f-dist', 2, '1/F_{0.95}', near(stats.f.isf(.05, 9, 5), 1/stats.f.isf(.95, 5, 9)))
    card('quantile', 3, '0.95', near(stats.norm.ppf(.95), stats.norm.interval(.9)[1]))
    card('sampling', 3, 'F(5,8)', projector(6).rank() == 5 and projector(9).rank() == 8)
    card('mom-estimate', 2, '6', stats.uniform.mean(0, 6) == sum([2, 3, 4])/3)
    L = 3*log(x)-6*x
    card('mle', 1, '1/2', s.solve(diff(L, x), x) == [R(1, 2)] and deriv_at(L, R(1, 2), 2) < 0)
    grid = [R(i, 10) for i in range(1, 121)]
    card('mle-boundary', 1, '最大值在 $5$', max(grid, key=lambda p: s.prod(1/p if m <= p else 0 for m in [2, 4, 5])) == 5)
    card('estimator', 3, '不一致', near(2*stats.norm.sf(1), .31731050786))
    card('ci-mean', 2, '[18.04,21.96]', [round(v, 2) for v in stats.norm.interval(.95, loc=20, scale=6/36**.5)] == [18.04, 21.96])
    card('ci-difference', 2, '[0.04,3.96]', [round(v, 2) for v in stats.norm.interval(.95, loc=12-10, scale=(9/25+16/25)**.5)] == [.04, 3.96])
    lo, hi = [40/stats.chi2.ppf(v, 10) for v in [.975, .025]]
    card('ci-variance', 3, '[40/q_{0.975},40/q_{0.025}]', lo < hi and near(stats.chi2.cdf(40/lo, 10)-stats.chi2.cdf(40/hi, 10), .95))
    # Equal type I error does not set a conditional probability in a mixture.
    posterior = lambda p: .05*p/(.05*p+.80*(1-p))
    card('test-errors', 1, '无法求', posterior(.5) != posterior(.2))
    card('test-mean', 2, '故拒绝', stats.norm.cdf(-1.8) < .05)
    card('test-two', 3, '=17', s.diag(projector(8), projector(11)).rank() == 17)
    card('test-variance', 1, '左尾', near(stats.f.ppf(.05, 12, 8), 1/stats.f.isf(.05, 8, 12)))


if __name__ == '__main__':
    if not __debug__:
        raise SystemExit('Run without -O to retain assertions')
    for section in (limits, derivatives, integrals, equations, multiple, algebra, probability, statistics):
        section()
    assert len(checked) == 256 and checked == set(cards)
    print(f'{len(checked)} 份找错草稿，首错行号、修正文本片段及关键计算或反例复核通过。')

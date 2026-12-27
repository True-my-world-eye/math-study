"""Cross-check the original fill-in exercises by a second calculation.

The short models below are transcribed from the problem statements, independently
of the printed solutions. They are numerical and structural regression checks,
not proofs about the underlying theorems. Do not evaluate user input here.
"""
import ast
from collections import Counter
import json
from pathlib import Path

import mpmath as mp
from mpmath import (atan, cos, diff, exp, factorial, findroot, inf, log, matrix,
                    pi, quad, sin, sqrt, tan)

from check_numeric import normalize, value

ROOT = Path(__file__).resolve().parents[1]
mp.mp.dps = 72
eps = mp.mpf('1e-13')


def integral(func, start=0, end=1):
    return quad(func, [start, end])


def roots(*coeff):
    return [mp.re(x) for x in mp.polyroots(coeff) if abs(mp.im(x)) < eps]


def rank(a):
    return sum(s > eps for s in mp.svd(matrix(a), compute_uv=False))


def extremum(f, near):
    return f(findroot(lambda x: diff(f, x), near))


def check_fill():
    # Evaluate the limits well inside working precision. For oscillating
    # sequences we bound the oscillatory term, not just one subsequence.
    h = mp.mpf('1e-19')
    n = 10**38
    f = lambda x: x**3 + 2*x*x - 1
    a, b = 3, -2
    u = findroot(lambda x: x**3 + x - 2, 1)
    first = {
        'domain': extremum(lambda x: x + 4/x, 2),
        'compose': ((5 + 1)/2)**2 + 1,
        'elementary-function': atan(tan(3*pi/4)),
        'parity': (f(2) + f(-2))/2,
        'period': 2*pi/2,
        'limit-def': (3*n + 1)/(2*n + 1),
        'limit-sides': -h/sqrt(h*h),
        'limit-rules': (a*a + b)/(a-b),
        'squeeze': sqrt(2/n),
        'recurrence': findroot(lambda x: x - (x+3)/2, 0),
        'small-order': next(k for k in range(1, 6) if abs(mp.expm1(h*h)/h**k - 1) < eps),
        'equivalent': (1-cos(3*h))/(h*sin(2*h)),
        'trig-limit': sin(1-cos(h))/h**2,
        'power-limit': (1+3*h)**(1/h),
        'rationalize': sqrt(1/h**2 + 6/h) - 1/h,
        'hospital': h*log(h),
        'taylor-limit': (log(1+h)-h)/h**2,
        'continuity': sin(4*h)/h,
        'discontinuity': len(set(roots(1, 0, -1)) & set(roots(1, -1, 0))),
        'ivt': sum(0 <= x <= 1 for x in roots(1, 0, 1, -1)),
        'derivative': (4*(3*h)-4*(-h))/h,
        'differentiable': diff(mp.log1p, 0),
        'join-diff': 1 - diff(lambda x: x**3, 1),
        'tangent': -exp(0)/diff(exp, 0),
        'differential': sqrt(4) + diff(sqrt, 4)*mp.mpf('.04'),
        'derivative-rules': diff(lambda x: 2**x+log(x, 2), 1),
        'chain': diff(lambda x: x*exp(2*x), 0),
        'inverse-derivative': 1/diff(lambda x: x**3+x, u),
        'implicit': diff(lambda x: sqrt(25-x*x), 3),
        'parametric': diff(lambda x: log(x)**2, 1, 2),
        'log-diff': diff(lambda x: (1+x)**x, 0),
        'higher': diff(lambda x: x*x*exp(x), 0, 5),
        'coefficient': diff(lambda x: log(1+x*x), 0, 6),
        'fermat': sum(12*x*x-4 > 0 for x in roots(4, 0, -4, 0)),
        'rolle': len(roots(5, 0, -15, 0, 4)),  # x(x²-1)(x²-4)
        'lagrange': findroot(lambda x: 3*x*x - 27/3, 2),
        'cauchy': findroot(lambda x: 3*x*x*(4-1) - 2*x*(8-1), 1.5),
        'taylor-bound': mp.mpf('0.1')**4/factorial(4),
        'monotone': max(roots(3, 0, -12))-min(roots(3, 0, -12)),
        'extrema': extremum(lambda x: x**4-4*x+5, 1),
        'concavity': findroot(lambda x: diff(lambda t: t*exp(-t), x, 2), 2),
        'asymptote': sqrt(1/h**2+1)-1/h,
        'sketch': len(roots(-1, 0, 1)),
        'roots': int(abs(extremum(lambda x: exp(x)-x-1, 0)) < eps),
        'inequality': extremum(lambda x: log(x)-x, 1),
        'optimization': extremum(lambda x: x*(10-x), 4),
        'curvature': 1/abs(diff(lambda x: 2*x*x, 0, 2)),
    }
    second = {
        'primitive': 4+integral(lambda x: 3*x*x, 1, 2),
        'primitive-exists': cos(h),
        'integral-table': integral(lambda x: 1/(1+x*x)),
        'substitute': integral(lambda x: x/(1+x*x)),
        'substitute-two': integral(lambda x: sqrt(1-x*x)),
        'parts': integral(lambda x: x*exp(x)),
        'cyclic-parts': integral(lambda x: sin(x)**3, 0, pi/2),
        'rational': integral(lambda x: 1/(x*(x+1)), 1, 2),
        'trig-integral': integral(lambda x: sin(x)**2*cos(x)**2, 0, pi/2),
        'radical': integral(lambda x: 1/(1+sqrt(x))),
        'riemann': n*(n+1)*(2*n+1)/(6*n**3),
        'newton': quad(abs, [-1, 0, 2]),
        'integral-bound': integral(lambda x: 3*x*x, 0, 2),
        'mean-integral': integral(sin, 0, pi)/pi,
        'variable-limit': integral(exp, h, 2*h)/h,
        'symmetry': integral(lambda x: x*sin(x), 0, pi),
        'def-change': integral(lambda x: exp(x)/(1+exp(x)), 0, log(2)),
        'integral-parts': integral(lambda x: x*atan(x)),
        'improper': integral(lambda x: exp(-2*x), 0, inf),
        'singular': integral(lambda x: x**(-mp.mpf(2)/3)),
        'comparison-integral': integral(lambda u: 1/u**2, 1, inf),  # u = ln x
        'integral-equation': findroot(lambda k: integral(lambda t: t+k)/2-k, 1),
        'area': integral(lambda x: 4-x*x, -2, 2),
        'polar-area': pi/2 * integral(lambda r: r, 1, 3),
        'volume': 3*pi*(2**2-1**2),
        'shell': integral(lambda x: 2*pi*x*x*x),
        'arc': integral(lambda t: sqrt((2*cos(t))**2 + (2*sin(t))**2), 0, pi/2),
        'surface-area': integral(lambda x: 2*pi*x*sqrt(1+1**2)),
        'section': integral(lambda x: 1-x**2, -1, 1),
        'work': integral(lambda x: 3*x*x+2, 0, 2),
        'pressure': integral(lambda y: 10*2*y, 1, 3),
        'centroid': integral(lambda x: 2*x*x)/integral(lambda x: 2*x),
        'separate': 3*exp(integral(lambda x: 2*x)),
    }
    e, dot, norm = mp.e, mp.fdot, mp.norm
    x0, y0 = findroot(lambda x, y: (2*x-2, 4*y+8), (0, 0))
    g = lambda t: (1+t)**2*(2-t)+3*(2-t)
    direction = (4, -3)
    rhs = matrix([1, 2])
    third = {
        'homogeneous': e*integral(lambda t: 2/t, 1, e),
        'linear-ode': exp(-log(2))*integral(exp, 0, log(2)),
        'order-reduce': 1+2+integral(lambda t: (1-t)*6*t),
        'superposition': 3*3-2*3,
        'characteristic': cos(sqrt(4)*pi/2),
        'nth-order': next(k for k in range(5) if diff(lambda x: x**4-x*x, 0, k))-1,  # multiplicity of r=0 in r²(r²-1)
        'particular': 1/diff(lambda x: x*exp(x), 0, 2),
        'ode-model': 80*exp(-log(2)*6/2),
        'bernoulli': findroot(lambda y: 1-1/y-mp.mpf('.5'), 1),
        'exact-ode': integral(lambda x: 2*x)+integral(lambda y: 1+2*y),
        'euler-ode': max(roots(1, 0, -4)),
        'multi-domain': sqrt(25-3**2),
        'multi-limit': h,  # |x²y/(x²+y²)| ≤ |y|
        'partial': diff(lambda y: 2*exp(2*y), 0),
        'total': diff(g, 0),
        'multi-chain': diff(lambda t: (t**2)**2+(2*t)**2, 1),
        'mixed': diff(lambda x, y: exp(x*y), (0, 0), (1, 1)),
        'implicit-multi': 2/diff(lambda z: z+exp(z), 0),
        'implicit-system': mp.lu_solve(matrix([[1, 1], [1, -1]]), rhs)[0],
        'hessian': x0*x0+2*y0*y0-2*x0+8*y0,
        'lagrange-mult': extremum(lambda t: sin(t)*cos(t), .7),
        'closed-region': extremum(lambda x: x*(6-x), 3),
        'gradient': dot((3, 4), direction)/norm(direction),
        'taylor-two': diff(lambda y: log(1+2*y), 0, 2)/2,
        'double': 2*pi*integral(lambda r: 3*r, 0, 2),
        'double-mean': integral(lambda r: r**3, 0, 2)/integral(lambda r: r, 0, 2),
        'cartesian': integral(lambda x: x**2/2),
        'order': integral(lambda x: x*exp(x*x)),
        'polar': 2*pi*integral(lambda r: r**3),
        'double-sym': integral(lambda t: cos(t)**2, 0, 2*pi)*integral(lambda r: r**3),
        'double-improper': integral(lambda x: exp(-x*x), 0, inf)**2,
    }
    v, w = (1, 0, 1), (-1, 1, 0)
    fourth = {
        'series': mp.nsum(lambda k: 1/(k*(k+1)), [1, inf]),
        'geometric': mp.nsum(lambda k: 3**(-k), [2, inf]),
        'series-compare': n**2*(3*n+2)/(n**3+1),
        'ratio-root': n/(2*n+1),
        'alternating': 1/(19+1),
        'function-series': mp.nsum(lambda k: (1+1**2)**(-k), [0, inf]),
        'radius': findroot(lambda x: x*x/9-1, 2),
        'power-sum': mp.nsum(lambda k: k/2**k, [1, inf]),
        'maclaurin': diff(lambda x: cos(2*x), 0, 4)/factorial(4),
        'binomial-series': diff(lambda x: sqrt(1+2*x), 0, 2)/2,
        'taylor-series': 2**129/factorial(129),
        'fourier': integral(lambda x: 3, -pi, pi)/pi,
        'dirichlet': (2*pi+0)/2,
        'dot-space': findroot(lambda y: dot((1, y, 2), (2, 1, -3)), 0),
        'cross': mp.det(mp.diag([2, 3, 4]))/factorial(3),
        'plane': dot((1, 2, 3), (1, -1, 2)),
        'line-relations': abs(dot(v, w))/(norm(v)*norm(w)),
        'distance': 6/norm((2, -1, 2)),
        'quadrics': sqrt(4+1**2+(-2)**2),
        'surface-types': extremum(lambda z: sqrt(z*z+4), 0),
        'projection': sqrt(9-1**2),
        'tangent-plane': 3-dot((2, 4), (1, 1)),
        'triple': 3*integral(lambda x: x),
        'cylindrical': 2*2*pi*integral(lambda r: r**3),
        'line-one': integral(lambda t: cos(t)**2, 0, 2*pi),
        'line-two': integral(lambda t: cos(t)**2+sin(t)**2, 0, 2*pi),
        'green': (1+1)*2*3,
        'potential': integral(lambda t: 2*t+t*2),
        'surface-one': 2*pi*integral(lambda t: 2**2*sin(t), 0, pi),
        'flux': 2*pi*integral(lambda t: cos(t)*sin(t), 0, pi/2),
        'oriented': 2*pi*integral(sin, 0, pi),
        'gauss': (2-1+1)*1**3,
        'stokes': integral(lambda t: 2*sin(t)**2+2*cos(t)**2, 0, 2*pi),
        'field': 2*1+1+2,
        'inertia': integral(lambda y: y**2),
        'marginal': diff(lambda q: q*(20-q), 4),
        'elasticity': 3*10/(120-3*10),
        'surplus': integral(lambda q: 10-q-6, 0, 4),
        'economic-ode': 12*exp(integral(lambda p: -2/p, 1, 2)),
        'difference': 2*(2*(2*2+1)+1)+1,
        'difference-force': sum(range(5)),
    }
    # For identities stated for arbitrary matrices, use one nontrivial
    # instance as a regression witness, in addition to the written argument.
    M = matrix([[1, 3, -1], [2, 2, 3], [7, 4, -2]])
    K = M-M.T
    vector = matrix([4, 1, -3])
    E = mp.eye(3)
    E[2, 0] = -4
    D = mp.diag([2, 5])
    original = matrix([[1, 1], [0, 1]])
    rows = matrix([[1, 2, 0], [3, 1, 2], [1, 2, 4]])
    A = mp.diag([0, 1, 1, 1, 1, 1])
    B = mp.diag([1, 0, 0, 1, 1, 1])
    small = mp.diag([-3, 1, 1])
    gram = matrix([[2, 0, 0, 1], [1, 1, 0, 0], [3, 1, 0, 1]])
    fifth = {
        'det-sign': factorial(5),
        'det-row': mp.det(-2*mp.diag([-2, 1, 1, 1])),
        'det-linear': mp.det(mp.diag([-2, 1, 1])*matrix([[1, 1, 0], [1, -1, 0], [0, 0, 1]])),
        'cofactor': mp.det(matrix([rows[1, :].tolist()[0], rows[1, :].tolist()[0], rows[2, :].tolist()[0]])),
        'det-product': mp.det(K),
        'vandermonde': mp.det(matrix([[x**p for x in range(4)] for p in range(4)])),
        'det-recursive': mp.det(matrix([[2 if i == j else -int(abs(i-j) == 1) for i in range(4)] for j in range(4)])),
        'mat-multiply': dot([2, -1, 0], [3, 4, 5]),
        'symmetric': (vector.T*K*vector)[0],
        'mat-power': (matrix([[1, 2], [0, 1]])**20)[0, 1],
        'inverse': (matrix([[3, 1], [2, 1]])**-1)[1, 0],
        'adjoint': mp.det(2*mp.det(small)*small**-1),
        'elementary': (E**-1)[2, 0],
        'rank': rank([[1, 2, 3], [2, 4, 6], [1, 1, 1]]),
        'rank-one': dot([1, -1, 2], [2, 3, 1]),
        'rank-product': rank(A*B),
        'block': rank(mp.diag([1, 1, 0, 1, 1, 1])),
        'span': mp.lu_solve([[1, 1], [1, -1]], [5, 1])[0],
        'independent': findroot(lambda a: 6-2*a, 0),
        'max-independent': rank([[1, 0, 1, 3], [0, 1, 2, 2], [0, 0, 0, 0]]),
        'equivalent-group': rank([[1, 0, 0, 2, 1], [0, 1, 0, 2, 2], [0, 0, 1, -1, 0]]),
        'inner-product': findroot(lambda a: dot([2, a, -1], [1, 2, 6]), 1),
        'schmidt': 3/norm([3, 4, 0]),
        'orthogonal': norm((2, -3, 6)),
        'vector-space': 4-rank([[1, 1, 1, 1]]),
        'transition': mp.lu_solve([[1, 1], [1, -1]], [4, 2])[1],
        'cramer': 10/(-4),
        'system-rank': 5-3,
        'null-basis': 4-0,
        'particular-system': findroot(lambda k: 3+k, 0),
        'parameter-system': findroot(lambda t: t-2, 0),
        'system-from-solutions': dot([1, -2, 3], [1, 0, 2]),
        'common-solutions': 4-3,
        'eigen': (matrix([[3, 1], [1, 3]])*matrix([1, -1]))[0],
        'trace': 2*3*(8-2-3),
        'eigen-transform': -12/3,
        'similarity': rank(rows**-1*M*rows),
        'diagonalize': rank(mp.diag([2, 2, 2, 3])-2*mp.eye(4)),
        'eigen-power': (mp.diag([3, -1])**3*matrix([2, 1]))[0],
        'reconstruct': (original*D*original**-1)[0, 1],
        'spectral': rank(mp.diag([-3, -1, 2, 4])**2-mp.eye(4)),
        'quadratic-matrix': rank([[1, 2], [2, 4]]),
        'congruence': 4-3,
        'complete-square': 5-2*2**2,
        'orth-form': mp.det(mp.diag([4, -3])),
        'quadratic-extrema': min(mp.eigsy(matrix([[5, 2], [2, 5]]), eigvals_only=True)),
        'positive': next(a for a in range(1, 20) if min(mp.eigsy(matrix([[1, 3], [3, a]]), eigvals_only=True)) > eps),
        'gram': 4-rank(gram.T*gram),
    }
    choose = mp.binomial
    sample = [1, 2, 3]
    average = sum(sample)/len(sample)
    sixth = {
        'event': 1-.85,
        'event-count': 3*(.2-.1),
        'classical': choose(4, 1)/choose(5, 2),
        'geometric-prob': integral(lambda x: 1-x),
        'conditional': (3-1)/(3+2-1),
        'bayes': (2/3+1/4)/2,
        'independent-event': 1-2**(-3),
        'cdf': .8-.3,
        'pmf': 1/mp.nsum(lambda k: 3**(-k), [1, inf]),
        'density': 1/integral(lambda x: x*x),
        'binomial': 20*.3*(1-.3),
        'geometric-dist': mp.nsum(lambda k: k*.2*.8**(k-1), [1, inf]),
        'hypergeom': sum(k*choose(8, k)*choose(12, 5-k) for k in range(6))/choose(20, 5),
        'poisson': max(roots(1, -4, 0)),
        'uniform-dist': integral(lambda x: x*x/6, -3, 3),
        'exponential': integral(lambda x: (x-4)**2*exp(-x/4)/4, 0, inf),
        'normal': integral(lambda x: mp.npdf(x, -2, 2), -2, inf),
        'transform-dist': findroot(lambda x: -log(x)-1, .4),
        'joint-cdf': .8-.3-.4+.1,
        'joint-table': 1-.6-.5+.2,
        'marginal-density': 1/integral(lambda x: x, 0, 2),
        'uniform-region': 1/integral(lambda x: 2*(1-x/3), 0, 3),
        'conditional-dist': .12/.4,
        'variable-independence': .6*.5,
        'bivariate-normal': -sqrt(4*9)/2,
        'convolution': integral(lambda x: exp(-x)*exp(-(1-x))),
        'extreme-dist': (1-.4)**2,
        'ratio-dist': integral(lambda y: y/2),
        'expectation': 10*factorial(9)/factorial(10),
        'moments': sum(x-average for x in sample)/len(sample),
        'joint-moments': integral(lambda x: x*x)*integral(lambda y: y),
        'variance': 14-3**2,
        'covariance': 8-2*3,
        'correlation': 3/sqrt(9*4),
        'chebyshev': 1-9/6**2,
        'lln': 2*4-1,
        'clt': sqrt(16/64),
        'laplace-clt': sqrt(100*.5*(1-.5)),
        'sample': sum((x-average)**2 for x in sample)/(len(sample)-1),
        'empirical': 4/10,
        'chi-square': 2*7,
        'student-t': 16-1,
        'f-dist': 1-.025,
        'quantile': (1-.1)-(1-.9),
        'sampling': (10-1)/9,
        'mom-estimate': 1/5,
        'mle': findroot(lambda x: (2+3+7)/x-3, 3),
        'mle-boundary': max(map(abs, [-5, 3, 1])),
        'estimator': 1/(3/4),
        'ci-mean': 1.96*5/sqrt(100),
        'ci-difference': ((5-1)*4+(9-1)*7)/(5+9-2),
        'ci-variance': max(30/x for x in [5, 20]),
        'test-errors': 1-.18,
        'test-mean': (12-10)/(4/sqrt(16)),
        'test-two': (9-7)/sqrt(8/16+8/16),
        'test-variance': (11-1)*6/4,
    }
    groups = [first, second, third, fourth, fifth, sixth]
    expected = {k+'-f': v for g in groups for k, v in g.items()}
    assert len(expected) == sum(map(len, groups))
    return expected


def main():
    bank = json.loads((ROOT/'.generated/basics.json').read_text(encoding='utf8'))
    fill = {q['id']: q for q in bank if q['kind'] == 'fill'}
    expected = check_fill()
    if fill.keys() != expected.keys():
        raise ValueError(sorted(fill.keys() ^ expected.keys()))
    errors = []
    for key, q in fill.items():
        answer = value(ast.parse(normalize(q['answer']), mode='eval').body)
        if not mp.isfinite(expected[key]) or abs(answer-expected[key]) > eps*max(1, abs(answer)):
            errors.append((key, str(answer), str(expected[key])))
    if errors:
        raise ArithmeticError(errors)
    subjects = Counter(q['chapter'][0] for q in fill.values())
    print(len(fill), '道原创填空的独立计算或结构核对通过', dict(subjects))


if __name__ == '__main__':
    main()

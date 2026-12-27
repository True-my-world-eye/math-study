"""Independently recompute selected steps for the 2021–27 written papers.

Run after building with the local papers. Every check is pinned to text in
the stem, the main solution and the additional route. No text from a problem
is run as Python. Proof checks exercise identities, bounds and examples and
are not formal proofs. The same problem in several tracks is counted once
in the list of calculations and separately in the list of printed locations.
"""
from collections import Counter
from pathlib import Path
import json

import mpmath as mp
import sympy as s
from sympy import E, Matrix as M, Rational as R, cos, diff, exp, integrate as integral, log, pi, sin, sqrt

mp.mp.dps = 40
papers = {}
for i in (1, 2, 3):
    archive = json.loads(Path(f'.generated/coaching-{i}.json').read_text('utf8'))
    papers.update({k: v['guide'] for k, v in archive.items() if v['kind'] == 'written' and int(k[3:7]) >= 2021})
seen = set()
cases = Counter()
current = ''


def case(refs, stem, result, alternative):
    global current
    current = refs
    year, *ids = refs.split('.')
    cases[year] += 1
    for ref in ids:
        key = f'p{ref[0]}-20{year}-{ref[1:]}'
        g = papers[key]
        assert key not in seen, key
        for fragment, body in [
            (stem, ' '.join(g['stem']['paragraphs'])),
            (result, ' '.join(line['body'] for line in g['steps'])),
            (alternative, g['alternative'])
        ]:
            assert fragment in body, (key, fragment, body)
        seen.add(key)


def eq(u, v):
    assert s.simplify(u-v) == 0, (current, u, v)


def matrix(a, b):
    assert a.shape == b.shape
    for x, y in zip(a, b):
        eq(x, y)


def close(u, v, tol='1e-25'):
    if isinstance(v, s.Basic):
        v = mp.mpf(str(v.evalf(38)))
    assert abs(u-v) <= mp.mpf(tol)*max(1, abs(v)), (current, u, v)


def y21():
    x, y, t, a, b = s.symbols('x y t a b', real=True)
    case('21.117.217', 'e^{t^2}', '1/2', "N''(0)")
    numerator = (1+integral(exp(t*t), (t, 0, x)))*sin(x)-exp(x)+1
    denominator = (exp(x)-1)*sin(x)
    for f, second in [(numerator, 1), (denominator, 2)]:
        for j, value in enumerate([0, 0, second]):
            eq(diff(f, x, j).subs(x, 0), value)

    case('21.118', 'n(n+1)', '1-x', "H''")
    h = x+(1-x)*log(1-x)
    eq(diff(h, x, 2), 1/(1-x))
    for u in [mp.mpf('0.2'), mp.mpf('0.7')]:
        close(mp.nsum(lambda n: mp.exp(-n*u)+u**(n+1)/(n*(n+1)), [1, mp.inf]),
              1/mp.expm1(u)+u+(1-u)*mp.log1p(-u))

    case('21.119', '4x+2y+z', '66', '12,66')
    for X, Y, Z in [(4, 1, 12), (-8, -2, 66)]:
        assert X*X+2*Y*Y-Z == 6 and 4*X+2*Y+Z == 30
    eq(sqrt(R(81, 2))*sqrt(16+2), 27)

    case('21.120', 'x^2+4y^2', r'-\pi', r'-d\theta/2')
    eq(2*pi*integral((4-x*x)*x, (x, 0, 2)), 8*pi)
    close(mp.quad(lambda u: -4/(1+3*mp.sin(u)**2), [0, mp.pi/2]), -pi)

    case('21.121', '(a+3)E-A', 'vv^T/3', 'b=-1/3')
    v = M([1, 1, -1])
    B = v*v.T
    C = 2*s.eye(3)-B/3
    matrix(C*C, 4*s.eye(3)-B)
    assert C.is_positive_definite

    case('21.122.322', 'X/Y', r'2\ln2-1', 'P(R>r)')
    eq(integral(x/(2-x), (x, 0, 1)), 2*log(2)-1)
    eq(integral((1-x)/(1+x), (x, 0, 1)), 2*log(2)-1)

    case('21.218', 'x|x|', 'x-1', '(x-t)^2')
    f = x*x/(1+x)
    eq(f-f.subs(x, t)-diff(f, x).subs(x, t)*(x-t), (x-t)**2/(1+x)/(1+t)**2)
    eq(diff(f, x, 2), 2/(1+x)**3)

    case('21.219', r'\sqrt x', '425', '425')
    g = t**3/3-t
    eq((2*t)**2+diff(g, t)**2, (t**2+1)**2)
    eq(integral(1+t*t, (t, 2, 3)), R(22, 3))
    eq(2*pi*integral(g*(1+t*t), (t, 2, 3)), 425*pi/9)

    case('21.220', "xy'-6y", '4/3', '11/6')
    y0 = 1+x**6/3
    eq(x*diff(y0, x)-6*y0, -6)
    eq(y0.subs(x, sqrt(3)), 10)
    intercept = y0+x/diff(y0, x)
    eq(diff(intercept, x), 2*(x**10-1)/x**5)
    eq(intercept.subs(x, 1), R(11, 6))

    case('21.221', '(x^2+y^2)^2', '1/48', '1/48')
    eq(integral(cos(t)*sin(t)*cos(2*t)**2/4, (t, 0, pi/4)), R(1, 48))
    eq(integral((t-t*t)/8, (t, 0, 1)), R(1, 48))

    case('21.222.321', '1&a&b', '3,3,1', 'a+b-2')
    A = M([[2, 1, 0], [1, 2, 0], [1, a, b]])
    poly = (A-s.eye(3))*(A-3*s.eye(3))
    eq(poly[2, 0], a+b-2)
    eq(poly[2, 2], (b-1)*(b-3))
    for aa, bb in [(1, 1), (-1, 3)]:
        assert A.subs({a: aa, b: bb}).is_diagonalizable()

    case('21.317', '1+|x|', 'e^{-1}-e', 'e^{-1}-e')
    k = (1/E-E)/pi
    for sign in [1, -1]:
        value = k*s.atan(sign/x)+(1+x)**(sign/x)
        eq(s.limit(value, x, 0, dir='+'), (E+1/E)/2)

    case('21.318', '2x^2', r'1/2-2\ln2', '3,24')
    f = log(x**2)+((x-1)**2+y**2)/(2*x**2)
    for r, u, value in [(-1, 3, 2), (R(1, 2), 24, R(1, 2)-2*log(2))]:
        point = {x: r, y: 0}
        eq(f.subs(point), value)
        matrix(s.hessian(f, (x, y)).subs(point), s.diag(u, 1/s.sympify(r)**2))

    case('21.319', '(x+y)^2', '(e-1)^2/8', '1+e^2-2e')
    eq((integral(x*exp(x), (x, 0, 1))+integral((2-x)*exp(x), (x, 1, 2)))/8, (E-1)**2/8)
    close(mp.quad(lambda r: r*mp.exp(r*r)*mp.expm1(r*r)/2, [0, 1]), (E-1)**2/8)

    case('21.320', 'n(n+1)', r'2\ln2-1', "S'(x)")
    eq(diff(h, x), -log(1-x))
    eq(h.subs(x, -1), 2*log(2)-1)
    eq(s.limit(h, x, 1, dir='-'), 1)
    for n in range(1, 10):
        p = x**(n+1)/(n*(n+1))
        eq(x*diff(p, x)-(n+1)*p, 0)
        eq(diff(h, x, n+1).subs(x, 0), s.factorial(n-1))


def y22():
    x, t, h, q, u, v = s.symbols('x t h q u v', positive=True)
    case('22.117.317', '2+\\sqrt x', '2x', 'Y=2t^2')
    y = 2*x+exp(1-sqrt(x))
    eq(diff(y, x)+y/(2*sqrt(x)), 2+sqrt(x))
    eq(y.subs(x, 1), 3)
    eq(s.limit(y-2*x, x, s.oo), 0)

    case('22.118.219.319', '(x-y)^2', r'2\pi-2', r'\pi s/2')
    eq(integral(1/(1+x**2), (x, -1, 1)), pi/2)
    eq(integral(2*(1-sin(2*t)), (t, 0, pi/2))+integral(pi*x/2, (x, 0, 2)), 2*pi-2)

    case('22.119', '4x^2+y^2+z^2', '为零', '12x^2')
    eq(integral(integral((1-3*x**2*cos(t)**2-x**2*sin(t)**2)*x/2, (x, 0, 1)), (t, 0, pi/2)), 0)

    case('22.120.221', "f''(x)", 'h^2', '中点切线')
    f = s.Function('f')
    g = f(x+t)+f(x-t)-2*f(x)
    eq(g.subs(t, 0), 0)
    eq(diff(g, t).subs(t, 0), 0)
    eq(diff(g, t, 2).subs(t, 0), 2*diff(f(x), x, 2))
    eq(integral(t**2/2, (t, -h, h))/(2*h), h**2/6)

    case('22.121', 'ijx_ix_j', '14', 'Q=I-2')
    w = M([1, 2, 3])
    e = M([1, 0, 0])-w/sqrt(14)
    P = s.eye(3)-2*e*e.T/e.dot(e)
    matrix(P.T*P, s.eye(3))
    matrix(P.T*w*w.T*P, s.diag(14, 0, 0))

    case('22.122.322', '2\\theta', 'n+m', 'N/T')
    n, m, T = s.symbols('n m T', positive=True)
    eq(diff(-(n+m)*log(t)-T/t, t), (T-(n+m)*t)/t**2)
    eq((n*t**2+m*(2*t)**2/4)/(n+m)**2, t**2/(n+m))

    case('22.217', 'e^{x^2}', "f'(1)=-1", 'b=-1')
    eq(s.limit((exp(x**2)-1-3*sin(x)**2)/x**2, x, 0), -2)

    case('22.218', "2xy'-4y", '(e^2+1)/4', '(x-1/x)/2')
    p = (x-1/x)/2
    eq(2*x*p-4*(x*x/4-log(x)/2), 2*log(x)-1)
    eq(1+p*p, ((x+1/x)/2)**2)
    eq(integral((x+1/x)/2, (x, 1, E)), (E**2+1)/4)

    case('22.220', '2(u-v)', '鞍点', 'H_u-H_v')
    z = (u*u+v*v)*exp(-u-v)
    eq(diff(z, u)-diff(z, v), 2*(u-v)*exp(-u-v))
    eq(z.subs(v, 0), u*u*exp(-u))
    matrix(s.hessian(z, [u, v]).subs({u: 1, v: 1}), M([[0, -2], [-2, 0]])/E**2)

    case('22.222.321', '2x_1x_3', '2,4,4', 'x_1+x_3')
    A = M([[3, 0, 1], [0, 4, 0], [1, 0, 3]])
    assert A.eigenvals() == {2: 1, 4: 2}
    r = M([x, u, v])
    eq((r.T*(A-2*s.eye(3))*r)[0], (x+v)**2+2*u*u)

    case('22.318', '1160-1.5Q', '384', '96t(580-t-36t^2)')
    labor = t**3
    price = 1160-R(3, 2)*q
    output = 12*sqrt(4*labor)*labor**R(1, 6)
    profit = (price*q).subs(q, output)-32*labor
    eq(diff(profit, t), 96*t*(4-t)*(36*t+145))
    eq(output.subs(t, 4), 384)

    case('22.320', '(-4)^n', r'\pi/4+\ln3', '2N+3')
    for a in [mp.mpf(-1), mp.mpf('-0.6'), mp.mpf(0), mp.mpf('0.8'), mp.mpf(1)]:
        fn = lambda w: 1/(1+(a*w)**2)+1/(1-(a*w/2)**2)
        value = mp.quad(fn, [0, 1])
        close(value, (mp.atan(a)+mp.log((2+a)/(2-a)))/a if a else 2)
        for count in [1, 2, 3, 8, 20]:
            partial = sum(((-a*a)**j+(a*a/4)**j)/(2*j+1) for j in range(count))
            assert abs(value-partial) <= (1+R(4, 3)/4**count)/(2*count+1)


def y23():
    x, y, t, z, a, u = s.symbols('x y t z a u', positive=True)
    case('23.117', '(1,2)', '(e^4-5)/4', "2y-(xy)'")
    f = x*(2-log(x))
    eq(f-x*diff(f, x), x)
    eq(2*integral(f, (x, 1, u))-u*f.subs(x, u)+2, (u**2-1)/2)
    eq(integral(f, (x, 1, E**2)), (E**4-5)/4)

    case('23.118', '(y-x^2)(y-x^3)', '-4/729', '8/27')
    f = (y-x**2)*(y-x**3)
    point = {x: R(2, 3), y: R(10, 27)}
    eq(f.subs(point), -R(4, 729))
    for var in [x, y]:
        eq(diff(f, var).subs(point), 0)
    H = s.hessian(f, [x, y]).subs(point)
    eq(H[0, 0], R(100, 27))
    eq(H.det(), R(8, 27))

    case('23.119', r'3yz\,dy\,dx', r'5\pi/4', r'7\pi/4')
    top = integral(integral(2*x*(1-x), (y, -sqrt(1-x*x), sqrt(1-x*x))), (x, -1, 1))
    side = integral(cos(t)**2*(1-cos(t))**2, (t, 0, 2*pi))
    eq(top, -pi/2)
    eq(side, 7*pi/4)
    eq(top+side, 5*pi/4)

    case('23.120.221.320', 'f(-a)', 'a^2+c^2', 'M(a^2+c^2)')
    c, p, q = s.symbols('c p q', real=True)
    L = p*t*(t+a)/(2*a*a)+q*t*(t-a)/(2*a*a)
    for pos, height in [(a, p), (0, 0), (-a, q)]:
        eq(L.subs(t, pos), height)
    eq(diff(L, t, 2), (p+q)/a**2)
    eq(integral(c-u, (u, -a, c))+integral(u-c, (u, c, a)), a*a+c*c)

    case('23.121', 'x=Py', '2+2=5', '3y_3')
    A = M([[1, 1, -1], [1, 2, 0], [-1, 0, 2]])
    B = M([[1, 0, 0], [0, 1, 1], [0, 1, 1]])
    P = M([[-1, 1, 3], [1, 0, -1], [0, 0, 1]])
    matrix(P.T*A*P, B)
    eq(P.det(), -1)
    assert max(A.eigenvals()) == 3 and max(B.eigenvals()) == 2

    case('23.122', 'X^2+Y^2', 'f_Z(z)=2z', 'F_Z(z)=z^2')
    eq(2*pi*integral(2*x**3/pi, (x, 0, sqrt(z))), z**2)
    eq(integral(cos(t)*sin(t), (t, 0, 2*pi)), 0)
    assert 2*R(3, 4)**2 > 1

    case('23.217', '(e^2,0)', 'e^3', 'e^u/u')
    area = -x*x/(2*diff(x*(2-log(x)), x))
    eq(area.subs(x, exp(u/2+1)), E**2*exp(u)/u)
    eq(diff(area, x).subs(x, exp(R(3, 2))), 0)
    eq(area.subs(x, exp(R(3, 2))), E**3)

    case('23.218', r'e^{\cos y}', '-e^2/2', 'xe+x^2/2')
    f = x*exp(cos(y))+x*x/2
    for yy, determinant in [(0, E**2), (pi, -E**-2)]:
        r = -exp(cos(yy))
        eq(diff(f, x).subs({x: r, y: yy}), 0)
        eq(s.hessian(f, [x, y]).subs({x: r, y: yy}).det(), determinant)
    eq(f.subs({x: -E, y: 0}), -E**2/2)

    case('23.219.318', r'x\sqrt{1+x^2}', r'1-\pi/4', r'\ln(1+\sqrt2)')
    close(mp.quad(lambda r: 1/(r*mp.sqrt(1+r*r)), [1, mp.inf]), log(1+sqrt(2)))
    close(mp.quad(lambda r: 1/(r*r*(1+r*r)), [1, mp.inf]), 1-pi/4)

    case('23.220', '3x^2+y^2', r'\pi\ln2', r'X=\sqrt3x')
    # A slope slice has radial ratio sqrt(2) for every slope.
    eq(log(sqrt(2))*integral(1/(3+x*x), (x, 0, sqrt(3))), pi*log(2)/(8*sqrt(3)))

    case('23.222.321', '2x_1-x_2', '8,6,2', '-2,2,-1')
    A = M([[1, 1, 1], [2, -1, 1], [0, 1, -1]])
    P = M([[0, 4, -1], [1, 3, 0], [-1, 1, 2]])
    matrix(A*P, P*s.diag(-2, 2, -1))
    assert A.trace() == -1 and A.det() == 4 and P.det() != 0

    case('23.317', 'ae^x', '极大值', 'y=-x^2')
    residual = exp(x)+y*y+y-log(1+x)*cos(y)-1
    eq(diff(residual, y).subs({x: 0, y: 0}), 1)
    eq(residual.subs(y, -x*x).series(x, 0, 3).removeO(), 0)

    case('23.319', '(x-1)^2', r'3\sqrt3', r'K(\pi/3)')
    H = lambda r: r*r/2-r**3/3
    K = t+sin(2*t)/2-8*(sin(t)-sin(t)**3/3)/3
    eq(diff(K, t), H(2*cos(t)))
    eq(2*(pi/9+K.subs(t, pi/2)-2*K.subs(t, pi/3)), 3*sqrt(3)-(pi+32)/9)

    case('23.322', 'Y=e^X', '发散', 'dy/(1+y)')
    eq(diff(exp(x)/(1+exp(x)), x), exp(x)/(1+exp(x))**2)
    eq((exp(x)/(1+exp(x))).subs(x, log(y)), y/(1+y))
    assert integral(y/(1+y)**2, (y, 0, s.oo)) == s.oo


def y24():
    x, y, u, v, t, h, n = s.symbols('x y u v t h n', positive=True)
    case('24.117', r'\sqrt{1-y^2}', r'\sqrt2+\ln', r'\csc^2')
    close(2*mp.quad(lambda k: mp.sqrt(1+k*k)-1, [0, 1]), sqrt(2)+log(1+sqrt(2))-2)
    close(mp.quad(lambda k: 1/mp.cos(k)-mp.cos(k), [0, mp.pi/4])+
          mp.quad(lambda k: mp.cos(k)/mp.sin(k)**2-mp.cos(k), [mp.pi/4, mp.pi/2]),
          sqrt(2)+log(1+sqrt(2))-2)

    case('24.118', 'x^3+y^3', '17/27', 's^3-3xys')
    f = x**3+y**3-(x+y)**2+3
    for a in [x, y]:
        eq(diff(f, a).subs({x: 1, y: 1}), -1)
    eq(f.subs({x: t/2, y: t/2}), t**3/4-t*t+3)
    eq(f.subs({x: R(4, 3), y: R(4, 3)}), R(17, 27))
    eq(f.subs({x: 0, y: 3}), 21)

    case('24.119.221.320', "f'(0)=f'(1)", '1/12', 'ct(t-1)')
    g = s.Function('f')
    r = g(t)-(1-t)*g(0)-t*g(1)-h*t*(t-1)
    eq(r.subs(t, 0), 0)
    eq(r.subs(t, 1), 0)
    eq(diff(r, t, 2), diff(g(t), t, 2)-2*h)
    eq(integral(t*(1-t)/2, (t, 0, 1)), R(1, 12))

    case('24.120', '6xyz-yz^2', r'4\sqrt5', 'Q_x-P_y=1')
    z = 2*x-1
    P, Q = 6*x*y*z-y*z*z+2*x*y*z, 2*x*x*z
    eq(diff(Q, x)-diff(P, y), 1)
    eq(x*x+y*y+z*z-2*x, 5*(x-R(3, 5))**2+y*y-R(4, 5))
    eq(pi*R(2, 5)*2/sqrt(5), 4*sqrt(5)*pi/25)

    case('24.121', '(-1,0,2)', '8+(-2)^n', 'A^3+A^2-2A')
    A = M([[-2, 0, 2], [0, -2, -2], [-6, -3, 3]])
    matrix(A**3+A**2-2*A, s.zeros(3))
    for k in range(1, 15):
        matrix(A**k, A+(1-(-2)**(k-1))*(A**2-A)/3)
        matrix(A**k*M([-1, 0, 2]), M([8+(-2)**k, -8+(-2)**(k+1), 12]))

    case('24.122.322', 'X_{(n)}', '(n+2)/(n+1)', 'n+k')
    mean, mean2 = (integral(j*t**(j-1)*(1-(t/h)**n), (t, 0, h)) for j in [1, 2])
    eq(h/mean, (n+1)/n)
    coef = (n+2)/(n+1)
    risk = x*x*mean2-2*x*h*mean+h*h
    eq(diff(risk, x).subs(x, coef), 0)
    eq(risk.subs(x, coef), h*h/(n+1)**2)

    case('24.217.317', '1+x-y', r'(8/3)\ln3', r'3\ln3-4/3')
    eq(integral(3*x-1/(3*x), (x, R(1, 3), 1))+integral(3/x-x/3, (x, 1, 3)), 8*log(3)/3)

    case('24.218', "x^2y''", r'22\sqrt3/5', 'w=Y')
    Y = 2*x**3
    eq(x**2*diff(Y, x, 2)+x*diff(Y, x)-9*Y, 0)
    eq(integral(2*t*t*(4-t*t), (t, 0, sqrt(3))), 22*sqrt(3)/5)
    close(mp.quad(lambda r: 2*r**3*mp.sqrt(4-r*r), [1, 2]), 22*sqrt(3)/5)

    case('24.219', r'\sqrt x', r'4\ln2+3', '4u-1')
    V = integral(x*exp(-2*x), (x, t, 2*t))
    U = (u-u*u+(2*u*u-u)*log(u))/4
    eq(U.subs(u, exp(-2*t)), V)
    eq(4*diff(U, u), (4*u-1)*log(u))
    eq(pi*V.subs(t, log(2)), pi*(4*log(2)+3)/64)

    case('24.220', '3x-y', 'uv/25', '12+1+12')
    f = u*v/25+v**2/50-(u+1)*exp(-u)
    g = f.subs({u: 2*x+y, v: 3*x-y})
    eq(diff(f, u).subs(v, 0), u*exp(-u))
    eq(diff(f, u, v), R(1, 25))
    eq(diff(g, x, 2)+diff(g, x, y)-6*diff(g, y, 2), 1)

    case('24.222', 'x^TBAx', '6y_1^2', 'b=2')
    a, b = s.symbols('a b', real=True)
    A, B = M([[0, 1, a], [1, 0, 1]]), M([[1, 1], [1, 1], [b, 2]])
    assert s.solve(B.T*A.nullspace()[0], [a, b]) == {a: 1, b: 2}
    assert (B*A).subs({a: 1, b: 2}).eigenvals() == {0: 2, 6: 1}

    case('24.318', '1+z^2', r'-1-2\ln2', 'v=y')
    val = -1+(y-y*y)*log(2)
    eq((val+1-y*log(1+val**2)).series(y, 0, 3).removeO(), 0)
    eq(diff(val, y, 2)-diff(exp(x), x, 2).subs(x, 0), -1-2*log(2))

    case('24.319', 'xe^{-2x}', r'4\ln2+3', '4s-1')
    eq(diff(V, t), t*exp(-4*t)*(4-exp(2*t)))
    eq(U.subs(u, R(1, 4)), (4*log(2)+3)/64)

    case('24.321', '1&-1&a&a-1', 'a=1', '3(a-1)')
    A = M([[1, -1, 0, -1], [1, 1, 0, 3], [2, 1, 2, 6]])
    B = M([[1, 0, 1, 2], [1, -1, a, a-1], [2, -3, 2, -2]])
    eq(A[:, :3].det(), 4)
    eq(B[:, :3].det(), 3*(a-1))
    assert B.subs(a, 1).rank() == 2
    vec = A.gauss_jordan_solve(M([0, 2, 3]))[0]
    matrix(B*vec, M([1, 0, -1]))


def y25():
    x, y, t, u, a = s.symbols('x y t u a', real=True)
    case('25.117.217.317', '(x+1)(x^2-2x+2)', r'3\ln2+\pi', 't+2')
    f = 1/((x+1)*(x*x-2*x+2))
    eq(f.subs(x, 1-t), (1/(2-t)+(t+2)/(1+t*t))/5)
    eq(integral(f, (x, 0, 1)), (3*log(2)+pi)/10)

    case('25.118', 'f(x/y)', r'2\ln u', "F''")
    v, w = s.symbols('v w', positive=True)
    f = 1+2*log(v)+log(v)**2/2
    g = f.subs(v, v/w)
    eq(v*v*diff(g, v, 2)+v*w*diff(g, v, w)+w*w*diff(g, w, 2), 1)
    eq(diff(g, v).subs(w, v), 2/v)
    eq(diff(f.subs(v, exp(t)), t, 2), 1)

    case('25.119.221.320', 'x_1<x_2<x_3', "f'(u)<f'(v)", '恒定')
    # A quadratic keeps a fixed gap at adjacent secants. A line cannot.
    for h in [u**2, a*u+t]:
        S = lambda l, r: (h.subs(u, r)-h.subs(u, l))/(r-l)
        eq(S((x+y)/2, y)-S(x, (x+y)/2), (y-x) if h == u**2 else 0)

    case('25.120', 'x+y+z=1', r'-2\pi/\sqrt3', r'-\sqrt3 S')
    axis = M([1, 1, 1])/sqrt(3)
    r = M([0, 0, 1])
    area = pi*(r.dot(r)-r.dot(axis)**2)
    eq(-M([0, 1, 2]).dot(axis)*area, -2*pi/sqrt(3))
    eq(area*(r.dot(axis)-4/sqrt(3)), -2*pi/sqrt(3))

    case('25.121', '-1&-1&a', '2u-s-t', '6-2a')
    A = M([[0, -1, 2], [-1, 0, 2], [-1, -1, a]])
    p = (t*s.eye(3)-A).det()
    eq(diff(p, t).subs(t, 1), 6-2*a)
    eq(p.subs(a, 3), (t-1)**3)
    U = A.subs(a, 3)-s.eye(3)
    matrix(U**2, s.zeros(3))
    matrix(U*M([x, y, u]), (2*u-x-y)*s.ones(3, 1))

    case('25.122.322', '100+x', '2^m', '=50')
    dens = 20000/(100+x)**3
    p = integral(dens, (x, 100, s.oo))
    eq(p, R(1, 4))
    eq(integral((x-100)*dens, (x, 100, s.oo)), 50)
    eq(exp(8*((1-p)+p*t-1)), exp(2*(t-1)))

    case('25.218.318', r'e^{2\sin x}', "f'(0)=5", '3,2')
    eq(s.limit((exp(2*sin(x))-1-2*x)/x**2, x, 0), 2)
    eq(s.limit((x*(2+5*x)-exp(2*sin(x))+1)/log(1-x*x), x, 0), -3)

    case('25.219', 'x^2-y-1', '极大值', '2-x^2')
    f = exp(-y)*(2+y-x*x)
    eq(diff(f, x), -2*x*exp(-y))
    eq(diff(f, y), (x*x-y-1)*exp(-y))
    eq(f.subs({x: 0, y: -1}), E)
    assert s.hessian(f, [x, y]).subs({x: 0, y: -1}).is_negative_definite

    case('25.220', '4x', r'12\pi-112/3', 'x^2-xy')
    # Radial upper bound changes at pi/4. Keep the full angular interval.
    f = lambda angle: ((mp.cos(angle)-mp.sin(angle))**2
                       *(4*min(mp.cos(angle), mp.sin(angle)))**4/4)
    close(mp.quad(f, [0, mp.pi/4, mp.pi/2]), 12*pi-R(112, 3))

    case('25.222', 'k,6,0', 'a=4', r'\sqrt{k/3}')
    A = M([[4, 1, -2], [1, 1, 1], [-2, 1, a]])
    eq(A.det(), 3*(a-4))
    P = M.hstack(M([1, 1, 1])/sqrt(3), M([1, 0, -1])/sqrt(2), M([1, -2, 1])/sqrt(6))
    matrix(P.T*P, s.eye(3))
    T = P*s.diag(sqrt(v/3), 1, 1)
    matrix(T.T*A.subs(a, 4)*T, s.diag(v, 6, 0))

    case('25.319', '(x-y+1)^2', '71/210', '1+(x-y)^2')
    for h in [(x-y+1)**2, 1+(x-y)**2]:
        eq(integral(integral(h, (y, v**2, sqrt(v))).subs(x, v), (v, 0, 1)), R(71, 210))

    case('25.321', '1&1&a&2&3', 'A=GH', '2-2a')
    A = M([[1, -1, 3, 0, -1], [-1, 0, -2, -a, -1], [1, 1, a, 2, 3]])
    matrix(A[2, :]+A[0, :]+2*A[1, :], M([[0, 0, a-1, 2-2*a, 0]]))
    matrix(A[:, :2]*M([[1, 0, 2, 1, 1], [0, 1, -1, 1, 2]]), A.subs(a, 1))


def y26():
    x, y, t, u, k, n, h = s.symbols('x y t u k n h', positive=True)
    case('26.117.219.319', '2x^2-y^2', '8e^{-2}', 'g(-2)')
    f = (2*x*x-y*y)*exp(x)
    for x0 in [0, -2]:
        at = {x: x0, y: 0}
        eq(diff(f, x).subs(at), 0)
        eq(diff(f, y).subs(at), 0)
        assert s.hessian(f, [x, y]).subs(at).is_negative_definite == (x0 == -2)
    eq(f.subs({x: -2, y: 0}), 8/E**2)

    case('26.118', 'xy>0', 'u>0', 'w=-2')
    f = u-exp(u-1)+exp(1-u)
    eq(diff(f, u, 2)-f, -u)
    eq(diff(f, u)-1+f-u, -2*exp(u-1))
    for i, val in enumerate([1, -1, 0]):
        eq(diff(f, u, i).subs(u, 1), val)
    eq(s.limit(f, u, 0, dir='+'), E-1/E)
    eq(diff(f.subs(u, x*y)/(x*x*y), y), diff(diff(f, u, 2).subs(u, x*y)/(x*y*y), x))

    case('26.119', r'3y^2=1', r'\sqrt3\pi-1/4', r'\cos^2t')
    def curve(t):
        a, b = mp.cos(t), mp.sin(t)/mp.sqrt(3)
        return ((mp.exp(a*a)*mp.sin(a)-2*a*b)*(-mp.sin(t))+
                (6*a-a*a-b*mp.cos(b)**4)*(mp.cos(t)/mp.sqrt(3)))
    close(mp.quad(curve, [4*mp.pi/3, 7*mp.pi/3]), sqrt(3)*pi-R(1, 4))

    case('26.120', r'\int_{-1}^1', "F''", 'g(u)=2a')
    for g in [x, x**3, exp(x)-(E-1/E)/2]:
        a = integral(g, (x, 0, 1))
        eq(integral(g-g.subs(x, x-1), (x, 0, 1)), 2*a)
        F = a*(1-x*x)+integral(g.subs(x, t), (t, 1, x))
        for v in [-1, 0, 1]:
            eq(F.subs(x, v), 0)
        eq(diff(F, x, 2), diff(g, x)-2*a)

    case('26.121.222.321', 'A^{10}', '-8&-9&9', '9A^2-8A')
    A = M([[1, 1, 0, 0], [0, -1, -1, 1], [-1, 0, 1, -1], [-1, -2, -1, 1]])
    G = A[:, :2]
    H = M([[1, 0, -1, 1], [0, 1, 1, -1]])
    matrix(G*H, A)
    matrix((H*G-s.eye(2))**2, s.zeros(2))
    matrix(9*A**2-8*A, A**10)
    matrix(A**10, M([[1, -8, -9, 9], [0, -1, -1, 1], [-1, 9, 10, -10], [-1, 7, 8, -8]]))

    case('26.122.322', '(n-k)t_k', 'S/k', 'k/S')
    density = n*exp(-n*t/h)/h
    eq(integral(n*t*density, (t, 0, s.oo)), h)
    eq(integral((n*t-h)**2*density, (t, 0, s.oo)), h*h)
    eq(diff(-k*log(h)-u/h, h), (u-k*h)/h**2)
    eq(diff(k*log(x)-u*x, x).subs(x, k/u), 0)

    case('26.217', r'y\sin', r'4\sin\sqrt2', 't\\sin t')
    eq(sqrt(2)*integral(t*t*sin(t), (t, 0, sqrt(2))), 4*sin(sqrt(2))-2*sqrt(2))

    case('26.218.318', 'g(xt)', '3xg(x^3)', '2xg(0)')
    # For the square root, use each branch of 1+sign(t)*sqrt(abs(t)) in radial coordinates.
    for g in [2+t**2, 1+sin(t), sqrt(t)+1, 1-sqrt(t)]:
        G = integral(g, (t, 0, x**3))
        eq(diff(G/x, x), 3*x*g.subs(t, x**3)-G/x**2)
        eq(s.limit(diff(G/x, x)/x, x, 0, dir='+'), 2*g.subs(t, 0))

    case('26.220', '1+x^2', r'\pi^2/6-\sqrt3\pi/16', 'x/(1+x^2)')
    r = 1/(1+x*x)
    a = 1/sqrt(3)
    eq(diff(r, x, 2).subs(x, a), 0)
    eq(r+diff(x*r, x), 2*r*r)
    eq(pi*(a*r.subs(x, a)**2/3+integral(r*r, (x, a, s.oo))), pi*pi/6-sqrt(3)*pi/16)

    case('26.221', "y'(3)=-9", 'C_1=11', "x^2/y'")
    z = 11-x*x/2-2*x-4*log(x-2)
    eq(z.subs(x, 3), R(1, 2))
    eq(diff(z, x).subs(x, 3), -9)
    eq(x*x/diff(z, x), 2-x)
    eq(x*x*diff(z, x, 2)-2*x*diff(z, x)-diff(z, x)**2, 0)

    case('26.317', '(2-x)^2', 'k+1', 'k+1')
    f = (2-x)**-2-R(1, 4)
    eq(integral(f, (x, 0, 1)), R(1, 4))
    for j in range(1, 11):
        eq(diff(f, x, j).subs(x, 0)/s.factorial(j), R(j+1, 2**(j+2)))

    case('26.320', 'y^2)^{3/2}', r'2+\sqrt2', r'\sec t')
    close(mp.quad(lambda r: 1/mp.sqrt(1+r*r)-1/mp.sqrt(2+r*r), [0, 1]),
          log((2+sqrt(2))/(1+sqrt(3))))
    eq(diff(log(x+sqrt(x*x+k*k)), x), 1/sqrt(x*x+k*k))


def y27():
    x, y, a, b, t = s.symbols('x y a b t', real=True)
    case('27.117.219.319', '(a+b)y-b', r'a\le0', 'A=-a')
    f = exp(-x)*(x**4+y*y+a*x+(a+b)*y-b)
    for i in [x, y]:
        eq(diff(f, i).subs({x: 0, y: 0}), a+b)
    matrix(s.hessian(f.subs(b, -a), [x, y]).subs({x: 0, y: 0}), s.diag(-a, 2))
    eq(f.subs({a: 0, b: 0}), exp(-x)*(x**4+y*y))

    case('27.118', 'x^2+3x', r'9\pi/8-2/3', r'\pi/8')
    eq(3*pi*integral(sin(t)**3, (t, 0, pi/2))/2, pi)
    eq(2*integral(sin(t)**2*cos(t)**2, (t, 0, pi/2)), pi/8)
    eq(integral(2*y*sqrt(1-y*y), (y, 0, 1)), R(2, 3))

    case('27.119', 'f(x^2)', '(e^2-3)/4', '圆柱壳')
    # Integrate shells using t=x^2, without integrating log slices.
    V = pi*integral(E-exp(t), (t, 0, 1))
    moment = pi*integral(((E-1)**2-(exp(t)-1)**2)/2, (t, 0, 1))
    eq(V, pi)
    eq(moment/V, (E**2-3)/4)

    case('27.120', "f'(0)f'(1)>0", "xf'''", '驻点')
    f = s.Function('f')
    eq(diff(x*x*diff(f(x), x, 2), x), x*(x*diff(f(x), x, 3)+2*diff(f(x), x, 2)))
    poly = x*(1-x)*(1-2*x)
    assert [diff(poly, x).subs(x, v) for v in [0, 1]] == [1, 1]
    eq(diff(poly, x, 2).subs(x, R(1, 2)), 0)
    eq(diff(x*x*diff(poly, x, 2), x).subs(x, R(1, 3)), 0)

    case('27.121', r'A^4\alpha', '1,1,1,1', r'\eta_4')
    I = s.eye(4)
    P = M.hstack(I[:, 1:], I[:, :1])
    for j in range(1, 9):
        matrix((P**j).T*P**j, I)
        matrix(P**j*I[:, 0], I[:, j % 4])
    assert (P-I).nullspace() == [s.ones(4, 1)]

    case('27.122.322', 'x_1,', '1+n/S', 'n/(e^')
    n, S, h = s.symbols('n S h', positive=True)
    ll = n*log(1-exp(-h))-S*h
    eq(diff(ll, h), n/(exp(h)-1)-S)
    eq(diff(ll, h).subs(h, log(1+n/S)), 0)
    eq(1/(exp(log(1+n/S))-1), S/n)

    case('27.217.317', 'xy^2+y^3', '3/8', '洛必达')
    f = 2*x*x+x*y*y+y**3+2*y
    pt = {x: 1, y: -1}
    m = (-diff(f, x)/diff(f, y)).subs(pt)
    eq(f.subs(pt), 0)
    eq(m, -R(5, 3))
    eq(-1/(m-1), R(3, 8))

    case('27.218', 'x^3y^3', '5/96', 'v=k^2')
    eq(4*integral(t**5/(1+t*t)**5, (t, 0, 1)), R(5, 96))
    eq(4*integral(sin(t)**5*cos(t)**3, (t, 0, pi/4)), R(5, 96))

    case('27.220', "(2x+1)f'", '2x+1', '2e^{2x}')
    p = 2*exp(2*x)/(2*x+1)
    eq(diff((2*x+1)*p, x), (4*x+2)*p)
    eq(p.subs(x, 0), 2)
    eq(diff(p, x), 8*x*exp(2*x)/(2*x+1)**2)

    case('27.221', r't|\cos t|', r'\pi^2/2-4', r'x\sin x')
    part = x*sin(x)+cos(x)-pi/2
    eq(diff(part, x), x*cos(x))
    eq(part.subs(x, pi/2), 0)
    eq(-2*integral(part, (x, 0, pi/2)), pi*pi/2-4)

    case('27.222.321', '2ax_2x_3', '4,0,0', '2a^2')
    A = M([[2, a, -2], [a, 0, -a], [-2, -a, 2]])
    p = (x*s.eye(3)-A).det()
    eq(p, x*(x*x-4*x-2*a*a))
    assert s.solveset(s.discriminant(p, x), a, domain=s.S.Reals) == s.FiniteSet(0)
    assert A.subs(a, 0).eigenvals() == {4: 1, 0: 2}

    case('27.318', r'\sqrt{x-x^2}', r'\sqrt2/2', r'\sin^2')
    g = (cos(t)+sin(t))/2
    eq(integral(g*sin(t)**2, (t, 0, pi/2)), R(1, 2))
    eq(integral(g, (t, pi/2, 3*pi/4)), (sqrt(2)-1)/2)

    case('27.320', "f'(t)", r'5\pi/4', "h''+h=0")
    f = x+cos(x)
    V = pi*(5*pi/4-2*x*sin(x)-2*cos(x)-x/2-sin(2*x)/4)
    eq(diff(f, x, 2), x-f)
    eq(diff(f, x), integral(-cos(t), (t, pi/2, x)))
    eq(V.subs(x, pi/2), 0)
    eq(diff(V, x), pi*(x**2-f**2))


if __name__ == '__main__':
    for check_year in [y21, y22, y23, y24, y25, y26, y27]:
        before = len(seen)
        check_year()
        assert len(seen) == before+18
        year = check_year.__name__[1:]
        print(f'20{year} · {cases[year]} 组 · 18 个题号', flush=True)
    assert seen == set(papers) and len(seen) == 126
    print(f'已复算 {sum(cases.values())} 组解答题的关键结果或证明环节，覆盖 {len(seen)} 个题号。')

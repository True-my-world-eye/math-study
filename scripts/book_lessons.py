"""Verified PDF page references. These are local navigation hints, not a scope checklist."""

def links(lines):
    result={}
    for row in lines.strip().splitlines():
        p,*topics=row.split()
        for slug in topics:
            if slug in result:raise ValueError(slug)
            result[slug]=int(p)
    return result

LESSONS={
    'zc':links("""
9 domain
13 compose
27 elementary-function
18 parity
19 period
86 limit-def
34 limit-sides
52 limit-rules
60 squeeze
95 recurrence
49 small-order
50 equivalent
59 trig-limit
68 power-limit
12 rationalize
53 hospital
56 taylor-limit
70 continuity
71 discontinuity
171 ivt
106 derivative
107 differentiable
130 join-diff
115 tangent
118 differential
126 derivative-rules
128 chain
131 inverse-derivative
132 implicit
133 parametric
134 log-diff
135 higher
138 coefficient
173 fermat
174 rolle
147 monotone
149 extrema
151 concavity
157 asymptote
162 sketch
161 optimization
165 curvature
177 lagrange
178 cauchy
179 taylor-bound
182 roots
185 inequality
196 marginal
197 elasticity
202 primitive
203 primitive-exists
237 integral-table
238 substitute
240 substitute-two
242 parts
260 cyclic-parts
245 rational
248 trig-integral
241 radical
210 riemann
249 newton
293 integral-bound
214 mean-integral
220 variable-limit
250 symmetry def-change integral-parts
224 improper
225 singular
226 comparison-integral
270 area
272 polar-area
273 volume
274 shell
279 arc
280 surface-area
281 section
301 work
303 pressure
304 centroid
307 surplus
311 multi-domain
312 multi-limit
314 partial
319 total
323 multi-chain
315 mixed
326 implicit-multi
332 hessian
333 lagrange-mult
336 closed-region
485 gradient
345 double
348 double-mean
353 cartesian
355 order
356 polar
350 double-sym
359 double-improper
386 separate
388 homogeneous
389 linear-ode
392 order-reduce
394 superposition characteristic exact-ode
402 nth-order
396 particular
404 ode-model
391 bernoulli
403 euler-ode
407 difference
408 difference-force
417 series
418 geometric
422 series-compare
426 ratio-root
428 alternating
438 function-series
440 radius
446 power-sum
456 maclaurin taylor-series
449 binomial-series
459 fourier dirichlet
472 dot-space cross
474 plane
476 line-relations
475 distance
479 quadrics projection
480 surface-types
484 tangent-plane
496 triple
506 cylindrical
513 line-one
525 line-two
528 green
532 potential
518 surface-one
535 flux
538 oriented
541 gauss
544 stokes
487 field
511 inertia
"""),
    'zl':links("""
26 det-sign det-row
25 det-linear
27 cofactor
23 det-product
31 vandermonde
35 det-recursive
58 mat-multiply
60 symmetric
59 mat-power
64 inverse
66 adjoint
70 elementary
80 rank
61 rank-one
60 block
99 span
94 independent
104 max-independent
105 equivalent-group
92 inner-product
114 schmidt
93 orthogonal
111 vector-space
112 transition
45 cramer
130 system-rank particular-system
124 null-basis
132 parameter-system
133 system-from-solutions
135 common-solutions
147 eigen
152 trace
155 eigen-transform
158 similarity
162 diagonalize
170 eigen-power
171 spectral
186 quadratic-matrix
188 congruence
191 complete-square
194 orth-form
199 positive
"""),
    'zp':links("""
13 event
15 event-count
17 classical
22 geometric-prob
25 conditional
26 bayes
31 independent-event
43 cdf
44 pmf
45 density
49 binomial poisson
50 geometric-dist hypergeom uniform-dist
51 exponential
52 normal
56 transform-dist
72 joint-cdf
75 joint-table
77 marginal-density
79 uniform-region bivariate-normal
78 conditional-dist
84 variable-independence
89 convolution
92 extreme-dist
91 ratio-dist
113 expectation moments
119 joint-moments covariance
114 variance
120 correlation
122 chebyshev
135 lln
137 clt
138 laplace-clt
145 sample
135 empirical
146 chi-square
147 student-t f-dist quantile
148 sampling
152 mom-estimate mle
153 mle-boundary
153 estimator
160 ci-mean
161 ci-variance
166 test-errors
165 test-mean
"""),
    'fl':links("""
11 det-sign
16 det-row det-linear
23 cofactor
43 det-product
13 vandermonde
36 det-recursive
28 cramer
41 mat-multiply
40 symmetric
46 mat-power
48 inverse
49 adjoint orthogonal
57 elementary
62 rank
63 rank-product
150 rank-one
69 block
80 inner-product
81 schmidt
84 span
88 independent
93 max-independent
97 equivalent-group
100 vector-space
101 transition
113 null-basis
124 system-rank particular-system
129 parameter-system
134 common-solutions
148 eigen
149 trace eigen-transform
158 similarity
160 diagonalize
161 eigen-power
166 reconstruct
171 spectral
187 quadratic-matrix
193 complete-square
191 orth-form
199 congruence
203 positive
207 gram
"""),
    'fp':links("""
13 event
28 event-count
20 classical geometric-prob conditional
21 bayes
29 independent-event
42 cdf
47 pmf
48 binomial poisson
49 geometric-dist hypergeom
54 density
55 uniform-dist
56 exponential normal
64 transform-dist
78 joint-cdf
80 joint-table
86 marginal-density conditional-dist
89 variable-independence
93 uniform-region bivariate-normal
97 convolution
98 ratio-dist
99 extreme-dist
114 expectation
115 joint-moments
121 variance
130 covariance correlation
138 moments
150 chebyshev
152 lln
156 clt laplace-clt
166 sample
168 empirical chi-square quantile
169 student-t
170 f-dist
177 sampling
190 mom-estimate mle
191 mle-boundary
195 estimator
199 ci-mean ci-variance
200 ci-difference
214 test-errors
216 test-mean
217 test-two test-variance
""")
}

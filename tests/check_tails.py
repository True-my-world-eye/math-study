"""Independently compare the classroom's distributions against SciPy."""
import itertools
import json
import subprocess
from pathlib import Path

import numpy as np
from scipy import stats

ROOT = Path(__file__).resolve().parents[1]
CODE = """
import {studentCDF,fisherCDF,studentQuantile,fisherQuantile,studentDensity,fisherDensity,chiDensity} from './src/labs/tails.ts'
import {chiCDF,chiQuantile} from './src/labs/stat.ts'
import fs from 'node:fs'
const methods={t:[studentCDF,studentQuantile,studentDensity],f:[fisherCDF,fisherQuantile,fisherDensity],chi2:[chiCDF,chiQuantile,chiDensity]}
const out=JSON.parse(fs.readFileSync(0,'utf8')).map(([k,d,xs,ps])=>{
  const [cdf,q,pdf]=methods[k]
  return xs.flatMap(x=>[cdf(x,...d),cdf(x,...d,true),pdf(x,...d)]).concat(ps.map(p=>q(p,...d)))
})
console.log(JSON.stringify(out))
"""


def main():
    degrees = (1, 2, 3, 5, 9, 15, 30, 46, 80, 99, 160, 300)
    ps = [.0005, .001, .005, .01, .025, .05, .1, .5, .9, .95, .975, .99, .995, .999]
    xs = [.0001, .01, .2, .5, 1, 1.5, 2.33, 4, 7, 16, 24, 40, 85, 300]
    rows, refs = [], []
    for k in ['t', 'chi2', 'f']:
        for d in itertools.product(degrees, repeat=2 if k == 'f' else 1):
            rv = getattr(stats, k)(*d)
            x = ([-12, -4, -1.96, -.1, 0] if k == 't' else []) + xs
            ref = np.column_stack((rv.cdf(x), rv.sf(x), rv.pdf(x))).ravel()
            refs.append(np.concatenate((ref, rv.ppf(ps))))
            rows.append([k, d, x, ps])
    proc = subprocess.run(['node', '--import', 'tsx', '--input-type=module', '-e', CODE],
                          text=True, encoding='utf8', cwd=ROOT,
                          input=json.dumps(rows), check=True, capture_output=True)
    results = json.loads(proc.stdout)
    assert len(results) == len(refs)
    tiny = 0
    for case, actual, ref in zip(rows, results, refs):
        np.testing.assert_allclose(np.asarray(actual, dtype=float), ref, rtol=3e-9, atol=3e-13,
                                   equal_nan=False, err_msg=str(case[:2]))
        # Enforce relative accuracy in the tiny tails too. Absolute error alone
        # could let a rounded zero pass here.
        small = (ref > 1e-275) & (ref < 1e-12)
        # Exclude quantiles from this tail rule. A symmetric t median is
        # exactly zero even if a numerical inverse CDF returns 8e-17.
        small[-len(ps):] = False
        if case[0] == 't':
            assert actual[-len(ps) + ps.index(.5)] == 0
        tiny += np.count_nonzero(small)
        np.testing.assert_allclose(np.asarray(actual, dtype=float)[small], ref[small], rtol=3e-8, atol=0,
                                   equal_nan=False, err_msg=str(case[:2]))
    print(f'{tiny} small nonzero values rechecked by relative error')
    print(f'{len(rows)} distribution settings, {sum(map(len, refs))} PDF/CDF/SF/quantile values passed')


if __name__ == '__main__':
    main()

"""Independent checks on key steps and alternative routes, run after content:check.

One calculation, identity, counterexample or boundary per exercise and per
second route for written questions. Each witness is attached to text from
the marked choice or second method. This is not a proof of the explanation.
"""
from importlib import import_module
import json
import math
from pathlib import Path
import sys
import sympy as s

catalog = {}
for track in [1, 2, 3]:
    catalog.update(json.loads(Path(f'.generated/coaching-{track}.json').read_text(encoding='utf8')))


def equivalent(value, expected=True):
    if expected is True or isinstance(value, (tuple, list, set, dict, bool)) or expected in (s.oo, -s.oo):
        return value == expected
    if isinstance(value, s.MatrixBase):
        return value.equals(expected)
    if isinstance(value, float) or isinstance(expected, float):
        return math.isclose(value, expected, rel_tol=1e-8, abs_tol=1e-9)
    return s.simplify(value - expected) == 0


def run(year):
    items = {key: v for key, v in catalog.items() if key[3:7] == str(year)}
    by_type = [set(), set()]
    counts = [0, 0]

    def check(ref, token, value, expected=True):
        method = int(ref < 0)
        code = str(abs(ref))
        key = f'p{code[0]}-{year}-{code[1:]}'
        targets = [key, *items[key]['guide'].get('twins', [])]
        assert equivalent(value, expected), (year, ref, value, expected)
        for other in targets:
            assert other not in by_type[method], (year, ref, other)
            by_type[method].add(other)
            row = items[other]['guide']
            if method:
                correct = row['alternative']
            else:
                correct, = [v['text'] for v in row['card']['choices'] if v['correct']]
            assert token and token in correct, (other, token, correct)
        counts[method] += 1

    import_module(f'archive.y{year}').verify(check)
    assert by_type[0] == set(items), set(items) ^ by_type[0]
    written = {k for k, v in items.items() if v['kind'] == 'written'}
    assert by_type[1] == written, written ^ by_type[1]
    print(f'{year} · 小问 {counts[0]} 组，{len(items)} 个题号 · 另解 {counts[1]} 组，{len(written)} 个题号', flush=True)
    return [*counts, len(items), len(written)]


if __name__ == '__main__':
    years = list(map(int, sys.argv[1:])) or list(range(1987, 2021))
    assert years
    totals = [sum(values) for values in zip(*(run(year) for year in years))]
    print('关键一步 {} 组，另解 {} 组，覆盖 {} 题，其中解答题 {} 道'.format(*totals))

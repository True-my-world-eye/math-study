"""Independent calculations for the variations served beside the paper.

This checks a mathematical step in each response, not the whole proof. Text
anchors ensure every corresponding edition has the intended answer.
"""
from importlib import import_module
import sys
from check_archive import catalog, equivalent


def run(year):
    items = {k: v['guide'] for k, v in catalog.items() if k[3:7] == str(year)}
    groups, covered = set(), set()

    def check(ref, token, value, expected=True):
        code = str(ref)
        key = f'p{code[0]}-{year}-{code[1:]}'
        group = items[key]
        assert equivalent(value, expected), (year, ref, value, expected)
        groups.add(key)
        for other in [key, *group.get('twins', [])]:
            assert other not in covered, (year, ref, other)
            covered.add(other)
            question, response = items[other]['transfer']
            assert question and token and token in response, (other, token, response)

    import_module(f'archive.v{year}').verify(check)
    assert covered == set(items), set(items) ^ covered
    print(f'{year} · 变式 {len(groups)} 组，{len(covered)} 个题号', flush=True)
    return len(groups), len(covered)


if __name__ == '__main__':
    selected = list(map(int, sys.argv[1:])) or list(range(1987, 2028))
    assert selected
    result = [sum(v) for v in zip(*(run(y) for y in selected))]
    print('变式 {} 组，覆盖 {} 道原题'.format(*result))

"""Recompute printed single-value keys independently of the JavaScript parser.

Scope is intentionally narrow. A new TeX form in the answer bank must be
reviewed here before this check will pass. User expressions are never run.
"""
import ast
import json
from pathlib import Path
import re
import subprocess

import mpmath as mp

ROOT = Path(__file__).resolve().parents[1]
PROBE = """
import {readNumber,compareNumber} from './src/core/numeric.ts'
import fs from 'node:fs'
const rows=JSON.parse(fs.readFileSync(0,'utf8'))
const results=Object.entries(rows).map(([key,a])=>[key,{...readNumber(a),match:compareNumber(a,a)}])
console.log(JSON.stringify(Object.fromEntries(results)))
"""


def normalize(text):
    text = text.strip('$').replace('\\', '')
    text = re.sub(r'frac(\d)(\d)', r'(\1/\2)', text)
    text = re.sub(r'frac\{(\d+)\}\{(\d+)\}', r'(\1/\2)', text)
    text = re.sub(r'(ln|sqrt)\s*(\d)', r'\1(\2)', text)
    text = re.sub(r'([\d)])(?=(?:pi|e|sqrt|ln))', r'\1*', text)
    return text.replace('^', '**').replace('{', '(').replace('}', ')')


def value(n):
    if isinstance(n, ast.BinOp):
        l, r = value(n.left), value(n.right)
        operation = {ast.Add: mp.fadd, ast.Sub: mp.fsub, ast.Mult: mp.fmul,
                     ast.Div: mp.fdiv, ast.Pow: mp.power}[type(n.op)]
        return operation(l, r)
    if isinstance(n, ast.Constant) and type(n.value) in (int, float):
        return mp.mpf(str(n.value))
    if isinstance(n, ast.Name):
        return {'e': mp.e, 'pi': mp.pi}[n.id]
    if isinstance(n, ast.UnaryOp) and isinstance(n.op, ast.USub):
        return -value(n.operand)
    if (isinstance(n, ast.Call) and isinstance(n.func, ast.Name)
            and len(n.args) == 1 and not n.keywords):
        fn = {'sqrt': mp.sqrt, 'cos': mp.cos, 'sin': mp.sin, 'ln': mp.log}[n.func.id]
        return fn(value(n.args[0]))
    raise ValueError(ast.dump(n))


def main():
    mp.mp.dps = 64
    bank = json.loads((ROOT/'.generated/basics.json').read_text(encoding='utf8'))
    rows = {q['id']: q['answer'] for q in bank if q['kind'] == 'fill'}
    lines = (ROOT/'content/annual-values.txt').read_text(encoding='utf8').splitlines()
    rows.update(dict(line.split(' ') for line in lines if line.strip()))
    if len(rows) != 697:
        raise ValueError('题库规模变动，请核对题号范围')
    proc = subprocess.run(['node', '--import', 'tsx', '--input-type=module', '-e', PROBE],
                          input=json.dumps(rows), capture_output=True, cwd=ROOT,
                          encoding='utf8', check=True)
    results = json.loads(proc.stdout)
    largest = 0
    for key, text in rows.items():
        item = results[key]
        if not item.get('match') or not item.get('formula'):
            raise ValueError(key+' 缺少可判分的预览')
        try:
            reference = value(ast.parse(normalize(text), mode='eval').body)
            error = abs(reference-item['value'])/max(mp.mpf('0.001'), abs(reference))
        except (KeyError, ValueError, SyntaxError) as error_info:
            raise ValueError(key+' 请核实参考算式') from error_info
        if not mp.isfinite(error) or error > mp.mpf('1e-12'):
            raise ArithmeticError(key+' 与参考值不符')
        largest = max(largest, error)
    print(len(rows), '条算式通过，最大归一化误差', mp.nstr(largest, 6))


if __name__ == '__main__':
    main()

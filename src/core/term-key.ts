// Exact course vocabulary only. Never fuzzy-match past-paper numbers, notes,
// variables or group names. Keep signs that carry a mathematical meaning.
export function termKey(raw:string){
  return raw.replace(/([Aa])ᵀ/g,'$1^T').replace(/([ea])ˣ/g,'$1^x').replace(/xⁿ/g,'x^n').replace(/[⁰¹²³⁴⁵⁶⁷⁸⁹⁻⁺]+/g,s=>'^'+s.normalize('NFKC')).normalize('NFKC').replace(/−/g,'-').trim().toLowerCase()
    .replace(/\\sqrt\s*\{([^{}]+)\}/g,'sqrt($1)').replace(/\\(?:d|t)?frac\s*1\s*x\b/g,'1/x')
    .replace(/\\(?:left|right)\b/g,'').replace(/\\(?:d|t)?frac\s*\{([^{}]+)\}\s*\{([^{}]+)\}/g,'($1)/($2)')
    .replace(/\\(?:rightarrow|to)(?=\s|[0-9{+\\-])/g,'→').replace(/->/g,'→')
    .replace(/\\infty\b/g,'∞').replace(/\\(?:mid|vert)\b/g,'∣').replace(/\|/g,'∣')
    .replace(/\\[,;!]|[\\{}\s$·_「」“”？?]/g,'').replace(/(?<=[一-鿿])[!。]$/,'')
    .replace(/([一-鿿])[-–—－的](?=[一-鿿])/g,'$1')
    .replace(/(连续性?|可导性?|可微性?|估计量|特征值|无穷大量?|无穷小量?|总体|互斥|通解)(?:和|、)(?=[一-鿿])/g,'$1与')
    .replace(/之间的?关系$/,'关系')
    .replace(/^(二次型(?:化|化为)?|配方法化|正交变换化)标准型/,'$1标准形')
    .replace(/l['’]h[oô]pital/g,'lhopital').replace(/^(?:请问|请解释|什么是)/,'')
    .replace(/(?<=sin|tan|cos)\(x\)/g,'x').replace(/\((sinx|x)\)(?=\/|$)/g,'$1')
}

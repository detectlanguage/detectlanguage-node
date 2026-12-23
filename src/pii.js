const reEmail = /[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,}/g;
const reIBAN = /\b[A-Z]{2}\d{2}(?:[ ]?[A-Z0-9]){11,30}\b/gi;
const reVAT = /\b(?:ATU\d{8}|BE[01]\d{9}|BG\d{9,10}|CY\d{8}[A-Z]|CZ\d{8,10}|DE\d{9}|DK\d{8}|EE\d{9}|EL\d{9}|ES[A-Z0-9]\d{7}[A-Z0-9]|FI\d{8}|FR[A-Z0-9]{2}\d{9}|HR\d{11}|HU\d{8}|IE\d{7}[A-W]|IE\d{7}[A-W][A-I]|IE\d[A-Z+*]\d{5}[A-W]|IT\d{11}|LT(?:\d{9}|\d{12})|LU\d{8}|LV\d{11}|MT\d{8}|NL\d{9}B\d{2}|PL\d{10}|PT\d{9}|RO[1-9]\d{1,9}|SE\d{10}01|SI\d{8}|SK\d{10}|XI(?:\d{9}|\d{12}|GD\d{3}|HA\d{3}))\b/gi;
const reCard = /\b(?:\d[ -]*?){13,19}\b/g;
const reNatID = /\b(?:[A-Z]{6}\d{2}[A-Z]\d{2}[A-Z]\d{3}[A-Z]|\d{6}[-+ABCDEFUVWXY]\d{3}[0-9A-Z]|(?:\d{8}|[KLMXYZ]\d{7})[A-Z]|\d{6}[-+]\d{4}|\d{6}\/\d{3,4}|\d{13}|\d{11})\b/gi;
const rePhone = /(?:\+\d{1,3}[\s-]?)(?:\d[\s-]?){7,14}\d|\(\d{2,4}\)[\s-]?\d{3}[\s-]?\d{2,4}/g;

function utf8Offset(text, utf16Index) {
  return Buffer.byteLength(text.slice(0, utf16Index), 'utf8');
}

function digitsOnly(s) {
  return s.replace(/\D/g, '');
}

function luhn(num) {
  let sum = 0;
  let alt = false;
  for (let i = num.length - 1; i >= 0; i -= 1) {
    let n = num.charCodeAt(i) - 48;
    if (alt) {
      n *= 2;
      if (n > 9) n -= 9;
    }
    sum += n;
    alt = !alt;
  }
  return sum % 10 === 0;
}

function allDigits(s) {
  return s.length > 0 && /^[0-9]+$/.test(s);
}

function validBalticPersonalCode(s) {
  if (s.length !== 11 || s[0] < '1' || s[0] > '6') return false;
  const month = Number(s.slice(3, 5));
  const day = Number(s.slice(5, 7));
  if (month < 1 || month > 12 || day < 1 || day > 31) return false;
  const weights1 = [1, 2, 3, 4, 5, 6, 7, 8, 9, 1];
  const weights2 = [3, 4, 5, 6, 7, 8, 9, 1, 2, 3];
  const check = (w) => {
    let sum = 0;
    for (let i = 0; i < 10; i += 1) sum += Number(s[i]) * w[i];
    return sum % 11;
  };
  let r = check(weights1);
  if (r === 10) {
    r = check(weights2);
    if (r === 10) r = 0;
  }
  return r === Number(s[10]);
}

function validPESEL(s) {
  if (s.length !== 11) return false;
  const month = Number(s.slice(2, 4));
  const day = Number(s.slice(4, 6));
  const okMonth = (month >= 1 && month <= 12) || (month >= 21 && month <= 32)
    || (month >= 41 && month <= 52) || (month >= 61 && month <= 72)
    || (month >= 81 && month <= 92);
  if (!okMonth || day < 1 || day > 31) return false;
  const weights = [1, 3, 7, 9, 1, 3, 7, 9, 1, 3];
  let sum = 0;
  for (let i = 0; i < 10; i += 1) sum += Number(s[i]) * weights[i];
  return ((10 - (sum % 10)) % 10) === Number(s[10]);
}

function validOIB(s) {
  if (s.length !== 11 || !allDigits(s)) return false;
  let a = 10;
  for (let i = 0; i < 10; i += 1) {
    a = (a + Number(s[i])) % 10;
    if (a === 0) a = 10;
    a = (a * 2) % 11;
  }
  let check = 11 - a;
  if (check === 10 || check === 11) check = 0;
  return check === Number(s[10]);
}

function validROCNP(s) {
  if (s.length !== 13 || s[0] < '1' || s[0] > '8') return false;
  const month = Number(s.slice(3, 5));
  const day = Number(s.slice(5, 7));
  const county = Number(s.slice(7, 9));
  if (month < 1 || month > 12 || day < 1 || day > 31) return false;
  // shortcut: OECD/EU TIN sheets publish CNP structure, not the checksum;
  // add it when the national algorithm is cited
  return (county >= 1 && county <= 47)
    || county === 51
    || county === 52
    || county === 70
    || (county >= 80 && county <= 83);
}

function isFIHenkilotunnusShape(s) {
  return s.length === 11
    && allDigits(s.slice(0, 6))
    && '-+ABCDEFUVWXY'.includes(s[6])
    && allDigits(s.slice(7, 10));
}

function validFIHenkilotunnus(s) {
  if (!isFIHenkilotunnusShape(s)) return false;
  const n = Number(s.slice(0, 6) + s.slice(7, 10));
  return s[10] === '0123456789ABCDEFHJKLMNPRSTUVWXY'[n % 31];
}

function isESPersonalTIN(s) {
  if (s.length !== 9) return false;
  if (allDigits(s.slice(0, 8)) && /[A-Z]/.test(s[8])) return true;
  return 'KLMXYZ'.includes(s[0]) && allDigits(s.slice(1, 8)) && /[A-Z]/.test(s[8]);
}

function validESPersonalTIN(s) {
  if (!isESPersonalTIN(s)) return false;
  let body = s.slice(0, 8);
  if (/[A-Z]/.test(s[0])) {
    const prefix = {
      X: '0', Y: '1', Z: '2', K: '0', L: '0', M: '0',
    }[s[0]];
    body = prefix + s.slice(1, 8);
  }
  return s[8] === 'TRWAGMYFPDXBNJZSQVHLCKE'[Number(body) % 23];
}

function isITCodiceFiscaleShape(s) {
  return /^[A-Z]{6}\d{2}[A-Z]\d{2}[A-Z]\d{3}[A-Z]$/.test(s);
}

function validITCodiceFiscale(s) {
  if (!isITCodiceFiscaleShape(s)) return false;
  const odd = {
    0: 1,
    1: 0,
    2: 5,
    3: 7,
    4: 9,
    5: 13,
    6: 15,
    7: 17,
    8: 19,
    9: 21,
    A: 1,
    B: 0,
    C: 5,
    D: 7,
    E: 9,
    F: 13,
    G: 15,
    H: 17,
    I: 19,
    J: 21,
    K: 2,
    L: 4,
    M: 18,
    N: 20,
    O: 11,
    P: 3,
    Q: 6,
    R: 8,
    S: 12,
    T: 14,
    U: 16,
    V: 10,
    W: 22,
    X: 25,
    Y: 24,
    Z: 23,
  };
  const even = {
    0: 0,
    1: 1,
    2: 2,
    3: 3,
    4: 4,
    5: 5,
    6: 6,
    7: 7,
    8: 8,
    9: 9,
    A: 0,
    B: 1,
    C: 2,
    D: 3,
    E: 4,
    F: 5,
    G: 6,
    H: 7,
    I: 8,
    J: 9,
    K: 10,
    L: 11,
    M: 12,
    N: 13,
    O: 14,
    P: 15,
    Q: 16,
    R: 17,
    S: 18,
    T: 19,
    U: 20,
    V: 21,
    W: 22,
    X: 23,
    Y: 24,
    Z: 25,
  };
  let sum = 0;
  for (let i = 0; i < 15; i += 1) sum += (i % 2 === 0 ? odd : even)[s[i]];
  return s[15] === String.fromCharCode(65 + (sum % 26));
}

function validDKOrSEDate(s) {
  const a = Number(s.slice(0, 2));
  const b = Number(s.slice(2, 4));
  const c = Number(s.slice(4, 6));
  const dk = a >= 1 && a <= 31 && b >= 1 && b <= 12;
  let seMonth = b;
  if (seMonth > 60) seMonth -= 60;
  const se = seMonth >= 1 && seMonth <= 12 && c >= 1 && c <= 31;
  return dk || se;
}

function validCZSKBirthNumber(s) {
  if (s.length !== 9 && s.length !== 10) return false;
  let month = Number(s.slice(2, 4));
  if (month > 50) month -= 50;
  if (month > 20) month -= 20;
  const day = Number(s.slice(4, 6));
  if (month < 1 || month > 12 || day < 1 || day > 31) return false;
  if (s.length === 9) return true;
  return Number(s) % 11 === 0;
}

function validNationalID(raw) {
  const s = raw.toUpperCase();
  if (s.length === 16 && isITCodiceFiscaleShape(s)) return validITCodiceFiscale(s);
  if (s.length === 11 && isFIHenkilotunnusShape(s)) {
    if (validFIHenkilotunnus(s)) return true;
    return (s[6] === '-' || s[6] === '+') && allDigits(s.slice(7)) && validDKOrSEDate(s.slice(0, 6));
  }
  if (isESPersonalTIN(s)) return validESPersonalTIN(s);
  if (
    s.length === 11
    && (s[6] === '-' || s[6] === '+')
    && allDigits(s.slice(0, 6))
    && allDigits(s.slice(7))
  ) {
    return validDKOrSEDate(s.slice(0, 6));
  }
  if (s.includes('/') && allDigits(s.replace('/', ''))) return validCZSKBirthNumber(s.replace('/', ''));
  if (s.length === 13 && allDigits(s)) return validROCNP(s);
  if (s.length === 11 && allDigits(s)) {
    return validBalticPersonalCode(s) || validPESEL(s) || validOIB(s);
  }
  return false;
}

function validEUVAT(raw) {
  const s = raw.toUpperCase().replace(/ /g, '');
  if (s.startsWith('ES') && s.length === 11) {
    const firstDigit = s[2] >= '0' && s[2] <= '9';
    const lastDigit = s[10] >= '0' && s[10] <= '9';
    return !(firstDigit && lastDigit);
  }
  return true;
}

function validIBAN(raw) {
  const s = raw.toUpperCase().replace(/ /g, '');
  if (s.length < 15 || s.length > 34) return false;
  const rearranged = s.slice(4) + s.slice(0, 4);
  let rem = 0;
  for (let i = 0; i < rearranged.length; i += 1) {
    const ch = rearranged[i];
    if (ch >= '0' && ch <= '9') {
      rem = (rem * 10 + Number(ch)) % 97;
    } else if (ch >= 'A' && ch <= 'Z') {
      const val = ch.charCodeAt(0) - 55;
      rem = (rem * 10 + Math.floor(val / 10)) % 97;
      rem = (rem * 10 + (val % 10)) % 97;
    } else {
      return false;
    }
  }
  return rem === 1;
}

function collect(text, regex, type, keep) {
  const spans = [];
  const re = new RegExp(regex.source, regex.flags);
  let m = re.exec(text);
  while (m) {
    const value = m[0];
    if (!keep || keep(value)) {
      spans.push({
        type,
        start: utf8Offset(text, m.index),
        end: utf8Offset(text, m.index + value.length),
        text: value,
      });
    }
    if (m[0].length === 0) re.lastIndex += 1;
    m = re.exec(text);
  }
  return spans;
}

function overlap(a, b) {
  return a.start < b.end && b.start < a.end;
}

function dedupeSpans(spans) {
  if (spans.length === 0) return spans;
  const used = spans.map(() => false);
  const out = [];
  for (let i = 0; i < spans.length; i += 1) {
    if (!used[i]) {
      let a = spans[i];
      for (let j = i + 1; j < spans.length; j += 1) {
        if (!used[j]) {
          const b = spans[j];
          if (overlap(a, b)) {
            if (a.end - a.start >= b.end - b.start) {
              used[j] = true;
            } else {
              used[i] = true;
              a = b;
            }
          }
        }
      }
      if (!used[i]) out.push(a);
    }
  }
  return out;
}

const reType = /^[a-z][a-z0-9_]*$/;

function defaultRules() {
  return [
    { type: 'email', pattern: reEmail },
    { type: 'iban', pattern: reIBAN, keep: validIBAN },
    { type: 'vat', pattern: reVAT, keep: validEUVAT },
    { type: 'national_id', pattern: reNatID, keep: validNationalID },
    {
      type: 'credit_card',
      pattern: reCard,
      keep: (s) => {
        const d = digitsOnly(s);
        return d.length >= 13 && d.length <= 19 && luhn(d);
      },
    },
    {
      type: 'phone',
      pattern: rePhone,
      keep: (s) => {
        const d = digitsOnly(s);
        return d.length >= 8 && d.length <= 15;
      },
    },
  ];
}

function asGlobal(pattern) {
  if (pattern instanceof RegExp) {
    return pattern.global ? pattern : new RegExp(pattern.source, `${pattern.flags}g`);
  }
  return new RegExp(pattern, 'g');
}

function resolveRules(config = {}) {
  const disabled = new Set(config.disable || []);
  const over = new Map((config.override || []).map((rule) => [rule.type, rule]));
  const out = [];
  const seen = new Set();
  defaultRules().forEach((rule) => {
    if (!disabled.has(rule.type)) {
      out.push(over.get(rule.type) || rule);
      seen.add(rule.type);
    }
  });
  (config.override || []).forEach((rule) => {
    if (!disabled.has(rule.type) && !seen.has(rule.type)) {
      out.push(rule);
      seen.add(rule.type);
    }
  });
  (config.extra || []).forEach((rule) => {
    if (!disabled.has(rule.type)) out.push(rule);
  });
  return out;
}

function detect(text, config) {
  const spans = [];
  resolveRules(config).forEach((rule) => {
    if (rule && reType.test(rule.type) && rule.pattern) {
      spans.push(...collect(text, asGlobal(rule.pattern), rule.type, rule.keep));
    }
  });
  return { spans: dedupeSpans(spans) };
}

function redact(text, spans, config) {
  let found = spans;
  let rules = config;
  if (!Array.isArray(found)) {
    if (rules === undefined) rules = found;
    found = detect(text, rules).spans;
  }
  const restoreMap = {};
  if (found.length === 0) return { text, restore: restoreMap };
  const ordered = dedupeSpans(found).slice().sort((a, b) => a.start - b.start);
  const counts = {};
  const bytes = Buffer.from(text, 'utf8');
  const parts = [];
  let pos = 0;
  ordered.forEach((s) => {
    if (s.start >= pos && s.end <= bytes.length && s.start < s.end) {
      counts[s.type] = (counts[s.type] || 0) + 1;
      const ph = `[${s.type}:${counts[s.type]}]`;
      restoreMap[ph] = bytes.slice(s.start, s.end).toString('utf8');
      parts.push(bytes.slice(pos, s.start).toString('utf8'), ph);
      pos = s.end;
    }
  });
  parts.push(bytes.slice(pos).toString('utf8'));
  return { text: parts.join(''), restore: restoreMap };
}

function restore(text, map) {
  const missing = [];
  let out = text;
  Object.entries(map || {}).forEach(([ph, original]) => {
    if (out.includes(ph)) {
      out = out.split(ph).join(original);
    } else {
      missing.push(ph);
    }
  });
  missing.sort();
  return { text: out, missing };
}

function redactText(text, config) {
  return redact(text, undefined, config).text;
}

module.exports = {
  detect,
  redact,
  restore,
  redactText,
  defaultRules,
};

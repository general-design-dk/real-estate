// design/variables.json (+ design/overrides.json) → app/tokens.css
// 이름 규칙: 슬래시를 하이픈으로 바꿔 CSS 변수로 쓴다 (docs/05_style-guide.md 2.4).
import { readFileSync, writeFileSync, existsSync } from 'node:fs';

const src = JSON.parse(readFileSync('design/variables.json', 'utf8'));
const ov = existsSync('design/overrides.json') ? JSON.parse(readFileSync('design/overrides.json', 'utf8')) : {};
const name = (n) => '--' + n.replace(/\//g, '-').replace(/\s+/g, '-').toLowerCase();
const weight = { Regular: 400, Medium: 500, SemiBold: 600, Bold: 700 };
const col = (c) => `rgb(${Math.round(c.r * 255)} ${Math.round(c.g * 255)} ${Math.round(c.b * 255)} / ${+c.a.toFixed(3)})`;

const blocks = { light: [], dark: [], root: [], classes: [] };
for (const c of src.collections) {
  if (c.name === 'color') {
    for (const m of c.modes) {
      const o = ov.color?.[m.name] ?? {};
      for (const v of m.variables) blocks[m.name].push(`  ${name(v.name)}: ${o[v.name] ?? v.value};`);
    }
  } else if (c.name === 'layout') {
    for (const v of c.modes[0].variables) blocks.root.push(`  ${name(v.name)}: ${v.value}px;`);
  } else if (c.name === 'Typography') {
    for (const v of c.modes[0].variables) {
      const t = v.value;
      const lh = t.lineHeightUnit === 'PERCENT' ? t.lineHeight / 100 : `${t.lineHeight}px`;
      const ls = t.letterSpacingUnit === 'PIXELS' ? `${t.letterSpacing}px` : `${t.letterSpacing / 100}em`;
      const w = weight[t.fontWeight] ?? 400;
      blocks.root.push(`  ${name(v.name)}: ${w} ${t.fontSize}px/${lh} var(--font-sans);`);
      blocks.root.push(`  ${name(v.name)}-tracking: ${ls};`);
      blocks.classes.push(`.${v.name} { font: var(${name(v.name)}); letter-spacing: var(${name(v.name)}-tracking); }`);
    }
  } else if (c.name === 'Effects') {
    for (const v of c.modes[0].variables) {
      const fx = v.value.effects ?? [];
      const sh = fx.filter((e) => e.type === 'DROP_SHADOW').map((e) => `${e.offset.x}px ${e.offset.y}px ${e.radius}px ${e.spread ?? 0}px ${col(e.color)}`);
      const bl = fx.find((e) => e.type === 'BACKGROUND_BLUR');
      if (sh.length) blocks.root.push(`  ${name(v.name)}: ${sh.join(', ')};`);
      if (bl) blocks.root.push(`  ${name(v.name)}: blur(${bl.radius}px);`);
    }
  }
}

const out = `/* 자동 생성 파일. 직접 고치지 말 것. 원본: design/variables.json (+ design/overrides.json) · npm run tokens */
:root {
  --font-sans: "Pretendard Variable", Pretendard, -apple-system, BlinkMacSystemFont, system-ui, sans-serif;
${blocks.root.join('\n')}
}
:root, [data-theme='light'] {
  color-scheme: light;
${blocks.light.join('\n')}
}
@media (prefers-color-scheme: dark) {
  :root:not([data-theme='light']) {
    color-scheme: dark;
${blocks.dark.map((l) => '  ' + l).join('\n')}
  }
}
[data-theme='dark'] {
  color-scheme: dark;
${blocks.dark.join('\n')}
}
${blocks.classes.join('\n')}
`;
writeFileSync('app/tokens.css', out);
console.log(`tokens.css: ${blocks.light.length} colors, ${blocks.classes.length} type styles`);

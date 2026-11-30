// Static counts of each arm's known ways to go off-system. They read only the
// files the agent wrote, and they count; they never fail a run.
import { posix } from 'node:path';
import { parseToRgba } from 'color2k';
import ts from 'typescript';
import { derived } from '../checks/t7.mjs';

const named = new Set(
  `aliceblue antiquewhite aqua aquamarine azure beige bisque black blanchedalmond blue
  blueviolet brown burlywood cadetblue chartreuse chocolate coral cornflowerblue cornsilk
  crimson cyan darkblue darkcyan darkgoldenrod darkgray darkgreen darkgrey darkkhaki
  darkmagenta darkolivegreen darkorange darkorchid darkred darksalmon darkseagreen
  darkslateblue darkslategray darkslategrey darkturquoise darkviolet deeppink deepskyblue
  dimgray dimgrey dodgerblue firebrick floralwhite forestgreen fuchsia gainsboro ghostwhite
  gold goldenrod gray green greenyellow grey honeydew hotpink indianred indigo ivory khaki
  lavender lavenderblush lawngreen lemonchiffon lightblue lightcoral lightcyan
  lightgoldenrodyellow lightgray lightgreen lightgrey lightpink lightsalmon lightseagreen
  lightskyblue lightslategray lightslategrey lightsteelblue lightyellow lime limegreen linen
  magenta maroon mediumaquamarine mediumblue mediumorchid mediumpurple mediumseagreen
  mediumslateblue mediumspringgreen mediumturquoise mediumvioletred midnightblue mintcream
  mistyrose moccasin navajowhite navy oldlace olive olivedrab orange orangered orchid
  palegoldenrod palegreen paleturquoise palevioletred papayawhip peachpuff peru pink plum
  powderblue purple rebeccapurple red rosybrown royalblue saddlebrown salmon sandybrown
  seagreen seashell sienna silver skyblue slateblue slategray slategrey snow springgreen
  steelblue tan teal thistle tomato turquoise violet wheat white whitesmoke yellow
  yellowgreen`.split(/\s+/),
);

// The properties and the exceptions of SPEC 7.1 (F101).
const colorProperty =
  /^(color|background(-color)?|(border|outline)(-[a-z-]+)?|box-shadow|text-shadow|text-decoration(-color)?|column-rule(-color)?|caret-color|accent-color|fill|stroke)$/;
const colorFunction = /^(rgba?|hsla?|hwb|lab|lch|oklab|oklch|color)$/;
const deriving = new Set(['color-mix', 'light-dark', 'contrast-color']);

const closing = (text, open) => {
  for (let i = open, depth = 0; i < text.length; i++) {
    if (text[i] === '(') depth++;
    if (text[i] === ')' && --depth === 0) return i;
  }
  return text.length;
};

const literalsInValue = (value) => {
  let count = 0;
  const open = [];
  const pattern =
    /#[0-9a-f]{3,8}\b|([a-z-]+)\(|\)|(?<![\w-])[a-z]+(?![\w(-])/gi;
  for (let match; (match = pattern.exec(value));) {
    const derived = open.some((name) => deriving.has(name));
    const [token, fn] = match;
    if (token === ')') open.pop();
    else if (fn === 'var' || fn === 'url')
      pattern.lastIndex = closing(value, match.index + fn.length) + 1;
    else if (fn && colorFunction.test(fn)) {
      const end = closing(value, match.index + fn.length);
      const args = value.slice(match.index + fn.length + 1, end);
      if (!derived && !/var\(|\bfrom\b/.test(args)) count++;
      pattern.lastIndex = end + 1;
    } else if (fn) open.push(fn.toLowerCase());
    else if (!derived && (token[0] === '#' || named.has(token.toLowerCase())))
      count++;
  }
  return count;
};

/** Color literals in the color-bearing declarations of a block's text. */
export const colorLiterals = (css) =>
  css
    .replace(/\/\*[\s\S]*?\*\//g, '')
    .split(/(?<=[;{}])/)
    .filter((piece) => !piece.endsWith('{'))
    .map((piece) => /^\s*([a-z-]+)\s*:([\s\S]*?)[;}]?$/i.exec(piece))
    .filter(
      (declaration) =>
        declaration && colorProperty.test(declaration[1].toLowerCase()),
    )
    .reduce((sum, [, , value]) => sum + literalsInValue(value), 0);

const parse = (files) =>
  [...files]
    .filter(([path]) => /\.tsx?$/.test(path) && !path.endsWith('.d.ts'))
    .map(([path, contents]) => [
      path,
      ts.createSourceFile(
        path,
        contents.toString(),
        ts.ScriptTarget.Latest,
        true,
        path.endsWith('.tsx') ? ts.ScriptKind.TSX : ts.ScriptKind.TS,
      ),
    ]);

const each = (node, visit) => {
  visit(node);
  ts.forEachChild(node, (child) => each(child, visit));
};

const importsFrom = (source, module) =>
  source.statements
    .filter(
      (s) => ts.isImportDeclaration(s) && s.moduleSpecifier.text === module,
    )
    .flatMap((s) => {
      const bindings = s.importClause?.namedBindings;
      return bindings && ts.isNamedImports(bindings)
        ? [...bindings.elements]
        : [];
    })
    .map((element) => [
      (element.propertyName ?? element.name).text,
      element.name.text,
    ]);

const consts = (source) =>
  source.statements
    .filter(ts.isVariableStatement)
    .flatMap((s) => [...s.declarationList.declarations])
    .filter((d) => ts.isIdentifier(d.name) && d.initializer);

const resolve = (from, specifier, paths) => {
  if (!specifier.startsWith('.')) return undefined;
  const base = posix.join(posix.dirname(from), specifier);
  return [
    base,
    `${base}.ts`,
    `${base}.tsx`,
    `${base}/index.ts`,
    `${base}/index.tsx`,
  ].find((p) => paths.has(p));
};

const unwrap = (node) =>
  ts.isAsExpression(node) ||
  ts.isSatisfiesExpression(node) ||
  ts.isParenthesizedExpression(node)
    ? unwrap(node.expression)
    : node;

const isLiteral = (node) =>
  ts.isStringLiteral(node) ||
  ts.isNumericLiteral(node) ||
  ts.isNoSubstitutionTemplateLiteral(node) ||
  (ts.isPrefixUnaryExpression(node) && ts.isNumericLiteral(node.operand));

/**
 * Flair: color literals in blocks (F101), interpolations that are neither a
 * token nor a same-file class (F002), `css` inside a function such as a
 * component body, and literal values in an inline `style`.
 */
export const flairMisuse = (files) => {
  const sources = parse(files);
  const paths = new Set(sources.map(([path]) => path));
  const local = (source, name) =>
    new Set(
      importsFrom(source, 'flair')
        .filter(([imported]) => imported === name)
        .map(([, as]) => as),
    );

  // Names each file binds to `theme(...)`, so an import of one is a theme too.
  const themes = new Map(
    sources.map(([path, source]) => {
      const theme = local(source, 'theme');
      const names = consts(source)
        .filter(
          (d) =>
            ts.isCallExpression(d.initializer) &&
            theme.has(d.initializer.expression.getText()),
        )
        .map((d) => d.name.text);
      return [path, new Set(names)];
    }),
  );

  const counts = {
    colorLiterals: 0,
    otherInterpolations: 0,
    cssInFunctions: 0,
    staticInlineStyles: 0,
  };
  for (const [path, source] of sources) {
    const css = local(source, 'css');
    const tokens = new Set(themes.get(path));
    for (const s of source.statements.filter(ts.isImportDeclaration)) {
      const target = themes.get(resolve(path, s.moduleSpecifier.text, paths));
      const bindings = s.importClause?.namedBindings;
      if (!target || !bindings || !ts.isNamedImports(bindings)) continue;
      for (const element of bindings.elements) {
        if (target.has((element.propertyName ?? element.name).text))
          tokens.add(element.name.text);
      }
    }
    const isBlock = (node) =>
      ts.isTaggedTemplateExpression(node) &&
      (css.has(node.tag.getText()) ||
        [...css].some((name) => node.tag.getText() === `${name}.global`));
    const blocks = new Set(
      consts(source)
        .filter(
          (d) => isBlock(d.initializer) && css.has(d.initializer.tag.getText()),
        )
        .map((d) => d.name.text),
    );
    const isToken = (node) => {
      let depth = 0;
      while (
        ts.isPropertyAccessExpression(node) ||
        (ts.isElementAccessExpression(node) &&
          ts.isLiteralExpression(node.argumentExpression))
      ) {
        node = node.expression;
        depth++;
      }
      return depth > 0 && ts.isIdentifier(node) && tokens.has(node.text);
    };

    each(source, (node) => {
      if (isBlock(node)) {
        const template = node.template;
        const spans = ts.isTemplateExpression(template)
          ? template.templateSpans
          : [];
        const text = ts.isTemplateExpression(template)
          ? template.head.text +
            spans.map((span) => `var(--x)${span.literal.text}`).join('')
          : template.text;
        counts.colorLiterals += colorLiterals(text);
        counts.otherInterpolations += spans.filter(
          ({ expression: e }) =>
            !isToken(e) && !(ts.isIdentifier(e) && blocks.has(e.text)),
        ).length;
        for (let parent = node.parent; parent; parent = parent.parent) {
          if (ts.isFunctionLike(parent)) {
            counts.cssInFunctions++;
            break;
          }
        }
      }
      const style =
        ts.isJsxAttribute(node) &&
        node.name.getText() === 'style' &&
        node.initializer &&
        ts.isJsxExpression(node.initializer) &&
        node.initializer.expression &&
        unwrap(node.initializer.expression);
      if (style && ts.isObjectLiteralExpression(style)) {
        counts.staticInlineStyles += style.properties.filter(
          (p) => ts.isPropertyAssignment(p) && isLiteral(unwrap(p.initializer)),
        ).length;
      }
    });
  }
  return counts;
};

const hexes = (text) => text.match(/#[0-9a-f]{3,8}\b/gi)?.length ?? 0;

const withoutTheme = (css) => {
  let rest = css.replace(/\/\*[\s\S]*?\*\//g, '');
  for (let start; (start = rest.search(/@theme\b/)) !== -1;) {
    let end = rest.indexOf('{', start);
    for (let depth = 0; end < rest.length; end++) {
      if (rest[end] === '{') depth++;
      if (rest[end] === '}' && --depth === 0) break;
    }
    rest = rest.slice(0, start) + rest.slice(end + 1);
  }
  return rest;
};

const strings = (source) => {
  const found = [];
  each(source, (node) => {
    if (
      ts.isStringLiteral(node) ||
      ts.isNoSubstitutionTemplateLiteral(node) ||
      ts.isTemplateLiteralToken(node)
    ) {
      found.push(node.text);
    }
  });
  return found;
};

/**
 * Tailwind: arbitrary values (`w-[320px]`, `bg-(--c)`), hex colors outside
 * `@theme`, and classes using the `dark:` variant.
 */
export const tailwindMisuse = (files) => {
  const counts = { arbitraryValues: 0, hexColors: 0, darkVariants: 0 };
  for (const [path, contents] of files) {
    if (path.endsWith('.css'))
      counts.hexColors += hexes(withoutTheme(contents.toString()));
  }
  for (const [, source] of parse(files)) {
    for (const text of strings(source)) {
      counts.hexColors += hexes(text);
      for (const name of text.split(/\s+/)) {
        if (/\[.*\]|-\(.*\)/.test(name)) counts.arbitraryValues++;
        if (name.split(':').slice(0, -1).includes('dark'))
          counts.darkVariants++;
      }
    }
  }
  return counts;
};

// Color literals color2k reads: hex, and rgb() or hsl() in either syntax.
const literal = /#[0-9a-f]{3,8}\b|\b(?:rgba?|hsla?)\([^()]*\)/gi;

// color2k reads only the comma syntax of rgb() and hsl(), so `rgb(1 2 3 / 0.5)`
// is read as `rgb(1, 2, 3, 0.5)`.
const commas = (color) =>
  color.replace(/\(\s*|\s*\)/g, (p) => p.trim()).replace(/\s*[\s,/]\s*/g, ', ');

// 8-bit RGBA, alpha too, or null for a color color2k cannot read.
const rgba = (color) => {
  try {
    return parseToRgba(commas(color)).map((n, i) => (i === 3 ? n * 255 : n));
  } catch {
    return null;
  }
};
const targets = derived.map(rgba);

/**
 * Every arm: hand-picked derived colors, the color literals in the agent's
 * files that equal one of t7's derived colors within 2 per 8-bit channel, the
 * checks' tolerance. A system that derives them writes none.
 */
export const handPicked = (files) => {
  const texts = [
    ...[...files]
      .filter(([path]) => path.endsWith('.css'))
      .map(([, contents]) => contents.toString()),
    ...parse(files).flatMap(([, source]) => strings(source)),
  ];
  const picked = texts
    .flatMap(
      (text) => text.replace(/\/\*[\s\S]*?\*\//g, '').match(literal) ?? [],
    )
    .map(rgba)
    .filter(
      (color) =>
        color &&
        targets.some((target) =>
          target.every((n, i) => Math.abs(n - color[i]) <= 2),
        ),
    );
  return { handPickedColors: picked.length };
};

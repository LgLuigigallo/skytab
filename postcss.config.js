import postcssPresetEnv from "postcss-preset-env";

const VARIABLE_COLOR_FALLBACKS = {
  "--bg": "#07090d",
  "--panel": "#0e131a",
  "--panel-2": "#121923",
  "--text": "#eff7ff",
  "--muted": "#8da1b5",
  "--line": "rgba(255, 255, 255, 0.11)",
  "--accent": "#53d6ff",
  "--accent-2": "#f7c55a",
  "--danger": "#ff6b6b",
  "--ok": "#61f2a4",
  "--tile-bg": "#11151b",
  "--tile-face": "#191f29",
  "--tile-line": "rgba(255, 255, 255, 0.14)",
  "--tile-text": "#f7fbff"
};

const ENV_FALLBACKS = {
  "safe-area-inset-top": "0px",
  "safe-area-inset-right": "0px",
  "safe-area-inset-bottom": "0px",
  "safe-area-inset-left": "0px"
};

function splitArgs(value) {
  const args = [];
  let depth = 0;
  let current = "";

  for (const char of value) {
    if (char === "(") depth += 1;
    if (char === ")") depth -= 1;

    if (char === "," && depth === 0) {
      args.push(current.trim());
      current = "";
      continue;
    }

    current += char;
  }

  if (current.trim()) args.push(current.trim());
  return args;
}

function readFunction(value, name, start) {
  const open = value.indexOf("(", start + name.length);
  if (open < 0) return null;

  let depth = 0;
  for (let index = open; index < value.length; index += 1) {
    const char = value[index];
    if (char === "(") depth += 1;
    if (char === ")") depth -= 1;
    if (depth === 0) {
      return {
        start,
        end: index + 1,
        body: value.slice(open + 1, index)
      };
    }
  }

  return null;
}

function replaceCssFunction(value, name, replacer) {
  let output = "";
  let cursor = 0;
  const needle = `${name}(`;

  while (cursor < value.length) {
    const start = value.indexOf(needle, cursor);
    if (start < 0) {
      output += value.slice(cursor);
      break;
    }

    const fn = readFunction(value, name, start);
    if (!fn) {
      output += value.slice(cursor);
      break;
    }

    output += value.slice(cursor, start);
    output += replacer(splitArgs(fn.body), fn.body);
    cursor = fn.end;
  }

  return output;
}

function fallbackForEnv(value) {
  return value.replace(/env\(\s*([^) ,]+)[^)]*\)/g, (_, name) => ENV_FALLBACKS[name] || "0px");
}

function fallbackForColorToken(token) {
  const clean = token.trim().replace(/\s+\d+(?:\.\d+)?%$/, "");
  const variable = clean.match(/^var\((--[^),\s]+)/);
  if (variable) return VARIABLE_COLOR_FALLBACKS[variable[1]] || "#0e131a";
  if (/^(#[0-9a-f]+|rgba?\(|hsla?\(|transparent|currentColor)/i.test(clean)) return clean;
  return "#0e131a";
}

function fallbackForColorMix(value) {
  return replaceCssFunction(value, "color-mix", (args) => {
    const colorArgs = args[0] && /^in\s+/i.test(args[0]) ? args.slice(1) : args;
    return fallbackForColorToken(colorArgs[0] || "");
  });
}

function fallbackForMathFunctions(value, prop) {
  let next = fallbackForEnv(value);

  next = replaceCssFunction(next, "clamp", (args) => args[1] || args[0] || "initial");
  next = replaceCssFunction(next, "max", (args) => args[0] || args[1] || "initial");
  next = replaceCssFunction(next, "min", (args) => {
    if (prop === "width") return args[1] || args[0] || "100%";
    return args[0] || args[1] || "initial";
  });

  return next;
}

function skytabLegacyFallbacks() {
  return {
    postcssPlugin: "skytab-legacy-fallbacks",
    Declaration(decl) {
      const hasEnv = /\benv\(/.test(decl.value);
      const hasMath = /\b(?:clamp|min|max)\(/.test(decl.value);
      const hasColorMix = /\bcolor-mix\(/.test(decl.value);

      if (!hasEnv && !hasMath && !hasColorMix) return;

      let fallback = decl.value;
      if (hasColorMix) fallback = fallbackForColorMix(fallback);
      if (hasEnv || hasMath) fallback = fallbackForMathFunctions(fallback, decl.prop);

      if (fallback !== decl.value) decl.cloneBefore({ value: fallback });
    }
  };
}

function hasUnsupportedLegacyFunction(value) {
  return /\b(?:color-mix|clamp|env)\(/.test(value) || /(^|[^\w-])(?:min|max)\(/.test(value);
}

function skytabStripUnsupportedModernCss() {
  return {
    postcssPlugin: "skytab-strip-unsupported-modern-css",
    Declaration(decl) {
      if (hasUnsupportedLegacyFunction(decl.value)) decl.remove();
    },
    AtRule(rule) {
      if (rule.name === "supports" && hasUnsupportedLegacyFunction(rule.params)) rule.remove();
    }
  };
}

export default {
  plugins: [
    skytabLegacyFallbacks(),
    postcssPresetEnv({
      stage: 3,
      browsers: "chrome >= 53",
      autoprefixer: {
        grid: false
      },
      features: {
        "color-mix": true,
        "clamp": true,
        "custom-properties": false
      }
    }),
    skytabStripUnsupportedModernCss()
  ]
};

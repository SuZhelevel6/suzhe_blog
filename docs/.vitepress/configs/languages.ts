// Light TextMate grammars for the code fences used in the Android notes.
// These run in Shiki at build time and never modify the source text.
function grammar(
  name: string,
  comment: string,
  keywords: string,
  extra: { name: string; match: string }[],
) {
  return {
    name,
    scopeName: 'source.' + name,
    repository: {},
    patterns: [
      { name: 'comment.line', match: comment },
      ...(name === 'dts' ? [{ name: 'comment.block', begin: '/\\*', end: '\\*/' }] : []),
      {
        name: 'string.quoted.double',
        begin: '"',
        end: '"',
        patterns: [{ name: 'constant.character.escape', match: '\\\\.' }],
      },
      { name: 'keyword.control', match: '\\b(?:' + keywords + ')\\b' },
      { name: 'constant.numeric', match: '\\b(?:0[xX][0-9a-fA-F]+|[0-9]+)\\b' },
      ...extra,
    ],
  }
}

export const languages = [
  grammar('dts', '//.*$', 'compatible|reg|status|interrupts|clocks|ranges|pinctrl-names', [
    { name: 'keyword.control', match: '^\\s*#(?:include|define|if|endif)\\b' },
    { name: 'entity.name.type', match: '[\\w.-]+(?=@|:|\\s*\\{)' },
    { name: 'variable.other', match: '&[\\w_]+|[\\w,#-]+(?=\\s*=)' },
  ]),
  grammar(
    'rc',
    '#.*$',
    'on|service|import|class|user|group|trigger|start|stop|setprop|write|mkdir|exec|mount|disabled|oneshot|restart',
    [
      { name: 'variable.other', match: '\\$\\{[^}]+\\}|\\bproperty:[^\\s=]+' },
      { name: 'string.unquoted', match: '/[\\w./-]+' },
    ],
  ),
  grammar(
    'kconfig',
    '#.*$',
    'config|menuconfig|bool|tristate|depends|on|select|default|menu|endmenu|help|if|endif',
    [
      { name: 'variable.other', match: '\\b[A-Z][A-Z_0-9]+\\b' },
      { name: 'constant.language', match: '\\b[ymn]\\b' },
    ],
  ),
  grammar(
    'te',
    '^(?:\\s*#).*',
    'allow|neverallow|type|typeattribute|permissive|dontaudit|auditallow|domain|file_type|class|attribute|require',
    [
      { name: 'entity.name.function', match: '[\\w_]+(?=\\()' },
      { name: 'entity.name.type', match: '\\b[\\w_]+_t\\b|:[\\w_]+' },
    ],
  ),
  grammar(
    'plantuml',
    "^\\s*'.*$",
    'actor|participant|as|skinparam|class|component|package|rectangle|note|left|right|end|alt|else|loop|activate|deactivate|return|title|database|interface',
    [
      { name: 'keyword.control', match: '@(?:start|end)uml' },
      { name: 'keyword.operator', match: '<?[-.]+>+' },
      { name: 'constant.other.color', match: '#[a-zA-Z0-9]+' },
    ],
  ),
]

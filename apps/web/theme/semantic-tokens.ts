import { defineSemanticTokens } from '@pandacss/dev';

export const semanticTokens = defineSemanticTokens({
  colors: {
    bg: {
      canvas: {
        value: {
          base: '{colors.gray.950}',
          _galaxy: '{colors.space.950}',
          _paper: '{colors.paper.50}',
        },
      },
      surface: {
        value: {
          base: '{colors.gray.900}',
          _galaxy: '{colors.space.800}',
          _paper: '{colors.paper.100}',
        },
      },
      raised: {
        value: {
          base: '{colors.gray.800}',
          _galaxy: '{colors.space.700}',
          _paper: '{colors.paper.100}',
        },
      },
      overlay: { value: '{colors.blackAlpha.70}' },
      input: {
        value: {
          base: '{colors.gray.950}',
          _galaxy: '{colors.space.950}',
          _paper: '{colors.gray.50}',
        },
      },
      clear: { value: '{colors.transparent}' },
    },
    fg: {
      default: {
        value: {
          base: '{colors.gray.50}',
          _galaxy: '{colors.paper.50}',
          _paper: '{colors.space.950}',
        },
      },
      muted: {
        value: {
          base: '{colors.gray.300}',
          _galaxy: '{colors.paper.300}',
          _paper: '{colors.paper.600}',
        },
      },
      subtle: {
        value: {
          base: '{colors.gray.500}',
          _galaxy: '{colors.lavender.500}',
          _paper: '{colors.paper.400}',
        },
      },
      inverted: {
        value: {
          base: '{colors.gray.950}',
          _galaxy: '{colors.space.950}',
          _paper: '{colors.paper.50}',
        },
      },
      onAccent: { value: { base: '{colors.gray.950}', _galaxy: '{colors.paper.50}' } },
    },
    mode: {
      multiplayer: { value: '{colors.magenta.500}' },
      singleplayer: { value: '{colors.teal.500}' },
      config: { value: '{colors.yellow.400}' },
      sprint: { value: '{colors.mint.500}' },
      highscore: { value: { base: '{colors.green.500}', _galaxy: '{colors.yellow.400}' } },
      survival: { value: '{colors.orange.500}' },
      ranked: { value: { base: '{colors.crimson.700}', _galaxy: '{colors.magenta.500}' } },
      rooms: { value: { base: '{colors.plum.700}', _galaxy: '{colors.orchid.500}' } },
      roadmap: { value: '{colors.sky.500}' },
    },
    rank: {
      e: { value: '{colors.gray.500}' },
      d: { value: '{colors.green.500}' },
      c: { value: '{colors.sky.500}' },
      b: { value: '{colors.yellow.400}' },
      a: { value: '{colors.orange.500}' },
      s: { value: '{colors.red.400}' },
      w: { value: '{colors.magenta.500}' },
      p: { value: '{colors.tint.cyan}' },
    },
    accent: {
      default: { value: { base: '{colors.teal.500}', _galaxy: '{colors.magenta.500}' } },
      focus: {
        value: {
          base: '{colors.teal.500}',
          _galaxy: '{colors.fg.default}',
          _paper: '{colors.fg.default}',
        },
      },
    },
    medal: {
      gold: { value: '{colors.yellow.400}' },
      silver: { value: '{colors.paper.300}' },
      bronze: { value: '{colors.bronze.500}' },
    },
    sky: {
      star: { value: '{colors.paper.50}' },
      spark: { value: '{colors.yellow.400}' },
      line: { value: '{colors.paperAlpha.25}' },
      faint: { value: '{colors.paperAlpha.10}' },
      name: { value: '{colors.paperAlpha.45}' },
      horizon: { value: '{colors.space.800}' },
      shine: { value: '{colors.whiteAlpha.60}' },
      shade: { value: '{colors.blackAlpha.28}' },
      mark: { value: '{colors.blackAlpha.15}' },
      ink: { value: '{colors.space.950}' },
      hole: { value: '{colors.gray.950}' },
    },
    moon: {
      channel: { value: '{colors.sky.500}' },
      roadmap: { value: '{colors.orchid.500}' },
      wiki: { value: '{colors.paper.50}' },
      patchNotes: { value: '{colors.orange.500}' },
      desktopApp: { value: '{colors.lavender.500}' },
      admin: { value: '{colors.yellow.400}' },
    },
    graph: {
      shots: { value: '{colors.teal.500}' },
      cleared: { value: '{colors.yellow.400}' },
    },
    bubble: {
      red: { value: '{colors.tint.red}' },
      orange: { value: '{colors.tint.orange}' },
      yellow: { value: '{colors.tint.yellow}' },
      green: { value: '{colors.tint.green}' },
      cyan: { value: '{colors.tint.cyan}' },
      magenta: { value: '{colors.tint.magenta}' },
      white: { value: '{colors.tint.white}' },
      rim: { value: '{colors.gray.50}' },
      shade: { value: '{colors.tint.shade}' },
      burning: { value: '{colors.tint.burning}' },
    },
    border: {
      subtle: {
        value: {
          base: '{colors.gray.800}',
          _galaxy: '{colors.paperAlpha.25}',
          _paper: '{colors.paper.300}',
        },
      },
      strong: {
        value: {
          base: '{colors.gray.500}',
          _galaxy: '{colors.paper.300}',
          _paper: '{colors.paper.600}',
        },
      },
      clear: { value: '{colors.transparent}' },
    },
    status: {
      error: {
        value: {
          base: '{colors.red.400}',
          _galaxy: '{colors.red.400}',
          _paper: '{colors.red.700}',
        },
      },
      errorBg: { value: '{colors.red.400}' },
      success: { value: '{colors.green.500}' },
      successBg: { value: '{colors.green.500}' },
      warning: { value: '{colors.yellow.400}' },
    },
  },
  shadows: {
    wordmark: { value: 'calc(var(--stage) * 10) calc(var(--stage) * 10) 0 {colors.magenta.500}' },
    toastSuccess: { value: '6px 6px 0 {colors.status.successBg}' },
    toastError: { value: '6px 6px 0 {colors.status.errorBg}' },
    pop: {
      value: {
        base: '6px 6px 0 {colors.gray.50}',
        _galaxy: '6px 6px 0 {colors.paper.50}',
        _paper: '6px 6px 0 {colors.space.950}',
      },
    },
    popIn: {
      value: {
        base: '3px 3px 0 {colors.gray.50}',
        _galaxy: '3px 3px 0 {colors.paper.50}',
        _paper: '3px 3px 0 {colors.space.950}',
      },
    },
  },
  spacing: {
    gutter: { value: '{spacing.20}' },
    field: { value: '{spacing.8}' },
    stack: { value: '{spacing.16}' },
    section: { value: '{spacing.32}' },
    greetingTop: {
      value: { base: 'max(90px, calc(var(--stage) * 92))', _wide: 'calc(var(--stage) * 66)' },
    },
    menuTitleTop: { value: 'calc(var(--stage) * 128)' },
    modeTitleTop: { value: 'calc(var(--stage) * 56)' },
    aboveKeyHints: { value: 'calc(var(--stage) * 44 + 48px)' },
    leaderboardEnd: { value: 'max({spacing.aboveKeyHints}, calc(var(--stage) * 170))' },
    contentEnd: { value: 'calc(var(--stage) * 60)' },
    pickedCardTop: { value: 'max(104px, calc(var(--stage) * 112))' },
    queueBottom: { value: { base: '{spacing.16}', _wide: 'calc(var(--stage) * 48 + 84px)' } },
    queueStart: { value: { base: '{spacing.16}', _wide: 'calc(50vw - var(--stage) * 660)' } },
  },
});

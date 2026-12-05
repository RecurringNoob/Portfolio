// Hidden commands shared by both terminals (the overlay and the /terminal page).
// Each command receives the argument list and returns an array of output lines.
// They are spread FIRST into each terminal's command table, so a real command with
// the same name always wins, and they are not listed in `help` (only hinted at).
const PITCH = [
  '[sudo] password for recruiter: ********',
  'Permission granted. Running hire-me.sh ...',
  '',
  '  [ok] Full stack developer & AI/ML engineer',
  '  [ok] 15+ projects built, 350+ DSA questions solved',
  '  [ok] Currently open to work',
  '',
  'Next step: tanmaykh2004@gmail.com   (or type: contact)',
];

export const easterEggs = {
  sudo: (args) =>
    args[0] === 'hire-me'
      ? PITCH
      : ['tanmay is not in the sudoers file. This incident will be reported.'],

  rm: (args) =>
    args.includes('-rf') || args.includes('-fr')
      ? [
          'rm: removing the portfolio... 12%... 47%...',
          'rm: just kidding. There are backups, and a sense of humor.',
        ]
      : ['rm: missing operand'],

  whoami: () => [
    'recruiter, most likely. If not: a curious developer. Either way, welcome.',
  ],

  coffee: () => [
    '      ( (',
    '       ) )',
    '    ........',
    '    |      |]',
    '    \\      /',
    '     `----\'',
    'Brewing... powering the next commit.',
  ],

  vim: () => [
    'E37: No write since last change (add ! to override)',
    'There is no escape from vim. There is from this terminal: press Esc.',
  ],

  ls: () => [
    'about  skills  projects  work  education  resume  contact  stats',
    '(these are commands: try one, or type "help")',
  ],

  hello: () => ['Hello! Type "help" to see what this terminal can do.'],
};

// Appended to `help` so the hidden commands are discoverable without being listed
export const EGG_HINT = ['', 'Psst: a few commands are not listed here. Try "sudo hire-me".'];

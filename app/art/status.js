export function faultDrawing(missing) {
  const id = 'fault'
  const ink = 'var(--screen)',
    paper = 'var(--paper)',
    acid = 'var(--mint)',
    purple = 'var(--hot)'
  const ref = (k) => 'url(#' + id + k + ')'
  const metal = ref('metal'),
    dark = ref('dark'),
    dots = ref('dots'),
    lime = ref('lime')
  const times = (n, fn) => Array.from({ length: n }, (_, i) => fn(i)).join('')
  const shape = (d, fill = 'none', stroke = 'none', w = 1) =>
    `<path d="${d}" fill="${fill}" stroke="${stroke}" stroke-width="${w}"/>`
  const stroke = (d, color = paper, w = 1) => shape(d, 'none', color, w)
  const print = (d, fill = metal, edge = paper) => shape(d, fill, edge, 1.4) + shape(d, dots)
  const group = (transform, s, cls = '') => `<g transform="${transform}" class="${cls}">${s}</g>`
  const circle = (x, y, r, f, s = 'none', w = 1) =>
    `<circle cx="${x}" cy="${y}" r="${r}" fill="${f}" stroke="${s}" stroke-width="${w}"/>`
  const bolt = (x, y) =>
    circle(x, y, 5, ink, paper) +
    circle(x, y, 3, purple) +
    stroke('M' + (x - 2) + ' ' + (y + 2) + 'l4 -4', ink, 1.6)
  const grad = (name, ...colors) =>
    `<linearGradient id="${id + name}" x2="100%" y2="32%">${colors.map((color, i) => `<stop offset="${i / (colors.length - 1)}" stop-color="${color}"/>`).join('')}</linearGradient>`
  const defs = `<defs>
    ${grad('metal', '#605caa', purple, paper, '#847fce', purple, paper)}
    ${grad('dark', '#504c89', ink, '#514d8c', '#272446', ink, '#746fa2')}
    ${grad('lime', '#94b719', acid, '#f6ffca', acid)}
    <pattern id="${id}dots" width="6" height="6" patternUnits="userSpaceOnUse">
      ${circle(1.5, 1.5, 1.19, ink) + circle(4.5, 4.5, 1.19, ink)}
    </pattern>
    <radialGradient id="${id}fade"><stop stop-color="white"/><stop offset="1" stop-color="black"/></radialGradient>
    <mask id="${id}mask"><rect width="680" height="400" fill="${ref('fade')}"/></mask>
  </defs>`
  const grid = `<g mask="${ref('mask')}" opacity=".52">${times(37, (i) => stroke('M' + (i * 30 - 500) + ' 395l950 -360M' + (i * 30 + 65) + ' 395L' + (i * 30 - 885) + ' 35', purple, 0.7))}</g>`
  const spark = (x, y, r, fill = acid) =>
    group(
      'translate(' + x + ' ' + y + ') scale(' + r / 10 + ')',
      shape('M0 -14Q1 -2 11 0Q1 2 0 14Q-1 2 -11 0Q-1 -2 0 -14Z', fill)
    )
  const bursts = (x, y) =>
    group(
      'translate(' + x + ' ' + y + ')',
      times(15, (i) =>
        group(
          'rotate(' + (i * 24 + 8) + ')',
          shape('M-1 -29l2 -4L0 -' + (39 + ((i * 39) % 58)) + 'Z', i % 3 ? purple : acid)
        )
      ) +
        spark(0, 0, 19) +
        spark(30, -42, 7, paper) +
        spark(-44, 9, 8, purple)
    )
  const scratches = (x, y, n) =>
    group(
      'translate(' + x + ' ' + y + ')',
      times(n, (i) =>
        stroke(
          'M' + ((i * 47) % 115) + ' ' + ((i * 37) % 59) + 'h' + (4 + ((i * 7) % 61)) + 'm5 0h3',
          i % 3 ? purple : acid,
          i % 4 ? 0.9 : 3
        )
      ),
      'signal-noise'
    )
  const barcode = (x, y, w = 1) =>
    group(
      'translate(' + x + ' ' + y + ') scale(' + w + ' 1)',
      times(21, (i) => stroke('M' + 4 * i + ' 0v16', paper, 1 + ((i * 37) % 3)))
    )
  function plug() {
    const sheath = 'M114 272C-3 311 6 159 117 158S292 367 496 319C581 299 639 225 577 164'
    const wires = times(8, (i) => {
      const wire =
        'M' +
        (270 + i * 8) +
        ' ' +
        (230 - i * 4) +
        'q39 -19 ' +
        (61 + i * 3) +
        ' ' +
        (-14 - i * 6) +
        'l' +
        (12 + (i % 3) * 10) +
        ' -15'
      const end =
        'M575 166Q535 ' +
        (120 + i * 7) +
        ' 507 ' +
        (108 + i * 6) +
        'l-' +
        (20 + ((i * 7) % 35)) +
        ' ' +
        (-12 + ((i * 37) % 31))
      const color = [acid, purple, paper, purple][i % 4]
      return (
        stroke(wire + ' ' + end, ink, 7) + stroke(wire + ' ' + end, color, 4) + stroke(wire + ' ' + end, ink, 1)
      )
    })
    const body = group(
      'matrix(.96 -.34 .35 .85 50 227)',
      print('M1 22L60 4H190L233 22V101L166 123H9L0 111Z', dark) +
        print('M0 22H169L233 0V77L169 101H0Z') +
        print('M0 22L64 0H233L169 22Z', purple) +
        print('M169 22L233 0V77L169 101Z', dark) +
        print('M171 29L237 7L259 18V74L194 96L171 84Z', lime, acid) +
        times(5, (i) => stroke('M' + (179 + i * 11) + ' ' + (29 - i * 3.7) + 'l17 9v49', ink, 4)) +
        shape('M7 29H161V94H7Z', ink, paper) +
        times(8, (i) =>
          group(
            'translate(13 ' + (32 + i * 7.4) + ')',
            shape('M0 0H64L79 3H143V6H77L60 5H0Z', i % 3 ? metal : acid) + stroke('M2 0H50V5H2', acid, 1.5)
          )
        ) +
        print('M123 29H146V94H123Z') +
        shape('M-6 27H8V95H-6Z', dark, paper) +
        stroke('M-4 31H4V91H-4', acid, 2) +
        print('M8 21L30 3H73L107 -25H189L179 -16H121L83 15H42L32 21Z', metal) +
        stroke('M104 -18L126 -31H190L201 -26L189 -25', purple, 2) +
        stroke('M3 108H154L181 101', purple, 2) +
        times(13, (i) => stroke('M' + (10 + i * 8) + ' 113v6', iceOr(i), 3))
    )
    return (
      grid +
      stroke(sheath, ink, 37) +
      stroke(sheath, metal, 32) +
      stroke(sheath, dark, 27) +
      stroke(sheath, dots, 26) +
      stroke(sheath, purple, 1.8) +
      wires +
      group(
        'translate(574 157) rotate(39)',
        print('M-37 -24H21L40 -14V14L21 23H-37Z', metal) +
          times(4, (i) => stroke('M' + (i * 12 - 29) + ' -20v40', ink, 6))
      ) +
      group('', body, 'hardware') +
      bursts(422, 149) +
      scratches(58, 84, 8) +
      scratches(432, 255, 9)
    )
  }
  const iceOr = (i) => (i % 4 ? purple : acid)
  function chip() {
    const pins = times(16, (i) =>
      group(
        'translate(' + (i * 15 - 113) + ' 0)',
        shape('M-5 -123V-157L0 -170H10L6 -156V-122Z', metal, ink) + stroke('M-3 -126V-157L3 -167', paper, 2)
      )
    )
    const board = group(
      'matrix(1.24 -.37 .76 .66 341 230)',
      shape('M-143 -140H143V156H-143Z', ink, purple) +
        times(4, (i) => group('rotate(' + i * 90 + ')', pins)) +
        print('M-136 -136H136V136H-136Z', dark) +
        print('M-136 -136H136L146 -149H-124ZM136 -136L146 -149V122L136 136Z', metal) +
        stroke('M-127 -127H127V127H-127Z', paper, 2) +
        times(4, (i) =>
          group(
            'rotate(' + i * 90 + ')',
            times(10, (j) =>
              stroke(
                'M' + (j * 22 - 99) + ' -120v' + (16 + (j % 3) * 6) + 'l' + (49 - j * 11) + ' 33v12',
                iceOr(j),
                2
              )
            )
          )
        ) +
        print('M-81 -81H81V81H-81Z', metal) +
        shape('M-71 -71H71V71H-71Z', ink, paper) +
        times(4, (i) =>
          group(
            'rotate(' + i * 90 + ')',
            print('M-64 -64H-5V-7H-64Z', i % 2 ? lime : metal) +
              times(5, (j) => stroke('M-59 ' + (j * 10 - 58) + 'h34l6 4h8', ink, 2))
          )
        ) +
        barcode(-72, 96) +
        bolt(-115, -114) +
        bolt(114, 114) +
        shape(
          'M-50 -167L-2 -84L-21 -55L20 -20L-9 14L48 34L28 78L93 161L23 83L33 44L-36 16L-5 -15L-43 -55L-14 -86Z',
          ink,
          acid,
          2.5
        )
    )
    return (
      grid +
      group('', board, 'hardware') +
      shape(
        'M338 230L300 174L319 188L279 93L342 159L349 43L371 151L426 92L386 172L410 153L364 220Z',
        ink,
        purple,
        1.2
      ) +
      print('M341 220L316 148L342 178L349 84L362 167L391 129L357 220Z', lime, acid) +
      bursts(347, 186) +
      scratches(84, 112, 12) +
      scratches(446, 236, 10)
    )
  }
  return defs + (missing ? plug() : chip())
}

export function trayDrawing(id) {
  const defs =
    '<defs><linearGradient id="' +
    id +
    '-foil" x2=".96" y2=".6"><stop stop-color="#58568e"/><stop offset=".4" stop-color="#e1e2ff"/><stop offset=".62" stop-color="#8886c8"/><stop offset="1" stop-color="#c6c3ff"/></linearGradient><pattern id="' +
    id +
    '-dots" width="4" height="4" patternUnits="userSpaceOnUse" patternTransform="rotate(32)"><circle cx="2" cy="2" r="1.19" fill="#12121a"/></pattern></defs>'
  const foil = 'url(#' + id + '-foil)',
    dots = 'url(#' + id + '-dots)'
  const print = (d, col = foil) =>
    '<path d="' + d + '" fill="' + col + '" stroke="#dbdaff"/><path d="' + d + '" fill="' + dots + '"/>'
  const diag = Array.from(
    { length: 21 },
    (_, i) => '<path d="M' + (-90 + i * 9) + ' -90v180M-90 ' + (-90 + i * 9) + 'h180"/>'
  ).join('')
  const stripes = Array.from(
    { length: 21 },
    (_, i) => '<path d="M' + i * 2.85 + ' 0v12" stroke-width="' + (i % 4 ? 1 : 2.5) + '"/>'
  ).join('')
  const tray =
    defs +
    '<g stroke="#a099ef" stroke-width=".7" opacity=".32" transform="matrix(.82 -.25 .86 .26 158 134)">' +
    diag +
    '</g><g>' +
    print('M34 93L194 46L287 76V108L125 158L34 125Z') +
    '<path d="M36 94L192 49L283 77L125 125Z" fill="#101115" stroke="#dad9ff"/><path d="M44 95L192 54L269 77L125 119ZM49 108L188 66L256 84" stroke="#9995d4"/>' +
    print('M34 93L125 125L287 76V108L125 159L34 125Z') +
    print('M125 125L168 112L174 119L231 101L240 90L287 76V108L125 159Z', '#d1ff39') +
    '<path d="M42 102l71 25v19l-71 -25Z" fill="#0c0d0c"/><g transform="matrix(1 .345 0 1 48 108)" stroke="#dedaff">' +
    stripes +
    '</g><path d="M141 146L273 104" stroke="#171813" stroke-width="3"/></g>' +
    '<g class="vac-page"><path d="M96 80L117 32L198 9L218 22L204 53Z" fill="#0c0d0c" stroke="#bab8ff" stroke-dasharray="4 3"/><path d="M197 10L192 28L217 22M136 41L176 30M132 49L190 33M129 57L165 47" stroke="#b9b7ff"/><path d="M97 55H62M235 36H260M110 58H89" stroke="#d1ff39" stroke-width="2"/></g>'
  return tray
}

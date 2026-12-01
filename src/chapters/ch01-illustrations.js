const defs = '<defs>'
  + '<linearGradient id="wood" x2="0" y2="1"><stop stop-color="#b27e55"/><stop offset="1" stop-color="#7d4c36"/></linearGradient>'
  + '<linearGradient id="front" x2="0" y2="1"><stop stop-color="#845538"/><stop offset="1" stop-color="#5c392c"/></linearGradient>'
  + '<linearGradient id="paper" x2=".9" y2="1"><stop stop-color="#faf0d9"/><stop offset="1" stop-color="#e4c9a3"/></linearGradient>'
  + '<linearGradient id="fabric" x2="1" y2="1"><stop stop-color="#747e68"/><stop offset="1" stop-color="#353e40"/></linearGradient>'
  + '<radialGradient id="light" cx=".29" cy=".12" r=".8"><stop stop-color="#fbdca5" stop-opacity=".48"/><stop offset="1" stop-color="#3c2529" stop-opacity=".26"/></radialGradient>'
  + '<pattern id="grain" width="224" height="96" patternUnits="userSpaceOnUse"><path d="M-10 18Q50 4 98 14t142-6M2 23q70-12 119 1t118-8M-5 73q38 10 94-2t134 5M10 52q55-7 78 1m35 3q53-12 102-4M153 30q24 11 76 4" fill="none" stroke="#321e20" opacity=".16" stroke-width="1.5"/></pattern>'
  + '<filter id="shadow" x="-.3" y="-.25" width="1.65" height="1.7"><feDropShadow dx="3" dy="11" stdDeviation="12" flood-color="#211925" flood-opacity=".5"/></filter>'
  + '</defs>';

const wood = '<rect width="1000" height="535" fill="url(#wood)"/><rect width="1000" height="535" fill="url(#grain)"/>'
  + '<path d="M0 103h1000M0 214h1000M0 342h1000M0 470h1000" stroke="#4d2b26" opacity=".28"/>'
  + '<rect width="1000" height="535" fill="url(#light)"/>';
const deskLamp = '<ellipse cx="114" cy="96" rx="86" ry="45" fill="#3b3029" opacity=".32"/>'
  + '<ellipse cx="109" cy="76" rx="76" ry="38" fill="#646052" stroke="#413934" stroke-width="5"/>'
  + '<ellipse cx="106" cy="72" rx="64" ry="29" fill="#8a7960"/><path d="M106 72V-20" stroke="#645851" stroke-width="27" stroke-linecap="round"/>'
  + '<ellipse cx="105" cy="5" rx="105" ry="25" fill="#fad89a" opacity=".28"/>';
const pencil = '<path d="M4 12h180l24 7-24 7H4z" fill="#bb814e" stroke="#654735" stroke-width="2"/>'
  + '<path d="M183 12l24 7-24 7z" fill="#e9bc81"/><path d="M202 17l6 2-6 2" fill="#392c31"/><path d="M6 17h178" stroke="#edb472" opacity=".75"/>';
const cable = '<path d="M5 37C22-5 116-4 138 26 170 70 38 88 27 49 15 7 149 8 164 39q8 23-16 29" stroke="#3a2b2b" stroke-width="9" fill="none" stroke-linecap="round"/>'
  + '<path d="M5 37C22-5 116-4 138 26 170 70 38 88 27 49 15 7 149 8 164 39q8 23-16 29" stroke="#eee0c6" stroke-width="5" fill="none" stroke-linecap="round"/>'
  + '<rect x="0" y="31" width="25" height="12" rx="2" fill="#e7d6bc" stroke="#5e5148"/><rect x="20" y="34" width="9" height="6" rx="1" fill="#a5a4a0"/>'
  + '<rect x="137" y="63" width="22" height="12" rx="3" transform="rotate(-12 150 67)" fill="#f2e3ca" stroke="#665952"/>';
const detailPaper = '<rect width="170" height="142" rx="2" fill="url(#paper)" stroke="#ad8b66" stroke-width="2"/>'
  + '<path d="M20 37h125M20 56h93M20 77h123M20 101h107M20 120h85" stroke="#896f61" stroke-width="2" opacity=".42"/>';
const simplePiece = (x, y, angle, name) => '<g transform="translate(' + x + ' ' + y + ') rotate(' + angle + ')" filter="url(#shadow)">'
  + '<path d="M0 0H130V60L100 74l-28-11-31 21-20-15L0 78Z" fill="url(#paper)" stroke="#c2a484" stroke-width="2"/>'
  + '<path d="M16 26h87M16 42h72M16 55h92" stroke="#9a8575" opacity=".55" stroke-width="2"/>'
  + '<text x="104" y="57" font-size="14" fill="#735747">' + name + '</text></g>';

export function closePicture(content) {
  return '<svg class="closeup-art" viewBox="0 0 1000 535" aria-hidden="true" xmlns="http://www.w3.org/2000/svg">' + defs + content + '</svg>';
}

export function drawerArt({ flag, has }) {
  const open = flag("drawerOpen");
  const moved = flag("pencilCaseMoved");
  const papers = '<g transform="translate(690 40) rotate(9) scale(.84)" filter="url(#shadow)">' + detailPaper + '</g>';
  return closePicture('<rect width="1000" height="535" fill="#3f3835"/><path d="M0 420 1000 403V535H0Z" fill="#7e6453"/>'
    + '<rect x="61" y="70" width="880" height="465" rx="16" fill="#4c342e" stroke="#2b2426" stroke-width="9"/>'
    + '<path d="M45 12H957l35 90-32 49H44l-35-49Z" fill="url(#wood)" stroke="#51372f" stroke-width="6"/>'
    + '<path d="M19 103h961v43H22Z" fill="url(#front)"/><path d="M34 100h932" stroke="#d1a177" opacity=".65" stroke-width="2"/>'
    + '<path d="M63 19H936l30 79H29Z" fill="url(#grain)"/>'
    + '<g transform="translate(47 -18)">' + deskLamp + '</g>' + papers
    + '<rect x="138" y="157" width="727" height="322" rx="12" fill="#392b2b" stroke="#af7652" stroke-width="8"/>'
    + (open ? '<path d="M181 183h636l44 235H140Z" fill="#6b4739" stroke="#4b302b" stroke-width="5"/>'
      + '<path d="M179 196h641l23 168H155Z" fill="#957557"/><path d="M179 196h641l23 168H155Z" fill="url(#grain)"/>'
      + '<g transform="translate(268 239) rotate(-9) scale(.58)">' + detailPaper + '</g>'
      + '<g transform="translate(599 301) rotate(-13) scale(.73)">' + pencil + '</g>'
      + (moved && !has("ITEM_CHARGER") ? '<g transform="translate(400 247) rotate(9)" filter="url(#shadow)">' + cable + '</g>' : "")
      + '<g transform="translate(' + (moved ? '638 204) rotate(13)' : '385 239) rotate(-7)') + '" filter="url(#shadow)">'
      + '<rect width="205" height="92" rx="23" fill="#40575b" stroke="#283637" stroke-width="5"/>'
      + '<rect x="6" y="8" width="192" height="57" rx="19" fill="#6e8781"/>'
      + '<path d="M15 61q91-20 176 0" fill="none" stroke="#293e43" stroke-width="4" stroke-dasharray="4 3"/>'
      + '<path d="M126 65h35l-7 9h-20Z" fill="#cebc9a"/><path d="M23 23q56-13 131 0" stroke="#96a69a" fill="none" opacity=".6"/></g>'
      + '<path d="M141 368h719v121q0 15-15 15H156q-15 0-15-15Z" fill="url(#front)" stroke="#493027" stroke-width="7"/>'
      + '<path d="M150 382h701" stroke="#c78e61" stroke-width="5"/><path d="M430 432q0 24 26 24h88q26 0 26-24" stroke="#c4a172" stroke-width="12" fill="none" stroke-linecap="round"/>'
      : '<rect x="143" y="161" width="719" height="302" rx="10" fill="url(#front)" stroke="#4f342c" stroke-width="5"/>'
      + '<rect x="163" y="185" width="678" height="254" rx="8" fill="url(#grain)" stroke="#a07150" stroke-width="2"/>'
      + '<path d="M425 292q0 30 32 30h86q32 0 32-30" fill="none" stroke="#3d2d29" stroke-width="17" stroke-linecap="round"/>'
      + '<path d="M425 284q0 29 32 29h86q32 0 32-29" fill="none" stroke="#c4a172" stroke-width="13" stroke-linecap="round"/>'
      + '<path d="M450 305h100" stroke="#ead0a1" stroke-width="2"/>'));
}

export function phoneArt({ flag, has }) {
  const on = flag("phoneOn");
  return closePicture(wood + '<path d="M628 0h372v535H680Z" fill="#3d262c" opacity=".13"/>' + deskLamp
    + '<g transform="translate(746 112) rotate(11)" filter="url(#shadow)"><rect width="205" height="288" rx="8" fill="#a58060" stroke="#5e4640" stroke-width="6"/>'
    + '<rect x="15" y="16" width="174" height="254" rx="4" fill="#e0c6a1"/><path d="M44 35v210M58 72h107m-107 26h107m-107 27h98m-98 26h107m-107 27h88m-88 28h107" stroke="#a98c76" opacity=".65" fill="none"/>'
    + '<g transform="translate(87 242) rotate(-66) scale(.75)">' + pencil + '</g></g>'
    + '<g transform="translate(60 331) rotate(-13) scale(1.03)" filter="url(#shadow)">' + detailPaper + '</g>'
    + (on ? '<path d="M500 471v19q0 25-39 27t-63 28" fill="none" stroke="#483b39" stroke-width="12"/><path d="M500 471v19q0 25-39 27t-63 28" fill="none" stroke="#ede0c8" stroke-width="7"/>' : "")
    + '<g filter="url(#shadow)"><rect x="358" y="49" width="284" height="431" rx="33" fill="#4d464a" stroke="#231f27" stroke-width="7"/>'
    + '<rect x="370" y="60" width="260" height="404" rx="25" fill="' + (on ? '#213f45' : '#121827') + '"/>'
    + '<path d="M372 87q0-25 26-25h192L375 423Z" fill="' + (on ? '#406166' : '#2f3946') + '" opacity=".53"/>'
    + '<rect x="456" y="68" width="88" height="12" rx="6" fill="#111922"/><rect x="463" y="452" width="75" height="4" rx="2" fill="#a1a8a6" opacity=".7"/>'
    + (on ? '<text x="395" y="113" fill="#c9dcd0" font-size="19" letter-spacing="3">19:40</text>'
      + '<g fill="#eee3d2"><text x="393" y="153" font-size="18">整理過的訊息</text><rect x="392" y="166" width="216" height="129" rx="13" fill="#d8ede2"/>'
      + '<path d="M410 199h175m-175 38h175m-175 37h175" stroke="#86aaa0" opacity=".72"/>'
      + '<text x="412" y="196" fill="#254544" font-size="17">16:10　社團行程</text><text x="412" y="233" fill="#254544" font-size="17">17:25　我先去診所</text>'
      + '<text x="412" y="270" fill="#254544" font-size="17">17:31　媽媽的訊息</text>'
      + '<rect x="391" y="321" width="219" height="75" rx="12" fill="#526863" stroke="#a1b8a6"/><text x="416" y="365" font-size="20">朋友的訊息</text>'
      + (!has("I_PHONE_NOTICE") ? '<circle cx="582" cy="142" r="5" fill="#ffe5ab"/>' : '') + '</g>'
      : '<rect x="457" y="233" width="84" height="42" rx="7" stroke="#99898a" stroke-width="4" fill="none"/>'
      + '<path d="M548 245v18" stroke="#978587" stroke-width="6" stroke-linecap="round"/><rect x="465" y="241" width="8" height="26" rx="2" fill="#c07161"/>')
    + '</g>');
}

export function backpackArt({ flag, has }) {
  const open = flag("bagOpen");
  const bookMoved = flag("bookMoved");
  const pocket = flag("pocketOpen");
  return closePicture('<rect width="1000" height="535" fill="#594d42"/><path d="M0 0H1000V470L0 426Z" fill="url(#wood)"/>'
    + '<path d="M0 85h1000M0 186h1000M0 305h1000M0 415h1000" stroke="#44312e" opacity=".45"/><rect width="1000" height="535" fill="url(#grain)"/>'
    + '<path d="M629 38h330v499H829Z" fill="#79745f" opacity=".65"/><path d="M722 80l214 346m-177-352 212 343m-170-357 199 323" fill="none" stroke="#b3a07d" stroke-width="3" opacity=".42"/>'
    + '<rect width="1000" height="535" fill="url(#light)"/>'
    + '<g filter="url(#shadow)"><path d="M441 91V66q0-26 28-26h70q33 0 33 26v26" fill="none" stroke="#373c38" stroke-width="19"/>'
    + '<path d="M300 211Q290 99 413 77q99-17 176 2 127 28 128 155l-1 187q-2 63-59 68H343q-54-5-55-68Z" fill="url(#fabric)" stroke="#333734" stroke-width="8"/>'
    + '<path d="M314 333q188-40 377 0v90q0 43-49 45H366q-56-3-54-45Z" fill="#4d5e53" stroke="#313c36" stroke-width="5"/>'
    + '<path d="M338 419q179-12 326 0" fill="none" stroke="#a4a385" stroke-width="3" stroke-dasharray="6 4"/>'
    + (open ? '<path d="M309 203Q303 96 438 92h141q107 4 124 111l-7 167q-173 52-381-5Z" fill="#272b32" stroke="#b0a381" stroke-width="6"/>'
      + '<path d="M334 252q160 55 338 0v97q-168 53-337 3Z" fill="#626755" stroke="#454941" stroke-width="4"/>'
      + '<path d="M359 289h289v62H359Z" fill="' + (pocket ? '#272a2e' : '#5e6758') + '" stroke="#a7987c" stroke-width="5"/>'
      + '<path d="M366 289h278" stroke="#d4c3a1" stroke-width="3" stroke-dasharray="4 4"/><rect x="605" y="281" width="29" height="13" rx="3" fill="#c2ac83"/>'
      + (pocket && !has("FRAGMENT_B") ? simplePiece(478, 299, -7, "B") : "")
      + (bookMoved && !has("FRAGMENT_A") ? simplePiece(386, 158, 11, "A") : "")
      + '<g transform="translate(' + (bookMoved ? '699 137) rotate(13)' : '373 131) rotate(-8)') + '">'
      + '<rect width="189" height="127" rx="5" fill="#c6b28e" stroke="#403a36" stroke-width="4"/><rect x="0" y="-11" width="190" height="123" rx="6" fill="#8b6047" stroke="#4d3c37" stroke-width="4"/>'
      + '<path d="M14-5v114" stroke="#b6845a" stroke-width="7"/><rect x="58" y="8" width="94" height="48" rx="3" fill="#e6cb9d"/><path d="M71 33h66m-60 9h45" stroke="#948375" fill="none" stroke-width="2"/></g>'
      : '<path d="M312 235Q316 106 431 97h147q110 10 121 143" fill="none" stroke="#b9ae90" stroke-width="8" stroke-dasharray="5 3"/>'
      + '<path d="M347 216q143-43 315 1" fill="none" stroke="#87917b" stroke-width="3"/>'
      + '<rect x="483" y="100" width="35" height="17" rx="3" fill="#d1b68d" transform="rotate(14 492 111)"/>')
    + '</g>');
}

export function tableArt({ flag, has, board }) {
  const boardArt = '<rect x="330" y="106" width="340" height="330" rx="14" fill="#5d6250" stroke="#42493e" stroke-width="5"/>'
    + '<rect x="342" y="118" width="316" height="305" rx="8" fill="#8d896a" stroke="#c6b791" stroke-width="2" stroke-dasharray="4 5"/>'
    + '<rect x="356" y="140" width="288" height="264" rx="2" fill="#2e3936" opacity=".62" stroke="#e0cca6" stroke-width="2" stroke-dasharray="5 6"/>';
  return closePicture(wood
    + '<ellipse cx="890" cy="96" rx="76" ry="44" fill="#584337" opacity=".4"/><ellipse cx="893" cy="88" rx="69" ry="41" fill="#a5ae94" stroke="#52594c" stroke-width="4"/>'
    + '<ellipse cx="891" cy="83" rx="50" ry="29" fill="#e1d4af"/><ellipse cx="891" cy="82" rx="37" ry="20" fill="#947254"/><path d="M954 74q40-11 35 14-4 19-38 17" stroke="#a6ae92" stroke-width="9" fill="none"/>'
    + '<g transform="translate(728 484) rotate(-8) scale(.98)">' + pencil + '</g>'
    + boardArt
    + (!board ? '<g transform="translate(' + (flag("shoppingMoved") ? '48 31) rotate(-13)' : '159 121) rotate(-9)') + '" filter="url(#shadow)">' + detailPaper
      + '<text x="18" y="25" font-size="15" fill="#705646">購物清單</text><path d="M18 50h9v9h-9zm0 21h9v9h-9zm0 24h9v9h-9z" stroke="#816c57" fill="none"/></g>'
      + '<g transform="translate(' + (flag("paperMoved") ? '759 318) rotate(16)' : '740 223) rotate(7)') + ' scale(.91)" filter="url(#shadow)">' + detailPaper
      + '<path d="M30 50l66 31-47 25" stroke="#937657" fill="none" opacity=".4"/></g>'
      + (flag("shoppingMoved") && !has("FRAGMENT_C") ? simplePiece(166, 167, 9, "C") : "")
      + (flag("paperMoved") && !has("FRAGMENT_D") ? simplePiece(746, 207, -13, "D") : "")
      : ""));
}

export function noticeArt() {
  return '<rect width="288" height="264" fill="#f0dfbe"/>'
    + '<rect x="8" y="8" width="272" height="248" fill="#f7e9cf" stroke="#ae8f72" stroke-width="1.5"/>'
    + '<path d="M22 70h244M22 194h244" stroke="#947e68" stroke-width="2"/>'
    + '<path d="M24 41h18m204 0h18" stroke="#aa7f58" stroke-width="2"/>'
    + '<g fill="#473630" font-family="serif" text-anchor="middle"><text x="144" y="49" font-size="25" font-weight="bold">社團活動通知單</text>'
    + '<text x="144" y="111" font-size="16">6 月 12 日　星期五</text><text x="144" y="151" font-size="22" font-weight="bold">15:30 – 17:00</text>'
    + '<text x="144" y="179" font-size="15">放學後社團活動</text><text x="144" y="227" font-size="13" letter-spacing="2">學生活動組</text></g>'
    + '<circle cx="247" cy="225" r="15" stroke="#ad6752" stroke-width="1.2" fill="none" opacity=".8"/><path d="M241 223h12m-12 5h12" stroke="#ad6752" opacity=".8"/>';
}

export function familyArt() {
  return '<svg viewBox="0 0 520 600" xmlns="http://www.w3.org/2000/svg" role="img" aria-label="入夜的客廳，媽媽坐在沙發前">'
    + '<defs><linearGradient id="room-night" x2="1" y2="1"><stop stop-color="#a77d5b"/><stop offset="1" stop-color="#574851"/></linearGradient>'
    + '<radialGradient id="lamp-warm" cx=".32" cy=".34" r=".68"><stop stop-color="#ffc782" stop-opacity=".74"/><stop offset="1" stop-color="#2a293d" stop-opacity=".18"/></radialGradient>'
    + '<linearGradient id="shirt-fabric" x2=".25" y2="1"><stop stop-color="#aa7b68"/><stop offset="1" stop-color="#684754"/></linearGradient>'
    + '<linearGradient id="skin-mom" x2="1" y2=".8"><stop stop-color="#e6b995"/><stop offset="1" stop-color="#b37566"/></linearGradient></defs>'
    + '<rect width="520" height="600" fill="url(#room-night)"/>'
    + '<path d="M0 388h520v212H0Z" fill="#5c504e"/><path d="M0 428h520m-520 47h520m-520 51h520m-520 56h520" stroke="#413a42" stroke-width="3"/>'
    + '<rect x="277" y="48" width="210" height="222" rx="4" fill="#ac8c70" stroke="#513e41" stroke-width="8"/>'
    + '<rect x="292" y="61" width="181" height="192" fill="#27374d"/><circle cx="422" cy="102" r="19" fill="#e2bc8c" opacity=".85"/>'
    + '<path d="M293 203l46-20 29 14 22-29 36 24 48-10v71H293Z" fill="#44566b"/><path d="M383 61v191m-87-87h177" stroke="#756355" stroke-width="7"/>'
    + '<path d="M272 36h217v20H272Z" fill="#715348"/><path d="M273 51q20 80-3 209h43q-7-109 17-209m161 0q-21 80 1 212h-49q5-97-12-212" fill="#8e6668" stroke="#624d58" stroke-width="3"/>'
    + '<rect width="520" height="600" fill="url(#lamp-warm)"/>'
    + '<path d="M80 394h350" stroke="#443842" stroke-width="8"/><path d="M58 424v-87q0-46 46-46l295-1q53 1 56 53l5 87Z" fill="#6b7768" stroke="#3d4c46" stroke-width="5"/>'
    + '<path d="M101 347q72-10 148 0m17 0q76-11 157 0" stroke="#a6a28b" stroke-width="4" opacity=".72" fill="none"/>'
    + '<path d="M38 426v-61q4-29 29-30 26 0 35 29v38h318v-38q11-28 37-29 26 0 28 31v81H47Z" fill="#7d8876" stroke="#4d5b51" stroke-width="5"/>'
    + '<path d="M22 343h102v18H22Zm62 20v98m-58-100v100" fill="#5d463d" stroke="#433639" stroke-width="6"/>'
    + '<path d="M73 223v111m-25 0h50" stroke="#654d46" stroke-width="7" stroke-linecap="round"/><path d="M44 184h57l27 66H18Z" fill="#e9c08a" stroke="#9a774f" stroke-width="3"/><path d="M41 218h62" stroke="#f8d7a5" opacity=".7" stroke-width="2"/>'
    + '<g stroke-linecap="round" stroke-linejoin="round"><path d="M150 592q-14-112 17-184 29-46 58-50h73q46 5 82 68 22 45 20 166" fill="#4a3946" opacity=".5"/>'
    + '<path d="M160 600q-15-109 17-182 22-41 59-55l71-5q50 7 78 61 25 62 13 181Z" fill="url(#shirt-fabric)" stroke="#503b45" stroke-width="5"/>'
    + '<path d="M223 382q34 50 63 36 25-11 44-43m-140 74q-11 62 2 124m183-126q11 61 2 125" fill="none" stroke="#c29483" stroke-width="3" opacity=".67"/>'
    + '<path d="M207 223q1-65 37-90 34-21 67 3 44 26 40 99l-3 82q-13 23-34 31l-3-14h-82q-28 4-41-6 15-57 19-105Z" fill="#49363e" stroke="#302735" stroke-width="6"/>'
    + '<path d="M247 318v53q17 32 41 34 25-7 32-38l-9-55" fill="url(#skin-mom)" stroke="#6b4545" stroke-width="4"/>'
    + '<path d="M224 218q44-9 71-52 11 39 31 61v38q-2 51-42 72-36 9-65-32-12-16-10-44-11 0-12-14-2-17 12-19l15-10Z" fill="url(#skin-mom)" stroke="#6b4545" stroke-width="4"/>'
    + '<path d="M218 217q22-67 71-64-15 44-69 64m77-68q28 18 47 65" fill="none" stroke="#8d6159" stroke-width="4" opacity=".68"/>'
    + '<path d="M224 247q13-8 25-3m41 0q12-4 23 4" fill="none" stroke="#624348" stroke-width="3"/>'
    + '<path d="M225 260q11 5 22 0m44 0q11 5 22 0m-45 4-5 21 9 2m-16 15q11 5 24 0" fill="none" stroke="#624348" stroke-width="3"/>'
    + '<ellipse cx="228" cy="282" rx="10" ry="5" fill="#ba7970" opacity=".42"/><ellipse cx="310" cy="281" rx="9" ry="5" fill="#ba7970" opacity=".42"/>'
    + '<path d="M197 538q42 14 68 7m103-4q-38 15-68 9" fill="none" stroke="#4c3945" stroke-width="5" opacity=".6"/></g></svg>';
}

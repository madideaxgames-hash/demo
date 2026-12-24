// The ready sets of the panel: a light for one time of the day, a palette for the houses. [name, settings as in an address (engine/knobs.js)]; '' is how the site looks now.
// A light changes only its own time of the day, a palette only the things that one of the palettes names, so that everything else stays as the user has set it.
// The small pictures: projects/<project>/assets/ready_<row>_<name>.webp, made by test/ready.sh. The names in three languages: words_tune.js, 'r.'
export const LIGHTS = {
  day: [['plain', ''], ['morning', 'dsu66~dsw-45~dsh-24~dks78~dhz340~dam112~dtw-42~dsa88~dco-10~dcld4e4ff'], ['golden', 'dsu128~dsw60~dsh-26~dtw36~dsa112~dhz170~dam88~dclffe6bc'], ['soft', 'dsu34~dkp122~dks38~dam170~dhz230~dco-22~dsa84']],
  dusk: [['plain', ''], ['warm', 'esu125~esw34~ekg170~ekhfff0dc~etw20~esa108~eww25~ewp125~eop120~eex6'], ['rose', 'escffd9dc~ekhffdce2~ekzf0dcff~etw2~etg-10~esa108~ekg135~eex6'], ['blue', 'esu34~esw-34~ekp80~ekz9db8ff~ekhbccfff~ekg50~etw-40~ewp170~eww35~elp150~eop150~eco8']],
  night: [['plain', ''], ['gold', 'nwp140~nww40~nlp165~nlw35~nop165~now30~ntw34~ngl170~nex16'], ['moon', 'nsu200~nsw-25~nkp140~nam145~nwp62~nwn45~nlp60~nop70~ntw-32~ngl70'], ['lively', 'nwn215~nwp125~nlp140~nop135~ngl150~nex18~nsa112']] };
export const PAINTS = [['plain', ''], ['stone', 'obacdcc29a~owacbd9d7a~osocb98a5c~oficbf9058~ohwce0c6a2~oyacd2b996'], ['clay', 'obacb8704f~owac9c5a40~osoc8a5a3a~ofic5a3a28~ohwcc98f70~oyacc4a68c'], ['graphite', 'obac4a4d50~owac3c3f42~osoca87848~oficb08a58~ohwc8f9296~oyac8a8c8e']];

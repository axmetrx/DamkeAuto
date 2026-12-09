// Поиск авто, который понимает русское написание марок и моделей:
// «камри» находит Camry, «тойота» — Toyota, «хюндай» — Hyundai и т.п.

/* Русские названия → латинские. Ключ — начало слова, поэтому «тойот» тоже сработает. */
export const ALIASES = [
  // марки
  ['тойота', 'toyota'], ['тайота', 'toyota'], ['таёта', 'toyota'], ['тоёта', 'toyota'],
  ['хонда', 'honda'], ['лексус', 'lexus'], ['киа', 'kia'], ['кия', 'kia'],
  ['хендай', 'hyundai'], ['хундай', 'hyundai'], ['хюндай', 'hyundai'], ['хёндай', 'hyundai'], ['хенде', 'hyundai'], ['хюндэ', 'hyundai'],
  ['лисян', 'lixiang'], ['лисиян', 'lixiang'], ['лиосян', 'lixiang'], ['ли сян', 'lixiang'], ['лихянг', 'lixiang'], ['ликсианг', 'lixiang'],
  ['мерседес', 'mercedes'], ['мерс', 'mercedes'], ['бмв', 'bmw'], ['беха', 'bmw'], ['ауди', 'audi'],
  ['фольксваген', 'volkswagen'], ['фольц', 'volkswagen'], ['ниссан', 'nissan'], ['нисан', 'nissan'],
  ['мазда', 'mazda'], ['субару', 'subaru'], ['митсубиси', 'mitsubishi'], ['мицубиси', 'mitsubishi'], ['митсубиши', 'mitsubishi'],
  ['шевроле', 'chevrolet'], ['шевролет', 'chevrolet'], ['дэу', 'daewoo'], ['деу', 'daewoo'], ['равон', 'ravon'],
  ['лада', 'lada'], ['ваз', 'lada'], ['опель', 'opel'], ['форд', 'ford'], ['рено', 'renault'], ['пежо', 'peugeot'],
  ['шкода', 'skoda'], ['сузуки', 'suzuki'], ['инфинити', 'infiniti'], ['акура', 'acura'], ['порше', 'porsche'],
  ['ленд ровер', 'land rover'], ['рендж', 'range rover'], ['джип', 'jeep'], ['вольво', 'volvo'],
  ['джили', 'geely'], ['чери', 'chery'], ['хавал', 'haval'], ['бид', 'byd'], ['зикр', 'zeekr'], ['тесла', 'tesla'],
  ['санг йонг', 'ssangyong'], ['ссанг', 'ssangyong'], ['генезис', 'genesis'],
  // популярные модели
  ['камри', 'camry'], ['кэмри', 'camry'], ['королла', 'corolla'], ['карола', 'corolla'], ['прадо', 'prado'],
  ['ленд крузер', 'land cruiser'], ['крузак', 'land cruiser'], ['рав', 'rav4'], ['хайлендер', 'highlander'],
  ['приус', 'prius'], ['альфард', 'alphard'], ['эстима', 'estima'], ['фит', 'fit'], ['цивик', 'civic'],
  ['аккорд', 'accord'], ['одиссей', 'odyssey'], ['срв', 'cr-v'], ['соната', 'sonata'], ['элантра', 'elantra'],
  ['акцент', 'accent'], ['туссан', 'tucson'], ['тусон', 'tucson'], ['санта фе', 'santa fe'], ['сантафе', 'santa fe'],
  ['гранд', 'grandeur'], ['спортейдж', 'sportage'], ['соренто', 'sorento'], ['рио', 'rio'], ['оптима', 'optima'],
  ['к5', 'k5'], ['к7', 'k7'], ['рх', 'rx'], ['эр икс', 'rx'], ['гибрид', 'hybrid'], ['про', 'pro'],
  ['спринтер', 'sprinter'], ['гелик', 'g-class'], ['мерседес бенц', 'mercedes-benz'],
];

const CYR = {
  а: 'a', б: 'b', в: 'v', г: 'g', д: 'd', е: 'e', ё: 'e', ж: 'zh', з: 'z', и: 'i', й: 'i', к: 'k', л: 'l', м: 'm',
  н: 'n', о: 'o', п: 'p', р: 'r', с: 's', т: 't', у: 'u', ф: 'f', х: 'h', ц: 'ts', ч: 'ch', ш: 'sh', щ: 'sch',
  ъ: '', ы: 'y', ь: '', э: 'e', ю: 'yu', я: 'ya', ү: 'u', ө: 'o', ң: 'n',
};

const norm = (s) => String(s || '').toLowerCase().replace(/ё/g, 'е').trim();
const translit = (s) => s.replace(/[а-яёүөң]/g, (ch) => CYR[ch] ?? ch);

/** Упрощение латиницы, чтобы «kamri» и «camry» совпали. */
const fuzzy = (s) =>
  translit(s)
    .replace(/ph/g, 'f')
    .replace(/[cq]/g, 'k')
    .replace(/x/g, 'ks')
    .replace(/[yj]/g, 'i')
    .replace(/w/g, 'v')
    .replace(/h/g, '')
    .replace(/[^a-z0-9]/g, '')
    .replace(/(.)\1+/g, '$1');

/** Готовит строку, по которой ищем (один раз на машину). */
export function searchIndex(text) {
  const raw = norm(text);
  return { raw, fuzzy: fuzzy(raw) };
}

function wordMatches(index, word) {
  if (index.raw.includes(word)) return true;
  for (const [ru, en] of ALIASES) {
    if ((ru.startsWith(word) && word.length >= 2) || word.startsWith(ru)) {
      if (index.raw.includes(en)) return true;
    }
  }
  const f = fuzzy(word);
  return f.length >= 2 && index.fuzzy.includes(f);
}

/** true, если каждое слово запроса нашлось (по-русски или по-английски). */
export function matchesQuery(index, query) {
  const q = norm(query);
  if (!q) return true;
  // сначала пробуем фразы из двух слов («ленд крузер», «санта фе»)
  const words = q.split(/\s+/);
  for (let i = 0; i < words.length - 1; i++) {
    const pair = `${words[i]} ${words[i + 1]}`;
    const alias = ALIASES.find(([ru]) => ru === pair);
    if (alias && index.raw.includes(alias[1])) words.splice(i, 2, alias[1]);
  }
  return words.every((w) => wordMatches(index, w));
}

"""English -> Devanagari transliteration for Indian-accented voice-over (NOT translation).
One fixed spelling per English word (DICT). Builds voice/lines.json from voice/source-lines.json.
Usage: python3 voice/translit.py"""
import json, os, re, sys

HERE = os.path.dirname(os.path.abspath(__file__))

DICT = {
    'a': 'अ', 'about': 'अबाउट', 'after': 'आफ़्टर', 'all': 'ऑल', 'already': 'ऑलरेडी', 'also': 'ऑलसो',
    'always': 'ऑलवेज़', 'am': 'ऐम', 'and': 'ऐंड', 'answer': 'आन्सर', 'any': 'एनी', 'anything': 'एनीथिंग',
    'are': 'आर', 'area': 'एरिया', 'around': 'अराउंड', 'ask': 'आस्क', 'at': 'ऐट', 'back': 'बैक',
    'badge': 'बैज', 'be': 'बी', 'before': 'बिफ़ोर', 'both': 'बोथ', 'box': 'बॉक्स', 'bring': 'ब्रिंग',
    'but': 'बट', 'camera': 'कैमरा', 'can': 'कैन', 'cannot': 'कैनॉट', 'card': 'कार्ड',
    'carefully': 'केयरफ़ुली', 'challenge': 'चैलेंज', 'charge': 'चार्ज', 'check': 'चेक', 'checked': 'चेक्ड',
    'choose': 'चूज़', 'close': 'क्लोस', 'clue': 'क्लू', 'code': 'कोड', 'colour': 'कलर', 'colours': 'कलर्स',
    'come': 'कम', 'coming': 'कमिंग', 'correct': 'करेक्ट', 'corridor': 'कॉरिडोर', 'cousin': 'कज़िन',
    'danger': 'डेंजर', 'desk': 'डेस्क', 'did': 'डिड', 'different': 'डिफ़रेंट', 'do': 'डू', 'does': 'डज़',
    'doing': 'डूइंग', 'done': 'डन', 'don’t': 'डोन्ट', 'down': 'डाउन', 'drag': 'ड्रैग', 'dry': 'ड्राई',
    'each': 'ईच', 'edge': 'एज', 'else': 'एल्स', 'english': 'इंग्लिश', 'entrance': 'एंट्रेंस',
    'exit': 'एग्ज़िट', 'explain': 'एक्सप्लेन', 'explains': 'एक्सप्लेन्स', 'find': 'फ़ाइंड', 'fire': 'फ़ायर',
    'first': 'फ़र्स्ट', 'aid': 'एड', 'five': 'फ़ाइव', 'fix': 'फ़िक्स', 'fixing': 'फ़िक्सिंग',
    'flammable': 'फ़्लैमेबल', 'floor': 'फ़्लोर', 'for': 'फ़ॉर', 'frame': 'फ़्रेम', 'from': 'फ़्रॉम',
    'give': 'गिव', 'go': 'गो', 'good': 'गुड', 'group': 'ग्रुप', 'has': 'हैज़', 'have': 'हैव',
    'help': 'हेल्प', 'helping': 'हेल्पिंग', 'here': 'हियर', 'highlight': 'हाइलाइट', 'how': 'हाउ',
    'i': 'आई', 'if': 'इफ़', 'in': 'इन', 'inside': 'इनसाइड', 'instead': 'इंस्टेड',
    'instructions': 'इंस्ट्रक्शन्स', 'introduce': 'इंट्रोड्यूस', 'is': 'इज़', 'it': 'इट', 'its': 'इट्स',
    'it’s': 'इट्स', 'know': 'नो', 'language': 'लैंग्वेज', 'let': 'लेट', 'list': 'लिस्ट', 'look': 'लुक',
    'looks': 'लुक्स', 'made': 'मेड', 'make': 'मेक', 'maker': 'मेकर', 'many': 'मेनी', 'match': 'मैच',
    'me': 'मी', 'mean': 'मीन', 'meaning': 'मीनिंग', 'meanings': 'मीनिंग्स', 'means': 'मीन्स',
    'meet': 'मीट', 'meeting': 'मीटिंग', 'message': 'मैसेज', 'messages': 'मैसेजेज़',
    'mistakes': 'मिस्टेक्स', 'morning': 'मॉर्निंग', 'move': 'मूव', 'must': 'मस्ट', 'name': 'नेम',
    'need': 'नीड', 'needed': 'नीडेड', 'new': 'न्यू', 'next': 'नेक्स्ट', 'not': 'नॉट', 'now': 'नाउ',
    'of': 'ऑफ़', 'on': 'ऑन', 'one': 'वन', 'only': 'ओनली', 'option': 'ऑप्शन', 'or': 'ऑर', 'out': 'आउट',
    'outside': 'आउटसाइड', 'over': 'ओवर', 'pantry': 'पैंट्री', 'paragraph': 'पैराग्राफ़',
    'passage': 'पैसेज', 'people': 'पीपल', 'person': 'पर्सन', 'photo': 'फ़ोटो', 'photograph': 'फ़ोटोग्राफ़',
    'photos': 'फ़ोटोज़', 'picture': 'पिक्चर', 'pictures': 'पिक्चर्स', 'place': 'प्लेस',
    'platform': 'प्लैटफ़ॉर्म', 'possible': 'पॉसिबल', 'put': 'पुट', 'questions': 'क्वेश्चन्स',
    'quicker': 'क्विकर', 'quickly': 'क्विकली', 'railway': 'रेलवे', 'read': 'रीड', 'reading': 'रीडिंग',
    'red': 'रेड', 'repair': 'रिपेयर', 'reply': 'रिप्लाई', 'right': 'राइट', 'room': 'रूम',
    'safety': 'सेफ़्टी', 'sam': 'सैम', 'same': 'सेम', 'saturday': 'सैटरडे', 'saw': 'सॉ', 'say': 'से',
    'see': 'सी', 'seen': 'सीन', 'sent': 'सेंट', 'sentence': 'सेंटेंस', 'shape': 'शेप', 'shapes': 'शेप्स',
    'should': 'शुड', 'shows': 'शोज़', 'sign': 'साइन', 'signs': 'साइन्स', 'so': 'सो', 'some': 'सम',
    'sorry': 'सॉरी', 'standing': 'स्टैंडिंग', 'station': 'स्टेशन', 'stop': 'स्टॉप',
    'supplies': 'सप्लाइज़', 'sure': 'श्योर', 'table': 'टेबल', 'take': 'टेक', 'tell': 'टेल',
    'thank': 'थैंक', 'that': 'दैट', 'the': 'द', 'their': 'देयर', 'them': 'देम', 'then': 'देन',
    'there': 'देयर', 'these': 'दीज़', 'they': 'दे', 'thing': 'थिंग', 'things': 'थिंग्स', 'think': 'थिंक',
    'this': 'दिस', 'three': 'थ्री', 'time': 'टाइम', 'to': 'टू', 'together': 'टुगेदर', 'too': 'टू',
    'two': 'टू', 'understand': 'अंडरस्टैंड', 'us': 'अस', 'use': 'यूज़', 'visiting': 'विज़िटिंग',
    'walk': 'वॉक', 'want': 'वॉन्ट', 'warn': 'वॉर्न', 'warning': 'वॉर्निंग', 'warnings': 'वॉर्निंग्स',
    'was': 'वॉज़', 'way': 'वे', 'we': 'वी', 'welcome': 'वेलकम', 'well': 'वेल', 'what': 'व्हाट',
    'when': 'व्हेन', 'where': 'व्हेयर', 'which': 'व्हिच', 'whole': 'होल', 'why': 'व्हाई', 'will': 'विल',
    'with': 'विद', 'without': 'विदाउट', 'word': 'वर्ड', 'words': 'वर्ड्स', 'work': 'वर्क',
    'workplace': 'वर्कप्लेस', 'workplaces': 'वर्कप्लेसेज़', 'would': 'वुड', 'yet': 'येट', 'you': 'यू',
    'your': 'योर', 'yourself': 'योरसेल्फ़',
}

WORD = re.compile(r"[A-Za-z][A-Za-z’']*")

def to_devanagari(text):
    t = text.replace("'", '’')
    t = re.sub(r'[‘’](\w+)’', r'\1', t)          # ‘flammable’ -> flammable (quotes only)
    t = t.replace('-', ' ').replace('—', ', ').replace('→', ': ')
    missing = []
    def rep(m):
        w = m.group(0).lower()
        if w not in DICT:
            missing.append(w); return m.group(0)
        return DICT[w]
    t = WORD.sub(rep, t)
    t = re.sub(r'\.(\s|$)', r'।\1', t).strip()
    if t and t[-1] not in '।?!':
        t += '।'
    return t, missing

if __name__ == '__main__':
    src = json.load(open(os.path.join(HERE, 'source-lines.json'), encoding='utf-8'))
    out, miss = [], set()
    for l in src:
        d, m = to_devanagari(l['text']); miss |= set(m)
        out.append(dict(l, devanagari=d))
    json.dump(out, open(os.path.join(HERE, 'lines.json'), 'w', encoding='utf-8'), indent=1, ensure_ascii=False)
    json.dump(dict(sorted(DICT.items())), open(os.path.join(HERE, 'dictionary.json'), 'w', encoding='utf-8'), indent=1, ensure_ascii=False)
    print(len(out), 'lines;', 'missing words:', sorted(miss) or 'none')

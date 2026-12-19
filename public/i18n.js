/**
 * Page text in the reader's language. Phrases are keyed by their Khmer
 * wording (the page's own language), so a Khmer page needs no phrases.
 * Placeholders look like :name; :Name capitalises the value. A phrase
 * with "one|many" forms picks by the count replacement.
 */
const phrases=window.NhaTrip?.phrases ?? {};

export const language=document.documentElement.lang;

export function t(text,replacements={}){
    let phrase=phrases[text] ?? text;
    if(phrase.includes('|') && 'count' in replacements){
        const [one,many]=phrase.split('|');
        phrase=Number(replacements.count)===1?one:many;
    }
    for(const [name,value] of Object.entries(replacements).sort(([a],[b])=>b.length-a.length)){
        const plain=String(value);
        phrase=phrase.replaceAll(':'+name[0].toUpperCase()+name.slice(1),plain.charAt(0).toUpperCase()+plain.slice(1))
            .replaceAll(':'+name,plain);
    }
    return phrase;
}

import {colours,shapes,type Drawing} from './illustration.ts';

// Local nearest-neighbour text classifier. Each pipe-delimited example is one
// labelled document. Weight rare words and subword features by document frequency.
const examples:Record<Drawing['shape'],string>={
    Backpack:'backpack|rucksack|schoolbag|laptop bag|school bag|bag|daypack|two shoulder straps front zip pocket|बॅग|बैग|दप्तर|पिट्ठू बैग',
    Handbag:'handbag|purse|tote|sling bag|shoulder bag|clutch|हैंडबैग|पर्स|हाताची पिशवी',
    Suitcase:'suitcase|luggage|trolley bag|wheeled travel case|सूटकेस|प्रवासी बॅग',
    Wallet:'wallet|billfold|card holder|folded leather card slots|बटुआ|बटवा|पाकीट',
    Phone:'phone|mobile|cellphone|smartphone|iphone|android handset|samsung galaxy phone|मोबाइल|मोबाईल|फोन',
    Tablet:'tablet|ipad|टैबलेट|टॅबलेट',
    Laptop:'laptop|macbook|notebook computer|computer|chromebook|लैपटॉप|लॅपटॉप|संगणक',
    Charger:'charger|powerbank|power bank|power adapter|charging cable|चार्जर|पावर बैंक',
    Headphones:'headphones|head phones|headphone|headset|over ear|padded ear cups headband|हेडफ़ोन|हेडफोन',
    Earbuds:'earbuds|ear buds|earphones|airpods|tws|wireless buds charging case|ईयरबड्स|इअरबड्स|इअरफोन',
    Watch:'wristwatch|watch|smartwatch|fitness band|round dial wrist strap|घड़ी|घडी|घड्याळ',
    Glasses:'eyeglasses|glasses|sunglasses|spectacles|specs|चश्मा|चष्मा|गॉगल',
    Bottle:'water bottle|bottle|flask|thermos|sipper|tumbler|बोतल|बाटली',
    Keys:'keys|key|keychain|keyring|car key|चाबी|चाव्या|किल्ली',
    Book:'book|notebook|diary|journal|textbook|किताब|पुस्तक|वही|डायरी',
    Card:'card|id card|identity card|student pass|bank card|आईडी कार्ड|ओळखपत्र',
    Umbrella:'umbrella|छाता|छत्री',
    Cap:'cap|hat|टोपी',
    'T-shirt':'tshirt|t shirt|shirt|jersey|टीशर्ट|शर्ट',
    Jacket:'jacket|hoodie|coat|sweater|जैकेट|जॅकेट|स्वेटर',
    Shoe:'shoes|shoe|sneakers|trainers|जूता|बूट',
    Ring:'ring|finger ring|अंगूठी|अंगठी',
    Necklace:'chain|pendant|necklace|हार|साखळी',
    Bicycle:'bicycle|cycle|pedal bike|साइकिल|सायकल',
    Ball:'ball|football|basketball|गेंद|चेंडू',
    Pen:'pen|pencil|fountain pen|कलम|पेन',
    Camera:'camera|dslr|mirrorless camera|कैमरा|कॅमेरा',
    Box:'box|lunchbox|tiffin|case|डिब्बा|डबा'
};
const words=(s:string)=>s.toLowerCase().normalize('NFC').match(/[\p{L}\p{N}\p{M}]+/gu)||[];
function features(sentence:string){
    const out=new Set<string>();
    for(const token of words(sentence)){
        out.add('='+token);
        if(token.length<4)continue;
        const padded='^'+token+'$';
        for(let i=0;i+3<=padded.length;i++)out.add(padded.slice(i,i+3));
    }
    return out;
}
function train(){
    const docs=shapes.flatMap(shape=>examples[shape].split('|').map(text=>({shape,x:features(text)})));
    const df=new Map<string,number>();
    for(const doc of docs)for(const term of doc.x)df.set(term,(df.get(term)||0)+1);
    const weight=(term:string)=>(term.startsWith('=')?4:1)*Math.log(1+docs.length/(df.get(term)||1))**2;
    const index=docs.map(d=>({...d,norm:[...d.x].reduce((s,k)=>s+weight(k),0)}));
    return (s:string)=>{
        const query=features(s.replace(/\b(library|near|campus|college|school|lost|found|yesterday)\b/gi,' '));
        const scores=new Map<Drawing['shape'],number>();
        for(const {shape,x,norm} of index){
            let shared=0;
            for(const term of x)if(query.has(term))shared+=weight(term);
            // Normalise by the example length so extra descriptive words are harmless.
            const score=shared/norm*Math.min(1.35,Math.sqrt(norm/70));
            if(shared/norm>=0.69 && score>(scores.get(shape)||0))scores.set(shape,score);
        }
        return scores;
    };
}
let classify:ReturnType<typeof train>|undefined;
const aliases:Record<Drawing['base'],string>={
    Black:'black|काळा|काळी|काळे|काले|काला|काली',White:'white|सफेद|पांढरी|पांढरा|पांढरे',Grey:'grey|gray|charcoal|राखाडी|स्लेटी',
    Silver:'silver|चांदी|चंदेरी',Blue:'blue|नीला|नीली|नीले|निळा|निळी|निळे',Navy:'navy blue|navy|dark blue|गहरा नीला|गडद निळा',
    Sky:'light blue|sky blue|sky|आसमानी|आकाशी',Green:'green|हरा|हरी|हरे|हिरवी|हिरवा|हिरवे',Olive:'olive green|olive|khaki',
    Teal:'teal|turquoise|aqua|cyan|फ़िरोज़ी',Red:'red|scarlet|लाल',Maroon:'maroon|burgundy|गडद लाल',
    Orange:'orange|नारंगी|केशरी',Yellow:'yellow|पीला|पीली|पिवळा|पिवळी',Gold:'gold|golden|सुनहरा|सोनेरी',
    Brown:'brown|tan|भूरा|भूरी|तपकिरी',Beige:'beige|cream|ivory',Pink:'pink|गुलाबी',Purple:'purple|violet|बैंगनी|जांभळा|जांभळी',Lavender:'lavender|lilac'
};
const names=colours.flatMap(c=>aliases[c].split('|').map(word=>({c,word}))).sort((a,b)=>b.word.length-a.word.length);
function extract(s:string){
    const tokens=words(s),result=new Set<Drawing['base']>();
    for(let i=0;i<tokens.length;i++){
        const hit=names.find(({word})=>word===tokens[i]+' '+tokens[i+1]||word===tokens[i]);
        if(hit){result.add(hit.c);if(hit.word.includes(' '))i++;}
    }
    return [...result];
}
export function inferDrawing(title:string,description:string,colour:string):Drawing|null{
    classify??=train();
    const titleScores=classify(title),details=classify(description);
    const scores=shapes.map(shape=>({shape,score:2*(titleScores.get(shape)||0)+(details.get(shape)||0)}));
    const best=scores.sort((a,b)=>b.score-a.score)[0];
    if(!best.score)return null;
    const text=(title+' '+description).toLowerCase();
    const [base='Grey',accent=base==='Black'?'Silver':'Black']=extract(colour+' '+text);
    const finish=/checkered|checked|checks|plaid|चौकडी|चेक/.test(text)?'Checks':
        /polka|dots|dotted|ठिपके/.test(text)?'Dots':/\bstar\b|तारा/.test(text)?'Star':
        /(?:two|double|2) (?:\w+ )?stripes|(?:दो|दोन) (?:\S+ )?पट्ट/.test(text)?'Two stripes':/stripe|striped|पट्ट|धारी/.test(text)?'Stripe':'Plain';
    const profile=/\b(tall|slim|narrow)\b|लंबा|उंच/.test(text)?'Tall':/\b(wide|broad)\b|चौड़ा|रुंद/.test(text)?'Wide':'Regular';
    return {version:1,shape:best.shape,base,accent,finish,profile};
}

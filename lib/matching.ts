import {locationPoint,withinLocationRadius,locationMatchAllowed} from './location';
export type Matchable = {
    id: string;
    type: string;
    category: string;
    title: string;
    description: string;
    colour: string;
    brand: string;
    date: string;
    location: string;
    status: string;
    referenceImage?: number | boolean;
};
// This is a similarity score, never a probability or proof of ownership.
export const STRONG_MATCH_THRESHOLD = 75;
export const isStrongMatch = (score: number) => Number.isFinite(score) && score > STRONG_MATCH_THRESHOLD;
export function matchDifferences(a:Matchable,b:Matchable){
    const differences:string[]=[];
    if(a.category!==b.category)differences.push('Different categories');
    if(a.colour&&b.colour&&a.colour.toLowerCase()!==b.colour.toLowerCase())differences.push('Different listed colours');
    if(a.brand&&b.brand&&a.brand.toLowerCase()!==b.brand.toLowerCase())differences.push('Different listed brands');
    const ap=locationPoint(a.location),bp=locationPoint(b.location);
    if(ap&&bp&&!withinLocationRadius(ap,bp))differences.push('Map locations are outside the 200 m matching radius');
    const lost=a.type==='lost'?a:b,found=a.type==='found'?a:b;
    if(Date.parse(found.date)<Date.parse(lost.date))differences.push('Found date is before the reported loss date');
    return differences;
}
export function similarityLabel(score: number, factors = 0) {
    if (!Number.isFinite(score) || factors < 2) return 'Insufficient Information';
    return isStrongMatch(score) ? 'High Similarity' : score >= 40 ? 'Medium Similarity' : 'Low Similarity';
}
const ignoredWords = new Set([
    'the','and','with','lost','found','near','this','that','item',
    'मिला','मिली','मिले','खोया','खोई','गया','गई','पास','और','में','साथ',
    'सापडला','सापडली','सापडले','हरवला','हरवली','हरवले','जवळ','आहे','आणि','मध्ये',
]);
function tokens(s: string) {
    // Keep vowel signs and other combining marks with the word, never as a token on their own.
    const words = s.toLowerCase().normalize('NFC').match(/[\p{L}\p{N}][\p{L}\p{N}\p{M}]*/gu) ?? [];
    return new Set(words.filter(w => w.length > 2 && !ignoredWords.has(w)));
}
const genericWords = new Set([
    'small','large','household','object','thing','something','belonging','belongings','campus','library','college','university','school','place','please','help','return','missing','someone','somebody',
    'वस्तु','वस्तू','चीज','सामान','कुछ','काही','काहीतरी','गुम','कृपया','मदद','मदत',
    'कॉलेज','परिसर','परिसरात','कॅम्पस','कैंपस','स्कूल','शाळा','पुस्तकालय','ग्रंथालय','वाचनालय',
]);
export function hasSpecificWording(r: Pick<Matchable,'title'|'description'>) {
    return [...tokens(r.title + ' ' + r.description)].some(word => !genericWords.has(word));
}
export function hasItemIdentity(r: Pick<Matchable,'category'|'colour'|'brand'|'title'|'description'>) {
    return r.category !== 'Other' || !!r.colour.trim() || !!r.brand.trim() ||
        hasSpecificWording(r);
}
export function descriptionScore(a: Matchable, b: Matchable) {
    const at = tokens(a.title + ' ' + a.description), bt = tokens(b.title + ' ' + b.description);
    const overlap = [...at].filter(t => bt.has(t)).length;
    return Math.round(25 * overlap / Math.max(1, Math.min(at.size, bt.size)));
}
export function match(a: Matchable, b: Matchable) {
    if (a.type === b.type || a.id === b.id || !['Open', 'Claim Pending'].includes(a.status) || !['Open', 'Claim Pending'].includes(b.status) || !locationMatchAllowed(a.location,b.location))
        return { score: 0, reasons: [] as string[] };
    let score = 0;
    const reasons: string[] = [];
    if (a.category === b.category) {
        score += 30;
        reasons.push('Same category');
    }
    const sharedDescription = descriptionScore(a,b);
    if (sharedDescription) {
        score += sharedDescription;
        reasons.push('Shared description details');
    }
    if (a.colour && a.colour.toLowerCase() === b.colour.toLowerCase()) {
        score += 15;
        reasons.push('Same colour');
    }
    if (a.brand && a.brand.toLowerCase() === b.brand.toLowerCase()) {
        score += 10;
        reasons.push('Same brand');
    }
    const lost = a.type === 'lost' ? a : b, found = a.type === 'found' ? a : b, days = (Date.parse(found.date) - Date.parse(lost.date)) / 86400000;
    if (days >= 0 && days <= 30) {
        score += 10;
        reasons.push('Compatible dates');
    }
    const ap=locationPoint(a.location),bp=locationPoint(b.location);
    const al = tokens(a.location), bl = tokens(b.location);
    if (ap && bp ? withinLocationRadius(ap,bp) : !ap && !bp && [...al].some(t => bl.has(t))) {
        score += 10;
        reasons.push(ap && bp ? 'Nearby map locations (within 200 m)' : 'Overlapping location');
    }
    if (!hasItemIdentity(a) || !hasItemIdentity(b)) score = Math.min(score, STRONG_MATCH_THRESHOLD);
    return { score, reasons };
}
export const categories = ['Electronics', 'Wallets', 'Bags', 'Keys', 'Documents', 'Clothing', 'Jewellery', 'Books', 'Sports equipment', 'Other'];
export const checklist: Record<string, string[]> = { Electronics: ['Try your device’s built-in find feature.', 'Contact transit and venue lost-property desks.', 'Keep serial numbers private for ownership checks.'], Wallets: ['Retrace your most recent purchases.', 'Contact your card providers if cards are missing.', 'Never publish card numbers or ID photos.'], Keys: ['Check coat pockets, bags, and reception desks.', 'Describe the keyring, but keep key cuts private.', 'Do not post your home address.'], Documents: ['Contact the issuing organisation for next steps.', 'Keep document numbers and photos private.', 'Check secure reception and lost-property desks.'] };

/** Old stored alerts remain intact; the UI no longer presents numeric certainty. */
export const notificationText = (body: string) => body.replace(/^Strong match \(\d{1,3}% similarity\)/, "Potential match · High Similarity");

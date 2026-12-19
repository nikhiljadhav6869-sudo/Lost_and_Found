// Run only for the current reviewer. No claimant profile, private notes or other claims.
export function reviewEvidence(evidence:string,listing:Record<string,unknown>) {
    const flags:string[]=[];
    const normalize=(value:string)=>value.normalize('NFKC').toLowerCase().replace(/[\u200b-\u200d\ufeff]/g,'');
    const words=(value:string)=>normalize(value).match(/[\p{L}\p{N}][\p{L}\p{M}\p{N}]*/gu)??[];
    const publicText=['title','description','brand','colour','category','location','date']
        .map(field=>String(listing[field]??'')).join(' ');
    const known=new Set<string>(words(publicText));
    const tokens=new Set<string>(words(evidence));
    if(tokens.size>=3&&[...tokens].every(word=>known.has(word))) flags.push('publicOnly');
    else if(tokens.size<3)flags.push('littleDetail');
    const text=normalize(evidence);
    if(/https?:\/\/|www\.|(?:\b(?:send|share|tell|give|enter|pay|transfer)\b.{0,32}\b(?:otp|pin|password|code|money|fee|deposit|cash|rupees|inr|rs)\b)|(?:ओटीपी|पासवर्ड|पैसे|रुपये).{0,22}(?:दो|द्या|भेज|पाठव|सांग|बताओ)/iu.test(text))
        flags.push('sensitiveRequest');
    return flags;
}

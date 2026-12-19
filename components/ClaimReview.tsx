import {ShieldAlert} from 'lucide-react';
import {t} from '../lib/i18n';

const explanations:Record<string,string>={
    publicOnly:'The claim uses only words from the public listing.',
    littleDetail:'The claim gives very few distinct details.',
    sensitiveRequest:'Check for a link or a request for money or a code. Never share passwords or codes.',
};
export default function ClaimReview({flags}:{flags?:string[]}){
    if(!flags?.length)return null;
    return <aside className="claim-check" aria-label={t('Check before approving')}>
        <strong><ShieldAlert aria-hidden="true" size={19}/>{t('Check before approving')}</strong>
        <ul>{flags.map(flag=><li key={flag}>{t(explanations[flag])}</li>)}</ul>
        <p>{t('These clues can be wrong. Ask about a hidden mark or the contents before you decide.')}</p>
    </aside>;
}

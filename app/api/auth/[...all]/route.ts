import { recordOperation } from '../../../../lib/operations';
import { auth } from '../../../../lib/auth';
import { env } from 'cloudflare:workers';
import { boundedBody } from '../../../../lib/body';
import {emailCodesRequired} from '../../../../lib/auth-email';
export const dynamic = 'force-dynamic';
// The UI reads its own profile from /api/me. Keep session secrets in HttpOnly
// cookies and never send the library's session object or provider errors as JSON.
async function accountRequest(req: Request) {
    const url = new URL(req.url);
    const endpoint = url.pathname.slice('/api/auth/'.length);
    if (req.method === 'GET') {
        if (emailCodesRequired() || !(endpoint === 'verify-email' || /^reset-password\/[\w-]+$/.test(endpoint)))
            return Response.json({ error: 'Unavailable account action.' }, { status: 404 });
        return auth(url.origin).handler(req);
    }
    if (!emailCodesRequired() && !['sign-up/email', 'sign-in/email', 'sign-out', 'request-password-reset', 'reset-password', 'send-verification-email'].includes(endpoint))
        return Response.json({ error: 'Unavailable account action.' }, { status: 404 });
    const origin = url.origin;
    if (req.headers.get('origin') !== origin)
        return Response.json({ error: 'Request origin could not be verified.' }, { status: 403 });
    const ip = req.headers.get('cf-connecting-ip') || 'local';
    // Keep raw IPs and account addresses out of persistent rate-limit keys.
    const secret = (env as unknown as Record<string, string>).BETTER_AUTH_SECRET;
    if (!secret || secret.length < 32) throw new Error('Account service unavailable.');
    const encoder = new TextEncoder();
    const signingKey = await crypto.subtle.importKey('raw', encoder.encode(secret),
        { name: 'HMAC', hash: 'SHA-256' }, false, ['sign']);
    const fingerprint = async (value: string) => Array.from(new Uint8Array(
        await crypto.subtle.sign('HMAC', signingKey, encoder.encode(value))
    ), byte => byte.toString(16).padStart(2, '0')).join('');
    const key = 'auth:' + await fingerprint('ip:' + ip) + ':' + Math.floor(Date.now() / 60000);
    const row = await env.DB!.prepare('INSERT INTO limits(key,count) VALUES(?,1) ON CONFLICT(key) DO UPDATE SET count=count+1 RETURNING count').bind(key).first<{
        count: number;
    }>();
    if (row!.count > 20)
        return Response.json({ error: 'Please wait a minute before trying again.' }, { status: 429 });
    try {
        const body = await boundedBody(req, 16000);
        if(emailCodesRequired()){
            if(!['email-otp/send-verification-otp','sign-in/email-otp','sign-out'].includes(endpoint))return Response.json({error:'Use your email and a one-time code to access this account.'},{status:403});
            let data;
            try { data=JSON.parse(new TextDecoder().decode(body)||'{}'); }
            catch { return Response.json({error:'Invalid sign-in request.'},{status:400}); }
            if(endpoint==='email-otp/send-verification-otp'){
                if(data?.type!=='sign-in'||typeof data.email!=='string')return Response.json({error:'Use email code sign-in.'},{status:400});
                const hash = await fingerprint('email:' + data.email.trim().toLowerCase());
                for(const [window,max] of [[60000,1],[86400000,20]]){
                    // Maintenance expects the final field to be a timestamp in minutes.
                    const minute = Math.floor(Date.now()/window) * (window/60000);
                    const counter=await env.DB!.prepare('INSERT INTO limits(key,count) VALUES(?,1) ON CONFLICT(key) DO UPDATE SET count=count+1 RETURNING count').bind('email-code:'+hash+':'+window+':'+minute).first<{count:number}>();
                    if(counter!.count>max)return Response.json({error:window===60000?'Wait a minute before requesting another code.':'Too many code requests. Try again tomorrow.'},{status:429});
                }
            }
        }
        const response = await auth(origin).handler(new Request(req.url, { method: 'POST', headers: req.headers, body }));
        if (response.ok && ['sign-in/email-otp','sign-in/email','sign-up/email'].includes(endpoint)) {
            const headers = new Headers();
            const cookies = response.headers.getSetCookie();
            if(endpoint==='sign-in/email-otp' && cookies.some(c=>c.includes('session_token=')))
                await recordOperation('email','verified');
            for (const cookie of cookies) headers.append('Set-Cookie', cookie);
            return Response.json({ signedIn: cookies.some(c => c.includes('session_token=')) }, { headers });
        }
        return response;
    }
    catch (e) {
        if ((e as {status?: number})?.status === 413)
            return Response.json({ error: 'Request is too large.' }, { status: 413 });
        throw e;
    }
}

async function route(req: Request) {
    try {
        const response = await accountRequest(req);
        if (response.status < 500) {
            const headers = new Headers(response.headers);
            headers.set('Cache-Control', 'no-store');
            headers.set('Referrer-Policy', 'no-referrer');
            return new Response(response.body, { status: response.status, headers });
        }
    } catch { /* Never echo raw request, database or mail errors. */ }
    return Response.json({ error: 'Account access is temporarily unavailable. Please try again.' },
        { status: 503, headers: { 'Cache-Control': 'no-store', 'Referrer-Policy': 'no-referrer' } });
}
export const GET = route;
export const POST = route;

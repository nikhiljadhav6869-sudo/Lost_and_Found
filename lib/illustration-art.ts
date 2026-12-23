import {drawing,palette,type Drawing} from './illustration.ts';

// Render only allowlisted geometry and colours. Never interpolate report text into SVG.
export function illustrationUrl(input:Drawing){
    const parsed=drawing.safeParse(input);
    if(!parsed.success)return '';
    const {shape,base,accent,finish,profile}=parsed.data;
    const b=palette[base],a=palette[accent],ink='#1e3040',metal='#d4dce1',p='url(#fabric)',glass='#233c53';
    const r=(x:number,y:number,w:number,h:number,rad:number,fill=p)=>`<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="${rad}" fill="${fill}"/>`;
    const circle=(x:number,y:number,r:number,fill=p)=>`<circle cx="${x}" cy="${y}" r="${r}" fill="${fill}"/>`;
    const path=(d:string,fill='none',width=3,stroke=ink)=>`<path d="${d}" fill="${fill}" stroke="${stroke}" stroke-width="${width}"/>`;
    const line=(d:string,c=ink,w=3)=>path(d,'none',w,c);
    const trim=(d:string,w=10)=>line(d,ink,w+4)+line(d,a,w);
    const shine=(d:string)=>line(d,'#ffffff80',5);
    const pattern={
        Plain:'',Stripe:line('M0 124H360',a,22),'Two stripes':line('M0 111H360M0 131H360',a,10),
        Checks:'<path d="M0 0H16V16H0ZM16 16H32V32H16Z" fill="'+a+'" opacity=".65"/>',
        Dots:'<circle cx="8" cy="8" r="4" fill="'+a+'"/><circle cx="24" cy="24" r="4" fill="'+a+'"/>',
        Star:path('M180 94l8 17 19 3-14 13 4 19-17-9-17 9 4-19-14-13 19-3Z',a,1)
    }[finish];
    const step=finish==='Checks'||finish==='Dots'?32:360;
    function object(){
        switch(shape){
        case 'Backpack':
            return trim('M158 51V38Q180 16 202 38V51',9)+r(97,114,166,87,18,a)+
                path('M108 184V108Q108 44 180 44T252 108V184Q252 211 228 211H132Q108 211 108 184Z',p)+
                line('M117 124V106Q117 56 180 56Q243 56 243 106V131',a,5)+r(236,101,8,19,3,metal)+
                r(121,145,118,49,13,b)+line('M126 157H234',a,5)+r(207,156,7,16,2,metal)+
                r(162,78,36,14,5,a)+shine('M129 90Q139 65 165 65');
        case 'Handbag':
            return trim('M139 99V73C139 11 221 11 221 73V99')+path('M88 195L103 84H257L272 195Q180 218 88 195Z',p)+
                trim('M105 90H255',7)+r(132,80,14,26,4,a)+r(214,80,14,26,4,a)+r(169,138,22,15,4,metal);
        case 'Suitcase':
            return trim('M150 75V28H210V75',6)+r(128,192,18,24,8,ink)+r(214,192,18,24,8,ink)+
                r(107,57,146,145,20)+r(124,59,11,141,4,a)+r(225,59,11,141,4,a)+r(162,71,36,8,3,metal);
        case 'Wallet':
            return r(73,55,214,136,19,a)+r(81,66,196,114,9,ink)+r(99,51,125,58,7,metal)+
                r(73,73,214,126,16)+line('M88 88H273M88 184H273',a,3)+r(219,115,73,42,11,a)+circle(241,136,7,metal);
        case 'Phone':case 'Tablet':{
            const x=shape==='Phone'?128:107;
            return r(x+4,31,360-2*x,183,17,a)+r(x,26,360-2*x,183,17)+r(x+9,36,44,47,11,a)+
                circle(x+21,48,8,glass)+circle(x+21,69,8,glass)+circle(x+41,56,8,glass)+circle(x+42,73,3,'white')+
                shine('M'+(x+8)+' 92v96');
        }
        case 'Laptop':
            return r(78,44,204,140,10,a)+r(87,53,186,119,5)+path('M78 181H282L308 198Q310 207 288 207H72Q50 207 52 198Z',b)+
                line('M58 198H302')+r(153,182,54,9,3,a)+shine('M105 103L137 68M105 122L121 104');
        case 'Charger':
            return trim('M187 191C183 237 299 190 266 142L238 102')+r(132,30,11,47,5,metal)+r(174,30,11,47,5,metal)+
                r(104,66,109,126,23)+r(217,67,18,24,4,metal)+r(211,85,34,31,8,a)+r(140,165,35,10,5,ink);
        case 'Headphones':
            return trim('M88 148V119C88 7 272 7 272 119V148',19)+line('M96 80Q179 -6 264 80',b,14)+
                r(73,118,56,77,24)+r(231,118,56,77,24)+r(108,114,31,91,14,a)+r(221,114,31,91,14,a)+shine('M84 141v21M242 143v16');
        case 'Earbuds':
            return r(95,49,170,106,38)+r(107,62,146,82,29,a)+r(127,100,21,69,10,b)+r(212,100,21,69,10,b)+
                circle(142,104,23,b)+circle(218,104,23,b)+circle(150,103,6,a)+circle(210,103,6,a)+
                path('M95 137H265V166Q265 205 224 205H136Q95 205 95 166Z',p)+circle(180,163,3,'#74e7a3');
        case 'Watch':
            return r(146,24,68,195,17)+r(229,107,14,24,4,a)+circle(180,121,55,a)+circle(180,121,46,glass)+
                line('M159 104L180 121L207 95','white',5)+line('M180 121V151','#f99a6c',2)+circle(180,121,4,metal);
        case 'Glasses':
            return trim('M52 102L109 65H158M308 102L251 65H202',8)+r(51,95,114,78,32)+r(195,95,114,78,32)+
                r(61,104,94,59,24,glass)+r(205,104,94,59,24,glass)+line('M165 116Q180 104 195 116',b,9)+shine('M79 133l13-14M226 133l13-14');
        case 'Bottle':
            return path('M155 49V65Q155 73 141 84Q133 91 133 108V195Q133 211 149 211H211Q227 211 227 195V108Q227 91 219 84Q205 73 205 65V49Z',p)+
                r(149,26,62,31,8,a)+line('M154 65H206M135 191H225',a,5)+shine('M145 104V178');
        case 'Keys':
            return circle(163,75,44,'none')+circle(163,75,39,'none')+
                path('M124 109L92 193L110 201L117 190L115 182L126 183L144 116Z',metal)+circle(140,100,26,a)+
                path('M187 116V206L204 215L215 203L207 194L217 182L207 172L211 112Z',metal)+r(167,75,66,59,16)+r(187,83,26,9,4,a);
        case 'Book':
            return r(106,39,150,173,9,a)+r(108,45,144,160,8,'#fcf4de')+r(103,31,149,164,6)+
                r(104,32,16,162,5,a)+path('M210 176V217L218 208L226 217V176Z',a)+line('M144 67H225M157 79H210',a,4);
        case 'Card':
            return trim('M127 24L176 83H184L233 24',11)+r(75,74,210,125,12)+r(155,81,50,9,4,metal)+
                r(93,108,50,68,4,a)+line('M163 115H249M163 135H220M163 155H236',a,6);
        case 'Umbrella':
            return trim('M180 35V185Q180 227 146 200V191',8)+path('M60 125Q72 43 180 43T300 125Q270 97 240 125Q210 97 180 125Q150 97 120 125Q90 97 60 125Z',p)+
                path('M120 125Q121 61 180 43Q239 61 240 125Q210 97 180 125Q150 97 120 125Z',a);
        case 'Cap':
            return path('M119 134L55 165Q80 206 249 161L281 148Z',a)+path('M95 146Q91 53 184 53Q281 53 281 151Q167 175 95 146Z',p)+
                line('M134 155Q119 76 184 53M184 53Q235 72 230 159',a,3)+circle(184,53,7,a);
        case 'T-shirt':case 'Jacket':
            return path('M144 42L99 60L65 118L110 143L125 118V204H235V118L250 143L295 118L261 60L216 42Q180 65 144 42Z',p)+
                trim('M144 42Q180 97 216 42M125 193H235',7)+(shape==='Jacket'?trim('M180 71V202',5)+line('M140 159l17-12M220 159l-17-12',a,7):'');
        case 'Shoe':
            return path('M64 169L72 88Q110 122 143 64Q180 132 270 139Q307 145 300 182L61 182Z',p)+
                r(60,164,242,24,9,a)+line('M136 107l21-16M153 119l21-16M170 131l21-16',a,6);
        case 'Ring':
            return circle(180,139,68)+circle(180,139,48,'#edf1ee')+path('M136 58L154 35H206L224 58L180 103Z',a)+line('M136 58H224M154 35L180 103L206 35');
        case 'Necklace':
            return line('M84 32Q180 254 276 32',b,9)+circle(180,167,38)+circle(180,167,24,a)+shine('M170 158l8-6');
        case 'Bicycle':
            return circle(90,154,54,ink)+circle(90,154,46,'#edf1ee')+circle(270,154,54,ink)+circle(270,154,46,'#edf1ee')+
                line('M90 154L144 78L173 154H90M173 154L238 74L145 88M270 154L229 53H250M144 78L135 52',b,9)+trim('M116 51H155',7)+circle(173,154,14,a);
        case 'Ball':
            return circle(180,121,90)+line('M91 121H269M180 32V210M116 60Q189 121 116 182M244 60Q171 121 244 182',a,5);
        case 'Pen':
            return '<g transform="rotate(52 180 120)">'+path('M166 183L180 224L194 183Z',metal)+r(165,26,30,163,9)+r(162,22,36,71,7,a)+line('M191 38V109',metal,5)+'</g>';
        case 'Camera':
            return r(127,49,97,63,10,a)+r(69,72,222,121,16)+r(78,85,41,97,9,b)+circle(189,133,59,a)+circle(189,133,45,ink)+circle(189,133,32,glass)+shine('M175 123l12-9')+r(246,84,29,14,4,metal);
        case 'Box':
            return r(78,65,204,123,19)+r(70,54,220,42,13,a)+r(161,83,38,27,6,metal);
        }
    }
    const stretch=profile==='Tall'?'0.8 1':profile==='Wide'?'1 0.8':'1 1';
    return 'data:image/svg+xml;charset=utf-8,'+encodeURIComponent(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 360 270">
        <defs><linearGradient id="bg" x2="0" y2="1"><stop stop-color="#f7f6ed"/><stop offset="1" stop-color="#d9e8e4"/></linearGradient>
        <linearGradient id="shade" x2="1" y2=".75"><stop stop-color="#fff" stop-opacity=".24"/><stop offset=".48" stop-color="#fff" stop-opacity="0"/><stop offset="1" stop-color="#132236" stop-opacity=".23"/></linearGradient>
        <pattern id="fabric" patternUnits="userSpaceOnUse" width="${step}" height="${step}"><rect width="100%" height="100%" fill="${b}"/>${pattern}<rect width="360" height="360" fill="url(#shade)"/></pattern></defs>
        <path fill="url(#bg)" d="M0 0H360V270H0Z"/><ellipse cx="180" cy="216" rx="96" ry="8" fill="#284347" opacity=".12"/>
        <g stroke="${ink}" stroke-width="3" stroke-linejoin="round" stroke-linecap="round" transform="translate(180 216) scale(${stretch}) translate(-180 -216)">${object()}</g>
        <text x="180" y="250" text-anchor="middle" font-family="Arial,sans-serif" font-size="13" letter-spacing="1.5" font-weight="bold" fill="#30534d">AI ILLUSTRATION</text>
    </svg>`);
}

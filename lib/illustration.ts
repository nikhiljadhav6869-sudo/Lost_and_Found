import {z} from 'zod';

// This compact, versioned drawing recipe is the only image data stored with the
// report. No URLs, embedded SVG, free-form prompts or uploaded files.
export const shapes=['Backpack','Handbag','Suitcase','Wallet','Phone','Tablet','Laptop','Charger','Headphones','Earbuds','Watch','Glasses','Bottle','Keys','Book','Card','Umbrella','Cap','T-shirt','Jacket','Shoe','Ring','Necklace','Bicycle','Ball','Pen','Camera','Box'] as const;
export const palette={
    Black:'#29313c',White:'#f6f6f0',Grey:'#8d98a5',Silver:'#c6d0d6',Blue:'#296aca',Navy:'#223965',Sky:'#77c9ee',
    Green:'#2e8b5b',Olive:'#788547',Teal:'#168888',Red:'#d43e38',Maroon:'#83263c',Orange:'#ed782a',Yellow:'#f3c441',
    Gold:'#cd9938',Brown:'#91563d',Beige:'#dcc298',Pink:'#ef87aa',Purple:'#8753bd',Lavender:'#b398e0'
};
export const colours=Object.keys(palette) as [keyof typeof palette,...(keyof typeof palette)[]];
export const finishes=['Plain','Stripe','Checks','Dots','Star','Two stripes'] as const;
export const drawing=z.object({
    version:z.literal(1),shape:z.enum(shapes),base:z.enum(colours),accent:z.enum(colours),
    finish:z.enum(finishes),profile:z.enum(['Regular','Tall','Wide']),
}).strict();
export type Drawing=z.infer<typeof drawing>;

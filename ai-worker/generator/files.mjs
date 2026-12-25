import {createHash} from 'node:crypto';
import {createReadStream,existsSync} from 'node:fs';
import {fileURLToPath} from 'node:url';
import path from 'node:path';
export const directory=fileURLToPath(new URL('../../.sites-runtime/photo-model/',import.meta.url));
export const modelUrl='https://huggingface.co/OpenVINO/LCM_Dreamshaper_v7-int8-ov/resolve/340a03e5488f36f7f222e6efa29819850ad7e4be/';
export const files={
    'text_encoder/openvino_model.bin':'d956758485dfbf416f58369beb4ee4524339fd299abd827993f77858d153d577',
    'text_encoder/openvino_model.xml':'821fe5962a8fdb5a034bb90226a73389a831ae9f96cf9a47ddff9073bb651467',
    'unet/openvino_model.bin':'5502e0cd53ac86125bbce5fd950592342f9e12ad02c429c137bd2c211dc231cf',
    'unet/openvino_model.xml':'abf530a9ddfb966413508ca541b1b2ee3f646e66e0c85e1e03468e54b61f7ce5',
    'vae_decoder/openvino_model.bin':'fd96c8fece425f22239b8c328ed3e3d580b506352d6f8b3192a17b9a85f03f7b',
    'vae_decoder/openvino_model.xml':'e2ecdeba4a9ead4d63386108bee9e866b2cffaaacbf0ddefeb3a7e075c0bc6be',
    'tokenizer/merges.txt':'9fd691f7c8039210e0fced15865466c65820d09b63988b0174bfe25de299051a',
    'tokenizer/vocab.json':'e089ad92ba36837a0d31433e555c8f45fe601ab5c221d4f607ded32d9f7a4349'
};
export const local=name=>path.join(directory,name.replace('/','-'));
export const installed=()=>Object.keys(files).every(name=>existsSync(local(name)));
export async function integrity(name,file=local(name)){
    const hash=createHash('sha256');
    for await(const chunk of createReadStream(file))hash.update(chunk);
    return hash.digest('hex')===files[name];
}

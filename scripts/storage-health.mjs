import {snapshotLimit} from '../local/backup.mjs';

// Only anonymous byte totals and counts may enter the private operator view.
export function storageSnapshot({dbBytes,photoBytes,archiveBytes,archives},configured) {
  const valid=value=>Number.isSafeInteger(value)&&value>=0;
  if(![dbBytes,photoBytes,archives].every(valid)||!(archiveBytes===null||valid(archiveBytes)))
    throw Error('Invalid storage measurement');
  const mib=Number(configured);
  const warningBytes=(Number.isInteger(mib)&&mib>0&&mib<=1048576?mib:750)*1048576;
  const alert=archiveBytes===null||dbBytes+photoBytes>=snapshotLimit*0.8||photoBytes+archiveBytes>=warningBytes;
  return {dbBytes,photoBytes,archiveBytes,archives,warningBytes,alert};
}
export async function saveSnapshot(db,snapshot) {
  await db.prepare("INSERT INTO operations(id,kind,status,created) VALUES(?,'storage',?,?)")
    .bind(crypto.randomUUID(),JSON.stringify(snapshot),Date.now()).run();
}

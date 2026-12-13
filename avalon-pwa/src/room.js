import { doc, runTransaction } from 'firebase/firestore';
import { db } from './firebase';
import { DISSOLVE, advance } from './game';
import { currentLanguage, translate } from './translations';

// Applies one move to the live room atomically. `move` returns the fields to change, null to do
// nothing, DISSOLVE to delete the room, or throws an Error whose message is a translation key shown to the player. Resolves to whether it saved.
export async function updateRoom(code, move) {
  try {
    const ref = doc(db, 'rooms', code);
    await runTransaction(db, async (tx) => {
      const snap = await tx.get(ref);
      if (!snap.exists()) throw new Error('errRealmNotFound');
      const data = snap.data();
      const patch = move(data);
      if (patch === DISSOLVE) tx.delete(ref);
      else if (patch) tx.update(ref, { ...patch, ...advance({ ...data, ...patch }) });
    }, { maxAttempts: 20 }); // up to 10 players can tap at the same moment
    return true;
  } catch (e) {
    console.error(e);
    // Firebase errors carry a code; ours are written for players
    alert(translate(currentLanguage(), e.code ? 'errNoConnection' : e.message));
    return false;
  }
}

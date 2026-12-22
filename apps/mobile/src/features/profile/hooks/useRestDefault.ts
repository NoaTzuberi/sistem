import { useRef, useState } from 'react';
import { useAuth } from '../../../services/auth/AuthContext';
import { updatePreferences } from '../../../services/users/usersService';
import { REST_ADJUST_SEC, REST_DEFAULT_SEC, REST_MAX_SEC, REST_MIN_SEC } from '../../workouts/data/sessionConfig';

/**
 * Her default rest between sets (Settings, Dec 22): used when the coach set none. Saved on her account
 * (PATCH /users/preferences), so every device and the next workout use it. Each tap shows at once; a failed save
 * puts the last saved value back.
 */
export function useRestDefault() {
  const { user, updateUser } = useAuth();
  const saved = user?.restDefaultSec ?? REST_DEFAULT_SEC;
  const [failed, setFailed] = useState(false);
  // Taps faster than the server: only the last answer counts.
  const latest = useRef(0);

  async function step(direction: 1 | -1) {
    const next = Math.min(REST_MAX_SEC, Math.max(REST_MIN_SEC, saved + direction * REST_ADJUST_SEC));
    if (next === saved) return;
    const request = ++latest.current;
    setFailed(false);
    updateUser({ restDefaultSec: next });
    try {
      const updated = await updatePreferences({ restDefaultSec: next });
      if (request === latest.current) updateUser({ restDefaultSec: updated.restDefaultSec });
    } catch {
      if (request === latest.current) {
        updateUser({ restDefaultSec: saved });
        setFailed(true);
      }
    }
  }

  return { seconds: saved, canLower: saved > REST_MIN_SEC, canRaise: saved < REST_MAX_SEC, step, failed };
}

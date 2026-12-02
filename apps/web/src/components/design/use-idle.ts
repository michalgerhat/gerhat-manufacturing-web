import { useCallback, useEffect, useRef, useState } from "react";

/**
 * Whether controls should show: `true` after `wake()` (pointer movement, opening a view) and for
 * `delayMs` after it, then `false`. Starts awake, so without JavaScript nothing ever hides.
 */
export function useIdle(delayMs = 2000): { awake: boolean; wake: () => void } {
	const [awake, setAwake] = useState(true);
	const timer = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);

	const wake = useCallback(() => {
		setAwake(true);
		clearTimeout(timer.current);
		timer.current = setTimeout(() => setAwake(false), delayMs);
	}, [delayMs]);

	useEffect(() => {
		wake();
		return () => clearTimeout(timer.current);
	}, [wake]);

	return { awake, wake };
}

import { useCallback, useEffect, useRef } from "react";

export function useClickOutside(ref, handler) {
  const handlerRef = useRef(handler);
  handlerRef.current = handler;

  useEffect(() => {
    const listener = (event) => {
      if (ref.current && !ref.current.contains(event.target)) {
        handlerRef.current(event);
      }
    };
    document.addEventListener("mousedown", listener);
    return () => document.removeEventListener("mousedown", listener);
  }, [ref]);
}

export function useDebounceHandler(callback, delay) {
  const callbackRef = useRef(callback);
  callbackRef.current = callback;

  const timerRef = useRef(null);
  const controllerRef = useRef(null);

  useEffect(() => {
    return () => {
      clearTimeout(timerRef.current);
      controllerRef.current?.abort();
    };
  }, []);

  return useCallback(
    (...args) => {
      clearTimeout(timerRef.current);
      controllerRef.current?.abort();

      timerRef.current = setTimeout(() => {
        const controller = new AbortController();
        controllerRef.current = controller;
        callbackRef.current(...args, controller);
      }, delay);
    },
    [delay]
  );
}

import { useState, useEffect } from 'react';

// ─── Shared module-level store ─────────────────────────────────────────────
// A module singleton ensures every useMyList() instance across the app reads and
// writes the SAME list without needing a separate Context.
const STORAGE_KEY = 'portfolio_my_list';

let _list = (() => {
  try {
    const parsed = JSON.parse(localStorage.getItem(STORAGE_KEY));
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
})();

const _listeners = new Set();

function _notify() {
  _listeners.forEach((fn) => fn([..._list]));
}

function _save(next) {
  _list = next;
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(next));
  } catch {
    /* storage unavailable (private mode / quota): the list still works for this session */
  }
  _notify();
}

export function useMyList() {
  const [list, setList] = useState([..._list]);

  useEffect(() => {
    _listeners.add(setList);
    return () => _listeners.delete(setList);
  }, []);

  // `at` lets an undo put a project back where it was instead of at the end
  const add    = (id, at) => {
    if (_list.includes(id)) return;
    const next = [..._list];
    next.splice(at ?? next.length, 0, id);
    _save(next);
  };
  const remove = (id) => _save(_list.filter((x) => x !== id));
  const toggle = (id) => (_list.includes(id) ? remove(id) : add(id));
  const has    = (id) => list.includes(id);

  return { list, add, remove, toggle, has };
}

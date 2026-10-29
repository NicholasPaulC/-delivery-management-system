'use strict';
const STORAGE_KEY = 'yowd-dms-v1';
let fallbackSavedData = null;
function loadSavedData() { try {
    return JSON.parse(localStorage.getItem(STORAGE_KEY));
}
catch {
    return fallbackSavedData;
} }
function saveData(data) { fallbackSavedData = clone(data); try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(data));
}
catch { } }
function clearSavedData() { fallbackSavedData = null; try {
    localStorage.removeItem(STORAGE_KEY);
}
catch { } }

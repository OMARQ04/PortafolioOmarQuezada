export function pageExit(target) { document.body.classList.add('page-exit'); setTimeout(() => { window.location.assign(target); }, 380); }

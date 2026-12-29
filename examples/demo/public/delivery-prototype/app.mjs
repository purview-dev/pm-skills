import { begin, initialState, presentation, resolveRequest } from "./state.mjs";

let state = initialState;
const button = document.querySelector("#action");
const status = document.querySelector("#status");
const error = document.querySelector("#error");
const fail = document.querySelector("#fail");
function render() {
  const view = presentation(state);
  button.textContent = view.label;
  button.setAttribute("aria-disabled", String(view.disabled));
  status.textContent = view.status;
  error.hidden = !view.error;
  error.textContent = view.error ?? "";
}
button.addEventListener("click", () => {
  if (state.pending) return;
  state = begin(state, state.joined ? "leave" : "join");
  render();
  const success = !fail.checked;
  fail.checked = false;
  // Keep keyboard focus on the action; aria-disabled plus the guard prevents duplicate activation.
  window.setTimeout(() => { state = resolveRequest(state, success); render(); }, 180);
});
render();

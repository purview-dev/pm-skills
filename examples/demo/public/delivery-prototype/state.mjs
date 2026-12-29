// Synthetic local state machine. No backend, customer records or notifications.
export const initialState = Object.freeze({ joined: false, pending: null, error: null });

export function begin(state, action) {
  if (state.pending || !["join", "leave"].includes(action) || (action === "join") === state.joined) return state;
  return { ...state, pending: action, error: null };
}

export function resolveRequest(state, success) {
  if (!state.pending) return state;
  return success
    ? { joined: state.pending === "join", pending: null, error: null }
    : { joined: state.joined, pending: null, error: "The service is temporarily unavailable. Try again." };
}

export function presentation(state) {
  return {
    label: state.pending ? (state.pending === "join" ? "Joining…" : "Leaving…") : state.joined ? "Leave waitlist" : "Join waitlist",
    status: state.pending ? "Request in progress." : state.joined ? "You are on the waitlist." : "You are not on the waitlist.",
    error: state.error,
    disabled: Boolean(state.pending),
  };
}

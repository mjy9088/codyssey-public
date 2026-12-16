"use strict";

const guest = document.querySelector("#guest");
const desk = document.querySelector("#desk");
const account = document.querySelector("#account");
const chat = document.querySelector("#chat");
const logout = document.querySelector("#logout");
const status = document.querySelector("#status");
const turns = document.querySelector("#turns");
const empty = document.querySelector("#empty");
const question = document.querySelector("#question");

class ApiError extends Error {
  constructor(statusCode, message) {
    super(message);
    this.statusCode = statusCode;
  }
}

async function api(path, body) {
  const options = body === undefined ? {} : {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(body),
  };
  const response = await fetch(`/api/${path}`, options);
  if (response.status === 204) return null;
  const data = await response.json();
  if (!response.ok) throw new ApiError(response.status, data.detail);
  return data;
}

function showTurn(turn, prepend = false) {
  const item = document.createElement("li");
  const stamp = document.createElement("time");
  const prompt = document.createElement("p");
  const answer = document.createElement("p");
  stamp.dateTime = turn.created_at;
  stamp.textContent = new Date(turn.created_at).toLocaleString();
  prompt.textContent = `You: ${turn.question}`;
  answer.textContent = `Study Desk: ${turn.answer}`;
  item.append(stamp, prompt, answer);
  if (prepend) turns.prepend(item);
  else turns.append(item);
  empty.hidden = true;
}

function showGuest() {
  turns.replaceChildren();
  empty.hidden = false;
  question.value = "";
  document.querySelector("#identity").textContent = "";
  desk.hidden = true;
  guest.hidden = false;
}

async function showDesk(user) {
  turns.replaceChildren();
  empty.hidden = false;
  empty.textContent = "No saved turns yet.";
  document.querySelector("#identity").textContent = `Signed in as ${user.username}.`;
  try {
    for (const turn of await api("history")) showTurn(turn);
  } catch (error) {
    if (error instanceof ApiError && error.statusCode === 401) throw error;
    empty.textContent = "Could not load saved turns. Reload the page to try again.";
  }
  guest.hidden = true;
  desk.hidden = false;
}

function showError(error) {
  status.textContent = error instanceof ApiError ? error.message : "Could not reach Study Desk. Try again.";
}

async function init() {
  status.textContent = "Opening Study Desk…";
  try {
    await showDesk(await api("me"));
    status.textContent = "";
  } catch (error) {
    showGuest();
    if (error instanceof ApiError && error.statusCode === 401) status.textContent = "";
    else showError(error);
  }
}

account.addEventListener("submit", async (event) => {
  event.preventDefault();
  const action = event.submitter?.value ?? "login";
  const credentials = Object.fromEntries(new FormData(account));
  const submitters = account.querySelectorAll("button");
  for (const button of submitters) button.disabled = true;
  status.textContent = action === "register" ? "Creating account…" : "Signing in…";
  try {
    const user = await api(action, credentials);
    if (action === "register") {
      status.textContent = "Account created. Sign in with your password.";
      document.querySelector("#password").focus();
    } else {
      account.reset();
      await showDesk(user);
      status.textContent = "Signed in.";
      question.focus();
    }
  } catch (error) {
    showError(error);
  } finally {
    for (const button of submitters) button.disabled = false;
  }
});

chat.addEventListener("submit", async (event) => {
  event.preventDefault();
  const submit = chat.querySelector("button");
  submit.disabled = true;
  logout.disabled = true;
  question.readOnly = true;
  status.textContent = "Waiting for the model…";
  try {
    showTurn(await api("chat", { question: question.value }), true);
    question.value = "";
    status.textContent = "Answer received and saved.";
  } catch (error) {
    if (error instanceof ApiError && error.statusCode === 401) {
      showGuest();
      document.querySelector("#username").focus();
    }
    showError(error);
  } finally {
    submit.disabled = false;
    logout.disabled = false;
    question.readOnly = false;
    if (!desk.hidden) question.focus();
  }
});

logout.addEventListener("click", async () => {
  const submit = chat.querySelector("button");
  logout.disabled = true;
  submit.disabled = true;
  try {
    await api("logout", {});
    showGuest();
    status.textContent = "Signed out.";
    document.querySelector("#username").focus();
  } catch (error) {
    showError(error);
  } finally {
    logout.disabled = false;
    submit.disabled = false;
  }
});

init();

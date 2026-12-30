(function () {
  const KEY = "daymark-v1";
  const FILE_NAME = "daymark-backup.json";
  const SCOPE = "https://www.googleapis.com/auth/drive.appdata";
  let tokenClient, accessToken = "", fileId = "", editTimer, tokenTimer;
  const status = document.createElement("span");
  status.className = "muted";
  status.style.cssText = "font-size:11px;max-width:180px;text-align:right";
  const button = document.createElement("button");
  button.className = "quiet";
  button.textContent = "Connect Google Drive";
  button.style.marginLeft = "10px";
  const tools = document.createElement("div");
  tools.style.cssText = "display:flex;align-items:center;gap:8px";
  tools.append(status, button);
  document.querySelector("header").append(tools);

  function say(text) { status.textContent = text; }
  async function api(url, options) {
    const controller = new AbortController();
    const timeout = setTimeout(() => controller.abort(), 15000);
    try {
      const response = await fetch(url, Object.assign({}, options || {}, {
        signal: controller.signal,
        headers: Object.assign({ Authorization: "Bearer " + accessToken }, (options || {}).headers || {})
      }));
      if (!response.ok) {
        const details = await response.text();
        throw new Error("Drive returned " + response.status + (details ? ": " + details.slice(0, 220) : ""));
      }
      return response;
    } catch (error) {
      if (error.name === "AbortError") throw new Error("Drive request timed out. Check that Google Drive API is enabled, then try again.");
      throw error;
    } finally {
      clearTimeout(timeout);
    }
  }
  async function findBackup() {
    const q = encodeURIComponent("name='" + FILE_NAME + "' and trashed=false");
    const result = await (await api("https://www.googleapis.com/drive/v3/files?spaces=appDataFolder&q=" + q + "&fields=files(id,name,modifiedTime)" )).json();
    return result.files && result.files[0] || null;
  }
  async function upload() {
    if (!accessToken) return;
    const body = localStorage.getItem(KEY) || JSON.stringify({
      tasks: {}, health: {}, photos: {}, skills: [], sessions: [], rests: [], pauses: [], notes: {}
    });
    say("Saving backup…");
    const meta = { name: FILE_NAME, mimeType: "application/json" };
    let response;
    if (fileId) {
      response = await api("https://www.googleapis.com/upload/drive/v3/files/" + fileId + "?uploadType=media", {
        method: "PATCH", headers: { "Content-Type": "application/json" }, body
      });
    } else {
      const form = new FormData();
      form.append("metadata", new Blob([JSON.stringify(Object.assign(meta, { parents: ["appDataFolder"] }))], { type: "application/json" }));
      form.append("file", new Blob([body], { type: "application/json" }));
      response = await api("https://www.googleapis.com/upload/drive/v3/files?uploadType=multipart&fields=id", { method: "POST", body: form });
      const created = await response.json(); fileId = created.id;
    }
    localStorage.setItem("daymark-last-sync", String(Date.now()));
    say("Synced to Google Drive");
  }
  async function syncNow() {
    say("Checking Google Drive…");
    try {
      const remote = await findBackup();
      if (remote) {
        fileId = remote.id;
        const localAt = Number(localStorage.getItem("daymark-last-change") || 0);
        const remoteAt = Date.parse(remote.modifiedTime || "") || 0;
        if (!localStorage.getItem(KEY) || remoteAt > localAt) {
          const data = await (await api("https://www.googleapis.com/drive/v3/files/" + fileId + "?alt=media")).text();
          JSON.parse(data);
          localStorage.setItem(KEY, data);
          localStorage.setItem("daymark-last-change", String(remoteAt));
          say("Latest backup loaded");
          location.reload();
          return;
        }
      }
      await upload();
    } catch (error) {
      console.error(error);
      const message = error && error.message || "Unknown sync error";
      say(message.includes("timed out") ? message : "Drive sync failed — check the Drive API is enabled, then tap Sync now");
    }
  }
  function connect() {
    const clientId = window.DAYMARK_GOOGLE_CLIENT_ID;
    if (!clientId || clientId.includes("PASTE_")) {
      say("Add your Google OAuth client ID first");
      return;
    }
    if (!window.google || !google.accounts || !google.accounts.oauth2) {
      say("Google sign-in is still loading"); return;
    }
    tokenClient = tokenClient || google.accounts.oauth2.initTokenClient({
      client_id: clientId, scope: SCOPE,
      callback: (result) => {
        if (result.error) { say("Google sign-in didn’t finish"); return; }
        accessToken = result.access_token;
        button.textContent = "Sync now";
        syncNow();
        clearTimeout(tokenTimer);
        tokenTimer = setTimeout(() => { accessToken = ""; button.textContent = "Reconnect Drive"; say("Tap to reconnect"); }, Math.max(60000, (result.expires_in - 60) * 1000));
      }
    });
    tokenClient.requestAccessToken();
  }
  button.onclick = () => accessToken ? syncNow() : connect();

  // Keep a local edit timestamp so another device can choose the more recent copy.
  const nativeSet = Storage.prototype.setItem;
  Storage.prototype.setItem = function (key, value) {
    nativeSet.call(this, key, value);
    if (key === KEY) {
      nativeSet.call(this, "daymark-last-change", String(Date.now()));
      if (accessToken) { clearTimeout(editTimer); editTimer = setTimeout(() => upload().catch(() => say("Couldn’t sync yet — tap Sync now")), 900); }
    }
  };
})();

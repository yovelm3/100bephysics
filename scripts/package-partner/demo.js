// The whole integration: one frame, and the messages in both directions.
const $ = (id) => document.getElementById(id);
let theme = "light", index;
const send = (m) => $("f").contentWindow.postMessage({ type: "figure:set", ...m }, "*");
const open = () => { $("f").src = `player/index.html?q=${$("q").value}&part=${encodeURIComponent($("part").value)}&theme=${theme}&solution=1`; };
const parts = () => { $("part").innerHTML = index[$("q").value].map((l) => `<option>${l}</option>`).join(""); };
addEventListener("message", (e) => {
  if (e.source !== $("f").contentWindow) return;
  if (e.data.type === "figure:height") $("f").height = e.data.height;
  else $("log").textContent = JSON.stringify(e.data);
});
$("q").onchange = () => { parts(); open(); };
$("part").onchange = () => send({ part: $("part").value });
$("theme").onclick = () => send({ theme: (theme = theme === "dark" ? "light" : "dark") });
$("solved").onclick = () => send({ solved: true });
fetch("player/parts.json").then((r) => r.json()).then((j) => { index = j; $("q").innerHTML = Object.keys(j).map((k) => `<option>${k}</option>`).join(""); parts(); open(); });

/* Bewegung der Seite. Ohne dieses Skript oder bei reduzierter Bewegung bleibt alles les- und bedienbar. */
(() => {
  "use strict";
  const root = document.documentElement;
  const menu = document.querySelector(".mobile-menu");
  const ruhig = matchMedia("(prefers-reduced-motion: reduce)");

  // Menü: Escape und jeder Link schließen es, dahinter scrollt nichts.
  if (menu) {
    menu.addEventListener("toggle", () => {
      document.body.style.overflow = menu.open ? "hidden" : "";
    });
    menu.addEventListener("click", (event) => {
      if (event.target.closest("a")) menu.open = false;
    });
    menu.addEventListener("focusout", (event) => {
      if (menu.open && event.relatedTarget && !menu.contains(event.relatedTarget)) menu.open = false;
    });
    document.addEventListener("keydown", (event) => {
      if (event.key === "Escape" && menu.open) {
        menu.open = false;
        menu.querySelector("summary").focus();
      }
    });
  }

  // Kontakt: Escape oder ein Klick daneben schließt die Tafel.
  const kontakt = document.querySelector(".kontakt");
  if (kontakt) {
    document.addEventListener("keydown", (event) => {
      if (event.key === "Escape" && kontakt.open) {
        kontakt.open = false;
        kontakt.querySelector("summary").focus();
      }
    });
    document.addEventListener("click", (event) => {
      if (kontakt.open && !kontakt.contains(event.target)) kontakt.open = false;
    });
    kontakt.addEventListener("click", (event) => {
      if (event.target.closest("a")) kontakt.open = false;
    });
  }

  // Umkleide: Ein Look wechselt die große Figur. Ohne Skript öffnet der Link das Bild.
  document.querySelectorAll(".kabine-looks").forEach((liste) => {
    const figur = liste.closest(".kabine").querySelector(".kabine-figur");
    const name = liste.closest(".kabine").querySelector("h3").textContent;
    liste.addEventListener("click", (event) => {
      const look = event.target.closest(".look");
      if (!look || event.metaKey || event.ctrlKey || event.shiftKey) return;
      event.preventDefault();
      liste.querySelectorAll(".look").forEach((el) => el.removeAttribute("aria-current"));
      look.setAttribute("aria-current", "true");
      const bild = look.querySelector("img");
      figur.src = bild.src;
      figur.alt = `${name}: ${bild.alt}`;
      figur.classList.remove("wechselt");
      void figur.offsetWidth;
      figur.classList.add("wechselt");
    });
  });

  /* Suche in der Hilfe. Die Eingabe bleibt im Browser: Auf anderen Seiten wandert sie hinter das # der Adresse,
     und dieser Teil wird nie an den Server geschickt. */
  const FUELLWORT = new Set(("aber als am auf aus bei beim bin bis das dass dem den der des die doch ein eine einen einer es "
    + "fuer geht gibt hat habe ich im in ist ja kann kein keine man mein meine mich mir mit nach nicht noch nur oder sich lange spiel "
    + "sie sind so und von was welche wer wie wir wird wo zu zum zur").split(" "));
  const GLEICH = { preis: "kostet", geld: "kostet", gratis: "kostet", kostenlos: "kostet", download: "herunterladen",
    laden: "herunterladen", installieren: "herunterladen", account: "konto", anmelden: "konto", registrieren: "konto",
    offline: "internet", gamepad: "controller", blut: "brutal", gewalt: "brutal", alter: "brutal", lan: "netz",
    wlan: "netz", zone: "sturm", kreis: "sturm", heilen: "benutzen", hocken: "ducken", sprinten: "rennen",
    windows: "windows", mac: "mac", linux: "linux", verbinden: "server", voll: "voll", tasten: "steuerung" };
  const glatt = (text) => text.toLowerCase().replaceAll("ä", "ae").replaceAll("ö", "oe").replaceAll("ü", "ue")
    .replaceAll("ß", "ss").replace(/[^a-z0-9]+/g, " ").trim();
  const worte = (text) => glatt(text).split(" ").filter((wort) => wort.length > 1 && !FUELLWORT.has(wort));

  function hilfeStellen() {
    const stellen = [];
    document.querySelectorAll(".frage").forEach((el) => {
      stellen.push({ ziel: el.id, titel: el.querySelector("h3").textContent, text: el.textContent });
    });
    document.querySelectorAll(".hilfe-teil").forEach((teil) => {
      teil.querySelectorAll("tbody tr, .schritte li, .anzeige-liste li").forEach((el) => {
        const kopf = el.querySelector("td, h3, strong");
        const zellen = [...el.querySelectorAll("td")].map((zelle) => zelle.textContent.trim());
        stellen.push({ ziel: teil.id, el, text: el.textContent,
          titel: zellen.length ? `${zellen[0]}: ${zellen[1]}, Controller: ${zellen[2]}` : kopf.textContent });
      });
    });
    document.querySelectorAll(".hilfe-teil > h2").forEach((el) => {
      stellen.push({ ziel: el.parentElement.id, titel: el.textContent, text: `${el.textContent} ${el.parentElement.id}` });
    });
    return stellen;
  }

  function finden(frage) {
    const gesucht = worte(frage).map((wort) => [wort, GLEICH[wort]].filter(Boolean));
    if (!gesucht.length) return [];
    return hilfeStellen().map((stelle) => {
      const titel = glatt(stelle.titel);
      const text = glatt(stelle.text);
      const punkte = gesucht.reduce((summe, formen) => summe + Math.max(...formen.map((wort) => {
        const stamm = wort.length > 5 ? wort.slice(0, -2) : wort;
        // Kurze Wörter nur als ganzes Wort, sonst findet „mac“ auch „macht“
        const drin = (wo) => (stamm.length < 4 ? ` ${wo} `.includes(` ${stamm} `) : wo.includes(stamm));
        return drin(titel) ? 3 : drin(text) ? 1 : 0;
      })), 0);
      return { ...stelle, punkte };
    }).filter((stelle) => stelle.punkte > 0).sort((a, b) => b.punkte - a.punkte).slice(0, 4);
  }

  const aufHilfe = Boolean(document.getElementById("suche"));

  function sucheBauen(platz, nummer) {
    const hier = platz.id === "suche";
    const form = document.createElement("form");
    const schild = document.createElement("label");
    const feld = document.createElement("input");
    const knopf = document.createElement("button");
    schild.textContent = "Was willst du wissen?";
    schild.htmlFor = feld.id = `frage-${nummer}`;
    feld.type = "search";
    feld.autocomplete = "off";
    feld.maxLength = 120;
    knopf.type = "submit";
    knopf.textContent = "Suchen";
    form.setAttribute("role", "search");
    form.append(feld, knopf);
    platz.append(schild, form);
    if (!hier) {
      form.addEventListener("submit", (event) => {
        event.preventDefault();
        if (!feld.value.trim()) return;
        const anker = `#suche=${encodeURIComponent(feld.value.trim())}`;
        if (kontakt) kontakt.open = false;
        if (aufHilfe) location.hash = anker;
        else location.href = `hilfe.html${anker}`;
      });
      return;
    }
    const treffer = document.createElement("div");
    treffer.className = "suche-treffer";
    treffer.setAttribute("role", "status");
    platz.append(treffer);
    const zeigen = () => {
      treffer.replaceChildren();
      if (!feld.value.trim()) return;
      const gefunden = finden(feld.value);
      const satz = document.createElement("p");
      satz.textContent = gefunden.length ? "Das könnte passen:"
        : "Dazu steht hier noch nichts. Schreib uns über den runden Knopf unten rechts.";
      treffer.append(satz);
      if (!gefunden.length) return;
      const liste = document.createElement("ul");
      gefunden.forEach((stelle) => {
        const zeile = document.createElement("li");
        const link = document.createElement("a");
        link.href = `#${stelle.ziel}`;
        link.textContent = stelle.titel;
        link.addEventListener("click", () => zielOeffnen(stelle.ziel));
        zeile.append(link);
        liste.append(zeile);
      });
      treffer.append(liste);
    };
    form.addEventListener("submit", (event) => { event.preventDefault(); zeigen(); });
    feld.addEventListener("input", zeigen);
    const ausAdresse = () => {
      if (!location.hash.startsWith("#suche=")) return;
      try { feld.value = decodeURIComponent(location.hash.slice(7)); } catch { return; }
      zeigen();
      scrollTo(0, 0);
      feld.focus({ preventScroll: true });
    };
    addEventListener("hashchange", ausAdresse);
    ausAdresse();
  }

  function zielOeffnen(id) {
    const ziel = id && document.getElementById(id);
    if (ziel && ziel.matches("details.frage")) ziel.open = true;
  }
  document.querySelectorAll(".suche").forEach(sucheBauen);
  addEventListener("hashchange", () => zielOeffnen(location.hash.slice(1)));
  zielOeffnen(location.hash.slice(1));

  const klemmen = (wert) => Math.min(1, Math.max(0, wert));
  const wege = [...document.querySelectorAll(
    ".fahrt, .fahrt-fest, .hero-stage, .scroll-reveal")];
  const flug = document.querySelector(".flug");
  const insel = document.querySelector(".insel-blatt");
  const orte = [...document.querySelectorAll(".ort")];
  const waffen = [...document.querySelectorAll(".waffe")];
  const METER = [5, 10, 15, 40, 60, 100];
  // Mittelpunkte der Regionen auf der Karte in Prozent
  const ZIELE = { dara: [76, 24], emerald: [33, 38], pinewood: [32, 60], golden: [54, 69] };
  let offen = false;

  /* Kameraflug: erst jedes achte Bild, dann die Lücken. Bis ein Bild da ist, steht das nächstliegende. */
  const hochkant = matchMedia("(max-aspect-ratio: 1/1)");
  // Zwei Flüge: vom Zeppelin auf der Startseite, der Anflug auf den Trupp bei „Das Spiel“
  const anflug = Boolean(flug) && flug.classList.contains("flug-trupp");
  const FLUG = anflug ? { ordner: "anflug", quer: 48, hoch: 32 } : { ordner: "flug", quer: 72, hoch: 48 };
  let film = null;
  function filmLaden() {
    const art = hochkant.matches ? "hoch" : "quer";
    if (!flug || (film && film.art === art)) return;
    const zahl = FLUG[art];
    const neu = { art, bilder: new Array(zahl).fill(null), gezeigt: -1 };
    film = neu;
    const folge = [];
    for (const schritt of [8, 4, 2, 1]) {
      for (let i = 0; i < zahl; i += schritt) if (!folge.includes(i)) folge.push(i);
    }
    const weiter = () => {
      if (film !== neu || !folge.length) return;
      const nummer = folge.shift();
      const bild = new Image();
      bild.onload = () => {
        const fertig = () => { neu.bilder[nummer] = bild; planen(); weiter(); };
        bild.decode().then(fertig, fertig);
      };
      bild.onerror = weiter;
      bild.src = `assets/${FLUG.ordner}/${art}/${String(nummer).padStart(3, "0")}.webp`;
    };
    for (let i = 0; i < 4; i += 1) weiter();
  }

  function filmZeigen(p) {
    const ziel = Math.round(p * (film.bilder.length - 1));
    let beste = -1;
    film.bilder.forEach((bild, i) => {
      if (bild && (beste < 0 || Math.abs(i - ziel) < Math.abs(beste - ziel))) beste = i;
    });
    if (beste < 0 || beste === film.gezeigt) return;
    const flaeche = flug.querySelector(".flug-bild");
    const bild = film.bilder[beste];
    if (flaeche.width !== bild.naturalWidth || flaeche.height !== bild.naturalHeight) {
      flaeche.width = bild.naturalWidth;
      flaeche.height = bild.naturalHeight;
    }
    flaeche.getContext("2d").drawImage(bild, 0, 0);
    film.gezeigt = beste;
    flug.classList.add("fliegt");
  }

  function zeichnen() {
    offen = false;
    if (ruhig.matches) return;
    const hoehe = innerHeight;
    // Erst alles messen, dann alles setzen
    const kaesten = wege.map((el) => el.getBoundingClientRect());
    const flugKasten = flug && flug.getBoundingClientRect();
    const ortKaesten = orte.map((el) => el.getBoundingClientRect());

    wege.forEach((el, i) => {
      const k = kaesten[i];
      let p;
      if (el.classList.contains("fahrt-fest")) p = k.height > hoehe ? -k.top / (k.height - hoehe) : 0.35;
      else p = (hoehe - k.top) / (hoehe + k.height);
      p = klemmen(p);
      if (el.id === "waffen") p = rasten(p);
      el.style.setProperty("--p", p.toFixed(4));
      if (el.id === "waffen") waffenStellen(p);
    });

    if (flug) {
      const p = klemmen(-flugKasten.top / (flugKasten.height - hoehe));
      if (flugKasten.bottom > 0 && film) filmZeigen(p);
      flug.style.setProperty("--p", p.toFixed(4));
      flug.classList.toggle("springt", p > 0.06);
      flug.querySelector(".hoehe-zahl").textContent = String(anflug ? anflugMeter(p) : hoeheMeter(p));
    }

    if (insel) {
      const mitte = hoehe * (innerWidth < 900 || hochkant.matches ? 0.72 : 0.55);
      const aktiv = orte.find((_, i) => ortKaesten[i].top < mitte && ortKaesten[i].bottom > mitte);
      const [x, y] = aktiv ? ZIELE[aktiv.id] : [50, 50];
      insel.style.setProperty("--kx", `${x}%`);
      insel.style.setProperty("--ky", `${y}%`);
      insel.style.setProperty("--ks", aktiv ? "2.3" : "1");
      insel.querySelectorAll(".nadel").forEach((nadel) => {
        nadel.classList.toggle("aktiv", Boolean(aktiv) && nadel.hash === `#${aktiv.id}`);
      });
    }
  }

  // Sprung bei 12 %, Landung bei 88 % des Weges, wie im Drehplan des Flugs
  function hoeheMeter(p) {
    return Math.round(170 * (1 - klemmen((p - 0.12) / 0.76)));
  }

  // Dieselbe Formel wie approach() in tools/website/flight_render/plan.py
  function anflugMeter(p) {
    const t = klemmen((p - 0.04) / 0.86);
    return Math.round(118 * (1 - t * t * (3 - 2 * t)) ** 1.5);
  }

  // Jede Waffe bleibt kurz stehen, bevor die nächste kommt.
  function rasten(p) {
    const lage = p * (METER.length - 1);
    const i = Math.floor(lage);
    const t = klemmen((lage - i - 0.25) / 0.5);
    return (i + t * t * (3 - 2 * t)) / (METER.length - 1);
  }

  function waffenStellen(p) {
    const lage = p * (METER.length - 1);
    const i = Math.min(METER.length - 2, Math.floor(lage));
    document.querySelector(".waffen-zahl").textContent =
      String(Math.round(METER[i] + (METER[i + 1] - METER[i]) * (lage - i)));
    waffen.forEach((el, n) => el.classList.toggle("aktiv", n === Math.round(lage)));
  }

  // Ganz oben zeigt die Leiste das große Logo, danach bleibt sie schmal stehen.
  function leiste() {
    root.classList.toggle("oben", scrollY <= 60);
  }

  function planen() {
    if (!offen) {
      offen = true;
      requestAnimationFrame(zeichnen);
    }
  }

  function einstellen() {
    root.classList.toggle("bewegt", !ruhig.matches);
    if (ruhig.matches) {
      if (flug) flug.classList.remove("fliegt");
      if (insel) ["--kx", "--ky", "--ks"].forEach((name) => insel.style.removeProperty(name));
      wege.forEach((el) => el.style.removeProperty("--p"));
      return;
    }
    if (film) film.gezeigt = -1;
    filmLaden();
    planen();
  }

  addEventListener("scroll", leiste, { passive: true });
  addEventListener("scroll", planen, { passive: true });
  addEventListener("resize", einstellen);
  ruhig.addEventListener("change", einstellen);
  leiste();
  einstellen();
})();

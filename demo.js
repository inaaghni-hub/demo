const key = "pantau-demo-v1";
const read = () => JSON.parse(localStorage.getItem(key) || '{"people":[],"items":[]}');
const data = read();
const main = document.querySelector("main");
const file = location.pathname.split("/").pop();
const id = new URLSearchParams(location.search).get("id");
const person = data.people.find(p => p.id === id);
const profile = p => "profil.html?id=" + encodeURIComponent(p.id);

function element(tag, text, className = "") {
  const node = document.createElement(tag);
  node.textContent = text;
  node.className = className;
  return node;
}

function link(text, href) {
  const node = element("a", text, "btn");
  node.href = href;
  return node;
}

if (data.people.length || data.items.length) {
  const reset = element("button", "Hapus data percobaan", "btn netral");
  reset.onclick = () => {
    if (confirm("Hapus semua pemustaka dan hasil manual yang kamu tambahkan di browser ini?")) {
      localStorage.removeItem(key);
      location.href = "index.html";
    }
  };
  document.querySelector(".notice").append(" ", reset);
}

const list = document.querySelector(".patron-list");
if (list) {
  const template = list.firstElementChild;
  for (const row of list.children) {
    const owner = row.querySelector("a").getAttribute("href");
    const count = row.querySelector(".pending b");
    count.textContent = Number(count.textContent) + data.items.filter(item => item.owner === owner).length;
  }
  for (const p of data.people) {
    const row = template.cloneNode(true);
    const name = row.querySelector("a");
    name.textContent = p.nama;
    name.href = profile(p);
    row.querySelector(".patron-subject").textContent = p.subjek;
    row.querySelector(".patron-topic").textContent = p.topik;
    row.querySelector(".patron-keywords").textContent = p.queries;
    row.querySelector(".patron-format").textContent = p.format;
    row.querySelector(".patron-state").remove();
    const counts = row.querySelectorAll("b");
    counts.forEach(node => node.textContent = "0");
    counts[0].textContent = data.items.filter(item => item.owner === profile(p)).length;
    list.prepend(row);
  }
  document.querySelector(".heading-count").textContent = list.children.length;
  const total = Array.from(list.querySelectorAll(".pending b")).reduce((n, b) => n + Number(b.textContent), 0);
  document.querySelector(".stempel-kepala").textContent = total + " menunggu";
}

if (file === "profil.html") {
  if (!person) location.replace("index.html");
  else {
    main.append(element("h2", person.nama), element("p", person.subjek + " — " + person.topik),
      element("p", [person.email, person.format, person.queries, person.sejak, person.catatan].filter(Boolean).join(" · "), "kecil"),
      link("Tambah Hasil Manual", "pemustaka-ayu-tambah.html?id=" + person.id));
  }
}

const form = main.querySelector("form");
if (form) {
  const addingPerson = file === "pemustaka-baru.html";
  const owner = person ? profile(person) : file.replace("-tambah.html", ".html");
  if (!addingPerson && id) {
    if (!person) location.replace("index.html");
    else {
      main.querySelector("h2").textContent = "Tambah Hasil Manual — " + person.nama;
      main.querySelector("p a").href = owner;
    }
  }
  form.onsubmit = event => {
    event.preventDefault();
    const entry = Object.fromEntries(new FormData(form));
    for (const field of Object.keys(entry)) entry[field] = entry[field].trim();
    const current = read();
    let destination = owner;
    if (addingPerson) {
      if (!entry.nama || !entry.subjek || !entry.topik) return alert("Lengkapi nama, subjek, dan topik.");
      entry.format = [entry.bentuk_artikel && "Artikel Jurnal", entry.bentuk_buku && "Buku"].filter(Boolean).join(", ");
      if (!entry.format) return alert("Pilih minimal satu bentuk.");
      entry.id = crypto.randomUUID();
      current.people.push(entry);
      destination = profile(entry);
    } else {
      if (!entry.title) return alert("Isi judul terlebih dahulu.");
      current.items.push({...entry, owner});
    }
    try {
      localStorage.setItem(key, JSON.stringify(current));
      location.href = destination;
    } catch {
      alert("Gagal menyimpan. Periksa izin dan ruang penyimpanan browser.");
    }
  };
}

const owner = person ? profile(person) : file;
const anchor = main.querySelector(".article-card");
for (const item of data.items.filter(item => item.owner === owner).reverse()) {
  const card = element("div", "", "card article-card");
  card.append(element("strong", item.title),
    element("p", [item.authors,item.venue,item.tanggal,item.sumber].filter(Boolean).join(" · "), "kecil"),
    element("p", item.abstract), element("p", [item.doi,item.url,item.pdf_url].filter(Boolean).join(" · "), "kecil"),
    element("span", "Menunggu", "stempel"));
  main.insertBefore(card, anchor);
}
window.addEventListener("pageshow", event => {
  if (event.persisted) location.reload();
});

const SUPABASE_URL = "const SUPABASE_URL = "https://zwmpqtcaftxlppffccla.supabase.co";
const SUPABASE_KEY = "sb_publishable_ErteiUo9UwQV-tEBx9W5aQ_O9ltHbAL";

const supabaseClient = supabase.createClient(SUPABASE_URL, SUPABASE_KEY);
window.supabaseClient = supabaseClient;

const form = document.getElementById("bookingForm");
const errorBox = document.getElementById("formError");
const doneBox = document.getElementById("done");
const dateInput = document.getElementById("date");
const phone = "52557771239813";

const nameInput = document.getElementById("name");
const phoneInput = document.getElementById("phone");
const notesInput = document.getElementById("notes");
const submitBtn = form.querySelector(".form-submit");

nameInput.addEventListener("input", () => {
  if (nameInput.value.length > 32) nameInput.value = nameInput.value.slice(0, 32);
});
phoneInput.addEventListener("input", () => {
  phoneInput.value = phoneInput.value.replace(/\D/g, "").slice(0, 10);
});
notesInput.addEventListener("input", () => {
  if (notesInput.value.length > 120) notesInput.value = notesInput.value.slice(0, 120);
});

const now = new Date();
const todayStr = now.getFullYear() + "-" + String(now.getMonth()+1).padStart(2,"0") + "-" + String(now.getDate()).padStart(2,"0");
dateInput.min = todayStr;

function prettyDate(value) {
  if (!value) return "";
  const months = ["enero","febrero","marzo","abril","mayo","junio","julio","agosto","septiembre","octubre","noviembre","diciembre"];
  const parts = value.split("-");
  return Number(parts[2]) + " de " + months[Number(parts[1])-1];
}

function showError(msg) {
  errorBox.textContent = msg;
  errorBox.classList.add("show");
  errorBox.scrollIntoView({ behavior: "smooth", block: "center" });
}

form.addEventListener("submit", async (event) => {
  event.preventDefault();

  const honey = form.querySelector('[name="website"]')?.value || "";
  if (honey) { showError("❌ No se pudo guardar. Intenta de nuevo."); return; }

  const name = document.getElementById("name").value.trim();
  const telRaw = document.getElementById("phone").value.trim();
  const tel = telRaw.replace(/\D/g, "");
  const service = document.getElementById("service").value;
  const length = document.getElementById("hairLength").value;
  const date = dateInput.value;
  const time = document.getElementById("time").value;
  const notes = document.getElementById("notes").value.trim();

  // 1. Evitar doble clic / doble envío de putazo
  if (form.dataset.sending === "1") {
    showError("❌ Ya se está enviando, espera...");
    return;
  }
  form.dataset.sending = "1";

  // 2. Máximo 2 registros por número en total
  const key = "citas_por_numero";
  let mapa = JSON.parse(localStorage.getItem(key) || "{}");
  const count = mapa[tel] || 0;
  if (count >= 2) {
    form.dataset.sending = "0";
    showError("❌ Este número ya tiene 2 citas registradas. Escríbenos por WhatsApp si necesitas cambiar algo.");
    return;
  }

  // 3. Evitar misma cita repetida
  const dupKey = "ultima_cita_" + tel;
  const ultima = JSON.parse(localStorage.getItem(dupKey) || "null");
  if (ultima && ultima.fecha === date && ultima.hora === time && Date.now() - ultima.ts < 60000) {
    form.dataset.sending = "0";
    showError("❌ Esa cita ya la enviaste, espera 1 minuto.");
    return;
  }

  if (!name || name.length < 3) { form.dataset.sending = "0"; showError("❌ Escribe tu nombre completo, mínimo 3 letras."); return; }
  if (name.length > 32) { form.dataset.sending = "0"; showError("❌ El nombre no puede tener más de 32 caracteres."); return; }
  if (!/^[a-zA-ZáéíóúÁÉÍÓÚñÑ\s]+$/.test(name)) { form.dataset.sending = "0"; showError("❌ El nombre solo puede tener letras, sin números ni símbolos."); return; }

  if (!tel) { form.dataset.sending = "0"; showError("❌ Escribe tu número de celular."); return; }
  if (!/^\d+$/.test(tel)) { form.dataset.sending = "0"; showError("❌ El teléfono solo puede tener números, sin letras."); return; }
  if (tel.length !== 10) { form.dataset.sending = "0"; showError("❌ El teléfono debe tener 10 dígitos. Ejemplo: 55 1234 5678"); return; }

  if (!date) { form.dataset.sending = "0"; showError("❌ Elige una fecha para tu cita."); return; }
  const selectedDate = new Date(date + "T00:00:00");
  const today = new Date();
  today.setHours(0,0,0,0);
  if (selectedDate < today) { form.dataset.sending = "0"; showError("❌ No puedes agendar en una fecha pasada. Elige de hoy en adelante."); return; }
  const maxDate = new Date(today);
  maxDate.setDate(maxDate.getDate() + 60);
  if (selectedDate > maxDate) { form.dataset.sending = "0"; showError("❌ Solo puedes agendar hasta 60 días adelante. Elige una fecha más cercana."); return; }
  if (selectedDate.getDay() === 0) { form.dataset.sending = "0"; showError("❌ Los domingos el salón está cerrado. Elige de lunes a sábado."); return; }

  if (!time) { form.dataset.sending = "0"; showError("❌ Elige una hora para tu cita."); return; }
  const [h, m] = time.split(":").map(Number);
  const isSaturday = selectedDate.getDay() === 6;
  const openHour = 10;
  const closeHour = isSaturday ? 17 : 19;
  if (h < openHour || h >= closeHour) { form.dataset.sending = "0"; showError(`❌ Fuera de horario. ${isSaturday ? "Sábado" : "Lunes a viernes"} atendemos de 10:00 a ${closeHour}:00.`); return; }

  if (notes.length > 120) { form.dataset.sending = "0"; showError("❌ Las notas no pueden tener más de 120 caracteres."); return; }

  errorBox.classList.remove("show");
  submitBtn.disabled = true;
  submitBtn.textContent = "Guardando...";

  try {
    const { error } = await supabaseClient.from("citas").insert([{
      nombre: name,
      telefono: tel,
      servicio: service,
      largo: length,
      fecha: date,
      hora: time,
      notas: notes || null
    }]);

    if (error) {
      if (error.code === "23505" || /duplicate|unique/i.test(error.message || "")) {
        showError("❌ Ese horario ya está ocupado. Elige otra fecha u hora, por favor.");
      } else {
        showError("❌ Error al guardar: " + error.message);
      }
      return;
    }

    mapa[tel] = count + 1;
    localStorage.setItem(key, JSON.stringify(mapa));
    localStorage.setItem(dupKey, JSON.stringify({ fecha: date, hora: time, ts: Date.now() }));

    const pretty = prettyDate(date);
    const message =
      "Hola, quiero solicitar una cita.\n" +
      "Nombre: " + name + "\n" +
      "Teléfono: " + tel + "\n" +
      "Servicio: " + service + "\n" +
      "Largo del cabello: " + length + "\n" +
      "Fecha: " + pretty + "\n" +
      "Hora: " + time + "\n" +
      (notes ? "Notas: " + notes : "");

    document.getElementById("doneText").textContent =
      "Revisamos disponibilidad para el " + pretty + " a las " + time +
      " y te confirmamos por WhatsApp. Si necesitas cambiar algo, escríbenos.";
    document.getElementById("doneService").textContent = service;
    document.getElementById("doneLength").textContent = length;
    document.getElementById("doneName").textContent = name;
    document.getElementById("doneWa").href =
      "https://wa.me/" + phone + "?text=" + encodeURIComponent(message);

    form.style.display = "none";
    doneBox.classList.add("show");
    document.getElementById("doneWa").click();
  } finally {
    form.dataset.sending = "0";
    submitBtn.disabled = false;
    submitBtn.textContent = "Solicitar cita";
  }
});

document.getElementById("again").addEventListener("click", () => {
  doneBox.classList.remove("show");
  form.style.display = "block";
  form.reset();
  dateInput.min = todayStr;
});";
const SUPABASE_KEY = "TU_KEY";

const supabaseClient = supabase.createClient(SUPABASE_URL, SUPABASE_KEY);
window.supabaseClient = supabaseClient;

const form = document.getElementById("bookingForm");
const errorBox = document.getElementById("formError");
const doneBox = document.getElementById("done");
const dateInput = document.getElementById("date");
const phone = "52557771239813";

const nameInput = document.getElementById("name");
const phoneInput = document.getElementById("phone");
const notesInput = document.getElementById("notes");
const submitBtn = form.querySelector(".form-submit");

nameInput.addEventListener("input", () => {
  if (nameInput.value.length > 32) nameInput.value = nameInput.value.slice(0, 32);
});
phoneInput.addEventListener("input", () => {
  phoneInput.value = phoneInput.value.replace(/\D/g, "").slice(0, 10);
});
notesInput.addEventListener("input", () => {
  if (notesInput.value.length > 120) notesInput.value = notesInput.value.slice(0, 120);
});

const now = new Date();
const todayStr = now.getFullYear() + "-" + String(now.getMonth()+1).padStart(2,"0") + "-" + String(now.getDate()).padStart(2,"0");
dateInput.min = todayStr;

function prettyDate(value) {
  if (!value) return "";
  const months = ["enero","febrero","marzo","abril","mayo","junio","julio","agosto","septiembre","octubre","noviembre","diciembre"];
  const parts = value.split("-");
  return Number(parts[2]) + " de " + months[Number(parts[1])-1];
}

function showError(msg) {
  errorBox.textContent = msg;
  errorBox.classList.add("show");
  errorBox.scrollIntoView({ behavior: "smooth", block: "center" });
}

form.addEventListener("submit", async (event) => {
  event.preventDefault();

  const honey = form.querySelector('[name="website"]')?.value || "";
  if (honey) { showError("❌ No se pudo guardar. Intenta de nuevo."); return; }

  const name = document.getElementById("name").value.trim();
  const telRaw = document.getElementById("phone").value.trim();
  const tel = telRaw.replace(/\D/g, "");
  const service = document.getElementById("service").value;
  const length = document.getElementById("hairLength").value;
  const date = dateInput.value;
  const time = document.getElementById("time").value;
  const notes = document.getElementById("notes").value.trim();

  if (form.dataset.sending === "1") {
    showError("❌ Ya se está enviando, espera...");
    return;
  }
  form.dataset.sending = "1";

  const key = "citas_por_numero";
  let mapa = JSON.parse(localStorage.getItem(key) || "{}");
  const count = mapa[tel] || 0;
  if (count >= 2) {
    form.dataset.sending = "0";
    showError("❌ Este número ya tiene 2 citas registradas. Escríbenos por WhatsApp si necesitas cambiar algo.");
    return;
  }

  const dupKey = "ultima_cita_" + tel;
  const ultima = JSON.parse(localStorage.getItem(dupKey) || "null");
  if (ultima && ultima.fecha === date && ultima.hora === time && Date.now() - ultima.ts < 60000) {
    form.dataset.sending = "0";
    showError("❌ Esa cita ya la enviaste, espera 1 minuto.");
    return;
  }

  if (!name || name.length < 3) { form.dataset.sending = "0"; showError("❌ Escribe tu nombre completo, mínimo 3 letras."); return; }
  if (name.length > 32) { form.dataset.sending = "0"; showError("❌ El nombre no puede tener más de 32 caracteres."); return; }
  if (!/^[a-zA-ZáéíóúÁÉÍÓÚñÑ\s]+$/.test(name)) { form.dataset.sending = "0"; showError("❌ El nombre solo puede tener letras, sin números ni símbolos."); return; }

  if (!tel) { form.dataset.sending = "0"; showError("❌ Escribe tu número de celular."); return; }
  if (!/^\d+$/.test(tel)) { form.dataset.sending = "0"; showError("❌ El teléfono solo puede tener números, sin letras."); return; }
  if (tel.length !== 10) { form.dataset.sending = "0"; showError("❌ El teléfono debe tener 10 dígitos. Ejemplo: 55 1234 5678"); return; }

  if (!date) { form.dataset.sending = "0"; showError("❌ Elige una fecha para tu cita."); return; }
  const selectedDate = new Date(date + "T00:00:00");
  const today = new Date();
  today.setHours(0,0,0,0);
  if (selectedDate < today) { form.dataset.sending = "0"; showError("❌ No puedes agendar en una fecha pasada. Elige de hoy en adelante."); return; }
  const maxDate = new Date(today);
  maxDate.setDate(maxDate.getDate() + 60);
  if (selectedDate > maxDate) { form.dataset.sending = "0"; showError("❌ Solo puedes agendar hasta 60 días adelante. Elige una fecha más cercana."); return; }
  if (selectedDate.getDay() === 0) { form.dataset.sending = "0"; showError("❌ Los domingos el salón está cerrado. Elige de lunes a sábado."); return; }

  if (!time) { form.dataset.sending = "0"; showError("❌ Elige una hora para tu cita."); return; }
  const [h, m] = time.split(":").map(Number);
  const isSaturday = selectedDate.getDay() === 6;
  const openHour = 10;
  const closeHour = isSaturday ? 17 : 19;
  if (h < openHour || h >= closeHour) { form.dataset.sending = "0"; showError(`❌ Fuera de horario. ${isSaturday ? "Sábado" : "Lunes a viernes"} atendemos de 10:00 a ${closeHour}:00.`); return; }

  if (notes.length > 120) { form.dataset.sending = "0"; showError("❌ Las notas no pueden tener más de 120 caracteres."); return; }

  errorBox.classList.remove("show");
  submitBtn.disabled = true;
  submitBtn.textContent = "Guardando...";

  try {
    const { error } = await supabaseClient.from("citas").insert([{
      nombre: name,
      telefono: tel,
      servicio: service,
      largo: length,
      fecha: date,
      hora: time,
      notas: notes || null
    }]);

    if (error) {
      if (error.code === "P0001" || /muy cerca/i.test(error.message || "")) {
        showError("❌ Ya hay una cita muy cerca de esa hora. Elige otra hora, por favor.");
      } else if (error.code === "23505" || /duplicate|unique/i.test(error.message || "")) {
        showError("❌ Ese horario ya está ocupado. Elige otra fecha u hora, por favor.");
      } else {
        showError("❌ Error al guardar: " + error.message);
      }
      return;
    }

    mapa[tel] = count + 1;
    localStorage.setItem(key, JSON.stringify(mapa));
    localStorage.setItem(dupKey, JSON.stringify({ fecha: date, hora: time, ts: Date.now() }));

    const pretty = prettyDate(date);
    const message =
      "Hola, quiero solicitar una cita.\n" +
      "Nombre: " + name + "\n" +
      "Teléfono: " + tel + "\n" +
      "Servicio: " + service + "\n" +
      "Largo del cabello: " + length + "\n" +
      "Fecha: " + pretty + "\n" +
      "Hora: " + time + "\n" +
      (notes ? "Notas: " + notes : "");

    document.getElementById("doneText").textContent =
      "Revisamos disponibilidad para el " + pretty + " a las " + time +
      " y te confirmamos por WhatsApp. Si necesitas cambiar algo, escríbenos.";
    document.getElementById("doneService").textContent = service;
    document.getElementById("doneLength").textContent = length;
    document.getElementById("doneName").textContent = name;
    document.getElementById("doneWa").href =
      "https://wa.me/" + phone + "?text=" + encodeURIComponent(message);

    form.style.display = "none";
    doneBox.classList.add("show");
    document.getElementById("doneWa").click();
  } finally {
    form.dataset.sending = "0";
    submitBtn.disabled = false;
    submitBtn.textContent = "Solicitar cita";
  }
});

document.getElementById("again").addEventListener("click", () => {
  doneBox.classList.remove("show");
  form.style.display = "block";
  form.reset();
  dateInput.min = todayStr;
});

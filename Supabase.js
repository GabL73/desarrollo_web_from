const SUPABASE_URL = "https://zwmpqtcaftxlppffccla.supabase.co";
const SUPABASE_KEY = "sb_publishable_ErteiUo9UwQV-tEBx9W5aQ_O9ltHbAL";

const supabaseClient = supabase.createClient(SUPABASE_URL, SUPABASE_KEY);
window.supabaseClient = supabaseClient;

const form = document.getElementById("bookingForm");
const errorBox = document.getElementById("formError");
const doneBox = document.getElementById("done");
const dateInput = document.getElementById("date");
const timeInput = document.getElementById("time");
const phoneSalon = "52557771239813";

const nameInput = document.getElementById("name");
const phoneInput = document.getElementById("phone");
const notesInput = document.getElementById("notes");
const submitBtn = form.querySelector(".form-submit");

const now = new Date();
const todayStr = now.getFullYear() + "-" + String(now.getMonth()+1).padStart(2,"0") + "-" + String(now.getDate()).padStart(2,"0");
dateInput.min = todayStr;
const maxDate = new Date(now); maxDate.setDate(maxDate.getDate() + 60);
dateInput.max = maxDate.getFullYear() + "-" + String(maxDate.getMonth()+1).padStart(2,"0") + "-" + String(maxDate.getDate()).padStart(2,"0");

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
function hideError() { errorBox.classList.remove("show"); }

function updateTimeRange() {
  if (!dateInput.value) return;
  const d = new Date(dateInput.value + "T00:00:00");
  const day = d.getDay();
  if (day === 0) { timeInput.min = ""; timeInput.max = ""; timeInput.value = ""; return; }
  if (day === 6) { timeInput.min = "10:00"; timeInput.max = "17:00"; }
  else { timeInput.min = "10:00"; timeInput.max = "19:00"; }
  const hoy = new Date(); hoy.setHours(0,0,0,0);
  if (d.getTime() === hoy.getTime()) {
    const n = new Date();
    const minHoy = String(n.getHours()).padStart(2,"0") + ":" + String(n.getMinutes()).padStart(2,"0");
    if (timeInput.min < minHoy) timeInput.min = minHoy;
  }
}

function validateForm() {
  submitBtn.disabled = false;
  return true;
}

// === NOMBRE: solo letras, sin apellido ===
nameInput.setAttribute("autocomplete", "off");
nameInput.addEventListener("beforeinput", (e) => {
  if (e.data && /[0-9]/.test(e.data)) e.preventDefault();
});
nameInput.addEventListener("keydown", (e) => {
  if (e.key.length === 1 && !/[a-zA-ZáéíóúÁÉÍÓÚñÑ\s]/.test(e.key)) e.preventDefault();
});
nameInput.addEventListener("paste", (e) => e.preventDefault());
nameInput.addEventListener("input", () => {
  nameInput.value = nameInput.value.replace(/[^a-zA-ZáéíóúÁÉÍÓÚñÑ\s]/g, "").slice(0, 32);
  validateForm();
});
nameInput.addEventListener("blur", () => {
  nameInput.value = nameInput.value.replace(/[^a-zA-ZáéíóúÁÉÍÓÚñÑ\s]/g, "").slice(0, 32);
  validateForm();
});

// === TELÉFONO: solo números ===
phoneInput.setAttribute("autocomplete", "off");
phoneInput.addEventListener("beforeinput", (e) => {
  if (e.data && /[a-zA-Z]/.test(e.data)) e.preventDefault();
});
phoneInput.addEventListener("keydown", (e) => {
  if (e.key.length === 1 && !/[0-9]/.test(e.key)) e.preventDefault();
});
phoneInput.addEventListener("paste", (e) => e.preventDefault());
phoneInput.addEventListener("input", () => {
  phoneInput.value = phoneInput.value.replace(/\D/g, "").slice(0, 10);
  validateForm();
});

notesInput.addEventListener("input", () => {
  if (notesInput.value.length > 120) notesInput.value = notesInput.value.slice(0, 120);
});
dateInput.addEventListener("change", () => {
  const d = new Date(dateInput.value + "T00:00:00");
  if (d.getDay() === 0) {
    showError("Los domingos el salón está cerrado. Elige de lunes a sábado.");
    dateInput.value = "";
    timeInput.value = "";
    validateForm();
    return;
  }
  hideError();
  updateTimeRange();
  validateForm();
});
timeInput.addEventListener("change", validateForm);
validateForm();

setInterval(() => {
  if (/[0-9]/.test(nameInput.value)) {
    nameInput.value = nameInput.value.replace(/[^a-zA-ZáéíóúÁÉÍÓÚñÑ\s]/g, "").slice(0, 32);
    validateForm();
  }
  if (/[a-zA-Z]/.test(phoneInput.value)) {
    phoneInput.value = phoneInput.value.replace(/\D/g, "").slice(0, 10);
    validateForm();
  }
}, 300);

form.addEventListener("submit", async (event) => {
  event.preventDefault();
  hideError();

  const honey = form.querySelector('[name="website"]')?.value || "";
  if (honey) { showError("No se pudo guardar. Intenta de nuevo."); return; }

  const name = nameInput.value.trim();
  const tel = phoneInput.value.replace(/\D/g, "");
  const service = document.getElementById("service").value;
  const length = document.getElementById("hairLength").value;
  const date = dateInput.value;
  const time = timeInput.value;
  const notes = notesInput.value.trim();

  if (form.dataset.sending === "1") { showError("Ya se está enviando, espera..."); return; }
  form.dataset.sending = "1";

  if (!name || name.length < 3) { form.dataset.sending = "0"; showError("Escribe tu nombre, mínimo 3 letras, solo letras."); return; }
  if (!/^[a-zA-ZáéíóúÁÉÍÓÚñÑ\s]+$/.test(name)) { form.dataset.sending = "0"; showError("El nombre solo puede tener letras, sin números ni símbolos."); return; }
  if (!tel || tel.length !== 10) { form.dataset.sending = "0"; showError("El teléfono debe tener 10 dígitos. Ejemplo: 55 1234 5678"); return; }
  if (!date) { form.dataset.sending = "0"; showError("Elige una fecha para tu cita."); return; }

  const selectedDate = new Date(date + "T00:00:00");
  const today = new Date(); today.setHours(0,0,0,0);
  const maxDateCheck = new Date(today); maxDateCheck.setDate(maxDateCheck.getDate() + 60);

  if (isNaN(selectedDate.getTime())) { form.dataset.sending = "0"; showError("La fecha no es válida. Elige una fecha de los próximos 60 días."); return; }
  if (selectedDate < today) { form.dataset.sending = "0"; showError("No puedes agendar en una fecha pasada. Elige de hoy en adelante."); return; }
  if (selectedDate > maxDateCheck) { form.dataset.sending = "0"; showError("Esa fecha está muy lejos. Solo puedes agendar hasta 60 días adelante. Elige una fecha más cercana."); return; }
  if (selectedDate.getDay() === 0) { form.dataset.sending = "0"; showError("Los domingos el salón está cerrado. Elige de lunes a sábado."); return; }
  if (!time) { form.dataset.sending = "0"; showError("Elige una hora para tu cita."); return; }

  const [h, m] = time.split(":").map(Number);
  const isSaturday = selectedDate.getDay() === 6;
  const closeHour = isSaturday ? 17 : 19;
  if (h < 10 || h >= closeHour) { form.dataset.sending = "0"; showError(`Fuera de horario. ${isSaturday ? "Sábado" : "Lunes a viernes"} atendemos de 10:00 a ${closeHour}:00.`); return; }

  if (selectedDate.getTime() === today.getTime()) {
    const nowTime = new Date();
    const nowMins = nowTime.getHours() * 60 + nowTime.getMinutes();
    const selMins = h * 60 + m;
    if (selMins <= nowMins) { form.dataset.sending = "0"; showError("Esa hora ya pasó hoy. Elige una hora más tarde."); return; }
  }

  try {
    const { data: existe, error: errCheck } = await supabaseClient.from("citas").select("id").eq("telefono", tel).eq("fecha", date).eq("hora", time).limit(1);
    if (errCheck) throw errCheck;
    if (existe && existe.length > 0) { form.dataset.sending = "0"; showError("Ya tienes una cita con ese teléfono, fecha y hora. Elige otra."); return; }
  } catch (e) { console.error(e); }

  const key = "citas_por_numero";
  let mapa = JSON.parse(localStorage.getItem(key) || "{}");
  const count = mapa[tel] || 0;
  if (count >= 2) { form.dataset.sending = "0"; showError("Este número ya tiene 2 citas registradas. Escríbenos por WhatsApp si necesitas cambiar algo."); return; }

  submitBtn.disabled = true;
  submitBtn.textContent = "Guardando...";

  try {
    const { error } = await supabaseClient.from("citas").insert([{ nombre: name, telefono: tel, servicio: service, largo: length, fecha: date, hora: time, notas: notes || null }]);
    if (error) {
      if (error.code === "23505" || /duplicate|unique/i.test(error.message || "")) {
        showError("Ese horario ya está ocupado o ya tienes una cita con ese teléfono, fecha y hora.");
      } else if (/overlap|conflict|muy cerca/i.test(error.message || "")) {
        showError("Ya hay una cita muy cerca de esa hora. Elige otra hora, por favor.");
      } else {
        showError("Error al guardar: " + error.message);
      }
      return;
    }
    mapa[tel] = count + 1;
    localStorage.setItem(key, JSON.stringify(mapa));
    const pretty = prettyDate(date);
    const message = "Hola, quiero solicitar una cita.\n" + "Nombre: " + name + "\n" + "Teléfono: " + tel + "\n" + "Servicio: " + service + "\n" + "Largo del cabello: " + length + "\n" + "Fecha: " + pretty + "\n" + "Hora: " + time + "\n" + (notes ? "Notas: " + notes : "");
    document.getElementById("doneText").textContent = "Revisamos disponibilidad para el " + pretty + " a las " + time + " y te confirmamos por WhatsApp. Si necesitas cambiar algo, escríbenos.";
    document.getElementById("doneService").textContent = service;
    document.getElementById("doneLength").textContent = length;
    document.getElementById("doneName").textContent = name;
    document.getElementById("doneWa").href = "https://wa.me/" + phoneSalon + "?text=" + encodeURIComponent(message);
    form.style.display = "none";
    doneBox.classList.add("show");
    document.getElementById("doneWa").click();
  } finally {
    form.dataset.sending = "0";
    submitBtn.disabled = false;
    submitBtn.textContent = "Solicitar cita";
    validateForm();
  }
});

document.getElementById("again").addEventListener("click", () => {
  doneBox.classList.remove("show");
  form.style.display = "block";
  form.reset();
  dateInput.min = todayStr;
  validateForm();
});

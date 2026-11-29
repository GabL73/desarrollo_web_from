const SUPABASE_URL = "https://zwmpqtcaftxlppffccla.supabase.co";
const SUPABASE_KEY = "sb_publishable_ErteiUo9UwQV-tEBx9W5aQ_O9ltHbAL";

const supabaseClient = supabase.createClient(SUPABASE_URL, SUPABASE_KEY);
window.supabaseClient = supabaseClient;

const form = document.getElementById("bookingForm");
const errorBox = document.getElementById("formError");
const done = document.getElementById("done");
const dateInput = document.getElementById("date");
const phone = "52557771239813";

const nameInput = document.getElementById("name");
const phoneInput = document.getElementById("phone");
const notesInput = document.getElementById("notes");
const submitBtn = form.querySelector(".form-submit");

// ===== BARRERA INVISIBLE: NOMBRE MAX 32 =====
nameInput.addEventListener("input", () => {
  if (nameInput.value.length > 32) {
    nameInput.value = nameInput.value.slice(0, 32);
  }
});

// ===== BARRERA INVISIBLE: TELÉFONO SOLO NÚMEROS, MAX 10 =====
phoneInput.addEventListener("input", () => {
  phoneInput.value = phoneInput.value.replace(/\D/g, "").slice(0, 10);
});

// ===== BARRERA INVISIBLE: NOTAS MAX 120 =====
notesInput.addEventListener("input", () => {
  if (notesInput.value.length > 120) {
    notesInput.value = notesInput.value.slice(0, 120);
  }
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

  const name = document.getElementById("name").value.trim();
  const telRaw = document.getElementById("phone").value.trim();
  const service = document.getElementById("service").value;
  const length = document.getElementById("hairLength").value;
  const date = dateInput.value;
  const time = document.getElementById("time").value;
  const notes = document.getElementById("notes").value.trim();

  // ===== VALIDACIONES =====

  // 1. Nombre: solo letras, mínimo 3, máximo 32
  if (!name || name.length < 3) {
    showError("❌ Escribe tu nombre completo, mínimo 3 letras.");
    return;
  }
  if (name.length > 32) {
    showError("❌ El nombre no puede tener más de 32 caracteres.");
    return;
  }
  if (!/^[a-zA-ZáéíóúÁÉÍÓÚñÑ\s]+$/.test(name)) {
    showError("❌ El nombre solo puede tener letras, sin números ni símbolos.");
    return;
  }

  // 2. Teléfono: solo números, 10 dígitos
  const tel = telRaw.replace(/\s/g, "");
  if (!tel) {
    showError("❌ Escribe tu número de celular.");
    return;
  }
  if (!/^\d+$/.test(tel)) {
    showError("❌ El teléfono solo puede tener números, sin letras.");
    return;
  }
  if (tel.length !== 10) {
    showError("❌ El teléfono debe tener 10 dígitos. Ejemplo: 55 1234 5678");
    return;
  }

  // 3. Fecha: no en el pasado, no muy a futuro
  if (!date) {
    showError("❌ Elige una fecha para tu cita.");
    return;
  }
  const selectedDate = new Date(date + "T00:00:00");
  const today = new Date();
  today.setHours(0,0,0,0);

  if (selectedDate < today) {
    showError("❌ No puedes agendar en una fecha pasada. Elige de hoy en adelante.");
    return;
  }

  const maxDate = new Date(today);
  maxDate.setDate(maxDate.getDate() + 60);
  if (selectedDate > maxDate) {
    showError("❌ Solo puedes agendar hasta 60 días adelante. Elige una fecha más cercana.");
    return;
  }

  // 4. Domingo cerrado
  if (selectedDate.getDay() === 0) {
    showError("❌ Los domingos el salón está cerrado. Elige de lunes a sábado.");
    return;
  }

  // 5. Hora dentro del horario
  if (!time) {
    showError("❌ Elige una hora para tu cita.");
    return;
  }
  const [h, m] = time.split(":").map(Number);
  const isSaturday = selectedDate.getDay() === 6;
  const openHour = 10;
  const closeHour = isSaturday ? 17 : 19;

  if (h < openHour || h >= closeHour) {
    showError(`❌ Fuera de horario. ${isSaturday ? "Sábado" : "Lunes a viernes"} atendemos de 10:00 a ${closeHour}:00.`);
    return;
  }

  // 6. Notas: máximo 120, puede tener números y símbolos
  if (notes.length > 120) {
    showError("❌ Las notas no pueden tener más de 120 caracteres.");
    return;
  }

  errorBox.classList.remove("show");

  // ===== GUARDAR EN SUPABASE =====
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

    // ===== ABRIR WHATSAPP =====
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
    done.classList.add("show");
    document.getElementById("doneWa").click();
  } finally {
    submitBtn.disabled = false;
    submitBtn.textContent = "Solicitar cita";
  }
});

document.getElementById("again").addEventListener("click", () => {
  done.classList.remove("show");
  form.style.display = "block";
  form.reset();
  dateInput.min = todayStr;
});

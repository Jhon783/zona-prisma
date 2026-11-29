import { firebaseConfig, facebookEnabled } from "./firebase-config.js?v=accounts-v2";
import { initializeApp } from "https://www.gstatic.com/firebasejs/13.4.0/firebase-app.js";
import {
  createUserWithEmailAndPassword,
  FacebookAuthProvider,
  getAuth,
  getRedirectResult,
  GoogleAuthProvider,
  linkWithCredential,
  linkWithPopup,
  linkWithRedirect,
  onAuthStateChanged,
  sendPasswordResetEmail,
  signInAnonymously,
  signInWithEmailAndPassword,
  signInWithPopup,
  signInWithRedirect,
  signOut,
  EmailAuthProvider
} from "https://www.gstatic.com/firebasejs/13.4.0/firebase-auth.js";
import {
  doc,
  getDoc,
  getFirestore,
  runTransaction,
  serverTimestamp
} from "https://www.gstatic.com/firebasejs/13.4.0/firebase-firestore.js";

const TERMS_VERSION = "1.0";
const PRIVACY_VERSION = "1.0";
const CONSENT_STORAGE_KEY = "zona-prisma-pending-consent";
const blockedNameParts = [
  "puta", "puto", "mierda", "cabron", "pendejo", "malparido",
  "fuck", "shit", "bitch", "bastard", "nazi", "hitler"
];

const gameShell = document.querySelector(".game-shell");
const gate = document.getElementById("account-gate");
const accountButton = document.getElementById("account-button");
const message = document.getElementById("account-message");
const accessPanel = document.getElementById("account-access");
const profileForm = document.getElementById("account-profile");
const profileConsent = document.getElementById("profile-consent");
const sessionPanel = document.getElementById("account-session");
const authForm = document.getElementById("account-auth-form");
const emailInput = document.getElementById("account-email");
const passwordInput = document.getElementById("account-password");
const authSubmit = document.getElementById("account-submit");
const modeToggle = document.getElementById("account-mode-toggle");
const consentPanel = document.getElementById("account-consent");
const adultConfirmation = document.getElementById("adult-confirmation");
const termsConfirmation = document.getElementById("terms-confirmation");
const ageBandInput = document.getElementById("account-age-band");
const guestButton = document.getElementById("guest-signin");
const googleButton = document.getElementById("google-signin");
const facebookButton = document.getElementById("facebook-signin");
const profileNameInput = document.getElementById("profile-display-name");
const profileAgeBandInput = document.getElementById("profile-age-band");
const profileAdultConfirmation = document.getElementById("profile-adult-confirmation");
const profileTermsConfirmation = document.getElementById("profile-terms-confirmation");
const profileRealNameInput = document.getElementById("profile-real-name");
const profileGenderInput = document.getElementById("profile-gender");
const profileCountryInput = document.getElementById("profile-country");
const profileCityInput = document.getElementById("profile-city");
const sessionName = document.getElementById("account-session-name");
const sessionNote = document.getElementById("account-session-note");
const editProfileButton = document.getElementById("account-edit-profile");
const upgradeButton = document.getElementById("account-upgrade");
const continueButton = document.getElementById("account-continue");
const signoutButton = document.getElementById("account-signout");

let authMode = "login";
let currentUser = null;
let currentProfile = null;
let pendingConsent = loadPendingConsent();
let pendingGuestProfile = false;
let suggestedGuestName = "";
let editingProfile = false;
let busy = false;

const app = initializeApp(firebaseConfig);
const auth = getAuth(app);
const db = getFirestore(app);
auth.languageCode = "es";

facebookButton.disabled = !facebookEnabled;
if (facebookEnabled) {
  document.getElementById("facebook-note").textContent = "Acceso mediante tu cuenta de Facebook.";
}

function setMessage(text, isError = false) {
  message.textContent = text;
  message.dataset.error = String(isError);
}

function showGate() {
  gate.hidden = false;
  gameShell.setAttribute("inert", "");
}

function closeGate() {
  gate.hidden = true;
  gameShell.removeAttribute("inert");
}

function setBusy(value) {
  busy = value;
  [
    authSubmit, modeToggle, guestButton, googleButton, facebookButton,
    document.getElementById("account-reset-password"),
    profileForm.querySelector('button[type="submit"]'),
    editProfileButton, upgradeButton, continueButton, signoutButton
  ].forEach((button) => {
    if (button) button.disabled = value || (button === facebookButton && !facebookEnabled);
  });
}

function describeError(error) {
  const code = error && error.code ? error.code : "";
  const messages = {
    "auth/account-exists-with-different-credential": "Ese correo ya está asociado a otro método. Inicia sesión con ese proveedor.",
    "auth/email-already-in-use": "Ese correo ya tiene una cuenta. Inicia sesión en vez de crear otra.",
    "auth/invalid-credential": "El correo o la contraseña no son correctos.",
    "auth/invalid-email": "Escribe un correo electrónico válido.",
    "auth/network-request-failed": "No se pudo conectar. Revisa tu conexión e inténtalo de nuevo.",
    "auth/popup-blocked": "El navegador bloqueó la ventana de acceso. Permite ventanas emergentes o inténtalo de nuevo.",
    "auth/popup-closed-by-user": "Se cerró la ventana de acceso antes de terminar.",
    "auth/too-many-requests": "Hubo demasiados intentos. Espera un momento antes de volver a probar.",
    "auth/unauthorized-domain": "Este dominio aún no está autorizado en Firebase Authentication.",
    "auth/weak-password": "La contraseña debe tener al menos 6 caracteres.",
    "firestore/permission-denied": "Firebase rechazó el guardado. Comprueba que las reglas de Firestore publicadas coincidan con firestore.rules.",
    "firestore/unavailable": "Firestore no está disponible en este momento. Inténtalo más tarde.",
    "already-exists": "Ese apodo ya está ocupado. Prueba con otro."
  };
  if (error && error.message === "DISPLAY_NAME_INVALID") {
    return "El apodo debe tener 3–16 letras, números o guiones bajos y no puede contener insultos evidentes.";
  }
  if (error && error.message === "DISPLAY_NAME_TAKEN") {
    return "Ese apodo ya está en uso. Elige otro.";
  }
  return messages[code] || `No se pudo completar la operación${code ? ` (${code})` : ""}.`;
}

function readConsent() {
  return {
    adultConfirmed: adultConfirmation.checked,
    termsAccepted: termsConfirmation.checked,
    ageBand: ageBandInput.value
  };
}

function validateConsent() {
  consentPanel.hidden = false;
  const consent = readConsent();
  if (!consent.adultConfirmed || !consent.termsAccepted || !consent.ageBand) {
    setMessage("Confirma que tienes 18 años o más, selecciona tu rango y acepta los textos para continuar.", true);
    consentPanel.scrollIntoView({ block: "nearest", behavior: "smooth" });
    return null;
  }
  pendingConsent = consent;
  sessionStorage.setItem(CONSENT_STORAGE_KEY, JSON.stringify(consent));
  return consent;
}

function loadPendingConsent() {
  const stored = sessionStorage.getItem(CONSENT_STORAGE_KEY);
  if (!stored) return null;
  try {
    const value = JSON.parse(stored);
    if (value && value.adultConfirmed === true && value.termsAccepted === true && typeof value.ageBand === "string") {
      return value;
    }
  } catch (error) {
    console.error("No se pudo recuperar el consentimiento temporal.", error);
    setMessage("No se pudo recuperar el consentimiento anterior. Vuelve a confirmar los datos.", true);
  }
  sessionStorage.removeItem(CONSENT_STORAGE_KEY);
  return null;
}

function clearPendingConsent() {
  pendingConsent = null;
  sessionStorage.removeItem(CONSENT_STORAGE_KEY);
}

function setAuthMode(mode) {
  authMode = mode;
  const registering = mode === "register";
  consentPanel.hidden = !registering;
  authSubmit.textContent = registering ? "Crear cuenta" : "Iniciar sesión";
  passwordInput.autocomplete = registering ? "new-password" : "current-password";
  modeToggle.textContent = registering ? "¿Ya tienes cuenta? Iniciar sesión" : "¿No tienes cuenta? Crear una";
  document.getElementById("account-title").textContent = registering ? "Crea tu cuenta" : "Entra a la partida";
  document.getElementById("account-description").textContent = registering
    ? "Elige un apodo y acepta las condiciones para crear tu perfil."
    : "Inicia sesión o prueba el juego como invitado.";
}

function showAccessPanel() {
  setAuthMode("login");
  showGate();
  accessPanel.hidden = false;
  profileForm.hidden = true;
  sessionPanel.hidden = true;
  setMessage("Inicia sesión o elige una forma de acceso.");
}

function showSessionPanel() {
  showGate();
  accessPanel.hidden = true;
  profileForm.hidden = true;
  sessionPanel.hidden = false;
  document.getElementById("account-title").textContent = "Tu cuenta";
  document.getElementById("account-description").textContent = "Administra tu perfil y tu forma de acceso.";
  sessionName.textContent = currentProfile ? currentProfile.displayName : "Perfil de jugador";
  const isGuest = currentUser && currentUser.isAnonymous;
  sessionNote.textContent = isGuest
    ? "Estás jugando como invitado. Vincula Google o un correo para proteger el acceso a tu progreso."
    : "Tu cuenta está conectada. Puedes editar tu perfil o cerrar sesión.";
  upgradeButton.hidden = !isGuest;
  setMessage("");
}

function showProfileForm(editing = false) {
  editingProfile = editing;
  accessPanel.hidden = true;
  sessionPanel.hidden = true;
  profileForm.hidden = false;
  showGate();
  const existing = editing ? currentProfile : null;
  const profileIsCurrent = existing
    && existing.termsVersion === TERMS_VERSION
    && existing.privacyVersion === PRIVACY_VERSION;

  profileNameInput.value = existing ? existing.displayName : suggestedGuestName;
  profileAgeBandInput.value = existing
    ? existing.ageBand
    : (pendingConsent ? pendingConsent.ageBand : "");
  profileRealNameInput.value = existing ? existing.realName || "" : "";
  profileGenderInput.value = existing ? existing.gender || "" : "";
  profileCountryInput.value = existing ? existing.country || "" : "";
  profileCityInput.value = existing ? existing.city || "" : "";
  const needsConsent = !profileIsCurrent;
  profileConsent.hidden = !needsConsent;
  profileAdultConfirmation.required = needsConsent;
  profileTermsConfirmation.required = needsConsent;
  profileAdultConfirmation.checked = Boolean(pendingConsent && pendingConsent.adultConfirmed);
  profileTermsConfirmation.checked = Boolean(pendingConsent && pendingConsent.termsAccepted);
  document.getElementById("account-title").textContent = editing ? "Edita tu perfil" : "Completa tu perfil";
  document.getElementById("account-description").textContent = "El apodo será tu nombre de jugador. Los demás datos son opcionales, excepto el rango de edad.";
  setMessage(editing ? "Los cambios se guardarán en tu perfil." : "Completa los datos obligatorios para entrar al juego.");
}

function showAuthenticatedUser(profile) {
  currentProfile = profile;
  accountButton.textContent = profile.displayName;
  accountButton.hidden = false;
  document.dispatchEvent(new CustomEvent("zona-prisma:profile", {
    detail: { displayName: profile.displayName }
  }));
  closeGate();
  clearPendingConsent();
}

function normalizeDisplayName(value) {
  const displayName = value.trim();
  if (!/^[A-Za-z0-9_]{3,16}$/.test(displayName)) {
    throw new Error("DISPLAY_NAME_INVALID");
  }
  const key = displayName.toLowerCase();
  if (blockedNameParts.some((part) => key.includes(part))) {
    throw new Error("DISPLAY_NAME_INVALID");
  }
  return { displayName, key };
}

async function saveProfile(user, formData) {
  const { displayName, key } = normalizeDisplayName(formData.displayName);
  const profileRef = doc(db, "users", user.uid);
  const newNameRef = doc(db, "usernames", key);
  const savedProfile = await runTransaction(db, async (transaction) => {
    const profileSnapshot = await transaction.get(profileRef);
    const reservationSnapshot = await transaction.get(newNameRef);
    const existing = profileSnapshot.exists() ? profileSnapshot.data() : null;
    let oldNameRef = null;
    let oldNameSnapshot = null;

    if (reservationSnapshot.exists() && reservationSnapshot.data().uid !== user.uid) {
      throw new Error("DISPLAY_NAME_TAKEN");
    }
    if (existing && existing.usernameKey && existing.usernameKey !== key) {
      oldNameRef = doc(db, "usernames", existing.usernameKey);
      oldNameSnapshot = await transaction.get(oldNameRef);
    }

    const consentNeedsRefresh = !existing
      || existing.termsVersion !== TERMS_VERSION
      || existing.privacyVersion !== PRIVACY_VERSION;
    const updatedProfile = {
      displayName,
      usernameKey: key,
      ageBand: formData.ageBand,
      adultConfirmed: true,
      isGuest: user.isAnonymous,
      termsVersion: TERMS_VERSION,
      privacyVersion: PRIVACY_VERSION,
      termsAcceptedAt: consentNeedsRefresh ? serverTimestamp() : existing.termsAcceptedAt,
      privacyAcceptedAt: consentNeedsRefresh ? serverTimestamp() : existing.privacyAcceptedAt,
      createdAt: existing ? existing.createdAt : serverTimestamp(),
      updatedAt: serverTimestamp()
    };

    ["realName", "gender", "country", "city"].forEach((field) => {
      const value = formData[field] ? formData[field].trim() : "";
      if (value) updatedProfile[field] = value;
    });

    transaction.set(newNameRef, { uid: user.uid, displayName });
    if (oldNameRef && oldNameSnapshot && oldNameSnapshot.exists() && oldNameSnapshot.data().uid === user.uid) {
      transaction.delete(oldNameRef);
    }
    transaction.set(profileRef, updatedProfile);
    return updatedProfile;
  });
  return savedProfile;
}

function profileDataFromForm() {
  return {
    displayName: profileNameInput.value,
    ageBand: profileAgeBandInput.value,
    realName: profileRealNameInput.value,
    gender: profileGenderInput.value,
    country: profileCountryInput.value,
    city: profileCityInput.value
  };
}

async function updateLinkedProfile(user) {
  const snapshot = await getDoc(doc(db, "users", user.uid));
  if (!snapshot.exists()) return;
  const existing = snapshot.data();
  currentProfile = existing;
  const updated = await saveProfile(user, existing);
  showAuthenticatedUser(updated);
}

async function handleAuthenticatedUser(user) {
  currentUser = user;
  if (!user) {
    currentProfile = null;
    accountButton.hidden = true;
    setAuthMode("login");
    showAccessPanel();
    return;
  }

  accountButton.hidden = true;
  showGate();
  try {
    const profileSnapshot = await getDoc(doc(db, "users", user.uid));
    if (profileSnapshot.exists()) {
      const profile = profileSnapshot.data();
      if (profile.termsVersion === TERMS_VERSION && profile.privacyVersion === PRIVACY_VERSION) {
        if (profile.isGuest !== user.isAnonymous) {
          currentProfile = profile;
          const synchronizedProfile = await saveProfile(user, profile);
          showAuthenticatedUser(synchronizedProfile);
        } else {
          showAuthenticatedUser(profile);
        }
        return;
      }
      currentProfile = profile;
      pendingConsent = null;
      showProfileForm(true);
      profileConsent.hidden = false;
      return;
    }

    currentProfile = null;
    if (pendingGuestProfile) return;
    const storedConsent = pendingConsent || loadPendingConsent();
    if (storedConsent) {
      pendingConsent = storedConsent;
      ageBandInput.value = storedConsent.ageBand;
      adultConfirmation.checked = true;
      termsConfirmation.checked = true;
    }
    showProfileForm(false);
  } catch (error) {
    setMessage(describeError(error), true);
    showGate();
  }
}

async function finishGuestSignIn() {
  const consent = validateConsent();
  if (!consent) return;
  pendingConsent = { ...consent, source: "guest" };
  sessionStorage.setItem(CONSENT_STORAGE_KEY, JSON.stringify(pendingConsent));
  suggestedGuestName = `Invitado_${Math.random().toString(36).slice(2, 7).toUpperCase()}`;
  pendingGuestProfile = true;
  setBusy(true);
  setMessage("Creando una sesión de invitado…");
  try {
    const result = await signInAnonymously(auth);
    const profile = await saveProfile(result.user, {
      displayName: suggestedGuestName,
      ageBand: consent.ageBand
    });
    pendingGuestProfile = false;
    currentUser = result.user;
    showAuthenticatedUser(profile);
  } catch (error) {
    pendingGuestProfile = false;
    setMessage(describeError(error), true);
    if (auth.currentUser) showProfileForm(false);
  } finally {
    setBusy(false);
  }
}

async function signInWithProvider(providerName) {
  const consent = validateConsent();
  if (!consent) return;
  pendingConsent = { ...consent, source: providerName };
  sessionStorage.setItem(CONSENT_STORAGE_KEY, JSON.stringify(pendingConsent));
  const provider = providerName === "google" ? new GoogleAuthProvider() : new FacebookAuthProvider();
  if (providerName === "google") provider.setCustomParameters({ prompt: "select_account" });
  setBusy(true);
  setMessage("Abriendo el acceso seguro…");
  try {
    const isLinkingGuest = auth.currentUser && auth.currentUser.isAnonymous;
    if (window.matchMedia("(max-width: 760px)").matches) {
      if (isLinkingGuest) {
        await linkWithRedirect(auth.currentUser, provider);
      } else {
        await signInWithRedirect(auth, provider);
      }
      return;
    }
    const result = isLinkingGuest
      ? await linkWithPopup(auth.currentUser, provider)
      : await signInWithPopup(auth, provider);
    if (isLinkingGuest) await updateLinkedProfile(result.user);
  } catch (error) {
    setMessage(describeError(error), true);
  } finally {
    setBusy(false);
  }
}

authForm.addEventListener("submit", async (event) => {
  event.preventDefault();
  if (busy) return;
  const email = emailInput.value.trim();
  const password = passwordInput.value;
  const registering = authMode === "register";

  try {
    if (registering) {
      if (!validateConsent()) return;
      if (auth.currentUser && auth.currentUser.isAnonymous) {
        setBusy(true);
        setMessage("Vinculando tu cuenta y conservando el progreso…");
        const credential = EmailAuthProvider.credential(email, password);
        const result = await linkWithCredential(auth.currentUser, credential);
        await updateLinkedProfile(result.user);
        setMessage("Cuenta vinculada. Tu progreso de invitado se conserva.");
        return;
      }
      pendingConsent = { ...readConsent(), source: "email" };
      sessionStorage.setItem(CONSENT_STORAGE_KEY, JSON.stringify(pendingConsent));
      setBusy(true);
      setMessage("Creando la cuenta…");
      await createUserWithEmailAndPassword(auth, email, password);
      return;
    }

    setBusy(true);
    setMessage("Iniciando sesión…");
    await signInWithEmailAndPassword(auth, email, password);
  } catch (error) {
    setMessage(describeError(error), true);
  } finally {
    setBusy(false);
  }
});

profileForm.addEventListener("submit", async (event) => {
  event.preventDefault();
  if (busy || !currentUser) return;
  if (!profileForm.reportValidity()) return;
  if (!editingProfile && (!profileAdultConfirmation.checked || !profileTermsConfirmation.checked)) {
    setMessage("Confirma que tienes 18 años o más y acepta los términos y la política.", true);
    return;
  }
  if (editingProfile && !profileConsent.hidden
      && (!profileAdultConfirmation.checked || !profileTermsConfirmation.checked)) {
    setMessage("Para actualizar las condiciones, confirma la edad y acepta los textos vigentes.", true);
    return;
  }

  setBusy(true);
  setMessage("Guardando tu perfil de forma segura…");
  try {
    const profile = await saveProfile(currentUser, profileDataFromForm());
    currentProfile = profile;
    showAuthenticatedUser(profile);
  } catch (error) {
    setMessage(describeError(error), true);
  } finally {
    setBusy(false);
  }
});

modeToggle.addEventListener("click", () => {
  if (busy) return;
  setAuthMode(authMode === "login" ? "register" : "login");
  setMessage(authMode === "register" ? "Completa los datos y acepta las condiciones." : "Inicia sesión con tu cuenta.");
});

guestButton.addEventListener("click", finishGuestSignIn);
googleButton.addEventListener("click", () => signInWithProvider("google"));
facebookButton.addEventListener("click", () => signInWithProvider("facebook"));

document.getElementById("account-reset-password").addEventListener("click", async () => {
  const email = emailInput.value.trim();
  if (!email) {
    setMessage("Escribe tu correo para enviarte el enlace de recuperación.", true);
    emailInput.focus();
    return;
  }
  try {
    await sendPasswordResetEmail(auth, email);
    setMessage("Si existe una cuenta con ese correo, recibirás instrucciones para restablecer la contraseña.");
  } catch (error) {
    setMessage(describeError(error), true);
  }
});

accountButton.addEventListener("click", showSessionPanel);
editProfileButton.addEventListener("click", () => showProfileForm(true));
upgradeButton.addEventListener("click", () => {
  setAuthMode("register");
  if (currentProfile) {
    ageBandInput.value = currentProfile.ageBand;
    adultConfirmation.checked = true;
    termsConfirmation.checked = true;
  }
  showGate();
  sessionPanel.hidden = true;
  accessPanel.hidden = false;
  profileForm.hidden = true;
  setMessage("Vincula correo o Google para proteger tu progreso.");
});
continueButton.addEventListener("click", closeGate);

signoutButton.addEventListener("click", async () => {
  setBusy(true);
  setMessage("Cerrando sesión…");
  try {
    await signOut(auth);
  } catch (error) {
    setMessage(describeError(error), true);
  } finally {
    setBusy(false);
  }
});

getRedirectResult(auth)
  .then(async (result) => {
    if (!result || !result.user || result.user.isAnonymous) return;
    const snapshot = await getDoc(doc(db, "users", result.user.uid));
    if (snapshot.exists() && snapshot.data().isGuest) {
      await updateLinkedProfile(result.user);
    }
  })
  .catch((error) => {
    setMessage(describeError(error), true);
  });

onAuthStateChanged(auth, (user) => {
  void handleAuthenticatedUser(user);
});

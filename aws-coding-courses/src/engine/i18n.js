// Interface language for the course sites.
//
// Most courses are English only (course.languages is unset), and then nothing
// here changes what they show. A bilingual course (Tech Spanish ↔ Tech English)
// sets course.languages = ['es', 'en'], gets a language switch in the header,
// and writes any text that differs by language with both(en, es):
//
//   title: both('Git and everyday development', 'Git y el día a día del desarrollo')
//
// Tech Portuguese ↔ Tech English does the same with course.languages =
// ['pt', 'en'] and bothPt(en, pt) (Brazilian Portuguese). A both() value is
// an object with one key per language, so everything below works for any pair.
//
// localize(course, lang) swaps each both() for the chosen text. The interface's
// own words (buttons, labels, messages) live in STRINGS below; t('key') reads
// them in the current language and falls back to English. A course can reword
// any of them for itself with course.labels = { key: both(en, es) }.
import React, { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';

// Marks a both() value, so real data with en/es keys (glossary examples) is never mistaken for one
export const I18N = Symbol.for('studyhub.i18n');

/** Text that differs by interface language (English and Spanish). */
export const both = (en, es) => ({ [I18N]: true, en, es });
/** The same for a course in English and Brazilian Portuguese (Tech Portuguese ↔ Tech English). */
export const bothPt = (en, pt) => ({ [I18N]: true, en, pt });
export const isBoth = (v) => !!(v && typeof v === 'object' && v[I18N]);

/** The languages a both() value is written in, English first (['en', 'es'] or ['en', 'pt']). */
export const langsOf = (v) => (isBoth(v) ? Object.keys(v) : []);

/** Every language any both() inside this value is written in (deeply), English first. */
export const languagesIn = (value, out = new Set()) => {
  if (isBoth(value)) for (const l of langsOf(value)) { out.add(l); languagesIn(value[l], out); }
  else if (Array.isArray(value)) value.forEach((v) => languagesIn(v, out));
  else if (value && typeof value === 'object' && Object.getPrototypeOf(value) === Object.prototype) Object.values(value).forEach((v) => languagesIn(v, out));
  return [...out].sort((a, b) => (a === 'en' ? -1 : b === 'en' ? 1 : 0));
};

/** The text of a both() value in this language (English if missing); anything else as is. */
export const pick = (v, lang) => (isBoth(v) ? (v[lang] ?? v.en ?? v[langsOf(v).find((l) => v[l] != null)]) : v);

/**
 * Joins Markdown parts (plain text or both()) into one both(), a blank line
 * between parts, in every language the parts are written in (English and
 * Spanish when none of them is a both()).
 */
export const join = (...parts) => {
  const kept = parts.filter((p) => p !== null && p !== undefined && p !== '');
  const langs = languagesIn(kept);
  const out = { [I18N]: true };
  for (const l of langs.length ? langs : ['en', 'es']) out[l] = kept.map((p) => pick(p, l)).join('\n\n');
  return out;
};

const isPlain = (v) => v !== null && typeof v === 'object' && (Object.getPrototypeOf(v) === Object.prototype || Array.isArray(v));

/** A copy of a course object with every both() resolved; functions and other values untouched. */
export const localize = (value, lang) => {
  if (isBoth(value)) return localize(pick(value, lang), lang);
  if (Array.isArray(value)) return value.map((v) => localize(v, lang));
  if (!isPlain(value)) return value;
  const out = {};
  for (const [k, v] of Object.entries(value)) out[k] = localize(v, lang);
  return out;
};

// ---------- the interface's own words ----------
// Functions take the values shown in their comment. English must stay exactly
// what the English-only courses show today.
export const STRINGS = {
  en: {
    // header and footer
    'nav.tutorials': 'Tutorials',
    'nav.hub': 'Study Hub',
    'nav.hubHome': 'Level Up Study Hub home',
    'nav.backToTop': 'Back to top',
    'nav.signIn': 'Sign in',
    'nav.signOut': 'Sign out',
    'nav.language': 'Language',
    'footer.moreCourses': 'More courses',
    'footer.games': 'Certification games',
    'footer.comingSoon': 'coming soon',
    'footer.allHub': 'All of Level Up Study Hub',
    'footer.devAssociate': 'Developer Associate',
    'footer.cloudPractitioner': 'Cloud Practitioner',
    'footer.fine': (year) => `© ${year} Nico Tek Solutions. Not affiliated with Amazon Web Services. AWS is a trademark of Amazon.com, Inc.`,
    'app.backTo': (title) => `← Back to ${title}`,
    'app.dismiss': 'Dismiss',
    'app.checkingSignIn': 'Checking sign-in…',
    'app.notFoundTitle': "That page isn't here",
    'app.notFoundLink': (title) => `Go to ${title}`,
    'app.pageNotFound': (title) => `Page not found · ${title}`,
    'app.checkoutCancelled': 'Checkout cancelled. Nothing was charged.',
    'app.unlocking': 'Thank you! Unlocking your course…',
    'app.unlocked': (language) => `Unlocked. Every ${language} tutorial is open to you. Enjoy!`,
    'app.unlockSlow': 'Thank you! It can take a minute to unlock: refresh this page shortly.',
    'promo.deal': (single, pro) => `${single}% off the first payment of every course, ${pro}% off Pro`,
    'promo.until': (ends) => `until ${ends}.`,
    'promo.starts': (starts) => `starts ${starts}:`,
    'promo.oneWeek': 'for one week.',
    'promo.seePrices': 'See prices',

    // course home
    'home.continue': 'Continue where you left off',
    'home.startFree': 'Start free',
    'home.seeInside': "See what's inside",
    'home.outcomes': 'By the end, you can',
    'home.tutorials': 'The tutorials',
    'home.tutorialsLede': 'Each one starts with a task someone really gets asked to do at work. Read a little, try it in the practice terminal, check yourself, then build it for real on your own AWS account.',
    'home.free': 'Free',
    'home.locked': '🔒 In the full course',
    'home.finished': '✓ Finished',
    'home.stepsDone': (done, total) => `${done} of ${total} steps`,
    'home.fullCourse': 'The full course',
    'home.haveAccess': 'You have the full course.',
    'home.manageHint': 'Switch between monthly and yearly, update your card, see invoices or cancel in Manage billing.',
    'home.questions': 'Questions',

    // tutorial page
    'unit.name': 'Tutorial',
    'tut.beforeBegin': 'Before you begin',
    'tut.whatYouDo': "What you'll do",
    'tut.step': 'Step',
    'tut.situation': 'The situation',
    'tut.stepsDone': (done, total) => `${done} of ${total} steps done`,
    'tut.finished': '🎉 Tutorial finished',
    'tut.upNext': (title) => `Up next: ${title}.`,
    'tut.wholeCourse': "That's the whole course. Well done.",
    'tut.meta': (unit, number, level, hours) => `${unit} ${number} · ${level} · ~${hours} h`,

    // steps
    'kind.read': 'Read',
    'kind.try': 'Try it',
    'kind.quiz': 'Check',
    'kind.cards': 'Flashcards',
    'kind.build': 'Build it',
    'kind.register': 'Register',
    'kind.rewrite': 'Write it',
    'kind.scenario': 'Troubleshoot',
    'kind.spot': 'Check the AI',
    'kind.answer': 'Work it out',
    'step.minutes': (n) => `${n} min`,
    'step.doneNext': (label) => `Done, next: ${label}`,
    'step.markDone': 'Mark as done',
    'step.next': (label) => `Next: ${label}`,
    'step.skipTo': (label) => `Skip to: ${label}`,
    'step.sources': 'Sources:',
    'step.read': (date) => `read ${date}`,

    // flashcards
    'cards.deckFinished': 'Deck finished:',
    'cards.allCards': (n) => `all ${n} cards.`,
    'cards.again': 'Go through them again',
    'cards.known': (known, total) => `${known} of ${total} known`,
    'cards.showQuestion': 'Show the question',
    'cards.showAnswer': 'Show the answer',
    'cards.answer': 'Answer',
    'cards.question': 'Question',
    'cards.tap': 'Tap to flip',
    'cards.hint': 'Hint',
    'cards.hintLabel': (hint) => `Hint: ${hint}`,
    'cards.notYet': 'Again',
    'cards.gotIt': 'Got it',
    // card chips with a name of their own (other tags show as written)
    'cards.tag.en-es': 'English → Spanish',
    'cards.tag.es-en': 'Spanish → English',
    'cards.tag.en-pt': 'English → Portuguese',
    'cards.tag.pt-en': 'Portuguese → English',

    // quiz
    'quiz.correct': 'Correct.',
    'quiz.wrong': 'Not quite.',
    'quiz.score': 'You got',
    'quiz.of': (score, total) => `${score} of ${total}`,
    'quiz.best': (best) => ` (your best: ${best})`,
    'quiz.retry': 'Try again',

    // register step: formal, with the team, or slang
    'register.formal': 'Formal document',
    'register.team': 'With the team',
    'register.slang': 'Slang',
    'register.question': 'Where does this fit best?',

    // rewrite step
    'rewrite.yourText': 'Your text',
    'rewrite.placeholder': 'Write here…',
    'rewrite.check': 'Check my text',
    'rewrite.showModel': 'Show a model answer',
    'rewrite.hideModel': 'Hide the model answer',
    'rewrite.model': 'One good answer',
    'rewrite.passed': 'Every key term is there. Now compare your text with the model answer.',
    'rewrite.howChecked': 'How this is checked: the check looks for the key terms, the words to avoid and the length. It can\'t judge grammar, tone or whether your text reads well, so when it passes, compare your text with the model answer.',
    'rewrite.missing': 'Still missing:',
    'rewrite.avoid': 'Change this:',
    'rewrite.tooShort': (n) => `Write at least ${n} words.`,
    'rewrite.source': 'Original',

    // scenario step: a troubleshooting ticket
    'scenario.ticket': 'The ticket',
    'scenario.howItWorks': 'Pick what you would do next. A wrong turn explains itself and you try again. Nothing here touches your computer.',
    'scenario.what': 'What do you do next?',
    'scenario.you': 'You:',
    'scenario.notThis': 'Not this one:',
    'scenario.solved': (moves, wrong) => `Ticket solved in ${moves} ${moves === 1 ? 'move' : 'moves'}${wrong ? `, after ${wrong} wrong ${wrong === 1 ? 'turn' : 'turns'}` : ', with no wrong turns'}.`,
    'scenario.again': 'Work the ticket again',
    'scenario.retryEnd': 'This ending is not the fix. Start the ticket again and try another way.',
    'scenario.retry': 'Start the ticket again',

    // spot step: check what the AI gave you
    'spot.source': 'The AI\'s answer (written in advance for this lesson, not a live AI)',
    'spot.how': 'Mark every line that is wrong, then check. Lines that are fine stay unmarked.',
    'spot.howReasons': 'Mark every line that is wrong and choose why, then check. Lines that are fine stay unmarked.',
    'spot.mark': 'Mark as wrong',
    'spot.marked': 'Marked wrong',
    'spot.line': (n) => `(line ${n})`,
    'spot.why': 'Why is it wrong?',
    'spot.chooseReason': 'Choose a reason…',
    'spot.check': 'Check my marks',
    'spot.passed': 'You caught every mistake, for the right reasons.',
    'spot.missed': (n) => (n === 1 ? '1 wrong line is still unmarked.' : `${n} wrong lines are still unmarked.`),
    'spot.extra': (n) => (n === 1 ? '1 line you marked is fine.' : `${n} lines you marked are fine.`),
    'spot.noReason': (n) => (n === 1 ? 'Choose a reason for 1 marked line.' : `Choose a reason for ${n} marked lines.`),
    'spot.wrongReason': (n) => (n === 1 ? '1 line is wrong for a different reason than the one you chose.' : `${n} lines are wrong for a different reason than the ones you chose.`),
    'spot.reveal': 'Show the answer',
    'spot.revealed': 'Here are the mistakes and why. Try it again without the answer to finish the step.',
    'spot.again': 'Try again',

    // answer step: type a number or a short value
    'answer.check': 'Check',
    'answer.placeholderNumber': 'A number',
    'answer.placeholderText': 'Your answer',
    'answer.wrong': 'Not quite. Work it out again.',
    'answer.notNumber': 'Type a number, like 1250 or 12.5.',
    'answer.reveal': 'Show the answer',
    'answer.is': (value) => `The answer is ${value}.`,

    // unlock card
    'unlock.signInNote': 'Sign in or create a free account, then come back here to unlock the course.',
    'unlock.soon': 'Purchases open very soon. The free tutorials are ready now.',
    'unlock.failed': 'Checkout could not start. Please try again in a minute.',
    'unlock.sale': (label, percent, ends) => `${label}: ${percent}% off until ${ends}`,
    'unlock.billing': 'Billing period',
    'unlock.monthly': 'Monthly',
    'unlock.yearly': 'Yearly',
    'unlock.save': (percent) => `save ${percent}%`,
    'unlock.perMonth': 'per month',
    'unlock.perYear': 'per year',
    'unlock.firstMonth': 'first month',
    'unlock.firstYear': 'first year',
    'unlock.allTutorials': (count, titles) => `All ${count} tutorials, including ${titles}`,
    'unlock.everyTask': 'Every practice task, quiz and flashcard deck',
    'unlock.project': 'The real-AWS project at the end of each tutorial, for your GitHub portfolio',
    'unlock.progress': 'Progress saved to your Study Hub account, signed in on up to 3 devices',
    'unlock.renews': 'Renews automatically; cancel anytime in Manage billing',
    'unlock.opening': 'Opening secure checkout…',
    'unlock.unlock': (title) => `Unlock ${title}`,
    'unlock.signInToUnlock': 'Sign in to unlock',
    'unlock.orPro': 'Or get Pro: every course and every certification game',
    'unlock.proTrial': (days) => `${days}-day free trial if you have never had Pro (card required; you are charged when the trial ends unless you cancel).`,
    'unlock.getPro': 'Get Pro',
    'unlock.otherSignIn': 'This is already on for your email under your other sign-in. Sign out, then sign in the other way (for example with Google).',
    'unlock.fine': 'Subscriptions renew automatically at the price shown until you cancel. Cancel anytime in Manage billing. Secure payment through Stripe. Maryland and DC buyers: sales tax is added at checkout and on each renewal. Prices shown do not include it. One sign-in works across every Level Up Study Hub site.',
    'unlock.fineSale': ' The sale discount is applied at checkout automatically and covers the first payment.',
    'unlock.terms': 'Terms',
    'unlock.privacy': 'Privacy',
    'billing.manage': 'Manage billing',
    'billing.opening': 'Opening billing…',
    'billing.none': 'This account has no billing to manage: nothing on it was bought through Stripe.',
    'billing.failed': 'Billing could not open. Please try again in a minute.',
    'billing.given': 'It was given to this account, not bought, so there is no billing to manage.',

    // code blocks
    'code.copy': 'Copy',
    'code.copied': 'Copied',
    'code.run': '▶ Run',
    // sign-in screens (messages from the sign-in service itself stay in English)
    'auth.usernameRequired': 'Username is required',
    'auth.usernameShort': 'Username must be at least 3 characters',
    'auth.emailRequired': 'Email is required',
    'auth.emailInvalid': 'Please enter a valid email address',
    'auth.passwordRequired': 'Password is required',
    'auth.passwordShort': 'Password must be at least 6 characters',
    'auth.passwordsDiffer': 'Passwords do not match',
    'auth.failed': 'Authentication failed',
    'auth.welcomeBack': 'Welcome Back',
    'auth.createAccount': 'Create Account',
    'auth.signInLede': 'Sign in to sync your progress across devices',
    'auth.signedOutDeviceLimit': 'You were signed out on this browser because your account signed in on another device. An account can stay signed in on up to 3 devices.',
    'auth.signUpLede': 'Sign up to save your progress and achievements',
    'auth.googleSignIn': 'Sign in with Google',
    'auth.googleSignUp': 'Sign up with Google',
    'auth.or': 'or',
    'auth.username': 'Username',
    'auth.usernamePlaceholder': 'Enter your username',
    'auth.email': 'Email',
    'auth.emailHint': 'Required for account verification',
    'auth.password': 'Password',
    'auth.passwordPlaceholder': 'Enter your password',
    'auth.hidePassword': 'Hide password',
    'auth.showPassword': 'Show password',
    'auth.forgot': 'Forgot password?',
    'auth.confirmPassword': 'Confirm Password',
    'auth.confirmPlaceholder': 'Confirm your password',
    'auth.signInButton': 'Sign In',
    'auth.signUpButton': 'Sign Up',
    'auth.noAccount': "Don't have an account?",
    'auth.haveAccount': 'Already have an account?',
    'auth.guest': 'Try It Free — No Account Needed',
    'auth.guestHint': 'Preview the first domain and flashcard deck. Progress saves on this device.',
    'reset.title': 'Reset Password',
    'reset.requestLede': "Enter your account's email and we'll send you a reset code",
    'reset.confirmLede': 'Enter the code from the email and choose a new password',
    'reset.codeMissing': 'Enter the code from the email',
    'reset.send': 'Send Reset Code',
    'reset.code': 'Code from the email',
    'reset.newPassword': 'New password',
    'reset.newPlaceholder': 'At least 6 characters',
    'reset.confirm': 'Confirm new password',
    'reset.confirmPlaceholder': 'Type it again',
    'reset.save': 'Save New Password',
    'reset.remembered': 'Remembered it?',
    'reset.back': 'Back to Sign In',
  },

  es: {
    'nav.tutorials': 'Tutoriales',
    'nav.hub': 'Study Hub',
    'nav.hubHome': 'Inicio de Level Up Study Hub',
    'nav.backToTop': 'Volver arriba',
    'nav.signIn': 'Iniciar sesión',
    'nav.signOut': 'Cerrar sesión',
    'nav.language': 'Idioma',
    'footer.moreCourses': 'Más cursos',
    'footer.games': 'Juegos de certificación',
    'footer.comingSoon': 'muy pronto',
    'footer.allHub': 'Todo Level Up Study Hub',
    'footer.devAssociate': 'Developer Associate',
    'footer.cloudPractitioner': 'Cloud Practitioner',
    'footer.fine': (year) => `© ${year} Nico Tek Solutions. Sin relación con Amazon Web Services. AWS es una marca comercial de Amazon.com, Inc.`,
    'app.backTo': (title) => `← Volver a ${title}`,
    'app.dismiss': 'Cerrar',
    'app.checkingSignIn': 'Comprobando la sesión…',
    'app.notFoundTitle': 'Esta página no existe',
    'app.notFoundLink': (title) => `Ir a ${title}`,
    'app.pageNotFound': (title) => `Página no encontrada · ${title}`,
    'app.checkoutCancelled': 'Pago cancelado. No se cobró nada.',
    'app.unlocking': '¡Gracias! Desbloqueando tu curso…',
    'app.unlocked': (language) => `Desbloqueado. Ya puedes abrir todos los tutoriales de ${language}. ¡Disfrútalo!`,
    'app.unlockSlow': '¡Gracias! El desbloqueo puede tardar un minuto: recarga la página en un momento.',
    'promo.deal': (single, pro) => `${single}% de descuento en el primer pago de cada curso, ${pro}% en Pro`,
    'promo.until': (ends) => `hasta el ${ends}.`,
    'promo.starts': (starts) => `empieza el ${starts}:`,
    'promo.oneWeek': 'durante una semana.',
    'promo.seePrices': 'Ver precios',

    'home.continue': 'Seguir donde lo dejaste',
    'home.startFree': 'Empezar gratis',
    'home.seeInside': 'Ver el contenido',
    'home.outcomes': 'Al terminar, podrás',
    'home.tutorials': 'Los tutoriales',
    'home.tutorialsLede': 'Cada uno parte de una tarea que de verdad te piden en el trabajo. Lee un poco, pruébalo en la terminal de práctica, compruébalo y luego constrúyelo de verdad en tu propia cuenta de AWS.',
    'home.free': 'Gratis',
    'home.locked': '🔒 En el curso completo',
    'home.finished': '✓ Terminado',
    'home.stepsDone': (done, total) => `${done} de ${total} pasos`,
    'home.fullCourse': 'El curso completo',
    'home.haveAccess': 'Tienes el curso completo.',
    'home.manageHint': 'Cambia entre mensual y anual, actualiza tu tarjeta, consulta tus facturas o cancela en «Gestionar facturación».',
    'home.questions': 'Preguntas',

    'unit.name': 'Tutorial',
    'tut.beforeBegin': 'Antes de empezar',
    'tut.whatYouDo': 'Qué vas a hacer',
    'tut.step': 'Paso',
    'tut.situation': 'La situación',
    'tut.stepsDone': (done, total) => `${done} de ${total} pasos hechos`,
    'tut.finished': '🎉 Tutorial terminado',
    'tut.upNext': (title) => `Lo siguiente: ${title}.`,
    'tut.wholeCourse': 'Ese es el curso completo. ¡Muy bien hecho!',
    'tut.meta': (unit, number, level, hours) => `${unit} ${number} · ${level} · ~${hours} h`,

    'kind.read': 'Lectura',
    'kind.try': 'Práctica',
    'kind.quiz': 'Comprueba',
    'kind.cards': 'Tarjetas',
    'kind.build': 'Constrúyelo',
    'kind.register': 'Registro',
    'kind.rewrite': 'Escríbelo',
    'kind.scenario': 'Resuélvelo',
    'kind.spot': 'Revisa la IA',
    'kind.answer': 'Calcúlalo',
    'step.minutes': (n) => `${n} min`,
    'step.doneNext': (label) => `Hecho, siguiente: ${label}`,
    'step.markDone': 'Marcar como hecho',
    'step.next': (label) => `Siguiente: ${label}`,
    'step.skipTo': (label) => `Saltar a: ${label}`,
    'step.sources': 'Fuentes:',
    'step.read': (date) => `consultada el ${date}`,

    'cards.deckFinished': 'Mazo terminado:',
    'cards.allCards': (n) => `las ${n} tarjetas.`,
    'cards.again': 'Repasarlas otra vez',
    'cards.known': (known, total) => `${known} de ${total} sabidas`,
    'cards.showQuestion': 'Ver la pregunta',
    'cards.showAnswer': 'Ver la respuesta',
    'cards.answer': 'Respuesta',
    'cards.question': 'Pregunta',
    'cards.tap': 'Toca para girar',
    'cards.hint': 'Pista',
    'cards.hintLabel': (hint) => `Pista: ${hint}`,
    'cards.notYet': 'Otra vez',
    'cards.gotIt': 'La sé',
    'cards.tag.en-es': 'Inglés → español',
    'cards.tag.es-en': 'Español → inglés',
    'cards.tag.en-pt': 'Inglés → portugués',
    'cards.tag.pt-en': 'Portugués → inglés',

    'quiz.correct': 'Correcto.',
    'quiz.wrong': 'No exactamente.',
    'quiz.score': 'Acertaste',
    'quiz.of': (score, total) => `${score} de ${total}`,
    'quiz.best': (best) => ` (tu mejor resultado: ${best})`,
    'quiz.retry': 'Intentar de nuevo',

    'register.formal': 'Documento formal',
    'register.team': 'Con el equipo',
    'register.slang': 'Jerga',
    'register.question': '¿Dónde encaja mejor?',

    'rewrite.yourText': 'Tu texto',
    'rewrite.placeholder': 'Escribe aquí…',
    'rewrite.check': 'Revisar mi texto',
    'rewrite.showModel': 'Ver una respuesta modelo',
    'rewrite.hideModel': 'Ocultar la respuesta modelo',
    'rewrite.model': 'Una buena respuesta',
    'rewrite.passed': 'Están todos los términos clave. Ahora compara tu texto con la respuesta modelo.',
    'rewrite.howChecked': 'Cómo se revisa: la revisión busca los términos clave, las palabras que conviene evitar y la extensión. No puede juzgar la gramática, el tono ni si el texto se lee bien, así que, cuando pase la revisión, compáralo con la respuesta modelo.',
    'rewrite.missing': 'Todavía falta:',
    'rewrite.avoid': 'Cambia esto:',
    'rewrite.tooShort': (n) => `Escribe al menos ${n} palabras.`,
    'rewrite.source': 'Original',

    'scenario.ticket': 'El ticket',
    'scenario.howItWorks': 'Elige qué harías a continuación. Un paso equivocado explica por qué y vuelves a intentarlo. Nada de esto toca tu computadora.',
    'scenario.what': '¿Qué haces ahora?',
    'scenario.you': 'Tú:',
    'scenario.notThis': 'Esta no:',
    'scenario.solved': (moves, wrong) => `Ticket resuelto en ${moves} ${moves === 1 ? 'paso' : 'pasos'}${wrong ? `, después de ${wrong} ${wrong === 1 ? 'intento equivocado' : 'intentos equivocados'}` : ', sin ningún paso equivocado'}.`,
    'scenario.again': 'Resolver el ticket otra vez',
    'scenario.retryEnd': 'Este final no es la solución. Empieza el ticket de nuevo y prueba otro camino.',
    'scenario.retry': 'Empezar el ticket de nuevo',

    'spot.source': 'La respuesta de la IA (escrita de antemano para esta lección, no una IA en vivo)',
    'spot.how': 'Marca cada línea que esté mal y luego revisa. Las líneas que están bien quedan sin marcar.',
    'spot.howReasons': 'Marca cada línea que esté mal, elige por qué y luego revisa. Las líneas que están bien quedan sin marcar.',
    'spot.mark': 'Marcar como error',
    'spot.marked': 'Marcada como error',
    'spot.line': (n) => `(línea ${n})`,
    'spot.why': '¿Por qué está mal?',
    'spot.chooseReason': 'Elige un motivo…',
    'spot.check': 'Revisar mis marcas',
    'spot.passed': 'Encontraste todos los errores, y por los motivos correctos.',
    'spot.missed': (n) => (n === 1 ? 'Falta marcar 1 línea con un error.' : `Faltan marcar ${n} líneas con errores.`),
    'spot.extra': (n) => (n === 1 ? '1 línea que marcaste está bien.' : `${n} líneas que marcaste están bien.`),
    'spot.noReason': (n) => (n === 1 ? 'Elige un motivo para 1 línea marcada.' : `Elige un motivo para ${n} líneas marcadas.`),
    'spot.wrongReason': (n) => (n === 1 ? '1 línea está mal por otro motivo que el que elegiste.' : `${n} líneas están mal por otros motivos que los que elegiste.`),
    'spot.reveal': 'Ver la respuesta',
    'spot.revealed': 'Estos son los errores y por qué. Vuelve a intentarlo sin la respuesta para terminar el paso.',
    'spot.again': 'Intentarlo de nuevo',

    'answer.check': 'Revisar',
    'answer.placeholderNumber': 'Un número',
    'answer.placeholderText': 'Tu respuesta',
    'answer.wrong': 'Todavía no. Vuelve a calcularlo.',
    'answer.notNumber': 'Escribe un número, como 1250 o 12,5.',
    'answer.reveal': 'Ver la respuesta',
    'answer.is': (value) => `La respuesta es ${value}.`,

    'unlock.signInNote': 'Inicia sesión o crea una cuenta gratis, y vuelve aquí para desbloquear el curso.',
    'unlock.soon': 'Las compras abren muy pronto. Los tutoriales gratis ya están listos.',
    'unlock.failed': 'No se pudo abrir el pago. Inténtalo de nuevo en un minuto.',
    'unlock.sale': (label, percent, ends) => `${label}: ${percent}% de descuento hasta el ${ends}`,
    'unlock.billing': 'Periodo de facturación',
    'unlock.monthly': 'Mensual',
    'unlock.yearly': 'Anual',
    'unlock.save': (percent) => `ahorras un ${percent}%`,
    'unlock.perMonth': 'al mes',
    'unlock.perYear': 'al año',
    'unlock.firstMonth': 'el primer mes',
    'unlock.firstYear': 'el primer año',
    'unlock.allTutorials': (count, titles) => `Los ${count} tutoriales, incluidos ${titles}`,
    'unlock.everyTask': 'Todos los ejercicios, quizzes y mazos de tarjetas',
    'unlock.project': 'El proyecto con AWS real al final de cada tutorial, para tu portafolio de GitHub',
    'unlock.progress': 'Tu progreso guardado en tu cuenta de Study Hub, con la sesión abierta en hasta 3 dispositivos',
    'unlock.renews': 'Se renueva automáticamente; cancela cuando quieras en «Gestionar facturación»',
    'unlock.opening': 'Abriendo el pago seguro…',
    'unlock.unlock': (title) => `Desbloquear ${title}`,
    'unlock.signInToUnlock': 'Inicia sesión para desbloquear',
    'unlock.orPro': 'O hazte Pro: todos los cursos y todos los juegos de certificación',
    'unlock.proTrial': (days) => `${days} días gratis si nunca tuviste Pro (se pide una tarjeta; se cobra al terminar la prueba, salvo que canceles antes).`,
    'unlock.getPro': 'Hazte Pro',
    'unlock.otherSignIn': 'Ya está activo para tu correo con tu otra forma de iniciar sesión. Cierra la sesión y vuelve a entrar de la otra forma (por ejemplo, con Google).',
    'unlock.fine': 'Las suscripciones se renuevan automáticamente al precio indicado hasta que las canceles. Cancela cuando quieras en «Gestionar facturación». Pago seguro con Stripe. Compradores de Maryland y Washington D. C.: el impuesto sobre las ventas se añade al pagar y en cada renovación. Los precios indicados no lo incluyen. Un solo inicio de sesión sirve en todos los sitios de Level Up Study Hub.',
    'unlock.fineSale': ' El descuento se aplica solo al pagar y cubre el primer pago.',
    'unlock.terms': 'Términos',
    'unlock.privacy': 'Privacidad',
    'billing.manage': 'Gestionar facturación',
    'billing.opening': 'Abriendo la facturación…',
    'billing.none': 'Esta cuenta no tiene facturación que gestionar: no se compró nada en ella con Stripe.',
    'billing.failed': 'No se pudo abrir la facturación. Inténtalo de nuevo en un minuto.',
    'billing.given': 'Se dio a esta cuenta, no se compró, así que no hay facturación que gestionar.',

    'code.copy': 'Copiar',
    'code.copied': 'Copiado',
    'code.run': '▶ Ejecutar',
    // sign-in screens (messages from the sign-in service itself stay in English)
    'auth.usernameRequired': 'Escribe un nombre de usuario',
    'auth.usernameShort': 'El nombre de usuario debe tener al menos 3 caracteres',
    'auth.emailRequired': 'Escribe tu correo electrónico',
    'auth.emailInvalid': 'Escribe un correo electrónico válido',
    'auth.passwordRequired': 'Escribe una contraseña',
    'auth.passwordShort': 'La contraseña debe tener al menos 6 caracteres',
    'auth.passwordsDiffer': 'Las contraseñas no coinciden',
    'auth.failed': 'No se pudo iniciar sesión',
    'auth.welcomeBack': 'Hola de nuevo',
    'auth.createAccount': 'Crear cuenta',
    'auth.signInLede': 'Inicia sesión para sincronizar tu progreso entre dispositivos',
    'auth.signedOutDeviceLimit': 'Se cerró tu sesión en este navegador porque tu cuenta inició sesión en otro dispositivo. Una cuenta puede tener la sesión abierta en hasta 3 dispositivos.',
    'auth.signUpLede': 'Regístrate para guardar tu progreso y tus logros',
    'auth.googleSignIn': 'Iniciar sesión con Google',
    'auth.googleSignUp': 'Registrarse con Google',
    'auth.or': 'o',
    'auth.username': 'Nombre de usuario',
    'auth.usernamePlaceholder': 'Escribe tu nombre de usuario',
    'auth.email': 'Correo electrónico',
    'auth.emailHint': 'Lo necesitamos para verificar tu cuenta',
    'auth.password': 'Contraseña',
    'auth.passwordPlaceholder': 'Escribe tu contraseña',
    'auth.hidePassword': 'Ocultar contraseña',
    'auth.showPassword': 'Mostrar contraseña',
    'auth.forgot': '¿Olvidaste tu contraseña?',
    'auth.confirmPassword': 'Confirma la contraseña',
    'auth.confirmPlaceholder': 'Escribe la contraseña otra vez',
    'auth.signInButton': 'Iniciar sesión',
    'auth.signUpButton': 'Registrarse',
    'auth.noAccount': '¿No tienes cuenta?',
    'auth.haveAccount': '¿Ya tienes cuenta?',
    'auth.guest': 'Pruébalo gratis, sin cuenta',
    'auth.guestHint': 'Prueba el primer dominio y el primer mazo de tarjetas. El progreso se guarda en este dispositivo.',
    'reset.title': 'Restablecer la contraseña',
    'reset.requestLede': 'Escribe el correo de tu cuenta y te enviaremos un código',
    'reset.confirmLede': 'Escribe el código del correo y elige una contraseña nueva',
    'reset.codeMissing': 'Escribe el código del correo',
    'reset.send': 'Enviar el código',
    'reset.code': 'Código del correo',
    'reset.newPassword': 'Contraseña nueva',
    'reset.newPlaceholder': 'Al menos 6 caracteres',
    'reset.confirm': 'Confirma la contraseña nueva',
    'reset.confirmPlaceholder': 'Escríbela otra vez',
    'reset.save': 'Guardar la contraseña nueva',
    'reset.remembered': '¿Te acordaste?',
    'reset.back': 'Volver a iniciar sesión',
  },

  // Brazilian Portuguese (Tech Portuguese ↔ Tech English), with "você".
  // No em dashes and no semicolons, as in the course text.
  pt: {
    'nav.tutorials': 'Tutoriais',
    'nav.hub': 'Study Hub',
    'nav.hubHome': 'Início do Level Up Study Hub',
    'nav.backToTop': 'Voltar ao topo',
    'nav.signIn': 'Entrar',
    'nav.signOut': 'Sair',
    'nav.language': 'Idioma',
    'footer.moreCourses': 'Mais cursos',
    'footer.games': 'Jogos de certificação',
    'footer.comingSoon': 'em breve',
    'footer.allHub': 'Todo o Level Up Study Hub',
    'footer.devAssociate': 'Developer Associate',
    'footer.cloudPractitioner': 'Cloud Practitioner',
    'footer.fine': (year) => `© ${year} Nico Tek Solutions. Sem vínculo com a Amazon Web Services. AWS é uma marca registrada da Amazon.com, Inc.`,
    'app.backTo': (title) => `← Voltar para ${title}`,
    'app.dismiss': 'Fechar',
    'app.checkingSignIn': 'Verificando o login…',
    'app.notFoundTitle': 'Esta página não existe',
    'app.notFoundLink': (title) => `Ir para ${title}`,
    'app.pageNotFound': (title) => `Página não encontrada · ${title}`,
    'app.checkoutCancelled': 'Pagamento cancelado. Nada foi cobrado.',
    'app.unlocking': 'Obrigado! Desbloqueando o seu curso…',
    'app.unlocked': (language) => `Desbloqueado. Todos os tutoriais de ${language} estão liberados para você. Aproveite!`,
    'app.unlockSlow': 'Obrigado! O desbloqueio pode levar um minuto: atualize esta página daqui a pouco.',
    'promo.deal': (single, pro) => `${single}% de desconto no primeiro pagamento de cada curso, ${pro}% no Pro`,
    'promo.until': (ends) => `até ${ends}.`,
    'promo.starts': (starts) => `começa em ${starts}:`,
    'promo.oneWeek': 'durante uma semana.',
    'promo.seePrices': 'Ver preços',

    'home.continue': 'Continuar de onde parou',
    'home.startFree': 'Começar grátis',
    'home.seeInside': 'Ver o conteúdo',
    'home.outcomes': 'No final, você vai saber',
    'home.tutorials': 'Os tutoriais',
    'home.tutorialsLede': 'Cada um parte de uma tarefa que pedem de verdade no trabalho. Leia um pouco, teste no terminal de prática, confira o que aprendeu e depois construa de verdade na sua própria conta da AWS.',
    'home.free': 'Grátis',
    'home.locked': '🔒 No curso completo',
    'home.finished': '✓ Concluído',
    'home.stepsDone': (done, total) => `${done} de ${total} etapas`,
    'home.fullCourse': 'O curso completo',
    'home.haveAccess': 'Você tem o curso completo.',
    'home.manageHint': 'Troque entre mensal e anual, atualize o cartão, veja as faturas ou cancele em "Gerenciar cobrança".',
    'home.questions': 'Perguntas',

    'unit.name': 'Tutorial',
    'tut.beforeBegin': 'Antes de começar',
    'tut.whatYouDo': 'O que você vai fazer',
    'tut.step': 'Etapa',
    'tut.situation': 'A situação',
    'tut.stepsDone': (done, total) => `${done} de ${total} etapas feitas`,
    'tut.finished': '🎉 Tutorial concluído',
    'tut.upNext': (title) => `A seguir: ${title}.`,
    'tut.wholeCourse': 'Esse é o curso completo. Mandou bem!',
    'tut.meta': (unit, number, level, hours) => `${unit} ${number} · ${level} · ~${hours} h`,

    'kind.read': 'Leitura',
    'kind.try': 'Prática',
    'kind.quiz': 'Confira',
    'kind.cards': 'Cartões',
    'kind.build': 'Construa',
    'kind.register': 'Registro',
    'kind.rewrite': 'Escreva',
    'kind.scenario': 'Resolva',
    'kind.spot': 'Revise a IA',
    'kind.answer': 'Calcule',
    'step.minutes': (n) => `${n} min`,
    'step.doneNext': (label) => `Feito, próxima: ${label}`,
    'step.markDone': 'Marcar como feito',
    'step.next': (label) => `Próxima: ${label}`,
    'step.skipTo': (label) => `Pular para: ${label}`,
    'step.sources': 'Fontes:',
    'step.read': (date) => `consultada em ${date}`,

    'cards.deckFinished': 'Baralho concluído:',
    'cards.allCards': (n) => `os ${n} cartões.`,
    'cards.again': 'Revisar de novo',
    'cards.known': (known, total) => `${known} de ${total} que você sabe`,
    'cards.showQuestion': 'Ver a pergunta',
    'cards.showAnswer': 'Ver a resposta',
    'cards.answer': 'Resposta',
    'cards.question': 'Pergunta',
    'cards.tap': 'Toque para virar',
    'cards.hint': 'Dica',
    'cards.hintLabel': (hint) => `Dica: ${hint}`,
    'cards.notYet': 'De novo',
    'cards.gotIt': 'Já sei',
    'cards.tag.en-es': 'Inglês → espanhol',
    'cards.tag.es-en': 'Espanhol → inglês',
    'cards.tag.en-pt': 'Inglês → português',
    'cards.tag.pt-en': 'Português → inglês',

    'quiz.correct': 'Certo.',
    'quiz.wrong': 'Não exatamente.',
    'quiz.score': 'Você acertou',
    'quiz.of': (score, total) => `${score} de ${total}`,
    'quiz.best': (best) => ` (seu melhor resultado: ${best})`,
    'quiz.retry': 'Tentar de novo',

    'register.formal': 'Documento formal',
    'register.team': 'Com a equipe',
    'register.slang': 'Gíria',
    'register.question': 'Onde isso se encaixa melhor?',

    'rewrite.yourText': 'Seu texto',
    'rewrite.placeholder': 'Escreva aqui…',
    'rewrite.check': 'Revisar meu texto',
    'rewrite.showModel': 'Ver uma resposta modelo',
    'rewrite.hideModel': 'Esconder a resposta modelo',
    'rewrite.model': 'Uma boa resposta',
    'rewrite.passed': 'Todos os termos-chave estão aí. Agora compare o seu texto com a resposta modelo.',
    'rewrite.howChecked': 'Como é feita a revisão: ela procura os termos-chave, as palavras a evitar e o tamanho do texto. Ela não avalia gramática, tom nem se o texto soa bem. Por isso, quando passar, compare o seu texto com a resposta modelo.',
    'rewrite.missing': 'Ainda falta:',
    'rewrite.avoid': 'Troque isto:',
    'rewrite.tooShort': (n) => `Escreva pelo menos ${n} palavras.`,
    'rewrite.source': 'Original',

    'scenario.ticket': 'O chamado',
    'scenario.howItWorks': 'Escolha o que você faria em seguida. Um passo errado explica o porquê e você tenta de novo. Nada aqui mexe no seu computador.',
    'scenario.what': 'O que você faz agora?',
    'scenario.you': 'Você:',
    'scenario.notThis': 'Esta não:',
    'scenario.solved': (moves, wrong) => `Chamado resolvido em ${moves} ${moves === 1 ? 'passo' : 'passos'}${wrong ? `, depois de ${wrong} ${wrong === 1 ? 'passo errado' : 'passos errados'}` : ', sem nenhum passo errado'}.`,
    'scenario.again': 'Resolver o chamado de novo',
    'scenario.retryEnd': 'Este final não é a solução. Comece o chamado de novo e tente outro caminho.',
    'scenario.retry': 'Começar o chamado de novo',

    'spot.source': 'A resposta da IA (escrita com antecedência para esta lição, não uma IA ao vivo)',
    'spot.how': 'Marque cada linha que está errada e depois revise. As linhas certas ficam sem marca.',
    'spot.howReasons': 'Marque cada linha que está errada, escolha o porquê e depois revise. As linhas certas ficam sem marca.',
    'spot.mark': 'Marcar como erro',
    'spot.marked': 'Marcada como erro',
    'spot.line': (n) => `(linha ${n})`,
    'spot.why': 'Por que está errada?',
    'spot.chooseReason': 'Escolha um motivo…',
    'spot.check': 'Revisar minhas marcas',
    'spot.passed': 'Você achou todos os erros, pelos motivos certos.',
    'spot.missed': (n) => (n === 1 ? 'Ainda falta marcar 1 linha errada.' : `Ainda faltam marcar ${n} linhas erradas.`),
    'spot.extra': (n) => (n === 1 ? '1 linha que você marcou está certa.' : `${n} linhas que você marcou estão certas.`),
    'spot.noReason': (n) => (n === 1 ? 'Escolha um motivo para 1 linha marcada.' : `Escolha um motivo para ${n} linhas marcadas.`),
    'spot.wrongReason': (n) => (n === 1 ? '1 linha está errada por outro motivo, não o que você escolheu.' : `${n} linhas estão erradas por outros motivos, não os que você escolheu.`),
    'spot.reveal': 'Ver a resposta',
    'spot.revealed': 'Estes são os erros e o porquê. Tente de novo sem a resposta para concluir a etapa.',
    'spot.again': 'Tentar de novo',

    'answer.check': 'Revisar',
    'answer.placeholderNumber': 'Um número',
    'answer.placeholderText': 'Sua resposta',
    'answer.wrong': 'Ainda não. Calcule de novo.',
    'answer.notNumber': 'Digite um número, como 1250 ou 12,5.',
    'answer.reveal': 'Ver a resposta',
    'answer.is': (value) => `A resposta é ${value}.`,

    'unlock.signInNote': 'Entre ou crie uma conta grátis e depois volte aqui para desbloquear o curso.',
    'unlock.soon': 'As compras abrem em breve. Os tutoriais grátis já estão prontos.',
    'unlock.failed': 'Não foi possível abrir o pagamento. Tente de novo daqui a um minuto.',
    'unlock.sale': (label, percent, ends) => `${label}: ${percent}% de desconto até ${ends}`,
    'unlock.billing': 'Período de cobrança',
    'unlock.monthly': 'Mensal',
    'unlock.yearly': 'Anual',
    'unlock.save': (percent) => `economize ${percent}%`,
    'unlock.perMonth': 'por mês',
    'unlock.perYear': 'por ano',
    'unlock.firstMonth': 'primeiro mês',
    'unlock.firstYear': 'primeiro ano',
    'unlock.allTutorials': (count, titles) => `Os ${count} tutoriais, incluindo ${titles}`,
    'unlock.everyTask': 'Todos os exercícios, quizzes e baralhos de cartões',
    'unlock.project': 'O projeto com a AWS de verdade no fim de cada tutorial, para o seu portfólio no GitHub',
    'unlock.progress': 'Progresso salvo na sua conta do Study Hub, com login em até 3 dispositivos',
    'unlock.renews': 'Renova automaticamente. Cancele quando quiser em "Gerenciar cobrança"',
    'unlock.opening': 'Abrindo o pagamento seguro…',
    'unlock.unlock': (title) => `Desbloquear ${title}`,
    'unlock.signInToUnlock': 'Entre para desbloquear',
    'unlock.orPro': 'Ou assine o Pro: todos os cursos e todos os jogos de certificação',
    'unlock.proTrial': (days) => `${days} dias grátis se você nunca teve o Pro (é preciso um cartão, e a cobrança é feita no fim do teste, a menos que você cancele antes).`,
    'unlock.getPro': 'Assinar o Pro',
    'unlock.otherSignIn': 'Isto já está ativo para o seu e-mail na sua outra forma de login. Saia e entre do outro jeito (por exemplo, com o Google).',
    'unlock.fine': 'As assinaturas renovam automaticamente pelo preço mostrado até você cancelar. Cancele quando quiser em "Gerenciar cobrança". Pagamento seguro pela Stripe. Compradores de Maryland e de Washington, D.C.: o imposto sobre vendas é somado no pagamento e em cada renovação. Os preços mostrados não o incluem. Um único login vale em todos os sites do Level Up Study Hub.',
    'unlock.fineSale': ' O desconto é aplicado automaticamente no pagamento e vale para o primeiro pagamento.',
    'unlock.terms': 'Termos',
    'unlock.privacy': 'Privacidade',
    'billing.manage': 'Gerenciar cobrança',
    'billing.opening': 'Abrindo a cobrança…',
    'billing.none': 'Esta conta não tem cobrança para gerenciar: nada nela foi comprado pela Stripe.',
    'billing.failed': 'Não foi possível abrir a cobrança. Tente de novo daqui a um minuto.',
    'billing.given': 'Isto foi dado a esta conta, não comprado, então não há cobrança para gerenciar.',

    'code.copy': 'Copiar',
    'code.copied': 'Copiado',
    'code.run': '▶ Executar',
    // sign-in screens (messages from the sign-in service itself stay in English)
    'auth.usernameRequired': 'Digite um nome de usuário',
    'auth.usernameShort': 'O nome de usuário precisa ter pelo menos 3 caracteres',
    'auth.emailRequired': 'Digite o seu e-mail',
    'auth.emailInvalid': 'Digite um e-mail válido',
    'auth.passwordRequired': 'Digite uma senha',
    'auth.passwordShort': 'A senha precisa ter pelo menos 6 caracteres',
    'auth.passwordsDiffer': 'As senhas não são iguais',
    'auth.failed': 'Não foi possível entrar',
    'auth.welcomeBack': 'Que bom ver você de novo',
    'auth.createAccount': 'Criar conta',
    'auth.signInLede': 'Entre para sincronizar o seu progresso entre dispositivos',
    'auth.signedOutDeviceLimit': 'Você saiu da conta neste navegador porque a sua conta entrou em outro dispositivo. Uma conta pode ficar conectada em até 3 dispositivos.',
    'auth.signUpLede': 'Cadastre-se para salvar o seu progresso e as suas conquistas',
    'auth.googleSignIn': 'Entrar com o Google',
    'auth.googleSignUp': 'Cadastrar-se com o Google',
    'auth.or': 'ou',
    'auth.username': 'Nome de usuário',
    'auth.usernamePlaceholder': 'Digite o seu nome de usuário',
    'auth.email': 'E-mail',
    'auth.emailHint': 'Necessário para verificar a sua conta',
    'auth.password': 'Senha',
    'auth.passwordPlaceholder': 'Digite a sua senha',
    'auth.hidePassword': 'Esconder a senha',
    'auth.showPassword': 'Mostrar a senha',
    'auth.forgot': 'Esqueceu a senha?',
    'auth.confirmPassword': 'Confirme a senha',
    'auth.confirmPlaceholder': 'Digite a senha de novo',
    'auth.signInButton': 'Entrar',
    'auth.signUpButton': 'Cadastrar-se',
    'auth.noAccount': 'Ainda não tem conta?',
    'auth.haveAccount': 'Já tem conta?',
    'auth.guest': 'Teste grátis, sem conta',
    'auth.guestHint': 'Experimente o primeiro domínio e o primeiro baralho de cartões. O progresso fica salvo neste dispositivo.',
    'reset.title': 'Redefinir a senha',
    'reset.requestLede': 'Digite o e-mail da sua conta e enviaremos um código',
    'reset.confirmLede': 'Digite o código do e-mail e escolha uma senha nova',
    'reset.codeMissing': 'Digite o código do e-mail',
    'reset.send': 'Enviar o código',
    'reset.code': 'Código do e-mail',
    'reset.newPassword': 'Senha nova',
    'reset.newPlaceholder': 'Pelo menos 6 caracteres',
    'reset.confirm': 'Confirme a senha nova',
    'reset.confirmPlaceholder': 'Digite de novo',
    'reset.save': 'Salvar a senha nova',
    'reset.remembered': 'Lembrou?',
    'reset.back': 'Voltar para o login',
  },
};

/** The text for key in lang (English when missing); functions get args. A course's
 * own labels (course.labels, already localized) win over STRINGS. */
export const translate = (lang, key, args = [], labels) => {
  const v = labels?.[key] ?? STRINGS[lang]?.[key] ?? STRINGS.en[key];
  if (v === undefined) return key;
  return typeof v === 'function' ? v(...args) : v;
};

// ---------- the current language ----------
const STORAGE_KEY = 'awsCourse_lang';

/** Language to start in: saved choice, else the browser's, else the course's default. */
export const initialLanguage = (languages, fallback, { stored, browser = [] } = {}) => {
  if (stored && languages.includes(stored)) return stored;
  for (const b of browser) {
    const base = String(b).toLowerCase().split('-')[0];
    if (languages.includes(base)) return base;
  }
  return languages.includes(fallback) ? fallback : languages[0];
};

const readStored = () => { try { return localStorage.getItem(STORAGE_KEY); } catch { return null; } };
const writeStored = (lang) => { try { localStorage.setItem(STORAGE_KEY, lang); } catch { /* private mode */ } };

const LangContext = createContext({ lang: 'en', languages: ['en'], setLang: () => {} });

const ENGLISH_ONLY = ['en'];

export const LangProvider = ({ languages = ENGLISH_ONLY, defaultLanguage, children }) => {
  const [lang, setLangState] = useState(() => (languages.length > 1
    ? initialLanguage(languages, defaultLanguage, { stored: readStored(), browser: typeof navigator === 'undefined' ? [] : navigator.languages || [navigator.language] })
    : languages[0]));
  const setLang = useCallback((next) => {
    if (!languages.includes(next)) return;
    setLangState(next);
    writeStored(next);
  }, [languages]);
  useEffect(() => { document.documentElement.lang = lang; }, [lang]);
  const value = useMemo(() => ({ lang, languages, setLang }), [lang, languages, setLang]);
  return React.createElement(LangContext.Provider, { value }, children);
};

export const useLang = () => useContext(LangContext);

/** t('key', ...args) in the current language. Pass the localized course to use its labels. */
export const useT = (course) => {
  const { lang } = useLang();
  const labels = course?.labels;
  return useCallback((key, ...args) => translate(lang, key, args, labels), [lang, labels]);
};

// One localized copy per language, so step objects keep their identity between renders
const cache = new WeakMap();
/** The course with every both() resolved for the current language (English-only courses: unchanged). */
export const useLocalized = (course) => {
  const { lang } = useLang();
  if (!course.languages || course.languages.length < 2) return course;
  let perLang = cache.get(course);
  if (!perLang) { perLang = {}; cache.set(course, perLang); }
  if (!perLang[lang]) perLang[lang] = localize(course, lang);
  return perLang[lang];
};

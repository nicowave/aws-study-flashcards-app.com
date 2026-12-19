// The "How much is it?" FAQ entry every course shows, built from services/prices.js so no course
// types a price. English courses use pricingFaq(); the Spanish course uses pricingFaqBoth() and the
// Portuguese one pricingFaqPt().
import { both, bothPt } from '../engine/i18n';
import { PRODUCT_MONTHLY, PRODUCT_YEARLY, PRO_YEARLY, PRO_TRIAL_DAYS, YEARLY_SAVINGS_PERCENT } from '../services/prices';

// Written with the old name; the Markdown renderer keeps the visitor on the name they opened.
const PLANS_URL = 'https://aws-study-flashcards-app.com/#plans';

const Q_EN = 'How much is it? Is it in Pro?';
const Q_ES = '¿Cuánto cuesta? ¿Está incluido en Pro?';
const Q_PT = 'Quanto custa? Está incluído no Pro?';

const answerEn = (unit) => `The full course is ${PRODUCT_MONTHLY} a month or ${PRODUCT_YEARLY} a year (yearly saves ${YEARLY_SAVINGS_PERCENT}%). `
  + 'It renews automatically until you cancel, and you can cancel anytime in **Manage billing**. '
  + `[Pro](${PLANS_URL}) is ${PRO_YEARLY} a year and includes every course and every certification game, `
  + `with a ${PRO_TRIAL_DAYS}-day free trial if you have never had Pro. `
  + `The free ${unit} stay free, and a course bought with a one-time payment before subscriptions stays unlocked.`;

const answerEs = `El curso completo cuesta ${PRODUCT_MONTHLY} al mes o ${PRODUCT_YEARLY} al año (con el plan anual ahorras un ${YEARLY_SAVINGS_PERCENT}%). `
  + 'Se renueva automáticamente hasta que lo canceles, y puedes cancelarlo cuando quieras en **Gestionar facturación**. '
  + `[Pro](${PLANS_URL}) cuesta ${PRO_YEARLY} al año e incluye todos los cursos y todos los juegos de certificación, `
  + `con ${PRO_TRIAL_DAYS} días gratis si nunca tuviste Pro. `
  + 'Los módulos gratis siguen siendo gratis, y si compraste el curso con un pago único antes de las suscripciones, sigue desbloqueado.';

/** FAQ entry for an English-only course. */
export const pricingFaq = () => ({ q: Q_EN, a: answerEn('tutorials') });

/** FAQ entry for a bilingual (es/en) course whose units are modules. */
export const pricingFaqBoth = () => ({ q: both(Q_EN, Q_ES), a: both(answerEn('modules'), answerEs) });

// For a course first sold as a subscription: no one-time buyers to mention. No em dashes or semicolons (house style).
const answerEnNew = `The full course is ${PRODUCT_MONTHLY} a month or ${PRODUCT_YEARLY} a year (yearly saves ${YEARLY_SAVINGS_PERCENT}%). `
  + 'It renews automatically until you cancel, and you can cancel anytime in **Manage billing**. '
  + `[Pro](${PLANS_URL}) is ${PRO_YEARLY} a year and includes every course and every certification game, `
  + `with a ${PRO_TRIAL_DAYS}-day free trial if you have never had Pro. The free modules stay free.`;

const answerPt = `O curso completo custa ${PRODUCT_MONTHLY} por mês ou ${PRODUCT_YEARLY} por ano (no plano anual você economiza ${YEARLY_SAVINGS_PERCENT}%). `
  + 'A assinatura renova automaticamente até você cancelar, e você pode cancelar quando quiser em **Gerenciar cobrança**. '
  + `O [Pro](${PLANS_URL}) custa ${PRO_YEARLY} por ano e inclui todos os cursos e todos os jogos de certificação, `
  + `com ${PRO_TRIAL_DAYS} dias grátis se você nunca teve o Pro. Os módulos gratuitos continuam gratuitos.`;

/** FAQ entry for the Portuguese (pt/en) course, whose units are modules. */
export const pricingFaqPt = () => ({ q: bothPt(Q_EN, Q_PT), a: bothPt(answerEnNew, answerPt) });

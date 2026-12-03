// Stripe billing for Outsource Premium (€99 / month) and Team (€249 / month, stored as business), following
// Pipeline's billing: Checkout for the first subscription, the customer portal for changes and
// cancellation, and webhook reconciliation that rereads the subscription from Stripe.
import {check} from './rules.mjs'

export const PLANS = {
  premium: {lookupKey: 'trialagents_outsource_premium_eur_99_monthly_v1', amount: 9900, name: 'TrialAgents Outsource Premium'},
  business: {lookupKey: 'trialagents_outsource_business_eur_249_monthly_v1', amount: 24900, name: 'TrialAgents Outsource Team'},
}

export function stripeBilling({stripeRequest, stripeMode, priceId = () => null, origin = 'https://outsource.trialagents.com'}) {
  async function api(path, form, idempotency) {
    const headers = form ? {'Content-Type': 'application/x-www-form-urlencoded'} : {}
    if (idempotency) headers['Idempotency-Key'] = idempotency
    const response = await stripeRequest(path, {method: form ? 'POST' : 'GET', headers, body: form ? new URLSearchParams(form) : undefined})
    check(response.ok, 'Billing provider unavailable', 503); return response.json()
  }
  // Lookup keys are account- and mode-specific; Checkout and the webhook resolve the same price.
  async function planPrice(mode, plan, createIfMissing = false) {
    const configured = priceId(mode, plan)
    if (configured) return configured
    const {lookupKey, amount, name} = PLANS[plan]
    const prices = await api('/prices?lookup_keys[]=' + lookupKey + '&limit=1')
    if (prices.data?.[0]?.id) return prices.data[0].id
    check(createIfMissing, 'Outsource price unavailable', 503)
    const price = await api('/prices', {lookup_key: lookupKey, currency: 'eur', unit_amount: String(amount), 'recurring[interval]': 'month', 'product_data[name]': name}, lookupKey)
    check(price.id, 'Outsource price unavailable', 503)
    return price.id
  }
  async function checkout(q, w, u, op, input = {}) {
    const mode = stripeMode()
    check(['test', 'live'].includes(mode), 'Outsource billing is unavailable', 503)
    check(!w.stripe_mode || w.stripe_mode === mode, 'Billing environment mismatch', 409)
    if (op === 'billing.portal') {
      check(w.customer, 'No billing account yet', 409)
      return {url: (await api('/billing_portal/sessions', {customer: w.customer, return_url: origin + '/?section=Billing&workspace=' + w.id})).url}
    }
    const plan = input.plan
    check(plan in PLANS, 'Choose Premium or Team')
    check(!w.subscription || w.suspended || new Date(w.paid_until) < new Date(), 'Change your plan in Billing', 409)
    const price = await planPrice(mode, plan, true)
    const p = await api('/prices/' + encodeURIComponent(price))
    check(p.active && p.currency === 'eur' && p.unit_amount === PLANS[plan].amount && p.recurring?.interval === 'month' && p.recurring?.interval_count === 1, 'Outsource price is misconfigured', 503)
    let customer = w.customer
    if (!customer) {
      customer = (await api('/customers', {email: u.email, 'metadata[outsource_workspace]': w.id}, 'outsource-customer-' + mode + '-' + w.id)).id
      await q('UPDATE outsource.workspace SET customer=$2,stripe_mode=$3 WHERE id=$1', [w.id, customer, mode])
    }
    if (w.checkout) {
      const current = await api('/checkout/sessions/' + encodeURIComponent(w.checkout))
      if (current.status === 'open' && current.metadata?.outsource_plan === plan) return {url: current.url}
      if (current.status === 'complete' && !w.subscription) check(false, 'Payment is being confirmed. Refresh Billing shortly.', 409)
    }
    const existing = await api('/subscriptions?customer=' + encodeURIComponent(customer) + '&status=all&limit=100')
    check(!existing.data.some(s => s.metadata?.outsource_workspace === w.id && !['canceled', 'incomplete_expired'].includes(s.status)), 'Manage the existing subscription in Billing', 409)
    const session = await api('/checkout/sessions', {mode: 'subscription', customer, 'line_items[0][price]': price, 'line_items[0][quantity]': '1',
      'metadata[outsource_workspace]': w.id, 'metadata[outsource_plan]': plan, 'subscription_data[metadata][outsource_workspace]': w.id,
      success_url: origin + '/?section=Billing&workspace=' + w.id, cancel_url: origin + '/?section=Billing&workspace=' + w.id},
    'outsource-checkout-' + mode + '-' + w.id + '-' + plan + '-' + (w.checkout ?? 'first'))
    await q('UPDATE outsource.workspace SET checkout=$2 WHERE id=$1', [w.id, session.id])
    return {url: session.url}
  }
  // Called only after the route verifies the raw Stripe signature.
  async function webhook(db, event) {
    const object = event.data?.object, w = object?.metadata?.outsource_workspace
    if (!w) return false
    const mode = event.livemode ? 'live' : 'test'
    if (mode !== stripeMode()) return true
    if (!['customer.subscription.created', 'customer.subscription.updated', 'customer.subscription.deleted', 'checkout.session.completed'].includes(event.type)) return true
    await db.transaction(async q => {
      const [row] = await q('SELECT * FROM outsource.workspace WHERE id=$1 FOR UPDATE', [w])
      check(row && row.customer === object.customer && row.stripe_mode === mode, 'Billing mapping unavailable', 503)
      const seen = await q('INSERT INTO outsource.stripe_event VALUES($1,$2) ON CONFLICT DO NOTHING RETURNING id', [mode, event.id])
      if (!seen.length) return
      const prices = {premium: await planPrice(mode, 'premium'), business: await planPrice(mode, 'business')}
      const planOf = s => Object.keys(prices).find(k => s.items?.data?.some(i => i.price?.id === prices[k] && i.quantity === 1))
      const list = await api('/subscriptions?customer=' + encodeURIComponent(row.customer) + '&status=all&limit=100')
      const match = list.data.filter(s => s.metadata?.outsource_workspace === w && planOf(s))
      const current = match.find(s => s.status === 'active') ?? match[0]
      const plan = current ? planOf(current) : null
      const expiry = current?.items.data.find(i => i.price.id === prices[plan])?.current_period_end ?? current?.current_period_end
      const verifiedUntil = current?.status === 'active' && expiry ? new Date(expiry * 1000) : null
      const active = Boolean(verifiedUntil && verifiedUntil > new Date())
      await q('UPDATE outsource.workspace SET subscription=$2,plan=$3,paid_until=$4,suspended=$5 WHERE id=$1', [w, current?.id ?? null, plan ?? row.plan, verifiedUntil ?? row.paid_until, !active])
      await q("INSERT INTO outsource.audit(workspace_id,actor,actor_name,source,action,details) VALUES($1,'stripe','Stripe','system','billing.updated',$2)", [w, JSON.stringify({active, plan, status: current?.status ?? 'inactive'})])
    })
    return true
  }
  return {checkout, webhook}
}

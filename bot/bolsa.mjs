// Bot de bolsa. Dinero SIEMPRE ficticio. Función pura de los cierres diarios.
// Regla: tener el Nasdaq-100 (QQQ) solo mientras el S&P 500 (SPY) esté por encima de su media de 100 días.
// Se decide con el cierre de un día y se ejecuta al cierre del SIGUIENTE, para no usar un precio que ya pasó.
export const DIA = 24 * 3600e3, COSTE = 0.0007, MEDIA = 100;

// Une el histórico del repo con los cierres recientes. Se encadenan las variaciones, no los precios: el histórico incluye dividendos.
export function unir(base, spy, qqq) {
  const d = [...base.d], S = [...base.SPY], Q = [...base.QQQ];
  if (spy && qqq) {
    const mq = new Map(qqq.d.map((x, i) => [x, qqq.c[i]])), ult = d.at(-1), k = spy.d.indexOf(ult);
    if (k >= 0 && mq.has(ult)) {
      const fs = S.at(-1) / spy.c[k], fq = Q.at(-1) / mq.get(ult);
      for (let i = k + 1; i < spy.d.length; i++) if (spy.c[i] > 0 && mq.get(spy.d[i]) > 0) { d.push(spy.d[i]); S.push(spy.c[i] * fs); Q.push(mq.get(spy.d[i]) * fq); }
    }
  }
  return { t: d.map((x) => Date.parse(x + "T21:00:00Z")), SPY: S, QQQ: Q };
}

export function correrBolsa(D, { capital = 1000, desde }) {
  const n = D.t.length, sobre = new Uint8Array(n); let suma = 0;
  for (let i = 0; i < n; i++) { suma += D.SPY[i]; if (i >= MEDIA) suma -= D.SPY[i - MEDIA]; sobre[i] = i >= MEDIA - 1 && D.SPY[i] > suma / Math.min(i + 1, MEDIA); }
  let caja = capital, pos = null; const ops = [], curva = [], q = [], s = [], i0 = D.t.findIndex((t) => t >= desde);
  for (let i = i0; i >= 0 && i < n; i++) {
    const t = D.t[i], p = D.QQQ[i], quiere = i > 0 && sobre[i - 1];
    if (!pos && quiere) { const op = { sim: "QQQ", t0: t, p0: p, usd: caja, porque: `el S&P 500 superó su media de ${MEDIA} días` }; pos = { uds: caja * (1 - COSTE) / p, op }; ops.push(op); caja = 0; }
    else if (pos && !quiere) { caja = pos.uds * p * (1 - COSTE); Object.assign(pos.op, { t1: t, p1: p, cobra: caja, g: caja - pos.op.usd, motivo: `el S&P 500 perdió su media de ${MEDIA} días` }); pos = null; }
    curva.push([t, pos ? pos.uds * p * (1 - COSTE) : caja]);
    q.push([t, capital * (1 - COSTE) ** 2 * p / D.QQQ[i0]]); s.push([t, capital * (1 - COSTE) ** 2 * D.SPY[i] / D.SPY[i0]]);
  }
  const media = suma / Math.min(n, MEDIA);
  return { ops, curva, pos, caja, dentro: !!sobre[n - 1], margen: D.SPY[n - 1] / media - 1, t: D.t[n - 1], nasdaq: q, sp: s };
}

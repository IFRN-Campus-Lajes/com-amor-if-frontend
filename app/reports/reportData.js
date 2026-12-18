export const senseColors = {
  Limpeza: "#18a08c",
  Saúde: "#2fa98c",
  Utilização: "#d69b00",
  Ordenação: "#ea8019",
  Autodisciplina: "#e56267",
};

const monthFormat = new Intl.DateTimeFormat("en-CA", {
  timeZone: "America/Fortaleza", year: "numeric", month: "2-digit",
});

export function reportMonth(value) {
  if (!value) return "";
  const date = new Date(value);
  if (!Number.isFinite(date.getTime())) return "";
  const parts = monthFormat.formatToParts(date);
  return parts.find(part => part.type === "year").value + "-" +
    parts.find(part => part.type === "month").value;
}

export function monthLabel(month) {
  return new Intl.DateTimeFormat("pt-BR", {
    month: "long", year: "numeric", timeZone: "UTC",
  }).format(new Date(month + "-01T00:00:00Z"));
}

export function monthsBetween(first, last) {
  const months = [];
  const date = new Date(first + "-01T00:00:00Z");
  while (date.toISOString().slice(0, 7) <= last) {
    months.push(date.toISOString().slice(0, 7));
    date.setUTCMonth(date.getUTCMonth() + 1);
  }
  return months;
}

export function normalizePoints(points) {
  return points.flatMap(point => {
    const month = reportMonth(point.createdAt);
    const id = point.idTurma ?? point.turma?.id;
    if (!month || id == null) return [];
    return [{
      id: String(id),
      name: point.nomeTurma ?? point.turma?.nome ?? String(id),
      month,
      date: point.createdAt,
      year: String(point.anoLetivo?.ano_letivo ?? point.anoLetivo?.ano ?? month.slice(0, 4)),
      sense: point.regra?.senso?.descricao ?? "Sem Senso",
      rule: point.regra?.descricao ?? "Regra indisponível",
      period: point.bimestre,
      status: point.anulado ? "Anulado" : point.aplicado ? "Aplicado" : "Pendente",
      value: (point.operacao === "SUB" ? -1 : 1) * (Number(point.pontos) || 0),
    }];
  });
}

export function summarize(points) {
  const totals = { credit: 0, debit: 0, balance: 0, count: 0 };
  for (const point of points) {
    if (point.status !== "Aplicado") continue;
    totals.credit += Math.max(0, point.value);
    totals.debit += Math.max(0, -point.value);
    totals.balance += point.value;
    totals.count += 1;
  }
  return totals;
}

export function rankClasses(points, classes, month) {
  const totals = new Map(classes.map(item => [item.id, 0]));
  for (const point of points) {
    if (point.month <= month && point.status === "Aplicado") {
      totals.set(point.id, (totals.get(point.id) ?? 0) + point.value);
    }
  }
  const ranked = classes.map(item => ({ ...item, balance: totals.get(item.id) }))
    .sort((a, b) => b.balance - a.balance || a.name.localeCompare(b.name, "pt-BR"));
  let position = 0;
  return ranked.map((item, index) => {
    if (index === 0 || item.balance !== ranked[index - 1].balance) position = index + 1;
    return { ...item, position };
  });
}

export function toCsv(rows) {
  return "\uFEFF" + rows.map(row => row.map(value => {
    // Protect spreadsheets from formulas in text fields supplied by the API.
    const cell = typeof value === "string" && /^[\s]*[=+@-]|^[\t\r\n]/.test(value)
      ? "'" + value : String(value ?? "");
    return '"' + cell.replaceAll('"', '""') + '"';
  }).join(";")).join("\r\n");
}

export function reportInsights(points) {
  const bySense = new Map();
  const byRule = new Map();
  for (const point of points) {
    if (point.status !== "Aplicado") continue;
    const sense = bySense.get(point.sense) ?? { name: point.sense, balance: 0, classes: new Set() };
    sense.balance += point.value;
    sense.classes.add(point.id);
    bySense.set(point.sense, sense);

    if (point.value <= 0) continue;
    const key = JSON.stringify([point.sense, point.rule]);
    const rule = byRule.get(key) ?? { sense: point.sense, name: point.rule, credit: 0, count: 0 };
    rule.credit += point.value;
    rule.count += 1;
    byRule.set(key, rule);
  }

  const senses = [...bySense.values()].map(sense => ({
    name: sense.name,
    average: sense.balance / sense.classes.size,
    coverage: sense.classes.size,
  })).sort((a, b) => b.average - a.average);
  return {
    best: senses[0],
    improvement: senses.length > 1 && senses[0].average !== senses.at(-1).average ? senses.at(-1) : null,
    rules: [...byRule.values()].sort((a, b) => b.credit - a.credit || b.count - a.count),
  };
}

export function monthlySeries(points, months, classIds) {
  const byMonth = new Map();
  for (const point of points) {
    if (point.status !== "Aplicado") continue;
    const balances = byMonth.get(point.month) ?? new Map();
    const totals = balances.get(point.id) ?? { net: 0, credit: 0 };
    totals.net += point.value;
    totals.credit += Math.max(0, point.value);
    balances.set(point.id, totals);
    byMonth.set(point.month, balances);
  }

  const running = new Map(classIds.map(id => [id, 0]));
  return months.map(month => {
    const values = {};
    for (const [index, id] of classIds.entries()) {
      const totals = byMonth.get(month)?.get(id);
      const accumulated = running.get(id) + (totals?.net ?? 0);
      running.set(id, accumulated);
      values[`saldo${index}`] = accumulated;
      values[`ganhos${index}`] = totals?.credit ?? 0;
    }
    return { month, label: monthLabel(month), ...values };
  });
}

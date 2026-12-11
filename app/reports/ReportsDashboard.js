"use client";

import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { CartesianGrid, Line, LineChart, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";
import LoadingSpinner from "../components/LoadingSpinner";
import { monthLabel, monthsBetween, normalizePoints, rankClasses, reportMonth, senseColors, summarize, toCsv } from "./reportData";

const apiUrl = process.env.NEXT_PUBLIC_REACT_APP_API_URL;
const number = new Intl.NumberFormat("pt-BR");
const dates = new Intl.DateTimeFormat("pt-BR", { timeZone: "America/Fortaleza" });
const optionsStyle = "mt-1 min-h-11 w-full rounded-lg border border-slate-300 bg-white px-3 text-sm text-slate-900";
const panel = "min-w-0 rounded-2xl border border-slate-200 bg-white p-4 sm:p-6";
const action = "rounded-lg border border-slate-300 bg-white px-4 py-2 text-sm font-semibold text-primary-dark hover:bg-slate-50";
const signed = (value) => (value > 0 ? "+" : "") + number.format(value);

async function read(endpoint, signal) {
  const response = await fetch(apiUrl + endpoint, { signal });
  if (!response.ok) throw new Error(String(response.status));
  const data = await response.json();
  if (!Array.isArray(data)) throw new Error("Dados inválidos");
  return data;
}

function Select({ label, value, onChange, children, disabled }) {
  return <label className="block min-w-0 text-sm font-semibold text-slate-700">
    {label}
    <select className={optionsStyle} value={value} onChange={event => onChange(event.target.value)} disabled={disabled}>
      {children}
    </select>
  </label>;
}

function Notice({ children }) {
  return <p className="rounded-xl bg-slate-100 p-4 text-sm text-slate-700">{children}</p>;
}

function Table({ headers, children }) {
  return <div className="overflow-x-auto rounded-lg border border-slate-200" tabIndex={0} role="region" aria-label={headers.join(", ")}>
    <table className="w-full text-left text-sm">
      <thead className="bg-slate-50 text-slate-700"><tr>{headers.map(header => <th key={header} scope="col" className="whitespace-nowrap px-4 py-3">{header}</th>)}</tr></thead>
      <tbody className="divide-y divide-slate-100">{children}</tbody>
    </table>
  </div>;
}

const cell = "px-4 py-3 tabular-nums";
const rankingHeader = ["Posição estimada", "Turma", "Saldo acumulado", "Saldo do mês", "Mudança na posição", "Variação do saldo acumulado"];
const extractHeader = ["Data do cadastro", "Turma", "Senso", "Regra", "Bimestre", "Pontos", "Situação"];
const extractCells = point => [
  dates.format(new Date(point.date)), point.name, point.sense, point.rule,
  point.period === 4 ? "Extra" : Number.isInteger(point.period) ? point.period + 1 : "—",
  point.value, point.status,
];

export default function ReportsDashboard({ classId, initialMonth, initialSense }) {
  const [data, setData] = useState(null);
  const [error, setError] = useState(false);
  const [retry, setRetry] = useState(0);

  useEffect(() => {
    const controller = new AbortController();
    const { signal } = controller;
    const requests = [read("pontuacao/pontosDoAnoCorrente", signal), read("public/pontuacao", signal)];
    if (classId) requests.push(read("public/pontuacaoPorTurma?turmaId=" + encodeURIComponent(classId), signal));
    Promise.all(requests).then(([points, classes, history]) => {
      if (signal.aborted) return;
      setData({
        points: normalizePoints(points),
        classes: classes.map(item => ({ id: String(item.id), name: item.nome ?? item.descricao })),
        history: history ? normalizePoints(history) : [],
        currentYear: String(classes[0]?.anoLetivo?.ano_letivo ?? classes[0]?.anoLetivo?.ano ?? points[0]?.anoLetivo?.ano_letivo ?? points[0]?.anoLetivo?.ano ?? ""),
      });
    }).catch(() => { if (!signal.aborted) setError(true); });
    return () => controller.abort();
  }, [classId, retry]);

  if (error) return <main className="mx-auto max-w-6xl p-6">
    <h1 className="mb-4 text-2xl font-bold">Relatórios da Corrida</h1>
    <p role="alert" className="mb-4 text-red-800">Não foi possível carregar os relatórios.</p>
    <button className={action} onClick={() => { setError(false); setRetry(retry + 1); }}>Tentar novamente</button>
  </main>;
  if (!data) return <LoadingSpinner />;
  return <ReportContent key={classId ?? "geral"} data={data} classId={classId} initialMonth={initialMonth} initialSense={initialSense} />;
}

function ReportContent({ data, classId, initialMonth, initialSense }) {
  const [yearChoice, setYear] = useState("");
  const [monthChoice, setMonth] = useState(initialMonth ?? "");
  const [comparisonChoice, setComparison] = useState("");
  const [sense, setSense] = useState(initialSense ?? "");
  const [status, setStatus] = useState("");
  const [sortBy, setSortBy] = useState("position");
  const [limit, setLimit] = useState(15);

  const years = useMemo(() => [...new Set([data.currentYear, ...data.points.map(p => p.year), ...data.history.map(p => p.year)].filter(Boolean))].sort().reverse(), [data]);
  const year = years.includes(yearChoice) ? yearChoice : data.currentYear || years[0] || "";
  const className = data.classes.find(item => item.id === classId)?.name ?? data.history[0]?.name;
  const archived = Boolean(classId && year !== data.currentYear);
  const points = (archived ? data.history : data.points).filter(point => point.year === year);
  const available = points.map(point => point.month).sort();
  const today = reportMonth(new Date());
  const months = available.length ? monthsBetween(available[0], today > available.at(-1) && !archived ? today : available.at(-1)) : [];
  const defaultMonth = months.filter(item => item < today).at(-1) ?? available.at(-1) ?? "";
  const month = months.includes(monthChoice) ? monthChoice : defaultMonth;
  const comparisonMonths = months.filter(item => item !== month);
  const previous = months[months.indexOf(month) - 1] ?? "";
  const comparison = comparisonChoice === "off" ? "" : comparisonMonths.includes(comparisonChoice) ? comparisonChoice : previous;
  const scoped = classId ? points.filter(point => point.id === classId) : points;
  const senses = [...new Set([...Object.keys(senseColors), ...scoped.map(point => point.sense)])];
  const activePoints = sense ? points.filter(point => point.sense === sense) : points;
  const inScope = sense ? scoped.filter(point => point.sense === sense) : scoped;
  const monthPoints = inScope.filter(point => point.month === month);
  const comparisonHasData = Boolean(comparison && activePoints.some(point => point.month <= comparison && point.status === "Aplicado"));
  const currentHasData = activePoints.some(point => point.month <= month && point.status === "Aplicado");
  const classMap = new Map((archived ? [] : data.classes).map(item => [item.id, item]));
  for (const point of points) if (!classMap.has(point.id)) classMap.set(point.id, point);
  const classes = [...classMap.values()];
  const prior = new Map(rankClasses(activePoints, classes, comparison).map(item => [item.id, item]));
  const rankings = rankClasses(activePoints, classes, month).map(item => ({
    ...item,
    net: summarize(activePoints.filter(point => point.id === item.id && point.month === month)).balance,
    movement: prior.get(item.id).position - item.position,
    difference: item.balance - prior.get(item.id).balance,
  }));
  const displayedRanking = [...rankings].sort((a, b) => {
    if (sortBy === "net") return b.net - a.net || a.position - b.position;
    if (sortBy === "rise" && comparisonHasData) return b.movement - a.movement || a.position - b.position;
    if (sortBy === "fall" && comparisonHasData) return a.movement - b.movement || a.position - b.position;
    return a.position - b.position;
  });
  const classRank = rankings.find(item => item.id === classId);
  const summary = summarize(monthPoints);
  const accumulated = summarize(inScope.filter(point => point.month <= month)).balance;
  const comparisonSummary = summarize(inScope.filter(point => point.month === comparison));
  const hasMonthlyComparison = comparison && monthPoints.length > 0 && inScope.some(point => point.month === comparison);
  const periodRows = monthPoints.filter(point => !status || point.status === status)
    .sort((a, b) => new Date(b.date) - new Date(a.date));
  const sensesSummary = (sense ? [sense] : senses).map(name => ({
    name, ...summarize(monthPoints.filter(point => point.sense === name)),
  }));
  const barMax = Math.max(1, ...sensesSummary.flatMap(item => [item.credit, item.debit]));
  const series = months.filter(item => item <= month).map(item => ({
    label: monthLabel(item).split(" ")[0], balance: summarize(inScope.filter(point => point.month <= item)).balance,
  }));
  const canCompare = comparisonHasData && currentHasData && !archived;
  const riser = canCompare && [...rankings].filter(item => item.movement > 0).sort((a, b) => b.movement - a.movement)[0];
  const faller = canCompare && [...rankings].filter(item => item.movement < 0).sort((a, b) => a.movement - b.movement)[0];
  const monthlyLabel = month ? monthLabel(month) : "Sem período disponível";

  const exportReport = () => {
    const headings = [["Histórico reconstruído"], ["Ano letivo", year], ["Mês de cadastro", monthlyLabel],
      ["Comparação", comparison ? monthLabel(comparison) : "—"], ["Turma", className ?? "Todas"],
      ["Senso", sense || "Todos"], ["Situação no extrato", status || "Todas"],
      ["Metodologia", "Mês de cadastro e situação atual dos lançamentos"]];
    if (hasMonthlyComparison) headings.push(["Variação do saldo mensal", summary.balance - comparisonSummary.balance]);
    const balances = [["Senso", "Créditos", "Descontos", "Saldo do mês"],
      ...sensesSummary.map(item => [item.name, item.credit, -item.debit, item.balance])];
    if (!classId && currentHasData) balances.push([], rankingHeader, ...displayedRanking.map(item =>
      [item.position, item.name, item.balance, item.net, canCompare ? item.movement : "", canCompare ? item.difference : ""]));
    const csv = toCsv([...headings, [], ...balances, [], extractHeader, ...periodRows.map(extractCells)]);
    const url = URL.createObjectURL(new Blob([csv], { type: "text/csv;charset=utf-8;" }));
    const link = document.createElement("a");
    link.href = url;
    link.download = `relatorio-${classId ? "turma-" + classId : "geral"}-${month}.csv`;
    link.click();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
  };

  return <div className="mx-auto max-w-7xl space-y-5 px-4 py-6 sm:px-8 sm:py-9">
    {classId && <Link className="text-sm font-semibold text-primary-dark underline" href="/reports">Voltar à visão geral</Link>}
    <header className="rounded-2xl bg-primary-dark px-5 py-7 text-white sm:px-8">
      <p className="text-sm font-semibold text-white/80">Corrida das Turmas</p>
      <h1 className="mt-1 break-words text-3xl font-black">{classId ? className || "Relatório da turma" : "Relatório de pontuações"}</h1>
      <p className="mt-2 max-w-3xl text-sm text-white/90">Histórico reconstruído pelo mês de cadastro, considerando a situação atual dos lançamentos.</p>
    </header>
    <section className={panel + " print:hidden"} aria-label="Filtros do relatório">
      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
        <Select label="Ano letivo" value={year} onChange={value => { setYear(value); setMonth(""); setComparison(""); setLimit(15); }} disabled={!years.length}>
          {!years.length && <option value="">Sem ano disponível</option>}
          {years.map(item => <option key={item}>{item}</option>)}
        </Select>
        <Select label="Mês de cadastro" value={month} onChange={value => { setMonth(value); setComparison(""); setLimit(15); }} disabled={!months.length}>
          {!months.length && <option value="">Sem mês disponível</option>}
          {[...months].reverse().map(item => <option key={item} value={item}>{monthLabel(item)}{item === today ? " · parcial" : ""}</option>)}
        </Select>
        <Select label="Comparar com" value={comparison || "off"} onChange={setComparison} disabled={!comparisonMonths.length}>
          <option value="off">Sem comparação</option>
          {[...comparisonMonths].reverse().map(item => <option key={item} value={item}>{monthLabel(item)}{item === today ? " · parcial" : ""}</option>)}
        </Select>
        <Select label="Senso" value={sense} onChange={value => { setSense(value); setLimit(15); }}>
          <option value="">Todos os Sensos</option>
          {senses.map(item => <option key={item}>{item}</option>)}
        </Select>
      </div>
      <div className="mt-4 flex flex-wrap gap-2">
        <button className={action + " disabled:opacity-50"} disabled={!month} onClick={exportReport}>Exportar CSV</button>
        <button className={action + " disabled:opacity-50"} disabled={!month} onClick={() => window.print()}>Imprimir ou salvar PDF</button>
      </div>
    </section>
    <div className="hidden print:block">
      {year} · {monthlyLabel}{month === today ? " · parcial" : ""} · {sense || "Todos os Sensos"}{comparison ? " · Comparação com " + monthLabel(comparison) : ""}
    </div>
    <section aria-labelledby="balance-heading" className={panel}>
      <h2 id="balance-heading" className="text-lg font-bold">Balanço de {monthlyLabel.toLowerCase()}{month === today ? " · parcial" : ""}</h2>
      {monthPoints.length === 0 && <div className="mt-3"><Notice>Nenhum lançamento cadastrado neste mês para os filtros selecionados.</Notice></div>}
      {monthPoints.length > 0 && !summary.count && <div className="mt-3"><Notice>Há lançamentos no extrato, mas nenhum está aplicado.</Notice></div>}
      <dl className="mt-4 grid grid-cols-2 gap-3 lg:grid-cols-4">
        {[["Saldo acumulado", accumulated], ["Saldo do mês", summary.balance], ["Créditos no mês", summary.credit], ["Descontos no mês", -summary.debit]].map(([label, value]) =>
          <div key={label} className="rounded-xl bg-slate-50 px-4 py-3">
            <dt className="text-xs font-medium text-slate-600 sm:text-sm">{label}</dt>
            <dd className="mt-1 text-2xl font-black tabular-nums text-primary-dark">{number.format(value)}</dd>
          </div>)}
      </dl>
      {hasMonthlyComparison && <p className="mt-4 text-sm text-slate-700">
        Saldo do mês {signed(summary.balance - comparisonSummary.balance)} pts em relação a {monthLabel(comparison)}
        {" "}({signed(comparisonSummary.balance)} pts no mês de referência).
      </p>}
    </section>
    {!classId && <section className={panel}>
      <div className="mb-4 flex flex-wrap items-end justify-between gap-3">
        <div><h2 className="text-xl font-bold">Ranking estimado</h2><p className="text-sm text-slate-600">{comparison ? "Comparação com " + monthLabel(comparison) : "Selecione outro mês para comparar posições."}</p></div>
        <div className="print:hidden"><Select label="Ordenar por" value={canCompare || sortBy === "net" ? sortBy : "position"} onChange={setSortBy}>
          <option value="position">Posição</option><option value="net">Saldo do mês</option>
          {canCompare && <><option value="rise">Quem mais subiu</option><option value="fall">Quem mais desceu</option></>}
        </Select></div>
      </div>
      {(riser || faller) && <div className="mb-4 flex flex-wrap gap-2 text-sm">
        {riser && <p className="rounded-lg bg-emerald-50 px-3 py-2 text-emerald-950"><strong>Maior subida</strong> · {riser.name} (+{riser.movement})</p>}
        {faller && <p className="rounded-lg bg-amber-50 px-3 py-2 text-amber-950"><strong>Maior queda</strong> · {faller.name} ({faller.movement})</p>}
      </div>}
      {!currentHasData ? <Notice>Ainda não há pontuações aplicadas até este mês para montar o ranking.</Notice> :
        <Table headers={rankingHeader}>{displayedRanking.map(item => <tr key={item.id}>
          <td className={cell + " font-bold"}>{item.position}º</td>
          <td className={cell}><Link href={`/reports/${item.id}?${new URLSearchParams({ mes: month, ...(sense && { senso: sense }) })}`} className="font-semibold text-primary-dark underline">{item.name}</Link></td>
          <td className={cell}>{number.format(item.balance)}</td><td className={cell}>{signed(item.net)}</td>
          <td className={cell}>{canCompare ? item.movement === 0 ? "Sem mudança" : item.movement > 0 ? `Subiu ${item.movement}` : `Desceu ${-item.movement}` : "—"}</td>
          <td className={cell}>{canCompare ? signed(item.difference) : "—"}</td>
        </tr>)}</Table>}
      {comparison && !canCompare && <p className="mt-3 text-sm text-slate-600">Ainda faltam pontuações aplicadas para comparar os períodos.</p>}
    </section>}
    {classId && <section className={panel}>
      <h2 className="text-xl font-bold">Evolução do saldo</h2>
      {!archived && classRank && currentHasData && <p className="mt-1 text-sm text-slate-600">{classRank.position}º lugar estimado{canCompare ? ` · ${signed(classRank.difference)} pts desde ${monthLabel(comparison)}` : ""}</p>}
      {series.length < 2 || !inScope.some(point => point.status === "Aplicado" && point.month <= month)
        ? <div className="mt-3"><Notice>É preciso ter pelo menos dois meses disponíveis e pontuações aplicadas para mostrar a evolução.</Notice></div>
        : <div className="mt-4 h-60 w-full min-w-0">
          <ResponsiveContainer width="100%" height="100%">
            <LineChart data={series} margin={{ right: 15 }}>
              <CartesianGrid strokeDasharray="3 3" vertical={false} />
              <XAxis dataKey="label" tick={{ fontSize: 11 }} /><YAxis width={44} tick={{ fontSize: 11 }} />
              <Tooltip /><Line type="linear" dataKey="balance" name="Saldo acumulado" stroke={senseColors[sense] ?? "#117968"} strokeWidth={3} isAnimationActive={false} />
            </LineChart>
          </ResponsiveContainer>
        </div>}
      {series.length >= 2 && inScope.some(point => point.status === "Aplicado" && point.month <= month) && <details className="mt-3 text-sm">
        <summary className="cursor-pointer font-semibold text-primary-dark">Ver dados do gráfico</summary>
        <ul className="mt-2 space-y-1">{series.map(item => <li key={item.label}>{item.label}: {number.format(item.balance)} pontos</li>)}</ul>
      </details>}
    </section>}
    <section className={panel}>
      <h2 className="text-xl font-bold">Créditos e descontos por Senso</h2>
      <p className="mt-1 text-sm text-slate-600">Descontos à esquerda. Créditos à direita.</p>
      {!summary.count ? <div className="mt-3"><Notice>Sem pontuações aplicadas no mês para detalhar por Senso.</Notice></div> :
        <ul className="mt-4 space-y-4">{sensesSummary.map(item => <li key={item.name}>
          <div className="flex flex-wrap justify-between gap-x-4 text-sm">
            <strong>{item.name}</strong><span className="tabular-nums text-slate-700">−{number.format(item.debit)} · +{number.format(item.credit)} · Saldo {signed(item.balance)}</span>
          </div>
          <div className="mt-1 grid grid-cols-2 divide-x divide-slate-400" aria-hidden="true">
            <div className="flex h-3 justify-end bg-slate-100"><div className="rounded-l-sm opacity-60" style={{ backgroundColor: senseColors[item.name] ?? "#64748b", width: `${item.debit / barMax * 100}%` }} /></div>
            <div className="flex h-3 bg-slate-100"><div className="rounded-r-sm" style={{ backgroundColor: senseColors[item.name] ?? "#64748b", width: `${item.credit / barMax * 100}%` }} /></div>
          </div>
        </li>)}</ul>}
    </section>
    <section className={panel}>
      <div className="mb-4 flex flex-wrap items-end justify-between gap-3">
        <div><h2 className="text-xl font-bold">Extrato de lançamentos</h2><p className="text-sm text-slate-600">{periodRows.length} registros no mês selecionado</p></div>
        <div className="print:hidden"><Select label="Situação no extrato" value={status} onChange={value => { setStatus(value); setLimit(15); }}>
          <option value="">Todas</option><option>Aplicado</option><option>Pendente</option><option>Anulado</option>
        </Select></div>
      </div>
      {periodRows.length === 0 ? <Notice>Nenhum lançamento para os filtros selecionados.</Notice> :
        <Table headers={extractHeader}>{periodRows.map((point, index) => <tr key={index} className={index >= limit ? "hidden print:table-row" : ""}>
          {extractCells(point).map((value, column) => <td key={column} className={cell}>{column === 5 ? signed(value) : value}</td>)}
        </tr>)}</Table>}
      {periodRows.length > limit && <button className={action + " mt-4 print:hidden"} onClick={() => setLimit(limit + 15)}>Mostrar mais lançamentos</button>}
    </section>
  </div>;
}

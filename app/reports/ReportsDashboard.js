"use client";

import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { FaArrowDown, FaArrowUp, FaArrowTrendDown, FaArrowTrendUp, FaChartColumn, FaMinus, FaTableList } from "react-icons/fa6";
import ClassComparison from "./ClassComparison";
import ReportInsights from "./ReportInsights";
import LoadingSpinner from "../components/LoadingSpinner";
import { monthLabel, monthsBetween, normalizePoints, rankClasses, reportMonth, senseColors, summarize, toCsv } from "./reportData";

const apiUrl = process.env.NEXT_PUBLIC_REACT_APP_API_URL;
const number = new Intl.NumberFormat("pt-BR");
const dates = new Intl.DateTimeFormat("pt-BR", { timeZone: "America/Fortaleza" });
const optionsStyle = "report-select mt-1 w-full";
const panel = "min-w-0 rounded-2xl border border-slate-200 bg-white p-4 sm:p-6";
const action = "rounded-lg border border-slate-300 bg-white px-4 py-2 text-sm font-semibold text-primary-dark hover:bg-slate-50";
const signed = (value) => (value > 0 ? "+" : "") + number.format(value);

function Movement({ value }) {
  const Icon = value > 0 ? FaArrowUp : value < 0 ? FaArrowDown : FaMinus;
  const label = value > 0 ? `Subiu ${value}` : value < 0 ? `Desceu ${-value}` : "Sem mudança";
  const style = value > 0 ? "bg-emerald-50 text-emerald-800" : value < 0 ? "bg-rose-50 text-rose-800" : "bg-slate-100 text-slate-600";
  return <span title={label} className={`inline-flex items-center gap-1.5 rounded-full px-2 py-1 font-semibold ${style}`}>
    <Icon aria-hidden="true" className="size-3" />
    <span className="sr-only">{label}</span>
    {value !== 0 && <span aria-hidden="true">{Math.abs(value)}</span>}
  </span>;
}

const measures = {
  balance: "Saldo acumulado",
  net: "Saldo do mês",
  credit: "Ganhos do mês",
};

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

const extractPageSize = 15;
const cell = "px-4 py-3 tabular-nums";
const rankingHeader = ["Posição estimada", "Turma", "Saldo acumulado", "Saldo do mês", "Ganhos do mês", "Mudança na posição", "Variação do saldo acumulado"];
const extractHeader = ["Data do cadastro", "Turma", "Senso", "Regra", "Bimestre", "Pontos", "Situação"];
const extractCells = point => [
  dates.format(new Date(point.date)), point.name, point.sense, point.rule,
  point.period === 4 ? "Extra" : Number.isInteger(point.period) ? point.period + 1 : "—",
  point.value, point.status,
];

export default function ReportsDashboard({ classId, initialMonth, initialSense, initialComparison }) {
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
  return <ReportContent key={classId ?? "geral"} data={data} classId={classId} initialMonth={initialMonth} initialSense={initialSense} initialComparison={initialComparison} />;
}

function ReportContent({ data, classId, initialMonth, initialSense, initialComparison }) {
  const [yearChoice, setYear] = useState("");
  const [monthChoice, setMonth] = useState(initialMonth ?? "");
  const [comparisonChoice, setComparison] = useState(initialComparison ?? "");
  const [sense, setSense] = useState(initialSense ?? "");
  const [status, setStatus] = useState("");
  const [sortBy, setSortBy] = useState("position");
  const [extractPage, setExtractPage] = useState(1);
  const [extractClass, setExtractClass] = useState("");
  const [rankingView, setRankingView] = useState("table");
  const [measure, setMeasure] = useState("balance");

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
  const classQuery = new URLSearchParams({ mes: month, comparar: comparison || "off" });
  if (sense) classQuery.set("senso", sense);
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
  const rankings = rankClasses(activePoints, classes, month).map(item => {
    const monthTotals = summarize(activePoints.filter(point => point.id === item.id && point.month === month));
    return { ...item, net: monthTotals.balance, credit: monthTotals.credit,
      movement: prior.get(item.id).position - item.position,
      difference: item.balance - prior.get(item.id).balance };
  });
  const allComparison = [...rankings].sort((a, b) => b[measure] - a[measure]);
  const comparisonMax = Math.max(1, ...allComparison.map(item => Math.abs(item[measure])));
  const hasNegative = allComparison.at(-1)?.[measure] < 0;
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
  const extractClassName = classes.find(item => item.id === extractClass)?.name;
  const periodRows = monthPoints.filter(point =>
    (!status || point.status === status) && (!extractClassName || point.id === extractClass)
  ).sort((a, b) => new Date(b.date) - new Date(a.date));
  const pageCount = Math.max(1, Math.ceil(periodRows.length / extractPageSize));
  const page = Math.min(extractPage, pageCount);
  const firstRow = (page - 1) * extractPageSize;
  const lastRow = Math.min(firstRow + extractPageSize, periodRows.length);
  const sensesSummary = (sense ? [sense] : senses).map(name => ({
    name, ...summarize(monthPoints.filter(point => point.sense === name)),
  }));
  const barMax = Math.max(1, ...sensesSummary.flatMap(item => [item.credit, item.debit]));
  const canCompare = comparisonHasData && currentHasData && !archived;
  const riser = canCompare && [...rankings].filter(item => item.movement > 0).sort((a, b) => b.movement - a.movement)[0];
  const faller = canCompare && [...rankings].filter(item => item.movement < 0).sort((a, b) => a.movement - b.movement)[0];
  const monthlyLabel = month ? monthLabel(month) : "Sem período disponível";

  const exportReport = () => {
    const headings = [["Histórico reconstruído"], ["Ano letivo", year], ["Mês de cadastro", monthlyLabel],
      ["Comparação", comparison ? monthLabel(comparison) : "—"], ["Turma", className ?? "Todas"],
      ["Senso", sense || "Todos"], ["Situação no extrato", status || "Todas"], ["Turma no extrato", className ?? extractClassName ?? "Todas"],
      ["Metodologia", "Mês de cadastro e situação atual dos lançamentos"]];
    if (hasMonthlyComparison) headings.push(["Variação do saldo mensal", summary.balance - comparisonSummary.balance]);
    const balances = [["Senso", "Créditos", "Descontos", "Saldo do mês"],
      ...sensesSummary.map(item => [item.name, item.credit, -item.debit, item.balance])];
    if (!classId && currentHasData) balances.push([], rankingHeader, ...displayedRanking.map(item =>
      [item.position, item.name, item.balance, item.net, item.credit, canCompare ? item.movement : "", canCompare ? item.difference : ""]));
    const csv = toCsv([...headings, [], ...balances, [], extractHeader, ...periodRows.map(extractCells)]);
    const url = URL.createObjectURL(new Blob([csv], { type: "text/csv;charset=utf-8;" }));
    const link = document.createElement("a");
    link.href = url;
    link.download = `relatorio-${classId ? "turma-" + classId : "geral"}-${month}.csv`;
    link.click();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
  };

  return <div id="report-document" className="mx-auto max-w-7xl space-y-5 px-4 py-6 sm:px-8 sm:py-9">
    <style>{`@page { margin: 18mm 13mm 20mm; }`}</style>
    {classId && <Link className="text-sm font-semibold text-primary-dark underline print:hidden" href="/reports">Voltar à visão geral</Link>}
    <header className="print:hidden rounded-2xl bg-gradient-to-br from-primary-dark via-primary-dark to-primary px-5 py-8 text-white shadow-sm sm:px-8">
      <div className="flex items-center gap-3 text-sm font-semibold text-white/90">
        <span aria-hidden="true" className="report-bars flex h-8 items-end gap-1 border-b-2 border-white/70 px-1 pb-1">
          <span className="h-2 w-1.5 rounded-t-sm bg-white" />
          <span className="h-4 w-1.5 rounded-t-sm bg-white" />
          <span className="h-6 w-1.5 rounded-t-sm bg-amber-300" />
        </span>
        Corrida das Turmas
      </div>
      <h1 className="mt-1 break-words text-3xl font-black">{classId ? className || "Relatório da turma" : "Relatório de pontuações"}</h1>
      <p className="mt-2 max-w-3xl text-sm text-white/90">Histórico reconstruído · mês de cadastro e situação atual.</p>
    </header>
    <section className={panel + " print:hidden"} aria-label="Filtros do relatório">
      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
        <Select label="Ano letivo" value={year} onChange={value => { setYear(value); setExtractClass(""); setMonth(""); setComparison(""); setExtractPage(1); }} disabled={!years.length}>
          {!years.length && <option value="">Sem ano disponível</option>}
          {years.map(item => <option key={item}>{item}</option>)}
        </Select>
        <Select label="Mês de cadastro" value={month} onChange={value => { setMonth(value); setComparison(""); setExtractPage(1); }} disabled={!months.length}>
          {!months.length && <option value="">Sem mês disponível</option>}
          {[...months].reverse().map(item => <option key={item} value={item}>{monthLabel(item)}{item === today ? " · parcial" : ""}</option>)}
        </Select>
        <Select label="Comparar com" value={comparison || "off"} onChange={setComparison} disabled={!comparisonMonths.length}>
          <option value="off">Sem comparação</option>
          {[...comparisonMonths].reverse().map(item => <option key={item} value={item}>{monthLabel(item)}{item === today ? " · parcial" : ""}</option>)}
        </Select>
        <Select label="Senso" value={sense} onChange={value => { setSense(value); setExtractPage(1); }}>
          <option value="">Todos os Sensos</option>
          {senses.map(item => <option key={item}>{item}</option>)}
        </Select>
      </div>
      <div className="mt-4 flex flex-wrap gap-2">
        <button className={action + " disabled:opacity-50"} disabled={!month} onClick={exportReport}>Exportar CSV</button>
        <button className={action + " disabled:opacity-50"} disabled={!month} onClick={() => window.print()}>Imprimir ou salvar PDF</button>
      </div>
    </section>
    <header className="report-print-header hidden print:block">
      <p>Com Amor, IF · Corrida das Turmas</p>
      <h1>{classId ? className || "Relatório da turma" : "Relatório de pontuações"}</h1>
      <p>{year} · {monthlyLabel}{month === today ? " · parcial" : ""} · {sense || "Todos os Sensos"}{comparison ? " · Comparação com " + monthLabel(comparison) : ""}</p>
      <p>Histórico reconstruído pelo mês de cadastro e pela situação atual.</p>
    </header>
    <section aria-labelledby="balance-heading" className={panel}>
      <h2 id="balance-heading" className="text-lg font-bold">Balanço de {monthlyLabel.toLowerCase()}{month === today ? " · parcial" : ""}</h2>
      {monthPoints.length === 0 && <div className="mt-3"><Notice>Nenhum lançamento cadastrado neste mês para os filtros selecionados.</Notice></div>}
      {monthPoints.length > 0 && !summary.count && <div className="mt-3"><Notice>Há lançamentos no extrato, mas nenhum está aplicado.</Notice></div>}
      <dl className="mt-4 grid grid-cols-2 gap-3 lg:grid-cols-4">
        {[
          ["Saldo acumulado", accumulated, "bg-primary-dark text-white"],
          ["Saldo do mês", summary.balance, "bg-slate-100 text-slate-900"],
          ["Ganhos do mês", summary.credit, "bg-emerald-50 text-emerald-900"],
          ["Descontos do mês", -summary.debit, "bg-rose-50 text-rose-900"],
        ].map(([label, value, colors]) =>
          <div key={label} className={`rounded-xl px-4 py-3 ${colors}`}>
            <dt className="text-xs font-medium sm:text-sm">{label}</dt>
            <dd className="mt-1 text-2xl font-extrabold tabular-nums">{number.format(value)}</dd>
          </div>)}
      </dl>
      {hasMonthlyComparison && <p className="mt-4 text-sm text-slate-700">
        Saldo do mês {signed(summary.balance - comparisonSummary.balance)} pts em relação a {monthLabel(comparison)}
        {" "}({signed(comparisonSummary.balance)} pts no mês de referência).
      </p>}
    </section>
    <ReportInsights points={monthPoints} singleClass={Boolean(classId)} />
    {!classId && <section className={panel}>
      <div className="mb-4 flex flex-wrap items-end justify-between gap-3">
        <div><h2 className="text-xl font-bold">Ranking estimado</h2><p className="text-sm text-slate-600">{comparison ? "Comparação com " + monthLabel(comparison) : "Selecione outro mês para comparar posições."}</p></div>
        <div className="flex flex-wrap gap-2 print:hidden" role="group" aria-label="Visualização do ranking">
          <button type="button" className={action} aria-pressed={rankingView === "table"} onClick={() => setRankingView("table")}><FaTableList className="mr-2 inline" aria-hidden="true" />Ranking</button>
          <button type="button" className={action} aria-pressed={rankingView === "compare"} onClick={() => setRankingView("compare")}><FaChartColumn className="mr-2 inline" aria-hidden="true" />Comparar todas</button>
        </div>
        {rankingView === "table" && <div className="print:hidden"><Select label="Ordenar por" value={canCompare || sortBy === "net" ? sortBy : "position"} onChange={setSortBy}>
          <option value="position">Posição</option><option value="net">Saldo do mês</option>
          {canCompare && <><option value="rise">Quem mais subiu</option><option value="fall">Quem mais desceu</option></>}
        </Select></div>}
      </div>
      {(riser || faller) && <div className="mb-4 flex flex-wrap gap-2 text-sm">
        {riser && <p className="rounded-lg bg-emerald-50 px-3 py-2 text-emerald-950"><FaArrowTrendUp className="mr-1 inline" aria-hidden="true" /><strong>Maior subida</strong> · {riser.name} (+{riser.movement})</p>}
        {faller && <p className="rounded-lg bg-rose-50 px-3 py-2 text-rose-950"><FaArrowTrendDown className="mr-1 inline" aria-hidden="true" /><strong>Maior queda</strong> · {faller.name} ({faller.movement})</p>}
      </div>}
      {!currentHasData ? <Notice>Ainda não há pontuações aplicadas até este mês para montar o ranking.</Notice> :
        rankingView === "compare" ? <div key="compare" className="report-reveal">
          <div className="mb-3 max-w-xs print:hidden"><Select label="Medida da comparação" value={measure} onChange={setMeasure}>
            {Object.entries(measures).map(([value, label]) => <option key={value} value={value}>{label}</option>)}
          </Select></div>
          <p className="mb-3 text-sm text-slate-600">{measures[measure]} · {classes.length} turmas</p>
          <ol className="space-y-3">{allComparison.map(item => <li key={item.id}>
            <div className="flex items-baseline justify-between gap-2 text-sm">
              <Link href={`/reports/${item.id}?${classQuery}`} className="font-semibold text-primary-dark underline">{item.name}</Link>
              <strong className="shrink-0 tabular-nums">{signed(item[measure])} pts</strong>
            </div>
            <div aria-hidden="true" className="relative mt-1 h-2 overflow-hidden rounded-full bg-slate-100">
              <div className={`absolute h-full rounded-full ${item[measure] < 0 ? "bg-rose-600" : "bg-primary"}`} style={{
                width: `${Math.abs(item[measure]) / comparisonMax * (hasNegative ? 50 : 100)}%`,
                ...(item[measure] < 0 ? { right: "50%" } : { left: hasNegative ? "50%" : 0 }),
              }} />
            </div>
          </li>)}</ol>
        </div> : <div key="ranking" className="report-reveal"><Table headers={rankingHeader}>{displayedRanking.map(item => <tr key={item.id}>
          <td className={cell + " font-bold"}>{item.position}º</td>
          <td className={cell}><Link href={`/reports/${item.id}?${classQuery}`} className="font-semibold text-primary-dark underline">{item.name}</Link></td>
          <td className={cell}>{number.format(item.balance)}</td><td className={cell}>{signed(item.net)}</td><td className={cell}>{signed(item.credit)}</td>
          <td className={cell}>{canCompare ? <Movement value={item.movement} /> : "—"}</td>
          <td className={cell}>{canCompare ? signed(item.difference) : "—"}</td>
        </tr>)}</Table></div>}
      {comparison && !canCompare && <p className="mt-3 text-sm text-slate-600">Ainda faltam pontuações aplicadas para comparar os períodos.</p>}
    </section>}
    {classId && !archived && classRank && currentHasData && <p className="px-1 text-sm font-semibold text-slate-700">
      {classRank.position}º lugar estimado {canCompare && <Movement value={classRank.movement} />}
    </p>}
    <ClassComparison key={`${year}:${classId ?? ""}`} classes={classes} points={activePoints}
      month={month} months={months} classId={classId} />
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
        <div><h2 className="text-xl font-bold">Extrato de lançamentos</h2><p className="text-sm text-slate-600">{periodRows.length} {periodRows.length === 1 ? "registro" : "registros"} no mês selecionado</p></div>
        <div className="grid w-full gap-2 sm:w-auto sm:grid-flow-col print:hidden">
          {!classId && <Select label="Turma no extrato" value={extractClassName ? extractClass : ""} onChange={value => { setExtractClass(value); setExtractPage(1); }}>
            <option value="">Todas as turmas</option>
            {[...classes].sort((a, b) => a.name.localeCompare(b.name, "pt-BR")).map(item => <option key={item.id} value={item.id}>{item.name}</option>)}
          </Select>}
          <Select label="Situação no extrato" value={status} onChange={value => { setStatus(value); setExtractPage(1); }}>
            <option value="">Todas</option><option>Aplicado</option><option>Pendente</option><option>Anulado</option>
          </Select>
        </div>
      </div>
      <p className="mb-2 hidden print:block">Turma: {className ?? extractClassName ?? "Todas"} · Situação: {status || "Todas"}</p>
      {periodRows.length === 0 ? <Notice>Nenhum lançamento para os filtros selecionados.</Notice> :
        <div key={JSON.stringify([year, month, sense, extractClass, status, page])} className="report-reveal">
          <Table headers={extractHeader}>{periodRows.map((point, index) =>
            <tr key={index} className={index < firstRow || index >= lastRow ? "hidden print:table-row" : ""}>
              {extractCells(point).map((value, column) => <td key={column} className={cell}>{column === 5 ? signed(value) : value}</td>)}
            </tr>
          )}</Table>
        </div>}
      {pageCount > 1 && <nav aria-label="Paginação do extrato" className="mt-4 flex flex-wrap items-center justify-between gap-3 print:hidden">
        <span className="text-sm text-slate-600" aria-live="polite">Página {page} de {pageCount} · {firstRow + 1}–{lastRow} de {periodRows.length}</span>
        <div className="flex gap-2">
          <button type="button" className={action} disabled={page === 1} onClick={() => setExtractPage(page - 1)}>Anterior</button>
          <button type="button" className={action} disabled={page === pageCount} onClick={() => setExtractPage(page + 1)}>Próxima</button>
        </div>
      </nav>}
    </section>
  </div>;
}

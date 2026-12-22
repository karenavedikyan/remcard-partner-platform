// Accounting export from the permitted in-memory demo scope. No API or secret codes.
import { DEMO_DATE, debt, pendingSum, filterLedger, formatTime } from "./settlement-analysis.js?v=1c1";
import { orderLines, orderTotals } from "./settlement-order-detail.js";
import { reconcile, reconciliationView } from "./settlement-reconciliation.js?v=rec6";
import { buildActs } from "./settlement-act.js?v=rec6";
import { legalGroups, legalKey, legalTypes } from "./partner-legal.js";
const legalFields=(r)=>({legalType:legalTypes[r.partnerLegal?.type] || "",legalName:r.partnerLegal?.name || "Реквизиты не указаны",inn:r.partnerLegal?.inn || "",kpp:r.partnerLegal?.kpp || "",requisiteId:r.partnerLegal?.recordId || "",ourLegalName:r.ourLegal?.name || "Сторона не указана",ourInn:r.ourLegal?.inn || "",ourKpp:r.ourLegal?.kpp || ""});
const round = (v) => Math.round(v * 100) / 100;
const direction = (v) => v === "in" ? "Мне должны" : "Я должен";
const statuses = { due:"К выплате",partial:"Частично выплачено",paid:"Закрыто",pending:"Несогласовано",cancelled:"Отменено",awaiting:"Ждёт подтверждения",disputed:"Получение не подтверждено" };
const method = (v) => v === "cash" ? "Наличный" : v === "transfer" ? "Безналичный" : "";
const isoDay = (at) => new Intl.DateTimeFormat("en-CA",{timeZone:"Europe/Moscow",year:"numeric",month:"2-digit",day:"2-digit"}).format(new Date(at));
export function buildSettlementExport(s, role, exportedAt = new Date()) {
  const permitted = s.records.filter((r) => role !== "agent" || r.direction === "in");
  const scope = permitted.filter((r) => !s.partner || r.partnerId === s.partner);
  const isReconciliation = s.filter === "reconciliation";
  const overview = !isReconciliation && !s.partner && s.screen === "overview";
  const reconciliation = isReconciliation ? reconcile(scope,s.reconciliation) : null;
  if (reconciliation?.invalid) throw new Error("Исправьте период сверки перед выгрузкой.");
  const records = overview || isReconciliation ? scope : filterLedger(scope,s.direction,s.analysis);
  const orders = records.map((r) => {
    const t=orderTotals(r);
    return {id:r.id,partnerId:r.partnerId,partner:r.partner,direction:direction(r.direction),order:r.orderId,certificate:r.certificateId,client:r.client,creator:r.creator,created:r.createdAt,due:r.dueDate,state:statuses[r.status] || r.status,gross:t.gross/100,discount:t.discount/100,net:t.net/100,rate:r.rate/100,fee:r.total,paid:r.paid,balance:debt(r),currency:"RUB",...legalFields(r)};
  });
  const categories = records.flatMap((r) => orderLines(r).map((line) => ({id:r.id,partner:r.partner,direction:direction(r.direction),order:r.orderId,certificate:r.certificateId,category:line.category,gross:line.gross,discountRate:line.discountPercent/100,discount:line.discount,net:line.net,rate:line.rate/100,fee:line.fee,...legalFields(r)})));
  const partners = legalGroups(records).map((g) => {
    const rows=g.records;
    return {id:g.partnerId,name:g.partner,orders:rows.length,incoming:round(rows.filter(r=>r.direction==="in").reduce((n,r)=>n+debt(r),0)),outgoing:round(rows.filter(r=>r.direction==="out").reduce((n,r)=>n+debt(r),0)),incomingPending:round(rows.filter(r=>r.direction==="in").reduce((n,r)=>n+pendingSum(r),0)),outgoingPending:round(rows.filter(r=>r.direction==="out").reduce((n,r)=>n+pendingSum(r),0)),net:round(rows.filter(r=>r.direction==="in").reduce((n,r)=>n+debt(r),0)-rows.filter(r=>r.direction==="out").reduce((n,r)=>n+debt(r),0)),...legalFields(g)};
  });
  const payments = new Map(), allocations=[], history=[];
  records.forEach((r) => r.history.forEach((h,index) => {
    if (isReconciliation && (!Number.isFinite(Date.parse(h.at)) || isoDay(h.at)<s.reconciliation.from || isoDay(h.at)>s.reconciliation.to)) return;
    const paymentId=h.type==="payment" ? h.paymentId || `УЧЕБНАЯ-${r.id}-${index}` : "";
    const event = {id:r.id,partner:r.partner,direction:direction(r.direction),order:r.orderId,certificate:r.certificateId,client:r.client,at:h.at,title:h.title,type:h.type || "note",amount:h.amount,delta:h.type==="obligation" ? h.amount : ["payment","cancel"].includes(h.type) ? -h.amount : 0,paymentId,method:method(h.method),financial:["obligation","payment","cancel"].includes(h.type) ? "Да" : "Нет"};
    history.push({...event,...legalFields(r)});
    if(h.type!=="payment") return;
    const key=`${r.partnerId}:${legalKey(r.partnerLegal)}:${legalKey(r.ourLegal)}:${r.direction}:${paymentId}`;
    if(!payments.has(key)) payments.set(key,{paymentId,partner:r.partner,direction:direction(r.direction),at:h.at,method:method(h.method),amount:0,orders:0,...legalFields(r)});
    const p=payments.get(key);p.amount=round(p.amount+h.amount);p.orders++;
    allocations.push({paymentId,partner:r.partner,direction:direction(r.direction),order:r.orderId,certificate:r.certificateId,client:r.client,amount:h.amount,at:h.at,...legalFields(r)});
  }));
  history.sort((a,b)=>Date.parse(a.at)-Date.parse(b.at));
  const info = [
    ["Тип данных","ДЕМО. Вымышленные данные, не бухгалтерские документы рабочего ЛК."],
    ["Выгружено",formatTime(exportedAt.toISOString())],
    ["Учебная дата",DEMO_DATE],["Роль",role],
    ["Область",overview ? "Все направления и состояния" : isReconciliation ? `Сверка: ${s.partnerName || "все партнёры"}, оба разрешённых направления` : `${s.partnerName || "Все партнёры"} · ${direction(s.direction)}`],
    ["Поиск",overview || isReconciliation ? "Не применяется" : s.analysis.q || "Без поиска"],
    ["Состояние",overview || isReconciliation ? "Все" : s.analysis.status],
    ["Период",isReconciliation ? `${s.reconciliation.from} — ${s.reconciliation.to}; даты финансовых событий` : `${s.analysis.from || "Без начала"} — ${s.analysis.to || "Без окончания"}; даты возникновения обязательств`],
    ["Количество расчётов",records.length],
    ["Страницы","Выгружен весь текущий отбор, не только видимая страница."],
    ["Суммы","RUB. Встречные долги не зачтены: «Итого» — справочная разница подтверждённых сумм (плюс — должны вам, минус — должны вы). «Подтверждено» — согласованный долг. «В ожидании» — обязательства, которые ещё не согласованы: в подтверждённый долг не входят, но показаны отдельно для сверки с 1С. Отменённые не входят никуда."],
    ["Заказы и партнёры","Текущий снимок задолженности; в режиме сверки не остаток на конец выбранного исторического периода."],
    ["Сверка","Остатки за выбранный период находятся на листе «Сверка». История / выплаты / распределения в этом режиме ограничены периодом."],
    ["Выплаты","Только подтверждённые события payment. Одна общая выплата — одна строка; доли находятся в «Распределение»."],
    ["История","Сумма относится к событию / доле заказа. Не суммируйте её повторно с листом «Выплаты». Запросы не меняют долг."],
    ["Формулы","Изменение ячеек файла не меняет данные RemCard. Формулы — проверочные, не изменение договорных условий."],
    ["Безопасность","Коды подтверждения, пароли и номера банковских счетов не выгружаются."],
    ["Юридические стороны","Имя получателя, тип, ИНН и КПП — снимки выбранных реквизитов на дату заказа. Банковские счета не включены. Смена профиля не меняет старые документы."],
  ];
  const reconciliationRows = reconciliation ? legalGroups(scope).flatMap(g=>{
    const v=reconcile(g.records,s.reconciliation);
    return (role==="agent" ? ["in"] : ["in","out"]).map((d)=>({partner:g.partner,direction:direction(d),from:s.reconciliation.from,to:s.reconciliation.to,opening:v[d].opening/100,obligations:v[d].obligations/100,payments:v[d].payments/100,cancellations:v[d].cancellations/100,closing:v[d].closing/100,...legalFields(g)}));
  }) : [];
  let summary = null;
  if (isReconciliation) {
    const view = reconciliationView({ ...s, incomingOnly: role === "agent" });
    summary = {
      title: s.partner ? `Сверка с партнёром ${s.partnerName}` : "Сверка за период", single: !!s.partner,
      from: s.reconciliation.from, to: s.reconciliation.to, exportedAt: formatTime(exportedAt.toISOString()),
      directions: view.directions.map(([key, label]) => ({ key, label, ...Object.fromEntries(Object.entries(view.result[key]).map(([k, v]) => [k, v / 100])) })),
      partners: partners.map((p) => ({ name: p.name, inn: p.inn, in: [p.incoming, p.incomingPending], out: [p.outgoing, p.outgoingPending] })),
      events: view.events.map((e) => ({ at: e.at, title: e.title, direction: direction(e.direction), partner: e.partner, order: `${e.items[0]?.orderId || ""}${e.items.length > 1 ? ` и ещё ${e.items.length - 1}` : ""}`, amount: e.type === "obligation" ? e.amount : -e.amount, type: e.type })),
    };
  }
  // Акт сверки — только в выгрузке «Сверка с партнёром»: тот же документ, что открывается кнопкой «Акт сверки».
  const acts = isReconciliation && s.partner ? buildActs({ ...s, incomingOnly: role === "agent" }) : null;
  if (acts) info.push(["Акт сверки","Лист «Акт сверки» — документ для подписи сторон: сальдо на начало, обороты и сальдо на конец периода. Только подтверждённые суммы; «в ожидании» не входит. Взаимозачёт актом не проводится."]);
  return {info,orders,categories,partners,summary,acts,payments:[...payments.values()],allocations,history,reconciliation:reconciliationRows,role,scope:overview?"all":isReconciliation?"reconciliation":s.direction,count:records.length};
}
const moneyFormat='#,##0.00;[Red]-#,##0.00';
// Оформление файла в стиле проекта: фирменная шапка, спокойные линии, «в ожидании» — янтарным.
const xl={brand:"FF84272B",brandSoft:"FFF8ECEC",white:"FFFFFFFF",text:"FF282B30",muted:"FF656970",line:"FFDCE0E3",soft:"FFF6F7F8",pending:"FF986000",pendingSoft:"FFFFF6E0",credit:"FF218450"};
const xlFill=(argb)=>({type:"pattern",pattern:"solid",fgColor:{argb}});
const xlFont=(o={})=>({name:"Calibri",size:11,color:{argb:xl.text},...o});
const xlLine={style:"thin",color:{argb:xl.line}};
const xlRub='#,##0.00 "₽";[Red]-#,##0.00 "₽"';
function excelDate(v) {
  if(!v || !Number.isFinite(Date.parse(v))) return null;
  if(/^\d{4}-\d\d-\d\d$/.test(v)) return new Date(`${v}T00:00:00Z`);
  const p=Object.fromEntries(new Intl.DateTimeFormat("en-GB",{timeZone:"Europe/Moscow",year:"numeric",month:"2-digit",day:"2-digit",hour:"2-digit",minute:"2-digit",second:"2-digit",hourCycle:"h23"}).formatToParts(new Date(v)).map(x=>[x.type,x.value]));
  return new Date(Date.UTC(+p.year,+p.month-1,+p.day,+p.hour,+p.minute,+p.second));
}
// Первый лист: то же, что на экране «Сверка за период» — итоги, сводка для 1С, операции.
function summarySheet(wb,m) {
  const ws=wb.addWorksheet("Сводка",{views:[{showGridLines:false}],properties:{defaultRowHeight:20,tabColor:{argb:xl.brand}}});
  const dirs=m.directions,both=dirs.length===2,W=both ? 6 : 5;
  const xlNet='"Вам должны" #,##0.00 "₽";"Вы должны" #,##0.00 "₽";0.00 "₽"';
  ws.columns=[{width:38},{width:22},{width:22},{width:22},{width:22},...(both ? [{width:30}] : [])];
  const day=(v)=>v.split("-").reverse().join(".");
  const span=(row,from,to)=>ws.mergeCells(row,from,row,to);
  const put=(row,column,value,style={})=>{const c=ws.getCell(row,column);c.value=value;c.font=xlFont(style.font);c.alignment={vertical:"middle",wrapText:true,...style.alignment};if(style.fill)c.fill=xlFill(style.fill);if(style.border)c.border=style.border;if(style.numFmt)c.numFmt=style.numFmt;return c;};
  const right={horizontal:"right"};
  const money=(row,column,value,style={})=>put(row,column,value,{numFmt:xlRub,alignment:right,...style,font:{...(typeof value==="number" && value===0 ? {color:{argb:xl.muted}} : {}),...style.font}});
  const section=(row,text)=>{span(row,1,W);put(row,1,text,{font:{size:13,bold:true,color:{argb:xl.brand}},border:{bottom:{style:"medium",color:{argb:xl.brand}}}});for(let c=2;c<=W;c++)ws.getCell(row,c).border={bottom:{style:"medium",color:{argb:xl.brand}}};ws.getRow(row).height=26;};
  const head=(row,column,text,alignment={})=>put(row,column,text,{font:{bold:true,color:{argb:xl.white}},fill:xl.brand,alignment:{horizontal:"center",...alignment}});
  let r=1;
  span(r,1,W);put(r,1,m.title,{font:{size:18,bold:true,color:{argb:xl.white}},fill:xl.brand,alignment:{indent:1}});ws.getRow(r).height=40;r++;
  span(r,1,W);put(r,1,`Период: ${day(m.from)} — ${day(m.to)}`,{font:{size:12,bold:true},fill:xl.brandSoft,alignment:{indent:1}});ws.getRow(r).height=26;r++;
  span(r,1,W);put(r,1,`RemCard · выгружено ${m.exportedAt} · учебные данные`,{font:{size:10,color:{argb:xl.muted}},alignment:{indent:1}});r+=2;

  section(r,"Итоги за период");r++;
  head(r,1,"Показатель",{horizontal:"left"});dirs.forEach((d,i)=>head(r,2+i,d.label,right));ws.getRow(r).height=24;r++;
  const first=r;
  [["opening","Долг на начало периода"],["obligations","+ Новые обязательства"],["payments","− Подтверждённые выплаты"],["cancellations","− Отмены и возвраты до выплаты"]].forEach(([key,label])=>{
    put(r,1,label,{border:{bottom:xlLine}});dirs.forEach((d,i)=>money(r,2+i,d[key],{border:{bottom:xlLine}}));r++;
  });
  put(r,1,"= Долг на конец периода",{font:{bold:true,size:12},fill:xl.brandSoft,border:{top:{style:"medium",color:{argb:xl.brand}}}});
  dirs.forEach((d,i)=>{const L=String.fromCharCode(66+i);money(r,2+i,{formula:`ROUND(${L}${first}+${L}${first+1}-${L}${first+2}-${L}${first+3},2)`,result:d.closing},{font:{bold:true,size:12},fill:xl.brandSoft,border:{top:{style:"medium",color:{argb:xl.brand}}}});});
  ws.getRow(r).height=26;r++;
  if(both){
    const net=Math.round((dirs[0].closing-dirs[1].closing)*100)/100;
    put(r,1,"Итого: кто кому остаётся должен",{font:{bold:true,size:12}});span(r,2,3);
    put(r,2,{formula:`ROUND(B${r-1}-C${r-1},2)`,result:net},{numFmt:xlNet,alignment:right,font:{bold:true,size:12,color:{argb:net>0 ? xl.credit : net<0 ? xl.brand : xl.muted}}});
    ws.getRow(r).height=26;r++;
  }
  r++;

  section(r,"Сводка для сверки с 1С");r++;
  head(r,1,"Контрагент",{horizontal:"left"});ws.mergeCells(r,1,r+1,1);
  dirs.forEach((d,i)=>{span(r,2+i*2,3+i*2);head(r,2+i*2,d.label);});if(both){head(r,6,"Итого",right);ws.mergeCells(r,6,r+1,6);}ws.getRow(r).height=24;r++;
  dirs.forEach((d,i)=>{head(r,2+i*2,"Подтверждено",right);head(r,3+i*2,"В ожидании",right);});ws.getRow(r).height=22;r++;
  const firstPartner=r;
  m.partners.forEach((p)=>{
    put(r,1,p.inn ? `${p.name}\nИНН ${p.inn}` : p.name,{border:{bottom:xlLine}});
    dirs.forEach((d,i)=>{
      money(r,2+i*2,p[d.key][0],{border:{bottom:xlLine}});
      const pending=p[d.key][1];
      money(r,3+i*2,pending,{border:{bottom:xlLine},...(pending>0 ? {font:{bold:true,color:{argb:xl.pending}},fill:xl.pendingSoft} : {})});
    });
    if(both){const net=Math.round((p.in[0]-p.out[0])*100)/100;put(r,6,{formula:`ROUND(B${r}-D${r},2)`,result:net},{numFmt:xlNet,alignment:right,border:{bottom:xlLine},font:{bold:true,color:{argb:net>0 ? xl.credit : net<0 ? xl.brand : xl.muted}}});}
    ws.getRow(r).height=p.inn ? 34 : 22;r++;
  });
  const totalStyle={font:{bold:true},fill:xl.brandSoft,border:{top:{style:"medium",color:{argb:xl.brand}}}};
  put(r,1,"Итого",totalStyle);
  dirs.forEach((d,i)=>[0,1].forEach((k)=>{
    const column=2+i*2+k,L=String.fromCharCode(64+column),sum=m.partners.reduce((n,p)=>n+p[d.key][k],0);
    money(r,column,m.partners.length ? {formula:`SUM(${L}${firstPartner}:${L}${r-1})`,result:sum} : 0,{...totalStyle,font:{bold:true,...(k && sum>0 ? {color:{argb:xl.pending}} : {})}});
  }));
  if(both){const net=Math.round(m.partners.reduce((n,p)=>n+p.in[0]-p.out[0],0)*100)/100;put(r,6,{formula:`ROUND(B${r}-D${r},2)`,result:net},{...totalStyle,numFmt:xlNet,alignment:right,font:{bold:true}});}
  ws.getRow(r).height=24;r++;
  span(r,1,W);put(r,1,(both ? "«Итого» — разница подтверждённых сумм: кто кому остаётся должен; взаимозачёт сам не проводится. " : "")+"«В ожидании» не входит в подтверждённый долг и показано отдельно, чтобы сумма совпадала с остатком в 1С. Те же суммы — на листе «Партнёры».",{font:{size:10,color:{argb:xl.muted}}});ws.getRow(r).height=30;r+=2;

  section(r,`Операции за период · ${m.events.length}`);r++;
  ["Событие","Дата, МСК","Направление","Контрагент"].forEach((t,i)=>head(r,1+i,t,{horizontal:"left"}));head(r,5,"Сумма",right);ws.getRow(r).height=24;
  const opsHead=r;r++;
  m.events.forEach((e,i)=>{
    const style={border:{bottom:xlLine},...(i%2 ? {fill:xl.soft} : {})};
    put(r,1,e.order ? `${e.title}\n${e.order}` : e.title,style);
    put(r,2,excelDate(e.at),{...style,numFmt:"dd.mm.yyyy hh:mm",alignment:{horizontal:"left"}});
    put(r,3,e.direction,style);put(r,4,e.partner,style);
    put(r,5,e.amount,{...style,numFmt:'+#,##0.00 "₽";-#,##0.00 "₽"',alignment:right,font:{bold:true,color:{argb:e.type==="payment" ? xl.credit : e.type==="cancel" ? xl.muted : xl.text}}});
    ws.getRow(r).height=e.order ? 34 : 22;r++;
  });
  if(!m.events.length){span(r,1,W);put(r,1,"За этот период операций нет.",{font:{color:{argb:xl.muted}}});r++;}
  else ws.autoFilter={from:{row:opsHead,column:1},to:{row:r-1,column:5}};
  ws.pageSetup={orientation:"portrait",paperSize:9,fitToPage:true,fitToWidth:1,fitToHeight:0,margins:{left:.4,right:.4,top:.5,bottom:.5,header:.2,footer:.2}};
  ws.headerFooter={oddFooter:"&L&8RemCard · сверка за период&R&8Стр. &P из &N"};
  return ws;
}
// Лист «Акт сверки»: тот же документ, что лист А4 (act.html). Сальдо и обороты считаются формулами.
function actSheet(wb,m,a,index) {
  const ws=wb.addWorksheet(index ? `Акт сверки ${index+1}` : "Акт сверки",{views:[{showGridLines:false}],properties:{defaultRowHeight:20,tabColor:{argb:xl.brand}}});
  ws.columns=[{width:13},{width:50},{width:17},{width:17},{width:17},{width:17}];
  const blank="____________________",our=a.our.name || blank,partner=a.partner.name,day=(v)=>v.split("-").reverse().join(".");
  const req=(p)=>[p.inn ? `ИНН ${p.inn}` : "",p.kpp ? `КПП ${p.kpp}` : ""].filter(Boolean).join(", ");
  const put=(row,column,value,style={})=>{const c=ws.getCell(row,column);if(value!==undefined)c.value=value;c.font=xlFont(style.font);c.alignment={vertical:"middle",wrapText:true,...style.alignment};if(style.fill)c.fill=xlFill(style.fill);if(style.border)c.border=style.border;if(style.numFmt)c.numFmt=style.numFmt;return c;};
  const span=(row,from,to)=>ws.mergeCells(row,from,row,to);
  const box={top:xlLine,bottom:xlLine,left:xlLine,right:xlLine},right={horizontal:"right"},num="#,##0.00";
  const head=(row,column,text,alignment={horizontal:"center"})=>put(row,column,text,{font:{bold:true,color:{argb:xl.white}},fill:xl.brand,alignment,border:box});
  let r=1;
  span(r,1,6);put(r,1,"Акт сверки взаимных расчётов",{font:{size:16,bold:true}});ws.getRow(r).height=30;r++;
  span(r,1,6);put(r,1,`за период ${m.period}`,{font:{size:12,color:{argb:xl.muted}},border:{bottom:{style:"medium",color:{argb:xl.brand}}}});for(let c=2;c<=6;c++)ws.getCell(r,c).border={bottom:{style:"medium",color:{argb:xl.brand}}};ws.getRow(r).height=24;r+=2;
  [["Сторона 1",our,a.our],["Сторона 2",partner,a.partner]].forEach(([label,name,p])=>{put(r,1,label,{font:{bold:true,color:{argb:xl.muted}}});span(r,2,6);put(r,2,req(p) ? `${name}, ${req(p)}` : name,{font:{bold:true}});ws.getRow(r).height=22;r++;});
  r++;
  span(r,1,6);put(r,1,"Стороны составили настоящий акт о том, что состояние взаимных расчётов по данным учёта следующее:");ws.getRow(r).height=22;r++;
  head(r,1,"Дата");ws.mergeCells(r,1,r+1,1);head(r,2,"Документ",{horizontal:"left"});ws.mergeCells(r,2,r+1,2);
  span(r,3,4);head(r,3,`По данным ${our}, ₽`);head(r,4,undefined);span(r,5,6);head(r,5,`По данным ${partner}, ₽`);head(r,6,undefined);ws.getRow(r).height=36;r++;
  head(r,1,undefined);head(r,2,undefined);["Дебет","Кредит","Дебет","Кредит"].forEach((t,i)=>head(r,3+i,t,right));ws.getRow(r).height=22;r++;
  const strong={font:{bold:true},fill:xl.brandSoft,border:box};
  const sums=(row,values,style={})=>values.forEach((v,i)=>put(row,3+i,v,{numFmt:num,alignment:right,border:box,...style}));
  const openRow=r;
  span(r,1,2);put(r,1,`Сальдо на ${day(m.from)}`,strong);put(r,2,undefined,strong);
  const od=Math.max(0,a.opening)/100,ok=Math.max(0,-a.opening)/100;sums(r,[od,ok,ok,od],strong);ws.getRow(r).height=22;r++;
  const first=r;
  a.rows.forEach((row)=>{
    put(r,1,row.date,{border:box});put(r,2,row.doc,{border:box});
    sums(r,[row.dt/100 || null,row.kt/100 || null,row.kt/100 || null,row.dt/100 || null]);
    ws.getRow(r).height=row.doc.length>52 ? 34 : 22;r++;
  });
  if(!a.rows.length){span(r,1,6);put(r,1,"За период операций нет.",{font:{color:{argb:xl.muted}},border:box});r++;}
  const last=r-1,turn=r;
  span(r,1,2);put(r,1,"Обороты за период",strong);put(r,2,undefined,strong);
  sums(r,["C","D","E","F"].map((L,i)=>a.rows.length ? {formula:`SUM(${L}${first}:${L}${last})`,result:[a.dt,a.kt,a.kt,a.dt][i]/100} : 0),strong);ws.getRow(r).height=22;r++;
  const cd=Math.max(0,a.closing)/100,ck=Math.max(0,-a.closing)/100,end={...strong,border:{...box,bottom:{style:"medium",color:{argb:xl.text}}}};
  span(r,1,2);put(r,1,`Сальдо на ${day(m.to)}`,end);put(r,2,undefined,end);
  sums(r,[{formula:`MAX(0,ROUND(C${openRow}+C${turn}-D${openRow}-D${turn},2))`,result:cd},{formula:`MAX(0,ROUND(D${openRow}+D${turn}-C${openRow}-C${turn},2))`,result:ck},{formula:`D${r}`,result:ck},{formula:`C${r}`,result:cd}],end);ws.getRow(r).height=24;r+=2;
  span(r,1,6);put(r,1,a.conclusion,{font:{bold:true},fill:xl.soft,alignment:{indent:1}});ws.getRow(r).height=38;r+=2;
  span(r,1,2);put(r,1,`От ${our}`,{font:{bold:true}});span(r,4,6);put(r,4,`От ${partner}`,{font:{bold:true}});ws.getRow(r).height=34;r+=2;
  span(r,1,2);put(r,1,"______________ / ______________________");span(r,4,6);put(r,4,"______________ / ______________________");r++;
  span(r,1,2);put(r,1,"подпись / фамилия, инициалы",{font:{size:9,color:{argb:xl.muted}}});span(r,4,6);put(r,4,"подпись / фамилия, инициалы",{font:{size:9,color:{argb:xl.muted}}});r++;
  put(r,1,"М. П.",{font:{size:9,color:{argb:xl.muted}}});put(r,4,"М. П.",{font:{size:9,color:{argb:xl.muted}}});r+=2;
  span(r,1,6);put(r,1,"Сформировано в RemCard · учебные данные. В акт входят подтверждённые обязательства и выплаты; суммы «в ожидании» не включены.",{font:{size:9,color:{argb:xl.muted}}});ws.getRow(r).height=28;
  ws.pageSetup={orientation:"portrait",paperSize:9,fitToPage:true,fitToWidth:1,fitToHeight:0,margins:{left:.5,right:.5,top:.6,bottom:.6,header:.2,footer:.2}};
  return ws;
}
export function createSettlementWorkbook(model, ExcelJS) {
  const wb=new ExcelJS.Workbook();
  wb.creator="RemCard · учебный прототип";wb.created=new Date();wb.calcProperties.fullCalcOnLoad=true;
  const col=(key,header,type="text",width=22)=>({key,header,type,width});
  const legalCols=[col("legalType","Тип стороны партнёра"),col("legalName","Юридическое имя партнёра","text",40),col("inn","ИНН партнёра"),col("kpp","КПП партнёра"),col("requisiteId","ID набора реквизитов"),col("ourLegalName","Ваша юридическая сторона","text",40),col("ourInn","Ваш ИНН"),col("ourKpp","Ваш КПП")];
  function sheet(name,cols,rows,formulas={}) {
    if(name!=="Описание") cols=[...cols,...legalCols];
    const ws=wb.addWorksheet(name,{views:[{state:"frozen",ySplit:1,showGridLines:false}],properties:{defaultRowHeight:22,tabColor:{argb:name==="Партнёры" ? xl.brand : xl.line}}});
    ws.columns=cols.map(c=>({header:c.header,key:c.key,width:c.width}));
    rows.forEach((row)=> {
      const values={...row};cols.forEach(c=>{if(c.type==="date")values[c.key]=excelDate(row[c.key]);});
      const added=ws.addRow(values);
      for(const [key,fn] of Object.entries(formulas)) added.getCell(key).value={formula:fn(added.number,ws),result:row[key]};
    });
    ws.getRow(1).height=38;
    ws.getRow(1).eachCell(c=>{c.font={name:"Calibri",size:11,bold:true,color:{argb:"FFFFFFFF"}};c.fill=xlFill(xl.brand);c.alignment={vertical:"middle",wrapText:true,horizontal:["money","percent","number"].includes(cols[c.col-1]?.type) ? "right" : "left"};c.border={right:{style:"thin",color:{argb:"FF9C4A4E"}}};});
    cols.forEach(c=>{ws.getColumn(c.key).numFmt=c.type==="money" ? moneyFormat : c.type==="percent" ? "0.00%" : c.type==="date" ? "dd.mm.yyyy hh:mm" : c.type==="number" ? "0" : "@";});
    ws.eachRow((r,n)=>{
      if(n===1)return;
      let lines=1;
      r.eachCell({includeEmpty:true},cell=>{
        const type=cols[cell.col-1]?.type,pending=/pending$/i.test(cols[cell.col-1]?.key || "") && Number(cell.value)>0;
        cell.font=xlFont(pending ? {bold:true,color:{argb:xl.pending}} : type==="money" && cell.value===0 ? {color:{argb:xl.muted}} : {});
        cell.alignment={vertical:"top",wrapText:true};cell.border={bottom:xlLine};
        if(pending) cell.fill=xlFill(xl.pendingSoft); else if(n%2) cell.fill=xlFill(xl.soft);
        if(typeof cell.value==="string") lines=Math.max(lines,...cell.value.split("\n").map(v=>Math.ceil(v.length/Math.max(10,(cols[cell.col-1]?.width || 22)*.8))));
      });
      r.height=Math.max(22,lines*16+6);
    });
    ws.autoFilter={from:{row:1,column:1},to:{row:Math.max(1,rows.length+1),column:cols.length}};
    ws.pageSetup={orientation:"landscape",fitToPage:true,fitToWidth:1,fitToHeight:0};
    return ws;
  }
  const address=(ws,key,row)=>`${ws.getColumn(key).letter}${row}`;
  if(model.summary) summarySheet(wb,model.summary);
  if(model.acts) model.acts.acts.forEach((a,i)=>actSheet(wb,model.acts,a,i));
  const partnersSheet=sheet("Партнёры",[col("id","ID партнёра"),col("name","Партнёр","text",35),col("orders","Количество расчётов","number"),col("incoming","Мне должны, подтверждено, ₽","money"),col("incomingPending","Мне должны, в ожидании, ₽","money"),...(model.role==="agent"?[]:[col("outgoing","Я должен, подтверждено, ₽","money"),col("outgoingPending","Я должен, в ожидании, ₽","money"),col("net","Итого: плюс — должны мне, минус — должен я, ₽","money")])],model.partners);
  if(model.partners.length) {
    const last=model.partners.length+1,total=partnersSheet.addRow({name:"Итого"});
    ["orders","incoming","incomingPending",...(model.role==="agent" ? [] : ["outgoing","outgoingPending","net"])].forEach((key)=>{
      const letter=partnersSheet.getColumn(key).letter;
      total.getCell(key).value={formula:`SUM(${letter}2:${letter}${last})`,result:model.partners.reduce((n,p)=>n+p[key],0)};
    });
    total.height=24;
    for(let i=1;i<=partnersSheet.columnCount;i++) total.getCell(i).value ??= null;
    total.eachCell({includeEmpty:true},(c)=>{c.font=xlFont({bold:true});c.fill=xlFill(xl.brandSoft);c.border={top:{style:"medium",color:{argb:xl.brand}}};c.alignment={vertical:"middle"};});
  }
  sheet("Заказы",[
    col("id","ID расчёта"),col("partnerId","ID партнёра"),col("partner","Партнёр","text",35),col("direction","Направление"),col("order","Номер заказа"),col("certificate","Номер сертификата"),col("client","Клиент","text",32),col("creator","Автор сертификата","text",32),col("created","Возникло, МСК","date"),col("due","Срок выплаты","date"),col("state","Состояние"),col("gross","Без скидки, ₽","money"),col("discount","Скидка клиенту, ₽","money"),col("net","После скидки, ₽","money"),col("rate","Ставка вознаграждения","percent"),col("fee","Согласованное вознаграждение, ₽","money"),col("paid","Получение подтверждено, ₽","money"),col("balance","Остаток долга, ₽","money"),col("currency","Валюта")
  ],model.orders,{
    net:(n,w)=>`ROUND(${address(w,"gross",n)}-${address(w,"discount",n)},2)`,
    balance:(n,w)=>`IF(OR(${address(w,"state",n)}="Несогласовано",${address(w,"state",n)}="Отменено"),0,MAX(0,ROUND(${address(w,"fee",n)}-${address(w,"paid",n)},2)))`
  });
  sheet("Категории",[
    col("id","ID расчёта"),col("partner","Партнёр","text",35),col("direction","Направление"),col("order","Заказ"),col("certificate","Сертификат"),col("category","Категория","text",40),col("gross","Без скидки, ₽","money"),col("discountRate","Скидка, %","percent"),col("discount","Скидка, ₽","money"),col("net","После скидки, ₽","money"),col("rate","Ставка вознаграждения","percent"),col("fee","Вознаграждение, ₽","money")
  ],model.categories,{discount:(n,w)=>`ROUND(${address(w,"gross",n)}-${address(w,"net",n)},2)`,fee:(n,w)=>`ROUND(${address(w,"net",n)}*${address(w,"rate",n)},2)`});
  sheet("Выплаты",[col("paymentId","ID подтверждённой выплаты","text",30),col("partner","Партнёр","text",35),col("direction","Направление"),col("at","Подтверждено, МСК","date"),col("method","Способ"),col("amount","Сумма всей выплаты, ₽","money"),col("orders","Количество распределений","number")],model.payments);
  sheet("Распределение",[col("paymentId","ID выплаты","text",30),col("partner","Партнёр","text",35),col("direction","Направление"),col("order","Заказ"),col("certificate","Сертификат"),col("client","Клиент","text",32),col("amount","Доля по заказу, ₽","money"),col("at","Подтверждено, МСК","date")],model.allocations);
  sheet("История",[col("id","ID расчёта"),col("partner","Партнёр","text",35),col("direction","Направление"),col("order","Заказ"),col("certificate","Сертификат"),col("client","Клиент","text",32),col("at","Дата события, МСК","date"),col("title","Событие","text",40),col("type","Тип события"),col("amount","Сумма события / доли, ₽","money"),col("delta","Изменение долга, ₽","money"),col("paymentId","ID выплаты","text",30),col("method","Способ"),col("financial","Влияет на долг")],model.history);
  if(model.reconciliation.length) sheet("Сверка",[col("partner","Партнёр","text",35),col("direction","Направление"),col("from","Начало периода","date"),col("to","Конец периода","date"),col("opening","Долг на начало, ₽","money"),col("obligations","Новые обязательства, ₽","money"),col("payments","Подтверждённые выплаты, ₽","money"),col("cancellations","Отменено до выплаты, ₽","money"),col("closing","Долг на конец, ₽","money")],model.reconciliation,{closing:(n,w)=>`ROUND(${address(w,"opening",n)}+${address(w,"obligations",n)}-${address(w,"payments",n)}-${address(w,"cancellations",n)},2)`});
  sheet("Описание",[col("key","Параметр","text",25),col("value","Значение","text",100)],model.info.map(([key,value])=>({key,value})));
  return wb;
}
let library;
export function loadExcelLibrary() {
  if(globalThis.ExcelJS) return Promise.resolve(globalThis.ExcelJS);
  if(!library) library=new Promise((resolve,reject)=>{
    const script=document.createElement("script");
    script.src=new URL("./vendor/exceljs.min.js",import.meta.url).href;
    script.onload=()=>resolve(globalThis.ExcelJS);
    script.onerror=()=>{script.remove();library=null;reject(new Error("Не удалось загрузить модуль Excel. Попробуйте ещё раз."));};
    document.head.append(script);
  });
  return library;
}
function loadExcel() {
  return loadExcelLibrary();
}
export async function downloadSettlementExport(s,role) {
  const model=buildSettlementExport(s,role);
  const ExcelJS=await loadExcel();
  const wb=createSettlementWorkbook(model,ExcelJS);
  const buffer=await wb.xlsx.writeBuffer();
  const blob=new Blob([buffer],{type:"application/vnd.openxmlformats-officedocument.spreadsheetml.sheet"});
  const url=URL.createObjectURL(blob),a=document.createElement("a");
  a.href=url;a.download=model.summary ? `RemCard-sverka-${model.summary.from}_${model.summary.to}.xlsx` : `RemCard-demo-${model.scope}-${new Date().toISOString().slice(0,10)}.xlsx`;
  document.body.append(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(url),60000);
  return model.count;
}

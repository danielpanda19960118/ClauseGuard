(function(root){
'use strict';
const RULES=[
{id:'liability-unlimited',category:'Liability',severity:'critical',score:25,pattern:/unlimited liability|liable for all (?:losses|damages)|without limitation.{0,40}liabilit/i,title:'Unlimited liability',advice:'Cap aggregate liability (e.g. fees paid in prior 12 months) and exclude indirect/consequential loss.',redline:'Each party\u2019s aggregate liability shall not exceed the fees paid in the 12 months preceding the claim. Neither party is liable for indirect or consequential loss.'},
{id:'liability-uncapped-indirect',category:'Liability',severity:'high',score:16,pattern:/consequential (?:loss|damages)|loss of profit/i,title:'Consequential loss exposure',advice:'Exclude loss of profit and consequential damages, or cap them expressly.',redline:'Neither party shall be liable for loss of profit or indirect or consequential damages.'},
{id:'indemnity-broad',category:'Indemnity',severity:'critical',score:24,pattern:/indemnif\w+.{0,80}(?:all|any) (?:claims|losses|liabilities)/i,title:'Broad indemnity',advice:'Narrow indemnity to third-party claims caused by the indemnifying party\u2019s breach or negligence; add cap and control-of-defence.',redline:'Each party shall indemnify the other only against third-party claims arising from its negligence or material breach, subject to the liability cap.'},
{id:'termination-convenience',category:'Termination',severity:'high',score:15,pattern:/terminate (?:this agreement )?for convenience|terminate at any time (?:with|without)/i,title:'Termination for convenience',advice:'Require minimum notice (30-90 days) and payment for services rendered / committed costs.',redline:'Either party may terminate for convenience on at least 60 days\u2019 written notice; fees for services rendered remain payable.'},
{id:'termination-immediate',category:'Termination',severity:'medium',score:10,pattern:/terminate immediately|immediate termination/i,title:'Immediate termination right',advice:'Limit immediate termination to material breach, insolvency, or illegality; add cure period.',redline:'A party may terminate immediately only for material breach uncured 15 days after notice, insolvency, or illegality.'},
{id:'auto-renewal',category:'Auto-renewal',severity:'high',score:16,pattern:/automatically renew|auto-?renew/i,title:'Auto-renewal',advice:'Add renewal reminder, price cap on renewal, and opt-out notice window you can diarise.',redline:'This agreement renews only on written agreement; any renewal price increase shall not exceed CPI or 3%, whichever is lower.'},
{id:'ip-assignment',category:'IP',severity:'critical',score:22,pattern:/assigns? all (?:right|title|interest).{0,60}intellectual property|all intellectual property.{0,40}(?:belongs|vests|owned) (?:to|by) (?:the )?(?:client|customer|company)/i,title:'Broad IP assignment',advice:'Assign only deliverables paid for; retain pre-existing IP, tools, and know-how with a licence back.',redline:'Client owns deliverables upon full payment. Provider retains pre-existing IP and tools, licensed to Client as embedded in the deliverables.'},
{id:'ip-license-perpetual',category:'IP',severity:'medium',score:10,pattern:/perpetual,? irrevocable.{0,40}licen[cs]e/i,title:'Perpetual irrevocable licence',advice:'Scope licence to purpose, territory, and material provided; exclude unrelated use.',redline:'Licence is limited to use of the materials for the purposes of this agreement.'},
{id:'confidentiality-long',category:'Confidentiality',severity:'medium',score:9,pattern:/confidential\w*.{0,80}(?:indefinitely|in perpetuity|forever)/i,title:'Indefinite confidentiality',advice:'Time-limit confidentiality (2-5 years), carve out public/independently developed information.',redline:'Confidentiality obligations expire 3 years after disclosure, excluding trade secrets while they remain secret.'},
{id:'confidentiality-oneway',category:'Confidentiality',severity:'low',score:5,pattern:/recipient shall keep.{0,40}confidential/i,title:'One-way confidentiality check',advice:'Confirm confidentiality is mutual if both parties disclose sensitive information.',redline:'Each party shall keep the other\u2019s confidential information confidential on the same terms.'},
{id:'payment-late-interest',category:'Payment',severity:'medium',score:9,pattern:/interest.{0,40}(?:\d+(?:\.\d+)?\s*%|per month)/i,title:'Late-payment interest',advice:'Check rate is lawful and proportionate; add grace period and dispute carve-out.',redline:'Undisputed overdue amounts bear interest at 1% per month after a 14-day grace period.'},
{id:'payment-terms-long',category:'Payment',severity:'medium',score:10,pattern:/payable within (?:60|90|120) days|net (?:60|90|120)/i,title:'Long payment terms',advice:'Push for Net 14-30, deposits for large work, and suspension right for non-payment.',redline:'Invoices are payable within 30 days. Provider may suspend services for undisputed amounts overdue by more than 14 days.'},
{id:'jurisdiction-foreign',category:'Jurisdiction',severity:'high',score:14,pattern:/governed by the laws of|exclusive jurisdiction of the courts/i,title:'Governing law / jurisdiction',advice:'Confirm governing law and forum are acceptable and enforceable where you operate; consider arbitration seat.',redline:'This agreement is governed by [your jurisdiction] law; disputes go to mediation then arbitration in [seat].'},
{id:'noncompete',category:'Restrictive covenants',severity:'high',score:17,pattern:/non-?compete|shall not compete|restrictive covenant/i,title:'Non-compete restriction',advice:'Narrow scope, geography, and duration; ensure enforceability and carve out existing clients.',redline:'Any non-compete is limited to named direct competitors, [territory], for 6 months after termination.'},
{id:'nonsolicit',category:'Restrictive covenants',severity:'medium',score:9,pattern:/non-?solicit|shall not solicit/i,title:'Non-solicitation',advice:'Limit to staff directly involved, 6-12 months, with general advertising carve-out.',redline:'Non-solicitation applies only to personnel directly involved, for 12 months, excluding general recruitment advertising.'},
{id:'warranty-broad',category:'Warranty',severity:'medium',score:10,pattern:/warrants? that.{0,60}(?:error-free|fit for (?:any|all) purpose|uninterrupted)/i,title:'Broad warranty',advice:'Warrant professional performance, not error-free or fitness for all purposes; add remedy limit.',redline:'Provider warrants services will be performed professionally; sole remedy is re-performance or fee refund for affected services.'},
{id:'data-protection',category:'Data',severity:'high',score:14,pattern:/personal data|data protection|GDPR/i,title:'Personal data obligations',advice:'Attach DPA, define controller/processor, breach notice window, sub-processors, deletion on exit.',redline:'Parties shall sign the attached DPA; processor shall notify controller of a personal-data breach within 48 hours.'},
{id:'force-majeure-missing',category:'Force majeure',severity:'low',score:4,pattern:/force majeure/i,title:'Force majeure present',advice:'Check events list, notice duty, and termination right if prolonged.',redline:'If force majeure prevents performance for 60 days, either party may terminate on notice.'},
{id:'entire-agreement',category:'Boilerplate',severity:'low',score:3,pattern:/entire agreement/i,title:'Entire agreement clause',advice:'Ensure proposals, SOWs, and side emails you rely on are incorporated or re-stated.',redline:'This agreement, including its schedules and SOWs, is the entire agreement.'},
{id:'assignment',category:'Boilerplate',severity:'medium',score:8,pattern:/may assign this agreement without|assign.{0,30}without (?:prior )?consent/i,title:'Free assignment right',advice:'Require consent for assignment except to a successor in a genuine sale of business.',redline:'Neither party may assign without consent, except to a successor acquiring all or substantially all of its business.'}
];
const MISSING=[
{id:'missing-liability-cap',category:'Liability',severity:'high',score:14,check:/liability.{0,60}(?:cap|not exceed|limited to)/i,title:'No liability cap found',advice:'Add an aggregate liability cap tied to fees paid.',redline:'Aggregate liability is capped at fees paid in the prior 12 months.'},
{id:'missing-termination',category:'Termination',severity:'medium',score:8,check:/terminat/i,title:'No termination clause found',advice:'Add termination for cause, convenience notice, and exit assistance.',redline:'Either party may terminate for material breach uncured 15 days after notice.'},
{id:'missing-confidentiality',category:'Confidentiality',severity:'medium',score:8,check:/confidential/i,title:'No confidentiality clause found',advice:'Add mutual confidentiality with standard carve-outs.',redline:'Each party shall protect the other\u2019s confidential information for 3 years after disclosure.'},
{id:'missing-governing-law',category:'Jurisdiction',severity:'medium',score:8,check:/governed by|jurisdiction|arbitration/i,title:'No governing law found',advice:'Specify governing law and dispute forum.',redline:'Governing law: [jurisdiction]. Disputes: mediation, then arbitration in [seat].'},
{id:'missing-payment',category:'Payment',severity:'medium',score:8,check:/invoice|payment|fees/i,title:'No payment terms found',advice:'Specify fees, invoicing, due date, taxes, and late-payment remedy.',redline:'Fees are invoiced monthly in advance and payable within 30 days.'}
];
function escapeHtml(s){return String(s==null?'':s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));}
function segmentClauses(text){
 const t=String(text||'').replace(/\r\n/g,'\n').trim(); if(!t) return [];
 const parts=t.split(/\n\s*\n+/).map(s=>s.trim()).filter(Boolean);
 let clauses=[];
 for(const p of parts){
   // split numbered clauses inside a block
   const split=p.split(/\n(?=\s*(?:\d+(?:\.\d+)*[.)]\s+|[A-Z][A-Za-z ]{2,40}:\s))/).map(s=>s.trim()).filter(Boolean);
   clauses.push(...split);
 }
 return clauses.map((text,i)=>{
   const m=text.match(/^\s*(\d+(?:\.\d+)*)[.)]?\s+([A-Z][^\n.]{0,60})?/);
   const heading=(text.split('\n')[0]||'').slice(0,80);
   return {index:i+1,heading,text,words:text.split(/\s+/).filter(Boolean).length};
 });
}
function reviewContract(text){
 const clauses=segmentClauses(text); const findings=[];
 for(const c of clauses){ for(const r of RULES){ if(r.pattern.test(c.text)){ findings.push({ruleId:r.id,category:r.category,severity:r.severity,score:r.score,title:r.title,advice:r.advice,redline:r.redline,clauseIndex:c.index,heading:c.heading,excerpt:c.text.slice(0,240)}); } } }
 for(const m of MISSING){ if(!m.check.test(String(text||''))){ findings.push({ruleId:m.id,category:m.category,severity:m.severity,score:m.score,title:m.title,advice:m.advice,redline:m.redline,clauseIndex:null,heading:'Missing clause',excerpt:''}); } }
 const raw=findings.reduce((a,f)=>a+f.score,0);
 const riskScore=Math.round(100*(1-Math.exp(-raw/70)));
 const level=riskScore>=60?'Critical':riskScore>=40?'High':riskScore>=20?'Medium':'Low';
 const byCategory={}; const bySeverity={critical:0,high:0,medium:0,low:0};
 for(const f of findings){byCategory[f.category]=(byCategory[f.category]||0)+1;bySeverity[f.severity]++;}
 return {clauses,findings,riskScore,level,byCategory,bySeverity,wordCount:String(text||'').split(/\s+/).filter(Boolean).length};
}
function normalize(s){return String(s||'').toLowerCase().replace(/[^a-z0-9 ]/g,' ').replace(/\s+/g,' ').trim();}
function compareVersions(a,b){
 const ca=segmentClauses(a),cb=segmentClauses(b);
 const setA=new Map(ca.map(c=>[normalize(c.text),c])),setB=new Map(cb.map(c=>[normalize(c.text),c]));
 const added=cb.filter(c=>!setA.has(normalize(c.text)));
 const removed=ca.filter(c=>!setB.has(normalize(c.text)));
 const ra=reviewContract(a),rb=reviewContract(b);
 return {added,removed,unchanged:ca.length-removed.length,riskBefore:ra.riskScore,riskAfter:rb.riskScore,riskDelta:rb.riskScore-ra.riskScore,findingsBefore:ra.findings.length,findingsAfter:rb.findings.length};
}
function dashboard(reviews){
 const list=Array.isArray(reviews)?reviews:[];
 const byCategory={},bySeverity={critical:0,high:0,medium:0,low:0}; let totalRisk=0,totalFindings=0;
 for(const r of list){totalRisk+=r.riskScore||0;totalFindings+=(r.findings||[]).length;
  for(const f of (r.findings||[])){byCategory[f.category]=(byCategory[f.category]||0)+1;if(bySeverity[f.severity]!=null)bySeverity[f.severity]++;}}
 return {contracts:list.length,averageRisk:list.length?Math.round(totalRisk/list.length):0,totalFindings,byCategory,bySeverity,
  topCategories:Object.entries(byCategory).sort((x,y)=>y[1]-x[1]).slice(0,5).map(([category,count])=>({category,count}))};
}
function exportReport(review,title){
 const lines=[`# Contract Review Report — ${title||'Untitled'}`,``, `Risk score: ${review.riskScore}/100 (${review.level})`,`Clauses: ${review.clauses.length} | Words: ${review.wordCount} | Findings: ${review.findings.length}`,``,`> Rule-based flagging only. Not legal advice. Have a qualified lawyer review before signing.`,``];
 for(const f of review.findings){lines.push(`## [${f.severity.toUpperCase()}] ${f.title} (${f.category})`);lines.push(f.clauseIndex?`Clause ${f.clauseIndex}: ${f.heading}`:'Missing clause');if(f.excerpt)lines.push(`> ${f.excerpt}`);lines.push(`Advice: ${f.advice}`);lines.push(`Suggested redline: ${f.redline}`);lines.push('');}
 return lines.join('\n');
}
function exportCsv(review){
 const q=v=>'"'+String(v==null?'':v).replace(/"/g,'""')+'"';
 const rows=[['severity','category','title','clause','advice','redline'].join(',')];
 for(const f of review.findings)rows.push([f.severity,f.category,f.title,f.clauseIndex||'',f.advice,f.redline].map(q).join(','));
 return rows.join('\n');
}
const DEMO_CONTRACT=`1. Services. Provider shall provide consulting services as described in each statement of work. Fees are invoiced monthly and payable within 90 days. Late amounts bear interest at 2% per month.

2. Liability. Provider accepts unlimited liability for all losses arising under this agreement, including loss of profit and consequential damages.

3. Indemnity. Provider shall indemnify Client against all claims, losses and liabilities of any kind.

4. Term and Renewal. This agreement automatically renews for successive 12-month terms unless Client gives notice 90 days before renewal. Client may terminate for convenience at any time without notice.

5. Intellectual Property. Provider assigns all right, title and interest in intellectual property created before or during the services to Client, including Provider tools and know-how.

6. Confidentiality. Recipient shall keep all information confidential indefinitely.

7. Restrictive Covenants. Provider agrees to a non-compete and shall not solicit any client or employee of Client for 3 years worldwide.

8. Governing Law. This agreement is governed by the laws of Delaware and subject to the exclusive jurisdiction of the courts of Delaware. Provider may assign this agreement without consent.

9. Data. Provider will process personal data on behalf of Client.

10. Entire Agreement. This is the entire agreement between the parties.`;
const DEMO_CONTRACT_V2=DEMO_CONTRACT.replace('unlimited liability for all losses','liability capped at fees paid in the prior 12 months').replace('payable within 90 days','payable within 30 days').replace('automatically renews for successive 12-month terms unless Client gives notice 90 days before renewal','renews only on written agreement');
const api={RULES,MISSING,escapeHtml,segmentClauses,reviewContract,compareVersions,dashboard,exportReport,exportCsv,DEMO_CONTRACT,DEMO_CONTRACT_V2};
if(typeof module!=='undefined'&&module.exports)module.exports=api; root.ContractCore=api;
})(typeof window!=='undefined'?window:globalThis);

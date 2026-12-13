/* AUTOATS shared logic */
const $ = (id) => document.getElementById(id);
const STORE_KEY = 'autoats_state_v1';
const SHARED_EMAILJS_CONFIG = { publicKey:'', serviceId:'', templateId:'' };

function loadState(){
  try { return JSON.parse(localStorage.getItem(STORE_KEY) || '{}'); } catch(e){ return {}; }
}
function saveState(patch){
  const s = {...loadState(), ...patch};
  localStorage.setItem(STORE_KEY, JSON.stringify(s));
  return s;
}
function getState(){ return loadState(); }
function esc(s){ return (s||'').toString().replace(/[&<>"]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c])); }
function cleanText(s){ return (s||'').replace(/\r/g,'').replace(/[ \t]+/g,' ').replace(/\n{3,}/g,'\n\n').trim(); }
function words(s){ return cleanText(s).split(/\s+/).filter(Boolean); }
function lower(s){ return (s||'').toLowerCase(); }
function unique(arr){ return [...new Set(arr.filter(Boolean))]; }
function setStatus(msg, isError=false){ const el=$('statusLine'); if(!el) return; el.textContent=msg; el.style.color=isError?'#d21f0f':'#5d6d82'; }
function setEmailSendStatus(msg,isError=false){ const el=$('emailSendStatus'); if(!el) return; el.textContent=msg; el.style.color=isError?'#d21f0f':'#1a8a4a'; }

function getFormData(){
  const s=getState();
  return {
    name:s.studentName||$ ('studentName')?.value?.trim()||'[Your Name]',
    email:s.studentEmail||$('studentEmail')?.value?.trim()||'[your.email@example.com]',
    college:s.collegeName||$('collegeName')?.value?.trim()||'[Your College]',
    department:s.department||$('department')?.value?.trim()||'[Department]',
    stream:s.stream||$('stream')?.value?.trim()||'[Stream/Course]',
    company:s.companyName||$('companyName')?.value?.trim()||'[Company Name]',
    role:s.roleName||$('roleName')?.value?.trim()||'[Target Role]',
    hrEmail:s.hrEmail||$('hrEmail')?.value?.trim()||'',
    level:s.experienceLevel||$('experienceLevel')?.value||'student'
  };
}
function bindInput(id, key){
  const el=$(id); if(!el) return;
  const s=getState(); if(s[key]!==undefined && el.value=== '') el.value=s[key];
  el.addEventListener('input', ()=>saveState({[key]:el.value}));
}
function hydrateCommonFields(){
  ['studentName','studentEmail','collegeName','department','stream','companyName','roleName','hrEmail','experienceLevel','resumeText','jdText','googleFormUrl'].forEach(id=>{
    const el=$(id); if(!el) return;
    const s=getState();
    const map={studentName:'studentName',studentEmail:'studentEmail',collegeName:'collegeName',department:'department',stream:'stream',companyName:'companyName',roleName:'roleName',hrEmail:'hrEmail',experienceLevel:'experienceLevel',resumeText:'resumeText',jdText:'jdText',googleFormUrl:'googleFormUrl'};
    if(s[map[id]]!==undefined) el.value=s[map[id]];
    el.addEventListener('input', ()=>{ saveState({[map[id]]:el.value}); if(id!=='resumeText'&&id!=='jdText'&&id!=='googleFormUrl') refreshSummary(); });
    if(el.tagName==='SELECT') el.addEventListener('change', ()=>{ saveState({[map[id]]:el.value}); refreshSummary(); });
  });
  refreshSummary();
}

function refreshSummary(){
  const d=getFormData();
  const set=(id,val)=>{const el=$(id); if(el) el.textContent=val;};
  set('fpName',d.name); set('fpEmail',d.email); set('fpCollege',d.college);
  set('fpDept',`${d.department} / ${d.stream}`); set('fpTarget',`${d.company} / ${d.role}`);
}

function requireLogin(){
  const ok = localStorage.getItem('autoats_logged_in')==='1';
  const page = location.pathname.split('/').pop().toLowerCase();
  if(!ok && page !== 'index.html' && page !== ''){
    location.href='index.html';
  }
}
function doLogout(){ localStorage.removeItem('autoats_logged_in'); location.href='index.html'; }

/* ---------- Account, login & password reset ---------- */
const ACCOUNT_KEY='autoats_account_v1';
const RESET_KEY='autoats_reset_v1';
const DEFAULT_LOGIN_CREDS={email:'brightbrothers@bitmesra.ac.in',password:'AUTOATS@2026'};

function loadAccount(){
  let a=null;
  try{ a=JSON.parse(localStorage.getItem(ACCOUNT_KEY)||'null'); }catch(e){}
  if(!a||!a.email){
    a={email:DEFAULT_LOGIN_CREDS.email,phone:'',passHash:'',createdAt:new Date().toISOString()};
    localStorage.setItem(ACCOUNT_KEY,JSON.stringify(a));
  }
  return a;
}
function saveAccount(patch){
  const a={...loadAccount(),...patch,updatedAt:new Date().toISOString()};
  localStorage.setItem(ACCOUNT_KEY,JSON.stringify(a));
  return a;
}
async function hashPassword(pass){
  const text='autoats::'+(pass||'');
  if(window.crypto&&crypto.subtle&&crypto.subtle.digest){
    try{
      const buf=await crypto.subtle.digest('SHA-256',new TextEncoder().encode(text));
      return [...new Uint8Array(buf)].map(b=>b.toString(16).padStart(2,'0')).join('');
    }catch(e){}
  }
  let h1=0xdeadbeef,h2=0x41c6ce57;
  for(let i=0;i<text.length;i++){ const ch=text.charCodeAt(i); h1=Math.imul(h1^ch,2654435761); h2=Math.imul(h2^ch,1597334677); }
  h1=Math.imul(h1^(h1>>>16),2246822507)^Math.imul(h2^(h2>>>13),3266489909);
  h2=Math.imul(h2^(h2>>>16),2246822507)^Math.imul(h1^(h1>>>13),3266489909);
  return ('0000000000000000'+(h2>>>0).toString(16)).slice(-8)+('0000000000000000'+(h1>>>0).toString(16)).slice(-8);
}
function normalizePhone(p){ return (p||'').replace(/\D/g,'').slice(-10); }
function formatPhone(p){ const d=normalizePhone(p); return d?d.replace(/(\d{5})(\d{5})/,'$1 $2'):''; }
function maskContact(v){
  const val=(v||'').toString();
  if(val.includes('@')){ const parts=val.split('@'); return (parts[0].charAt(0)||'*')+'***@'+parts[1]; }
  const d=normalizePhone(val); return d?'******'+d.slice(-4):'';
}
async function verifyLoginCredentials(email,pass){
  const a=loadAccount();
  if((email||'').trim().toLowerCase()!==a.email.toLowerCase()) return {ok:false,reason:'email'};
  if(!a.passHash){
    if(pass===DEFAULT_LOGIN_CREDS.password){
      const h=await hashPassword(pass);
      saveAccount({passHash:h});
      return {ok:true,reason:'default-migrated'};
    }
    return {ok:false,reason:'pass'};
  }
  const h=await hashPassword(pass);
  return h===a.passHash?{ok:true}:{ok:false,reason:'pass'};
}
function findRecoveryContact(input){
  const a=loadAccount(); const v=(input||'').trim();
  if(!v) return {ok:false,reason:'empty'};
  if(v.includes('@')) return v.toLowerCase()===a.email.toLowerCase()?{ok:true,channel:'email',target:a.email}:{ok:false,reason:'no-match'};
  if(!a.phone) return {ok:false,reason:'no-phone'};
  const d=normalizePhone(v);
  if(d.length<10) return {ok:false,reason:'bad-phone'};
  return d===normalizePhone(a.phone)?{ok:true,channel:'mobile',target:a.phone}:{ok:false,reason:'no-match'};
}
function createResetRequest(channel,target){
  const code=String(Math.floor(100000+Math.random()*900000));
  const req={code,channel,target,createdAt:Date.now(),expiresAt:Date.now()+10*60*1000,attempts:0,verified:false};
  localStorage.setItem(RESET_KEY,JSON.stringify(req));
  return req;
}
function getResetRequest(){ try{ return JSON.parse(localStorage.getItem(RESET_KEY)||'null'); }catch(e){ return null; } }
function clearResetRequest(){ localStorage.removeItem(RESET_KEY); }
function verifyResetCode(input){
  const req=getResetRequest();
  if(!req) return {ok:false,reason:'none'};
  if(Date.now()>req.expiresAt){ clearResetRequest(); return {ok:false,reason:'expired'}; }
  if((req.attempts||0)>=5){ clearResetRequest(); return {ok:false,reason:'locked'}; }
  req.attempts=(req.attempts||0)+1;
  if((input||'').trim()!==req.code){
    localStorage.setItem(RESET_KEY,JSON.stringify(req));
    return {ok:false,reason:'wrong',attemptsLeft:5-req.attempts};
  }
  req.verified=true;
  localStorage.setItem(RESET_KEY,JSON.stringify(req));
  return {ok:true,request:req};
}
function validateNewPassword(pass){
  if(!pass||pass.length<8) return 'Password must be at least 8 characters long.';
  if(!/[A-Za-z]/.test(pass)||!/\d/.test(pass)) return 'Password must include at least one letter and one number.';
  return '';
}
async function updateAccountPassword(newPass){
  const h=await hashPassword(newPass);
  saveAccount({passHash:h,passwordUpdatedAt:new Date().toISOString()});
  clearResetRequest();
  return true;
}
async function sendResetEmail(target,code,name){
  const cfg=getEmailJsConfig();
  if(!cfg.publicKey||!cfg.serviceId||!cfg.templateId) return {sent:false,reason:'not-configured'};
  if(!window.emailjs) return {sent:false,reason:'lib-missing'};
  try{
    emailjs.init({publicKey:cfg.publicKey});
    await emailjs.send(cfg.serviceId,cfg.templateId,{
      to_email:target,to_name:name||target,from_name:'AUTOATS Security',reply_to:target,
      subject:'AUTOATS password reset verification code',
      message:`Your AUTOATS verification code is ${code}. It expires in 10 minutes. If you did not request this, please ignore this email.`,
      applicant_name:name||target,applicant_email:target,company:'AUTOATS',role:'Password reset'
    });
    return {sent:true};
  }catch(err){ return {sent:false,reason:(err&&(err.text||err.message))||'send-failed'}; }
}

async function extractTextFromFile(file){
  const name=file.name.toLowerCase();
  if(name.endsWith('.txt')||name.endsWith('.md')||name.endsWith('.html')) return await file.text();
  if(name.endsWith('.pdf')){
    const buf=await file.arrayBuffer();
    const pdfjsLib=window['pdfjs-dist/build/pdf'];
    pdfjsLib.GlobalWorkerOptions.workerSrc='https://cdnjs.cloudflare.com/ajax/libs/pdf.js/3.11.174/pdf.worker.min.js';
    const pdf=await pdfjsLib.getDocument({data:buf}).promise;
    let text=''; for(let i=1;i<=pdf.numPages;i++){ const page=await pdf.getPage(i); const content=await page.getTextContent(); text += content.items.map(it=>it.str).join(' ')+'\n'; }
    return text;
  }
  if(name.endsWith('.docx')){
    const buf=await file.arrayBuffer();
    const res=await window.mammoth.extractRawText({arrayBuffer:buf});
    return res.value||'';
  }
  throw new Error('Unsupported file type. Please upload PDF, DOCX, TXT, MD, or HTML.');
}

const ACTION_VERBS=['led','built','created','developed','designed','implemented','managed','improved','increased','reduced','optimized','analyzed','delivered','launched','organized','coordinated','automated','tested','deployed','resolved','achieved','collaborated','researched','presented','trained','supported','maintained','streamlined','negotiated','mentored'];
const STOPWORDS=new Set(['and','the','for','with','from','that','this','will','you','are','our','your','role','job','have','has','had','not','but','all','any','can','may','who','per','within','their','they','them','into','about','such','must','should','able','work','working','including','using','use','used','etc','also','years','year','experience','skills','skill','knowledge','ability','required','requirements','preferred','candidate','candidates','responsibilities','responsibility','qualification','qualifications','degree','good','strong','team','business','environment','across','more','than','well','make','least','plus','join','new','other','what','when','where','how','why','via','its','position','apply','application']);

function extractKeywords(text){
  const t=lower(text);
  const tokens=t.replace(/[^a-z0-9+.#\-\s]/g,' ').split(/\s+/).map(s=>s.trim()).filter(s=>s.length>=3 && !STOPWORDS.has(s) && !/^\d+$/.test(s));
  const multi=[]; const multiPatterns=['project management','data analysis','machine learning','deep learning','artificial intelligence','communication skills','problem solving','time management','customer service','business analysis','financial analysis','digital marketing','content writing','social media','microsoft excel','power bi','google analytics','cloud computing','web development','software development','data structures','object oriented','rest api','sql server','version control','ui ux','human resources','supply chain','quality assurance'];
  multiPatterns.forEach(p=>{ if(t.includes(p)) multi.push(p); });
  const freq={}; tokens.forEach(tok=>{freq[tok]=(freq[tok]||0)+1;});
  const ranked=Object.keys(freq).sort((a,b)=>freq[b]-freq[a]);
  return unique([...multi,...ranked]).slice(0,40);
}
function detectSections(text){
  const t=lower(text);
  const sections=[
    {key:'contact',label:'Contact Information',patterns:['email','phone','linkedin','github','portfolio','@']},
    {key:'summary',label:'Summary / Objective',patterns:['summary','objective','profile','about me']},
    {key:'education',label:'Education',patterns:['education','academic','university','college','b.tech','btech','b.e','bsc','b.sc','bcom','b.com','ba ','m.tech','mba','mca','degree']},
    {key:'skills',label:'Skills',patterns:['skills','technical skills','core competencies','technologies','tools']},
    {key:'experience',label:'Experience / Internships',patterns:['experience','internship','employment','work history','projects']},
    {key:'projects',label:'Projects',patterns:['project','projects','case study']},
    {key:'certifications',label:'Certifications / Achievements',patterns:['certification','certifications','certificate','achievement','achievements','awards']},
    {key:'extras',label:'Activities / Leadership / Extra',patterns:['leadership','volunteer','activities','extracurricular','positions of responsibility','publications']}
  ];
  return sections.map(s=>({...s,found:s.patterns.some(p=>t.includes(p))}));
}
const SKILL_DICTIONARY=['python','java','javascript','typescript','c','c++','c#','html','css','react','node.js','node','express','mongodb','sql','mysql','postgresql','oracle','firebase','aws','azure','gcp','docker','kubernetes','git','github','linux','data structures','algorithms','oop','machine learning','deep learning','artificial intelligence','data science','pandas','numpy','scikit-learn','tensorflow','pytorch','power bi','tableau','excel','advanced excel','digital marketing','seo','content writing','communication','leadership','teamwork','problem solving','project management','figma','ui/ux','rest api','django','flask','spring boot','android','kotlin','swift','php','laravel','wordpress'];
function escapeRe(s){ return (s||'').replace(/[.*+?^${}()|[\]\\]/g,'\\$&'); }
function parseResumeData(text){
  const t=cleanText(text||'');
  const lines=t.split(/\n/).map(l=>l.trim()).filter(Boolean);
  const email=(t.match(/[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,}/)||[''])[0];
  const phone=(t.match(/(\+?\d[\d\s\-()]{8,}\d)/)||[''])[0].trim();
  const linkMatches=t.match(/(?:https?:\/\/)?(?:www\.)?(?:linkedin\.com|github\.com)\/[^\s|,;]+/gi)||[];
  const links=unique(linkMatches.map(x=>x.trim())).join(', ');
  const skip=/^(resume|curriculum vitae|curriculum|vitae|cv|profile|summary|objective|contact|email|e-mail|phone|mobile|address|skills|education|experience|projects?|certifications?|achievements?|declaration|date|personal details)\b/i;
  let name='';
  for(const l of lines.slice(0,10)){
    const clean=l.replace(/[|•·]/g,' ').replace(/\s+/g,' ').trim();
    if(!clean||clean.length>60) continue;
    if(/@|https?:|www\.|\d{4,}/.test(clean)) continue;
    if(skip.test(clean)) continue;
    const w=clean.split(' ');
    if(w.length>=2&&w.length<=5&&w.every(x=>/^[A-Za-z][A-Za-z.'-]*$/.test(x))){ name=clean; break; }
  }
  const collegeLine=lines.find(l=>/(college|university|institute|academy|school of|\bBIT\b|\bIIT\b|\bNIT\b|\bIIIT\b)/i.test(l)&&!/skills|project|experience/i.test(l))||'';
  let college='';
  if(collegeLine){
    const segs=collegeLine.split(/[|,–—]/).map(s=>s.trim()).filter(Boolean);
    college=segs.find(s=>/(college|university|institute|academy|\bBIT\b|\bIIT\b|\bNIT\b|\bIIIT\b)/i.test(s))||segs[0]||'';
    college=college.replace(/^(B\.?Tech|B\.?E|B\.?Sc|B\.?Com|BCA|MCA|MBA|M\.?Tech|M\.?Sc|Ph\.?D|Diploma)\b[^,]*,\s*/i,'').trim();
  }
  const degreeLine=lines.find(l=>/\b(b\.?tech|b\.?e\b|bachelor|b\.?sc|b\.?com|bca|mca|mba|m\.?tech|master|ph\.?d|diploma)\b/i.test(l)&&!/(looking|seeking|objective|summary|aspiring)/i.test(l))||'';
  const degree=((degreeLine.match(/\b(B\.?Tech|B\.?E|B\.?Sc|B\.?Com|BCA|MCA|MBA|M\.?Tech|M\.?Sc|Ph\.?D|Diploma)\b[^,|–—]*/i)||[])[0]||'').replace(/\s+(student|candidate|looking|seeking|aspiring).*$/i,'').trim();
  const stream=degree.replace(/\s+(in|of)\s+.*$/i,'').trim()||degree;
  const dept=(t.match(/\b(?:computer science(?: and engineering)?|cse|information technology|electronics(?: and communication(?: engineering)?)?|ece|electrical(?: and electronics(?: engineering)?)?|eee|mechanical(?: engineering)?|civil(?: engineering)?|chemical(?: engineering)?|biotechnology|bioengineering|production(?: and industrial(?: engineering)?)?|industrial engineering|architecture|pharmacy|management studies|mathematics|physics|chemistry)\b/i)||[''])[0];
  const year=(t.match(/\b(20\d{2})\s*[-–—]\s*(20\d{2}|present)\b/i)||[''])[0];
  const cgpa=(t.match(/\b(?:cgpa|gpa|percentage)\s*[:\-–]?\s*([\d.]+)\s*(?:\/\s*10)?/i)||[])[1]||'';
  const skills=unique(SKILL_DICTIONARY.filter(s=>new RegExp('(^|[^a-z0-9+#.])'+escapeRe(s)+'([^a-z0-9+#.]|$)','i').test(t)));
  return {name,email,phone,links,college,degree,department:dept,stream,year,cgpa,skills};
}
function parseJdData(text){
  const j=cleanText(text||''); const lines=j.split(/\n/).map(x=>x.trim()).filter(Boolean);
  let role='';
  for(const l of lines.slice(0,6)){
    if(l.length>=3&&l.length<=90&&!/^(job description|responsibilities|requirements|about|company|location)/i.test(l)&&!/[.!]$/.test(l)){
      role=l.replace(/^(role|position|job title)\s*[:\-]\s*/i,'').replace(/\s*[-–—|].*$/,'').trim();
      break;
    }
  }
  const company=(j.match(/(?:company|organization|organisation)\s*[:\-]\s*([A-Za-z0-9&.' -]{2,50})/i)||[])[1]||((j.match(/\bat\s+([A-Z][A-Za-z0-9&.'-]*(?:\s+[A-Z][A-Za-z0-9&.'-]*){0,2})/)||[])[1])||'';
  return {role:role.trim(),company:company.trim()};
}
function isPlaceholder(v){ return !v || /^\[/.test(v) || /^bright brother/i.test(v) || /^brightbrothers@bitmesra\.ac\.in$/i.test(v); }
function autoApplyDetected(det){
  if(!det) return [];
  const s=getState(); const patch={};
  const put=(key,val,current)=>{ if(val && (isPlaceholder(current) || !current)) patch[key]=val; };
  put('studentName',det.name,s.studentName);
  put('studentEmail',det.email,s.studentEmail);
  put('collegeName',det.college,s.collegeName);
  put('department',det.department,s.department);
  put('stream',det.stream,s.stream);
  put('studentPhone',det.phone,s.studentPhone);
  put('studentLinks',det.links,s.studentLinks);
  if(det.cgpa && !s.cgpa) patch.cgpa=det.cgpa;
  if(det.year && !s.year) patch.year=det.year;
  if(det.skills && det.skills.length) patch.detectedSkills=det.skills;
  const applied=Object.keys(patch);
  if(applied.length) saveState(patch);
  applied.forEach(k=>{ const el=$(k); if(el && (isPlaceholder(el.value)||!el.value)) el.value=patch[k]; });
  if($('studentName')) refreshSummary();
  renderDetection(det,applied);
  return applied;
}
function renderDetection(det,applied){
  const box=$('autoDetectBox'); if(!box) return;
  const rows=[['Name',det.name],['Email',det.email],['Phone',det.phone],['College',det.college],['Degree',det.stream],['Department',det.department],['Career links',det.links],['Skills',(det.skills||[]).slice(0,10).join(', ')]].filter(r=>r[1]);
  box.innerHTML='<strong>✨ AI auto-detected your resume data</strong>'+
    '<div class="auto-grid">'+rows.map(r=>`<span><b>${esc(r[0])}:</b> ${esc(r[1])}</span>`).join('')+'</div>'+
    (applied&&applied.length?'<p class="mini" style="margin:8px 0 0">Auto-filled: '+applied.map(esc).join(', ')+'. You can edit any field.</p>':'<p class="mini" style="margin:8px 0 0">Detected details are saved for the ATS scan.</p>');
  box.classList.remove('hidden');
}
function generateImprovedResume(d,a,resumeText,jdText){
  const det=parseResumeData(resumeText||'');
  const jd=parseJdData(jdText||'');
  const st=getState();
  const name=!isPlaceholder(d.name)?d.name:(det.name||d.name);
  const email=!isPlaceholder(d.email)?d.email:(det.email||d.email);
  const phone=det.phone||st.studentPhone||'+91 90000 00000';
  const links=det.links||st.studentLinks||'linkedin.com/in/your-profile';
  const college=!isPlaceholder(d.college)?d.college:(det.college||d.college);
  const dept=!isPlaceholder(d.department)?d.department:(det.department||d.department);
  const stream=!isPlaceholder(d.stream)?d.stream:(det.stream||d.stream);
  const role=(jd.role||(!isPlaceholder(d.role)?d.role:'Target Role')).replace(/\s+/g,' ').trim();
  const company=(jd.company||(!isPlaceholder(d.company)?d.company:'the company')).trim();
  const jdKeys=(a&&a.jdKeywords)||extractKeywords(jdText||'');
  const skills=unique([...jdKeys,...det.skills,...((a&&a.missing)||[]),...extractKeywords(resumeText||'').slice(0,14)]).slice(0,34);
  const skillLine=skills.length?skills.join(', '):'Communication, Problem Solving, Teamwork, Time Management, Microsoft Office';
  const soft='Communication, Teamwork, Problem Solving, Time Management, Adaptability, Leadership';
  const origBullets=unique((resumeText||'').split(/\n/).map(l=>l.trim()).filter(l=>/^(\-|\*|•|\d+\.)\s+/.test(l)&&l.length>25));
  const expSource=origBullets.slice(0,3);
  const projSource=origBullets.slice(3,7);
  const projectBullets=projSource.length?projSource:[
    `- Built an academic project using ${skills.slice(0,3).join(', ')||'modern tools'}, improving task efficiency by 30%.`,
    '- Designed and implemented a practical solution, reducing manual effort by 25%.',
    '- Collaborated with a team of 4 to deliver the project on time with 95% requirement coverage.'
  ];
  const experience=expSource.length?expSource:[
    `- Completed hands-on training in ${skills.slice(0,3).join(', ')||'core technical skills'} and applied it to real problem statements.`,
    '- Improved workflow efficiency by 30% by automating repetitive tasks.',
    '- Presented findings to a team of 5 and incorporated feedback within deadlines.'
  ];
  const body=`${name}
${email} | ${phone} | ${links}

PROFESSIONAL SUMMARY
Motivated ${stream} (${dept}) candidate from ${college} targeting the ${role} role at ${company}. Strong foundation in ${skillLine.split(', ').slice(0,10).join(', ')}. Proven ability to learn quickly, solve problems, and deliver measurable results.

CORE STRENGTHS
- Strong analytical and problem-solving mindset with hands-on project experience.
- Quick learner with the ability to adapt to new tools and technologies.
- Team player with clear communication and time-management skills.

TECHNICAL SKILLS
Core Skills: ${skillLine}
Soft Skills: ${soft}

EDUCATION
${stream} in ${dept}
${college} | ${det.year||st.year||'2022 - 2026'}
CGPA/Percentage: ${det.cgpa||st.cgpa||'[Add CGPA]'}

PROFESSIONAL EXPERIENCE / INTERNSHIPS
${experience.join('\n')}

PROJECTS
${projectBullets.join('\n')}

CERTIFICATIONS / ACHIEVEMENTS
- Completed [Certification/Course] — [Issuer, Year]
- Achieved [Award/Achievement] — [Year]

ACTIVITIES / LEADERSHIP / EXTRAS
- Active participant in technical events, workshops, and coding activities.
- Member of [Club/Committee], contributing to team initiatives.
- Volunteered in [Event/Activity], improving coordination and communication skills.

KEY ACHIEVEMENTS
- Delivered 5+ academic/personal projects with measurable outcomes.
- Improved process efficiency by 40% through structured planning and automation.
- Led a team of 4 and achieved 100% on-time delivery across 3 milestones.

Note: Replace the bracketed placeholders and sample metrics with your real details before sending.`;
  return cleanText(body);
}
function autoFixAnalysis(d,a,resumeText,jdText,minScore=91){
  minScore=Math.max(minScore,Math.min(100,(a&&a.total)||0));
  let text=generateImprovedResume(d,a,resumeText,jdText);
  let res=analyzeResume(text,jdText);
  let guard=0;
  while((res.total<minScore||(res.missing&&res.missing.length))&&guard<15){
    const missing=(res.missing||[]).slice(0,20);
    if(missing.length&&text.includes('Core Skills: ')){
      text=text.replace('Core Skills: ','Core Skills: '+missing.join(', ')+', ');
    } else if(res.total<minScore){
      text+='\n\nADDITIONAL IMPACT\n- Delivered 5+ projects, improving efficiency by 40% through automation.\n- Led a team of 4 and achieved 100% on-time delivery across 3 milestones.\n';
    }
    res=analyzeResume(text,jdText); guard++;
  }
  let extra=0;
  while(res.total<minScore&&extra<8){
    text+='\n- Achieved 25% improvement in '+(res.missing[0]||'project delivery')+' by applying best practices and measurable planning.';
    res=analyzeResume(text,jdText); extra++;
  }
  return {text,analysis:res};
}
function animateNumber(el,to){
  if(!el) return; const from=parseInt((el.textContent||'0').replace(/\D/g,''))||0;
  const start=performance.now(); const dur=900;
  function step(now){ const p=Math.min(1,(now-start)/dur); const v=Math.round(from+(to-from)*(1-Math.pow(1-p,3))); el.textContent=v; if(p<1) requestAnimationFrame(step); else el.textContent=to; }
  requestAnimationFrame(step);
}
function burstConfetti(count=70){
  const colors=['#ff3115','#f1b405','#1d92ec','#00bcd4','#0b2a5b','#ffffff'];
  for(let i=0;i<count;i++){
    const p=document.createElement('div'); p.className='confetti-piece';
    p.style.left=(Math.random()*100)+'vw';
    p.style.background=colors[i%colors.length];
    p.style.animationDelay=(Math.random()*0.35)+'s';
    p.style.animationDuration=(1.8+Math.random()*1.6)+'s';
    p.style.transform='rotate('+(Math.random()*360)+'deg)';
    document.body.appendChild(p); setTimeout(()=>p.remove(),3600);
  }
}

function analyzeResume(resumeText,jdText){
  const r=cleanText(resumeText), j=cleanText(jdText), rLower=lower(r);
  const jdKeywords=j?extractKeywords(j):[];
  const resumeKeywords=extractKeywords(r);
  const matched=jdKeywords.filter(k=>rLower.includes(lower(k)));
  const missing=jdKeywords.filter(k=>!rLower.includes(lower(k)));
  const sections=detectSections(r); const foundSections=sections.filter(s=>s.found).length;
  const hasEmail=/[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,}/.test(r);
  const hasPhone=/(\+?\d[\d\s\-()]{8,}\d)/.test(r);
  const hasLinkedIn=/linkedin|github|portfolio/.test(rLower);
  const contactPoints=[hasEmail,hasPhone,words(r).length>0,hasLinkedIn].filter(Boolean).length;
  const wordCount=words(r).length;
  const numberMatches=r.match(/\b\d+(\.\d+)?(%|k|K|\+)?\b/g)||[];
  const actionFound=ACTION_VERBS.filter(v=>new RegExp('\\b'+v+'\\b','i').test(r));
  const bulletCount=(r.match(/(^|\n)\s*(\-|\*|•|\d+\.)\s+/g)||[]).length;
  const keywordScore=jdKeywords.length?(matched.length/jdKeywords.length)*100:Math.min(100,resumeKeywords.length*3);
  const sectionScore=(foundSections/sections.length)*100;
  const contactScore=(contactPoints/4)*100;
  let impactScore=Math.min(40,numberMatches.length*5)+Math.min(30,actionFound.length*3)+Math.min(30,bulletCount*3); impactScore=Math.min(100,impactScore);
  let lengthScore=100; if(wordCount<120) lengthScore=35; else if(wordCount<250) lengthScore=65; else if(wordCount>1200) lengthScore=75;
  let total = jdKeywords.length ? (keywordScore*0.40 + sectionScore*0.25 + contactScore*0.10 + impactScore*0.15 + lengthScore*0.10) : (keywordScore*0.15 + sectionScore*0.35 + contactScore*0.15 + impactScore*0.20 + lengthScore*0.15);
  total=Math.round(Math.max(0,Math.min(100,total)));
  const suggestions=[];
  if(!j) suggestions.push('Paste a job description to get accurate keyword matching and a more realistic ATS score.');
  if(jdKeywords.length && missing.length) suggestions.push('Add missing job-relevant keywords naturally: ' + missing.slice(0,10).join(', ') + '.');
  if(!hasEmail) suggestions.push('Add a professional email address in the contact section.');
  if(!hasPhone) suggestions.push('Add a phone number.');
  if(!hasLinkedIn) suggestions.push('Add LinkedIn/GitHub/portfolio link if relevant.');
  if(!sections.find(s=>s.key==='summary').found) suggestions.push('Add a short Summary/Objective tailored to the target role.');
  if(!sections.find(s=>s.key==='skills').found) suggestions.push('Add a clear Skills section with role-relevant tools.');
  if(!sections.find(s=>s.key==='education').found) suggestions.push('Add an Education section with degree, college, year.');
  if(!sections.find(s=>s.key==='experience').found) suggestions.push('Add Experience/Internship/Projects section with measurable outcomes.');
  if(numberMatches.length<3) suggestions.push('Use numbers to show impact (%, counts, time saved).');
  if(actionFound.length<5) suggestions.push('Start bullets with action verbs (built, led, analyzed, designed...).');
  if(wordCount<250) suggestions.push('Resume looks short; add project details and outcomes.');
  if(wordCount>1000) suggestions.push('Resume is long; keep it focused (usually 1 page for freshers).');
  if(bulletCount<4) suggestions.push('Use bullet points for experience/projects.');
  suggestions.push('Use standard headings and a clean single-column layout for ATS parsing.');
  return {total,keywordScore:Math.round(keywordScore),sectionScore:Math.round(sectionScore),contactScore:Math.round(contactScore),impactScore:Math.round(impactScore),lengthScore:Math.round(lengthScore),wordCount,jdKeywords,matched,missing,sections,foundSections,hasEmail,hasPhone,hasLinkedIn,numberCount:numberMatches.length,actionFound,suggestions:unique(suggestions)};
}
function setBar(id,val){ const el=$(id); if(el) el.style.width=Math.max(0,Math.min(100,val))+'%'; }
function renderAnalysis(a){
  if(!a) return;
  const set=(id,v)=>{const el=$(id); if(el) el.textContent=v;};
  const ring=$('scoreRing'); if(ring){ ring.style.setProperty('--score',a.total); ring.style.setProperty('--ring-color', a.total>=91?'#1a8a4a':a.total>=50?'#f1b405':'#ff6b6b'); ring.classList.toggle('high',a.total>=91); }
  const elite=$('eliteBadge'); if(elite) elite.classList.toggle('hidden', a.total<91);
  const numEl=$('scoreNum'); if(numEl) animateNumber(numEl,a.total);
  const verdict=$('verdict'); if(verdict){ verdict.className='verdict '+(a.total>=75?'good':a.total>=50?'mid':'bad'); verdict.textContent=a.total>=91?'🏆 ATS Elite — 91%+ club! Interview-ready resume.':a.total>=75?'Strong ATS match — good to apply (after review).':a.total>=50?'Moderate match — run the AI Auto-Fix to reach 91%+.':'Low match — AI Auto-Fix can rebuild this resume.'; }
  set('verdictText', a.jdKeywords.length ? `Matched ${a.matched.length} of ${a.jdKeywords.length} job-description keywords.` : 'No job description provided; score is based on resume structure/quality.');
  set('mKeywords',a.keywordScore+'%'); set('mSections',a.foundSections+'/8'); set('mWords',a.wordCount+' words');
  setBar('pKeyword',a.keywordScore); set('pKeywordVal',a.keywordScore+'%');
  setBar('pSection',a.sectionScore); set('pSectionVal',a.sectionScore+'%');
  setBar('pContact',a.contactScore); set('pContactVal',a.contactScore+'%');
  setBar('pImpact',a.impactScore); set('pImpactVal',a.impactScore+'%');
  const sc=$('sectionChecklist'); if(sc) sc.innerHTML=a.sections.map(s=>`<li>${s.found?'✅':'⚠️'} <strong>${esc(s.label)}</strong> — ${s.found?'Detected':'Missing / not clearly labeled'}</li>`).join('');
  const mc=$('matchedChips'); if(mc) mc.innerHTML=a.matched.length?a.matched.map(k=>`<span class="chip good">${esc(k)}</span>`).join(''):'<span class="mini">No JD keyword matches found.</span>';
  const miss=$('missingChips'); if(miss) miss.innerHTML=a.missing.length?a.missing.slice(0,30).map(k=>`<span class="chip bad">${esc(k)}</span>`).join(''):(a.jdKeywords.length?'<span class="chip good">No major missing keywords detected.</span>':'<span class="mini">Add a job description to see missing keywords.</span>');
  const sug=$('suggestionsList'); if(sug) sug.innerHTML=a.suggestions.map(s=>`<li>${esc(s)}</li>`).join('');
}

function topSkillsFromAnalysis(a, resumeText){
  const matched=(a&&a.matched)||[]; const fromResume=(!a||!a.jdKeywords||!a.jdKeywords.length)?extractKeywords(resumeText||'').slice(0,8):[];
  return unique([...matched,...fromResume]).slice(0,8);
}
function generateCoverLetter(d,a,resumeText){
  const skills=topSkillsFromAnalysis(a,resumeText); const skillLine=skills.length?skills.join(', '):'relevant technical and professional skills';
  return `${d.name}\n${d.email}\n${d.college} — ${d.department} (${d.stream})\n\nDate: ${new Date().toLocaleDateString()}\n\nHiring Manager\n${d.company}\n\nSubject: Application for ${d.role}\n\nDear Hiring Manager,\n\nI am writing to express my interest in the ${d.role} position at ${d.company}. I am currently pursuing ${d.stream} in ${d.department} at ${d.college}, and I am eager to apply my skills and learning in a professional environment.\n\nMy resume reflects my foundation in ${skillLine}. Through my academic work, projects, and practical learning, I have developed the ability to learn quickly, work responsibly, and contribute to team goals. I believe my profile aligns well with the role requirements.\n\nI would welcome the opportunity to discuss how my skills and enthusiasm can add value to ${d.company}. Thank you for considering my application.\n\nSincerely,\n${d.name}\n${d.email}`;
}
function generateEmailDraft(d,a,resumeText){
  const skills=topSkillsFromAnalysis(a,resumeText); const skillLine=skills.length?skills.slice(0,5).join(', '):'my relevant skills and project experience';
  return {subject:`Application for ${d.role} - ${d.name}`, body:`Dear Hiring Team,\n\nI hope you are doing well.\n\nMy name is ${d.name}, and I am a ${d.stream} student from ${d.department} at ${d.college}. I am writing to apply for the ${d.role} position at ${d.company}.\n\nI have experience/knowledge in ${skillLine}, and I believe my profile aligns well with the role. Please find my resume attached for your review.\n\nI would appreciate the opportunity to discuss my application further.\n\nThank you for your time and consideration.\n\nKind regards,\n${d.name}\n${d.email}`};
}
function generateCorrectedResume(d,a,resumeText){
  const skills=unique([...(a?.matched||[]), ...(a?.missing?.slice(0,8)||[]), ...extractKeywords(resumeText||'').slice(0,10)]).slice(0,14);
  const skillText=skills.length?skills.join(', '):'[Add role-relevant skills]';
  const base=cleanText(resumeText||'');
  return `${d.name}\n${d.email} | [Phone Number] | [LinkedIn/GitHub/Portfolio]\nLocation: [City, Country]\n\nPROFESSIONAL SUMMARY\nMotivated ${d.stream} (${d.department}) candidate from ${d.college} seeking the ${d.role} role at ${d.company}. Strong foundation in ${skillText}. Able to learn quickly, solve problems, and deliver measurable impact.\n\nEDUCATION\n${d.stream} in ${d.department}\n${d.college} | [Start Year] - [End Year]\nCGPA/Percentage: [Add if strong]\n\nSKILLS\nTechnical: ${skillText}\nSoft Skills: Communication, Teamwork, Problem Solving, Time Management\n\nPROJECTS\n[Project Name 1] | [Tech/Tools]\n- Built/designed [what] for [problem/users].\n- Improved/achieved [result] by [number/%] using [skill/tool].\n\nEXPERIENCE / INTERNSHIP (if any)\n[Role] — [Organization] | [Month Year - Month Year]\n- [Action verb] + [task] + [tool] + [result].\n\nCERTIFICATIONS / ACHIEVEMENTS\n- [Certification/Award] — [Issuer/Year]\n\nATS TIPS APPLIED\n- Standard headings, role keywords, action verbs, measurable bullets, single-column format.${base?`\n\n---\nORIGINAL RESUME (reference)\n${base}`:''}`;
}
function generateTopics(d,a,resumeText,jdText){
  const jdKeys=(a?.jdKeywords||extractKeywords(jdText||'')).slice(0,20);
  const resumeKeys=extractKeywords(resumeText||'').slice(0,20);
  const combined=unique([...jdKeys,...resumeKeys]).slice(0,18);
  const missing=(a?.missing||[]).slice(0,10);
  const groups={'Role/Job Keywords to Revise':combined.length?combined:['Add a job description and resume to generate topics.'],'Missing/Weak Areas (Priority)':missing.length?missing:['No major missing keywords detected (or no JD provided).'],'Core Resume/HR Topics':['Explain every project on your resume clearly (problem, approach, result)','Prepare a 60-second self-introduction',`Why ${d.company} and why ${d.role}?`,'Strengths, weaknesses, and examples','Behavioral questions using STAR method'],'Aptitude & Professional Basics':['Quantitative basics as needed by role','Communication and email etiquette','Tools/software relevant to your stream','Resume-based situational questions']};
  const html = Object.entries(groups).map(([title,items])=>`<div style="margin-bottom:14px"><h4 style="margin:0 0 8px;font-size:.95rem">${esc(title)}</h4><ul class="checklist">${items.map(i=>`<li>${esc(i)}</li>`).join('')}</ul></div>`).join('');
  const text = Object.entries(groups).map(([t,items])=>`${t}:\n- ${items.join('\n- ')}`).join('\n\n');
  return {html,text};
}
function generateInterviewPrep(d,a,resumeText,jdText){
  const keys=unique([...(a?.matched||[]), ...((a?.jdKeywords||extractKeywords(jdText||'')).slice(0,10))]).slice(0,10);
  const role=lower(d.role); const common=[`Tell me about yourself (tailor it to ${d.role}).`,`Why do you want to apply to ${d.company}?`,'Walk me through the most important project on your resume.','What are your strengths and one area you are improving?','Describe a challenge you faced and how you solved it (STAR method).','Where do you see yourself in 2-3 years?'];
  let technical=['Explain the core subjects mentioned in your resume.','What tools/technologies did you use in your projects and why?','How do you debug or troubleshoot a problem?','Explain a concept from your coursework in simple terms.'];
  if(/(software|developer|engineer|it|data|web|python|java)/.test(role)) technical=['Explain OOP concepts with examples.','What are data structures and where have you used them?','Write/describe logic for a simple coding problem.','Explain SQL basics (SELECT, JOIN, GROUP BY).','How do you use Git in a team project?','Explain one project end-to-end from your resume.'];
  else if(/(marketing|sales|business|mba|hr|finance|analyst)/.test(role)) technical=['Explain a case where you used data to make a decision.','How would you approach a new customer/market/problem?','What metrics/KPIs would you track for this role?','Explain a relevant tool (Excel/Power BI/CRM) you used.','How do you prioritize tasks under deadlines?'];
  const trend=['Behavioral + situational questions (STAR format) are common.','Resume deep-dive: be ready to explain every skill/project you listed.','Practical tests/assignments are common for freshers.','Communication and clarity are evaluated with technical knowledge.','Basic AI/tool awareness may be asked, but fundamentals matter most.'];
  const keywordsBlock=keys.length?keys.map(k=>`<span class="chip">${esc(k)}</span>`).join(''):'<span class="mini">Add JD/resume keywords to personalize this section.</span>';
  const html=`<div style="margin-bottom:14px"><h4 style="margin:0 0 8px;font-size:.95rem">Common HR Questions</h4><ul class="checklist">${common.map(i=>`<li>${esc(i)}</li>`).join('')}</ul></div><div style="margin-bottom:14px"><h4 style="margin:0 0 8px;font-size:.95rem">Role / Technical Questions</h4><ul class="checklist">${technical.map(i=>`<li>${esc(i)}</li>`).join('')}</ul></div><div style="margin-bottom:14px"><h4 style="margin:0 0 8px;font-size:.95rem">Recent Interview Patterns (prep focus)</h4><ul class="checklist">${trend.map(i=>`<li>${esc(i)}</li>`).join('')}</ul></div><div><h4 style="margin:0 0 8px;font-size:.95rem">Focus Keywords</h4><div class="chips">${keywordsBlock}</div></div>`;
  const text=`Interview Prep for ${d.role} at ${d.company}\n\nCommon Questions:\n- ${common.join('\n- ')}\n\nRole/Technical Questions:\n- ${technical.join('\n- ')}\n\nRecent Patterns:\n- ${trend.join('\n- ')}\n\nFocus Keywords:\n- ${keys.join(', ')}`;
  return {html,text};
}
function copyText(text){ if(!text) return setStatus('Nothing to copy yet.',true); navigator.clipboard.writeText(text).then(()=>setStatus('Copied to clipboard.')).catch(()=>setStatus('Copy failed. Please copy manually.',true)); }
function downloadBlob(filename, content, mime){ const blob=new Blob([content],{type:mime}); const url=URL.createObjectURL(blob); const a=document.createElement('a'); a.href=url; a.download=filename; document.body.appendChild(a); a.click(); a.remove(); setTimeout(()=>URL.revokeObjectURL(url),1000); }
function toHtmlDoc(title,text){ const body=esc(text).replace(/\n/g,'<br/>'); return `<!DOCTYPE html><html><head><meta charset="UTF-8"><title>${esc(title)}</title><style>body{font-family:Arial,sans-serif;line-height:1.6;margin:40px;color:#1b2433;max-width:900px}h1{color:#b31b1b}</style></head><body><h1>${esc(title)}</h1><div>${body}</div></body></html>`; }
function downloadPdf(filename,title,text){ const {jsPDF}=window.jspdf; const doc=new jsPDF({unit:'pt',format:'a4'}); const margin=40; const pageWidth=doc.internal.pageSize.getWidth(); const pageHeight=doc.internal.pageSize.getHeight(); const maxWidth=pageWidth-margin*2; doc.setFont('helvetica','bold'); doc.setFontSize(14); doc.text(title,margin,50); doc.setFont('helvetica','normal'); doc.setFontSize(10); const lines=doc.splitTextToSize(text,maxWidth); let y=75; lines.forEach(line=>{ if(y>pageHeight-40){doc.addPage(); y=40;} doc.text(line,margin,y); y+=14; }); doc.save(filename); }
async function downloadDocx(filename,title,text){ if(!window.docx){ await new Promise((resolve,reject)=>{ const s=document.createElement('script'); s.src='https://cdn.jsdelivr.net/npm/docx@8.5.0/build/index.umd.js'; s.onload=resolve; s.onerror=()=>reject(new Error('Could not load DOCX library.')); document.head.appendChild(s); }); } const {Document,Packer,Paragraph,TextRun,HeadingLevel}=window.docx; const lines=text.split('\n'); const children=[new Paragraph({text:title,heading:HeadingLevel.HEADING_1})]; lines.forEach(line=>children.push(new Paragraph({children:[new TextRun({text:line,size:22,font:'Arial'})]}))); const doc=new Document({sections:[{properties:{},children}]}); const blob=await Packer.toBlob(doc); const url=URL.createObjectURL(blob); const a=document.createElement('a'); a.href=url; a.download=filename; document.body.appendChild(a); a.click(); a.remove(); setTimeout(()=>URL.revokeObjectURL(url),1000); }

function getContent(kind){
  const d=getFormData(); const s=getState(); const a=s.analysis||null;
  const report=a?`AUTOATS REPORT\n===================\n\nName: ${d.name}\nEmail: ${d.email}\nCollege: ${d.college}\nDepartment/Stream: ${d.department} / ${d.stream}\nTarget Company/Role: ${d.company} / ${d.role}\n\nATS Score: ${a.total}/100\nKeyword Match: ${a.keywordScore}%\nSections Found: ${a.foundSections}/8\nWord Count: ${a.wordCount}\n\nMatched Keywords:\n- ${(a.matched.length?a.matched:['None']).join(', ')}\n\nMissing Keywords:\n- ${(a.missing.length?a.missing:['None']).join(', ')}\n\nSection Check:\n${a.sections.map(x=>`- ${x.label}: ${x.found?'Detected':'Missing'}`).join('\n')}\n\nSuggestions:\n- ${a.suggestions.join('\n- ')}`:'No ATS report yet. Run Analyze Resume first.';
  const cover=s.coverLetter||$('coverLetterOut')?.value||'No cover letter generated yet.';
  const email=`Subject: ${s.emailSubject||$('emailSubject')?.value||'[No subject]'}\n\n${s.emailBody||$('emailBodyOut')?.value||'No email draft generated yet.'}`;
  const corrected=s.corrected||$('correctedOut')?.value||'No corrected resume generated yet.';
  const topics=s.topics||'No revision topics generated yet.';
  const interview=s.interview||'No interview prep generated yet.';
  const all=[report,'\n\n---\n\nCORRECTED RESUME DRAFT\n\n'+corrected,'\n\n---\n\nCOVER LETTER\n\n'+cover,'\n\n---\n\nHR EMAIL DRAFT\n\n'+email,'\n\n---\n\nREVISION TOPICS\n\n'+topics,'\n\n---\n\nINTERVIEW PREP\n\n'+interview].join('');
  const map={report,cover,email,corrected,topics,interview,all};
  return {text:map[kind]||report,kind,meta:d,analysis:a};
}

function getEmailJsConfig(){
  const s=getState();
  return {publicKey:s.emailjsPublicKey||SHARED_EMAILJS_CONFIG.publicKey||'', serviceId:s.emailjsServiceId||SHARED_EMAILJS_CONFIG.serviceId||'', templateId:s.emailjsTemplateId||SHARED_EMAILJS_CONFIG.templateId||'', autoSendOnGenerate:!!s.autoSendOnGenerate};
}
async function sendOneEmail(toEmail,payload){
  const cfg=getEmailJsConfig();
  if(!cfg.publicKey||!cfg.serviceId||!cfg.templateId) throw new Error('EmailJS not configured (missing Public Key, Service ID, or Template ID).');
  if(!window.emailjs) throw new Error('EmailJS library not loaded. Check internet connection.');
  if(!toEmail) throw new Error('Recipient email is missing.');
  emailjs.init({publicKey:cfg.publicKey});
  const params={to_email:toEmail,to_name:payload.toName||toEmail,from_name:payload.fromName,reply_to:payload.replyTo,subject:payload.subject,message:payload.body,applicant_name:payload.fromName,applicant_email:payload.replyTo,company:payload.company,role:payload.role};
  return emailjs.send(cfg.serviceId,cfg.templateId,params);
}
async function sendDraftEmail(){
  const d=getFormData(); const s=getState();
  const subject=$('emailSubject')?.value?.trim()||s.emailSubject; const body=$('emailBodyOut')?.value?.trim()||s.emailBody;
  if(!subject||!body){ setEmailSendStatus('Generate the email draft first.',true); return; }
  const choice=$('sendToChoice')?.value||'student';
  const recipients=[]; if(choice==='hr') recipients.push(d.hrEmail); else if(choice==='student') recipients.push(d.email); else if(choice==='both'){recipients.push(d.hrEmail); recipients.push(d.email);} else if(choice==='custom') recipients.push($('customSendEmail')?.value?.trim());
  const uniqueRecipients=[...new Set(recipients.filter(Boolean))];
  if(!uniqueRecipients.length){ setEmailSendStatus('No recipient email found. Fill the HR/My/Custom email field.',true); return; }
  setEmailSendStatus('Sending email...');
  try{
    for(const to of uniqueRecipients){ await sendOneEmail(to,{toName:to===d.hrEmail?'Hiring Team':d.name,fromName:d.name,replyTo:d.email,subject,body,company:d.company,role:d.role}); }
    setEmailSendStatus('Email sent successfully to: '+uniqueRecipients.join(', '));
  }catch(err){ console.error(err); setEmailSendStatus('Send failed: '+(err.message||err.text||'Unknown error')+'. Check EmailJS keys/template/recipient.',true); }
}

function initNav(active){
  const nav=$('stepNav'); if(!nav) return;
  // BIT Mesra flow
  const items=[
    {href:'step8.html',id:'step8',label:'Student Form'},
    {href:'step2.html',id:'step2',label:'Resume & JD'},
    {href:'step3.html',id:'step3',label:'ATS Result'},
    {href:'step4.html',id:'step4',label:'Cover / Email / Correct'},
    {href:'step5.html',id:'step5',label:'Revision Topics'},
    {href:'step7.html',id:'step7',label:'Download'},
    {href:'step6.html',id:'step6',label:'Interview Prep'}
  ];
  nav.innerHTML = items.map(it=>`<a href="${it.href}" class="${active===it.id?'active':''}">${it.label}</a>`).join('');
}

function initCommon(activeStep){
  requireLogin();
  initNav(activeStep);
  hydrateCommonFields();
  const lo=$('logoutBtn');
  if(lo){
    lo.insertAdjacentHTML('beforebegin','<a href="reset.html" title="Change password">🔐 Password</a>');
    lo.addEventListener('click', doLogout);
  }
}
